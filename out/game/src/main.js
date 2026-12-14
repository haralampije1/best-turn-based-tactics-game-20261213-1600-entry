// Iron Vanguard: Tactics - Main Entry Point

import { TILE_SIZE, CANVAS_W, CANVAS_H, ACTION } from './config.js';
import { createInput } from './input.js';
import { World } from './world.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const turnOrderEl = document.getElementById('turnOrder');
const unitInfoEl = document.getElementById('unitInfo');
const unitInfoName = document.getElementById('unitInfoName');
const statHp = document.getElementById('statHp');
const statMove = document.getElementById('statMove');
const statAtk = document.getElementById('statAtk');
const statRange = document.getElementById('statRange');
const statClass = document.getElementById('statClass');
const actionLogEl = document.getElementById('actionLog');
const victoryScreen = document.getElementById('victoryScreen');
const defeatScreen = document.getElementById('defeatScreen');
const victoryMsg = document.getElementById('victoryMsg');
const defeatMsg = document.getElementById('defeatMsg');

const world = new World(0);
const { draw, particleSystem, crowdSystem, updateSystems } = createRenderer(canvas);
const input = createInput(canvas);

let lastTime = performance.now();
let animationId = null;

function announce(message) {
  status.textContent = message;
}

function updateUI() {
  const ui = world.getUIState();

  // Turn order
  turnOrderEl.innerHTML = '';
  for (const unit of ui.turnOrder) {
    const div = document.createElement('div');
    div.className = 'unit';
    if (unit.id === ui.currentUnit?.id) div.classList.add('active');
    if (unit.isEnemy()) div.classList.add('enemy');
    div.innerHTML = `
      <span class="unit-icon" style="background: ${unit.color}">${unit.icon}</span>
      <span>${unit.class} (${unit.hp}/${unit.maxHp})</span>
    `;
    div.title = `${unit.class} - HP: ${unit.hp}/${unit.maxHp} | Move: ${unit.move} | Atk: ${unit.atk} | Range: ${unit.range}`;
    turnOrderEl.appendChild(div);
  }

  // Unit info panel
  if (ui.selectedUnit) {
    unitInfoEl.classList.add('visible');
    unitInfoName.textContent = ui.selectedUnit.class;
    statHp.textContent = `${ui.selectedUnit.hp}/${ui.selectedUnit.maxHp}`;
    statMove.textContent = ui.selectedUnit.move;
    statAtk.textContent = ui.selectedUnit.atk;
    statRange.textContent = ui.selectedUnit.range;
    statClass.textContent = ui.selectedUnit.class.charAt(0).toUpperCase() + ui.selectedUnit.class.slice(1);
  } else if (ui.hoveredTile) {
    const unit = world.getUnitAt(ui.hoveredTile.x, ui.hoveredTile.y);
    if (unit) {
      unitInfoEl.classList.add('visible');
      unitInfoName.textContent = unit.class;
      statHp.textContent = `${unit.hp}/${unit.maxHp}`;
      statMove.textContent = unit.move;
      statAtk.textContent = unit.atk;
      statRange.textContent = unit.range;
      statClass.textContent = unit.class.charAt(0).toUpperCase() + unit.class.slice(1);
    } else {
      unitInfoEl.classList.remove('visible');
    }
  } else {
    unitInfoEl.classList.remove('visible');
  }

  // Action log
  actionLogEl.innerHTML = '';
  for (const entry of ui.actionLog) {
    const div = document.createElement('div');
    div.className = `entry ${entry.type}`;
    div.textContent = entry.message;
    actionLogEl.appendChild(div);
  }

  // Victory/Defeat screens
  if (ui.phase === 'victory') {
    victoryScreen.classList.add('visible');
    victoryMsg.textContent = `Mission "${ui.missionName}" completed in ${ui.turnCount} turns!`;
  } else if (ui.phase === 'defeat') {
    defeatScreen.classList.add('visible');
    defeatMsg.textContent = `Your forces have been defeated. Turn ${ui.turnCount}.`;
  }
}

function handleInput() {
  const actions = input.takeActions();

  // Keyboard
  if (input.wasPressed(ACTION.END_TURN)) {
    if (world.phase === 'playing' && world.isPlayerTurn()) {
      world.endPlayerTurn();
    }
  }

  if (input.wasPressed(ACTION.RESTART)) {
    location.reload();
  }

  // Mouse
  if (input.wasMouseClicked()) {
    const mx = input.getMouseX();
    const my = input.getMouseY();
    const tx = Math.floor(mx / TILE_SIZE);
    const ty = Math.floor(my / TILE_SIZE);

    if (tx >= 0 && tx < 16 && ty >= 0 && ty < 10) {
      if (world.phase === 'playing' && world.isPlayerTurn()) {
        const unit = world.getUnitAt(tx, ty);

        if (world.selectedUnit) {
          // Try to move
          if (world.tryMoveUnit(tx, ty)) {
            // Moved successfully
          }
          // Try to attack
          else if (unit && unit.team !== world.selectedUnit.team) {
            if (world.tryAttack(unit)) {
              // Attacked successfully
            }
          }
          // Deselect if clicking empty or same unit
          else if (!unit || unit === world.selectedUnit) {
            world.deselectUnit();
          }
          // Select different friendly unit
          else if (unit && unit.isPlayer()) {
            world.selectUnit(unit);
          }
        } else {
          // No unit selected, try to select
          if (unit && unit.isPlayer() && unit.canAct()) {
            world.selectUnit(unit);
          }
        }
      }
    }
  }

  // Hover
  const mx = input.getMouseX();
  const my = input.getMouseY();
  const tx = Math.floor(mx / TILE_SIZE);
  const ty = Math.floor(my / TILE_SIZE);
  if (tx >= 0 && tx < 16 && ty >= 0 && ty < 10) {
    world.updateHover(tx, ty);
  }
}

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;

  handleInput();
  updateSystems(dt, world);
  draw(world);
  updateUI();

  animationId = requestAnimationFrame(frame);
}

function init() {
  announce(`Mission: ${world.mission.name}. ${world.mission.brief}`);
  canvas.focus();
  requestAnimationFrame(frame);
}

init();