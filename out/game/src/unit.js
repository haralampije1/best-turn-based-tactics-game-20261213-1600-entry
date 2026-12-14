// Unit class and unit management

import { TEAM, UNIT_CLASS, CLASS_STATS } from './config.js';

export class Unit {
  constructor(data) {
    this.id = data.id;
    this.class = data.class;
    this.team = data.team;
    this.x = data.x;
    this.y = data.y;
    this.maxHp = data.maxHp ?? CLASS_STATS[data.class].hp;
    this.hp = data.hp ?? this.maxHp;
    this.move = data.move ?? CLASS_STATS[data.class].move;
    this.atk = data.atk ?? CLASS_STATS[data.class].atk;
    this.range = data.range ?? CLASS_STATS[data.class].range;
    this.color = CLASS_STATS[data.class].color;
    this.icon = CLASS_STATS[data.class].icon;
    this.hasMoved = false;
    this.hasActed = false;
    this.defenseBonus = 0;
    this.statusEffects = [];
  }

  isAlive() { return this.hp > 0; }
  isPlayer() { return this.team === TEAM.PLAYER; }
  isEnemy() { return this.team === TEAM.ENEMY; }

  canMove() { return !this.hasMoved && this.isAlive(); }
  canAct() { return !this.hasActed && this.isAlive(); }
  canCounter() { return this.isAlive() && this.class === UNIT_CLASS.VANGUARD; }

  resetTurn() {
    this.hasMoved = false;
    this.hasActed = false;
  }

  takeDamage(amount, attacker = null) {
    const actualDamage = Math.max(1, amount - this.defenseBonus);
    this.hp = Math.max(0, this.hp - actualDamage);
    return actualDamage;
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  getAttackRange(minRange = 1) {
    return { min: minRange, max: this.range };
  }

  // Class-specific bonuses
  getFlankBonus(target, attackerPos) {
    if (this.class !== UNIT_CLASS.SCOUT) return 0;
    // Check if attacker is on opposite side of target from this unit
    const dx = target.x - attackerPos.x;
    const dy = target.y - attackerPos.y;
    const adx = this.x - target.x;
    const ady = this.y - target.y;
    // Flank if attacking from roughly opposite direction
    return (dx * adx + dy * ady) < 0 ? 2 : 0;
  }

  getCounterDamage(attacker) {
    if (this.class !== UNIT_CLASS.VANGUARD) return 0;
    return Math.ceil(this.atk * 0.5);
  }

  protectAdjacent(units, grid) {
    if (this.class !== UNIT_CLASS.SENTINEL) return;
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx, dy] of dirs) {
      const x = this.x + dx;
      const y = this.y + dy;
      const key = `${x},${y}`;
      const ally = units.get(key);
      if (ally && ally.team === this.team && ally !== this) {
        ally.defenseBonus = Math.max(ally.defenseBonus, 1);
      }
    }
  }

  serialize() {
    return {
      id: this.id,
      class: this.class,
      team: this.team,
      x: this.x,
      y: this.y,
      maxHp: this.maxHp,
      hp: this.hp,
      move: this.move,
      atk: this.atk,
      range: this.range,
      hasMoved: this.hasMoved,
      hasActed: this.hasActed,
    };
  }

  static deserialize(data) {
    const unit = new Unit(data);
    unit.hasMoved = data.hasMoved;
    unit.hasActed = data.hasActed;
    return unit;
  }
}

export function createUnit(id, className, team, x, y) {
  return new Unit({ id, class: className, team, x, y });
}

export function createUnitsFromMission(mission, team, idOffset = 0) {
  const units = new Map();
  let id = idOffset;
  const list = team === TEAM.PLAYER ? mission.playerUnits : mission.enemyUnits;
  for (const u of list) {
    const unit = createUnit(id++, u.class, team, u.x, u.y);
    units.set(`${unit.x},${unit.y}`, unit);
  }
  return { units, nextId: id };
}