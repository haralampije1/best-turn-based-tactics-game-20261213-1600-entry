// World - main game state and logic

import { TEAM, UNIT_CLASS, MISSIONS, Z_INDEX } from './config.js';
import { Grid } from './grid.js';
import { Unit, createUnitsFromMission } from './unit.js';
import { findPath, getReachableTiles, getAttackRange, hasLOS } from './math.js';
import { rng } from './random.js';

export class World {
  constructor(missionId = 0) {
    this.missionId = missionId;
    this.mission = MISSIONS[missionId] || MISSIONS[0];
    this.grid = new Grid(this.mission);
    this.units = new Map();
    this.turnOrder = [];
    this.currentTurnIndex = 0;
    this.phase = 'playing'; // 'playing', 'victory', 'defeat'
    this.selectedUnit = null;
    this.hoveredTile = null;
    this.showMoveRange = false;
    this.showAttackRange = false;
    this.movePath = null;
    this.actionLog = [];
    this.turnCount = 0;
    this.nextUnitId = 0;

    this.initUnits();
    this.initTurnOrder();
    this.applySentinelProtection();
  }

  initUnits() {
    const playerData = createUnitsFromMission(this.mission, TEAM.PLAYER, this.nextUnitId);
    this.nextUnitId = playerData.nextId;
    for (const [key, unit] of playerData.units) {
      this.units.set(key, unit);
    }

    const enemyData = createUnitsFromMission(this.mission, TEAM.ENEMY, this.nextUnitId);
    this.nextUnitId = enemyData.nextId;
    for (const [key, unit] of enemyData.units) {
      this.units.set(key, unit);
    }
  }

  initTurnOrder() {
    this.turnOrder = [];
    for (const unit of this.units.values()) {
      if (unit.isAlive()) {
        this.turnOrder.push(unit.id);
      }
    }
    // Sort by initiative (scout first, then others by random)
    this.turnOrder.sort((a, b) => {
      const ua = this.getUnitById(a);
      const ub = this.getUnitById(b);
      const ia = ua.class === UNIT_CLASS.SCOUT ? 0 : 1;
      const ib = ub.class === UNIT_CLASS.SCOUT ? 0 : 1;
      if (ia !== ib) return ia - ib;
      return rng.float(-1, 1);
    });
    this.currentTurnIndex = 0;
  }

  getUnitById(id) {
    for (const unit of this.units.values()) {
      if (unit.id === id) return unit;
    }
    return null;
  }

  getUnitAt(x, y) {
    return this.units.get(`${x},${y}`) || null;
  }

  getCurrentUnit() {
    if (this.currentTurnIndex >= this.turnOrder.length) return null;
    return this.getUnitById(this.turnOrder[this.currentTurnIndex]);
  }

  isPlayerTurn() {
    const unit = this.getCurrentUnit();
    return unit && unit.isPlayer();
  }

  applySentinelProtection() {
    // Reset all defense bonuses
    for (const unit of this.units.values()) {
      unit.defenseBonus = 0;
    }
    // Apply sentinel protection
    for (const unit of this.units.values()) {
      if (unit.class === UNIT_CLASS.SENTINEL && unit.isAlive()) {
        unit.protectAdjacent(this.units, this.grid);
      }
    }
  }

  nextTurn() {
    // Advance to next alive unit
    let attempts = 0;
    while (attempts < this.turnOrder.length) {
      this.currentTurnIndex = (this.currentTurnIndex + 1) % this.turnOrder.length;
      const unit = this.getCurrentUnit();
      if (unit && unit.isAlive()) {
        unit.resetTurn();
        this.applySentinelProtection();
        if (unit.isPlayer()) {
          this.turnCount++;
          this.addLog('system', `Turn ${this.turnCount} - Your command`);
        }
        return;
      }
      attempts++;
    }
    // No alive units? Should not happen
    this.initTurnOrder();
  }

  endPlayerTurn() {
    if (!this.isPlayerTurn()) return;
    this.nextTurn();
    // Process enemy turns automatically
    while (!this.isPlayerTurn() && this.phase === 'playing') {
      this.processEnemyTurn();
      if (this.phase !== 'playing') break;
      this.nextTurn();
    }
  }

  processEnemyTurn() {
    const unit = this.getCurrentUnit();
    if (!unit || !unit.isEnemy() || !unit.isAlive()) return;

    // Simple AI: find best action
    const action = this.findBestEnemyAction(unit);
    if (action) {
      if (action.type === 'move') {
        this.moveUnit(unit, action.x, action.y);
      } else if (action.type === 'attack') {
        this.attack(unit, action.target);
      }
    }
    unit.hasActed = true;
    unit.hasMoved = true;
  }

  findBestEnemyAction(unit) {
    const playerUnits = [];
    for (const u of this.units.values()) {
      if (u.isPlayer() && u.isAlive()) {
        playerUnits.push(u);
      }
    }
    if (playerUnits.length === 0) return null;

    // Check if can attack from current position
    const attackTargets = this.getAttackTargets(unit);
    if (attackTargets.length > 0) {
      // Prioritize low HP targets
      attackTargets.sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      return { type: 'attack', target: attackTargets[0] };
    }

    // Find best move position to attack next turn
    let bestMove = null;
    let bestScore = -Infinity;

    const reachable = getReachableTiles(this.grid, unit.x, unit.y, unit.move,
      (x, y) => this.grid.isPassable(x, y, false, this.units));

    for (const [key, cost] of reachable) {
      if (cost === 0) continue; // Skip current position
      const { x, y } = { x: +key.split(',')[0], y: +key.split(',')[1] };

      // Simulate attack from this position
      const tempX = unit.x;
      const tempY = unit.y;
      unit.x = x; unit.y = y;
      const targets = this.getAttackTargets(unit);
      unit.x = tempX; unit.y = tempY;

      if (targets.length > 0) {
        // Score based on target vulnerability and safety
        for (const t of targets) {
          const score = (1 - t.hp / t.maxHp) * 10 + rng.float(0, 2);
          if (score > bestScore) {
            bestScore = score;
            bestMove = { x, y };
          }
        }
      }
    }

    if (bestMove) {
      return { type: 'move', x: bestMove.x, y: bestMove.y };
    }

    // Move towards nearest player unit
    let nearest = null;
    let nearestDist = Infinity;
    for (const p of playerUnits) {
      const d = Math.abs(p.x - unit.x) + Math.abs(p.y - unit.y);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = p;
      }
    }

    if (nearest) {
      const path = findPath(this.grid, unit.x, unit.y, nearest.x, nearest.y, unit.move,
        (x, y) => this.grid.isPassable(x, y, false, this.units));
      if (path && path.length > 1) {
        const next = path[1];
        return { type: 'move', x: next.x, y: next.y };
      }
    }

    return null;
  }

  getAttackTargets(unit) {
    const targets = [];
    const range = unit.range;
    const minRange = unit.class === UNIT_CLASS.ARCANIST ? 2 : 1;

    for (const [key, target] of this.units) {
      if (target.team === unit.team || !target.isAlive()) continue;
      const dist = Math.abs(target.x - unit.x) + Math.abs(target.y - unit.y);
      if (dist >= minRange && dist <= range) {
        // Check LOS for arcanist
        if (unit.class === UNIT_CLASS.ARCANIST && !hasLOS(this.grid, unit.x, unit.y, target.x, target.y)) {
          continue;
        }
        targets.push(target);
      }
    }
    return targets;
  }

  selectUnit(unit) {
    this.selectedUnit = unit;
    this.showMoveRange = unit.canMove();
    this.showAttackRange = unit.canAct();
    this.calculateMovePath();
  }

  deselectUnit() {
    this.selectedUnit = null;
    this.showMoveRange = false;
    this.showAttackRange = false;
    this.movePath = null;
  }

  calculateMovePath() {
    if (!this.selectedUnit || !this.hoveredTile) return;
    const { x, y } = this.hoveredTile;
    if (this.selectedUnit.x === x && this.selectedUnit.y === y) {
      this.movePath = null;
      return;
    }
    this.movePath = findPath(this.grid, this.selectedUnit.x, this.selectedUnit.y, x, y, this.selectedUnit.move,
      (px, py) => this.grid.isPassable(px, py, false, this.units));
  }

  getReachableTiles() {
    if (!this.selectedUnit) return new Map();
    return getReachableTiles(this.grid, this.selectedUnit.x, this.selectedUnit.y, this.selectedUnit.move,
      (x, y) => this.grid.isPassable(x, y, false, this.units));
  }

  getAttackRangeTiles() {
    if (!this.selectedUnit) return [];
    return getAttackRange(this.grid, this.selectedUnit.x, this.selectedUnit.y, this.selectedUnit.range,
      this.selectedUnit.class === UNIT_CLASS.ARCANIST ? 2 : 1);
  }

  tryMoveUnit(x, y) {
    if (!this.selectedUnit || !this.selectedUnit.canMove()) return false;
    if (this.selectedUnit.x === x && this.selectedUnit.y === y) return false;

    const reachable = this.getReachableTiles();
    const key = `${x},${y}`;
    if (!reachable.has(key)) return false;

    this.moveUnit(this.selectedUnit, x, y);
    return true;
  }

  moveUnit(unit, x, y) {
    const oldKey = `${unit.x},${unit.y}`;
    const newKey = `${x},${y}`;
    this.units.delete(oldKey);
    unit.x = x;
    unit.y = y;
    unit.hasMoved = true;
    this.units.set(newKey, unit);
    this.calculateMovePath();
    this.applySentinelProtection();
  }

  tryAttack(target) {
    if (!this.selectedUnit || !this.selectedUnit.canAct()) return false;
    if (!target || !target.isAlive()) return false;
    if (target.team === this.selectedUnit.team) return false;

    const dist = Math.abs(target.x - this.selectedUnit.x) + Math.abs(target.y - this.selectedUnit.y);
    const minRange = this.selectedUnit.class === UNIT_CLASS.ARCANIST ? 2 : 1;
    if (dist < minRange || dist > this.selectedUnit.range) return false;

    // Check LOS for arcanist
    if (this.selectedUnit.class === UNIT_CLASS.ARCANIST && !hasLOS(this.grid, this.selectedUnit.x, this.selectedUnit.y, target.x, target.y)) {
      return false;
    }

    this.attack(this.selectedUnit, target);
    return true;
  }

  attack(attacker, target) {
    let damage = attacker.atk;

    // Scout flank bonus
    const flankBonus = attacker.getFlankBonus(target, { x: attacker.x, y: attacker.y });
    if (flankBonus > 0) {
      damage += flankBonus;
      this.addLog(attacker.isPlayer() ? 'player' : 'enemy',
        `${attacker.class} flanks ${target.class} for +${flankBonus} damage!`);
    }

    // Arcanist AoE
    let targets = [target];
    if (attacker.class === UNIT_CLASS.ARCANIST) {
      // Hit adjacent enemies too
      const dirs = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
      for (const [dx, dy] of dirs) {
        const adj = this.getUnitAt(target.x + dx, target.y + dy);
        if (adj && adj.team !== attacker.team && adj.isAlive() && adj !== target) {
          targets.push(adj);
        }
      }
      if (targets.length > 1) {
        this.addLog(attacker.isPlayer() ? 'player' : 'enemy',
          `${attacker.class} casts AoE, hitting ${targets.length} targets!`);
      }
    }

    for (const t of targets) {
      const actualDamage = t.takeDamage(damage, attacker);
      this.addLog(attacker.isPlayer() ? 'player' : 'enemy',
        `${attacker.class} attacks ${t.class} for ${actualDamage} damage!`);

      // Vanguard counter-attack
      if (t.canCounter() && t !== attacker && Math.abs(t.x - attacker.x) + Math.abs(t.y - attacker.y) === 1) {
        const counterDmg = t.getCounterDamage(attacker);
        const cDmg = attacker.takeDamage(counterDmg, t);
        this.addLog(t.isPlayer() ? 'player' : 'enemy',
          `${t.class} counters for ${cDmg} damage!`);
      }

      if (!t.isAlive()) {
        this.addLog('system', `${t.class} was defeated!`);
        this.units.delete(`${t.x},${t.y}`);
        this.turnOrder = this.turnOrder.filter(id => id !== t.id);
        if (this.currentTurnIndex >= this.turnOrder.length) {
          this.currentTurnIndex = 0;
        }
      }
    }

    attacker.hasActed = true;
    this.checkVictory();
  }

  checkVictory() {
    let hasPlayer = false;
    let hasEnemy = false;
    for (const unit of this.units.values()) {
      if (unit.isAlive()) {
        if (unit.isPlayer()) hasPlayer = true;
        if (unit.isEnemy()) hasEnemy = true;
      }
    }
    if (!hasEnemy) {
      this.phase = 'victory';
    } else if (!hasPlayer) {
      this.phase = 'defeat';
    }
  }

  addLog(type, message) {
    this.actionLog.unshift({ type, message, time: Date.now() });
    if (this.actionLog.length > 50) this.actionLog.pop();
  }

  updateHover(x, y) {
    this.hoveredTile = { x, y };
    this.calculateMovePath();
  }

  getUIState() {
    return {
      phase: this.phase,
      missionName: this.mission.name,
      missionBrief: this.mission.brief,
      turnCount: this.turnCount,
      currentUnit: this.getCurrentUnit(),
      selectedUnit: this.selectedUnit,
      hoveredTile: this.hoveredTile,
      showMoveRange: this.showMoveRange,
      showAttackRange: this.showAttackRange,
      movePath: this.movePath,
      reachableTiles: this.getReachableTiles(),
      attackRangeTiles: this.getAttackRangeTiles(),
      turnOrder: this.turnOrder.map(id => this.getUnitById(id)).filter(u => u && u.isAlive()),
      actionLog: this.actionLog.slice(0, 10),
      units: Array.from(this.units.values()),
    };
  }

  serialize() {
    return {
      missionId: this.missionId,
      grid: this.grid.serialize(),
      units: Array.from(this.units.values()).map(u => u.serialize()),
      turnOrder: this.turnOrder,
      currentTurnIndex: this.currentTurnIndex,
      phase: this.phase,
      turnCount: this.turnCount,
      nextUnitId: this.nextUnitId,
    };
  }

  static deserialize(data) {
    const world = new World(data.missionId);
    world.grid = Grid.deserialize(data.grid);
    world.units.clear();
    for (const uData of data.units) {
      const unit = Unit.deserialize(uData);
      world.units.set(`${unit.x},${unit.y}`, unit);
    }
    world.turnOrder = data.turnOrder;
    world.currentTurnIndex = data.currentTurnIndex;
    world.phase = data.phase;
    world.turnCount = data.turnCount;
    world.nextUnitId = data.nextUnitId;
    world.applySentinelProtection();
    return world;
  }
}