// Game configuration and constants

export const TILE_SIZE = 40;
export const GRID_W = 16;
export const GRID_H = 10;
export const CANVAS_W = GRID_W * TILE_SIZE;
export const CANVAS_H = GRID_H * TILE_SIZE;

export const TEAM = {
  PLAYER: 0,
  ENEMY: 1,
};

export const UNIT_CLASS = {
  VANGUARD: 'vanguard',   // High HP, melee, counter-attack
  ARCANIST: 'arcanist',   // Low HP, ranged, AoE
  SCOUT: 'scout',         // High move, low HP, flank bonus
  SENTINEL: 'sentinel',   // High HP, melee, taunt/protect
};

export const CLASS_STATS = {
  [UNIT_CLASS.VANGUARD]: { hp: 18, move: 3, atk: 6, range: 1, color: '#ff6b35', icon: '▲' },
  [UNIT_CLASS.ARCANIST]: { hp: 10, move: 2, atk: 5, range: 4, color: '#a371f7', icon: '◆' },
  [UNIT_CLASS.SCOUT]:    { hp: 12, move: 5, atk: 4, range: 2, color: '#3fb950', icon: '●' },
  [UNIT_CLASS.SENTINEL]: { hp: 22, move: 2, atk: 4, range: 1, color: '#58a6ff', icon: '■' },
};

export const TERRAIN = {
  PLAIN: 0,      // Normal movement
  FOREST: 1,     // +1 defense, movement cost 2
  MOUNTAIN: 2,   // Impassable for most, +2 defense
  WATER: 3,      // Impassable for non-flying
  WALL: 4,       // Impassable, blocks LOS
};

export const TERRAIN_PROPS = {
  [TERRAIN.PLAIN]:   { moveCost: 1, defBonus: 0, color: '#1c2128', name: 'Plains' },
  [TERRAIN.FOREST]:  { moveCost: 2, defBonus: 1, color: '#1a2e1a', name: 'Forest' },
  [TERRAIN.MOUNTAIN]:{ moveCost: 99, defBonus: 2, color: '#2d2d2d', name: 'Mountain', impassable: true },
  [TERRAIN.WATER]:   { moveCost: 99, defBonus: 0, color: '#1a2a3a', name: 'Water', impassable: true },
  [TERRAIN.WALL]:    { moveCost: 99, defBonus: 0, color: '#1a1a1a', name: 'Wall', impassable: true, blocksLOS: true },
};

export const MISSIONS = [
  {
    id: 0,
    name: 'First Contact',
    brief: 'Eliminate the enemy scouting party.',
    playerUnits: [
      { class: UNIT_CLASS.VANGUARD, x: 1, y: 4 },
      { class: UNIT_CLASS.ARCANIST, x: 1, y: 5 },
      { class: UNIT_CLASS.SCOUT, x: 2, y: 4 },
    ],
    enemyUnits: [
      { class: UNIT_CLASS.SCOUT, x: 13, y: 3 },
      { class: UNIT_CLASS.SCOUT, x: 14, y: 5 },
      { class: UNIT_CLASS.VANGUARD, x: 13, y: 4 },
    ],
    terrain: [],
  },
  {
    id: 1,
    name: 'Forest Ambush',
    brief: 'Navigate the woods and destroy the enemy command unit.',
    playerUnits: [
      { class: UNIT_CLASS.VANGUARD, x: 1, y: 3 },
      { class: UNIT_CLASS.ARCANIST, x: 1, y: 4 },
      { class: UNIT_CLASS.SCOUT, x: 2, y: 3 },
      { class: UNIT_CLASS.SENTINEL, x: 2, y: 4 },
    ],
    enemyUnits: [
      { class: UNIT_CLASS.VANGUARD, x: 13, y: 3 },
      { class: UNIT_CLASS.ARCANIST, x: 13, y: 5 },
      { class: UNIT_CLASS.SENTINEL, x: 14, y: 4 },
      { class: UNIT_CLASS.SCOUT, x: 12, y: 4 },
    ],
    terrain: [
      { x: 5, y: 2, w: 6, h: 6, type: TERRAIN.FOREST },
      { x: 8, y: 0, w: 1, h: 10, type: TERRAIN.WATER },
    ],
  },
  {
    id: 2,
    name: 'Mountain Pass',
    brief: 'Hold the choke point against overwhelming odds.',
    playerUnits: [
      { class: UNIT_CLASS.SENTINEL, x: 7, y: 2 },
      { class: UNIT_CLASS.VANGUARD, x: 6, y: 3 },
      { class: UNIT_CLASS.ARCANIST, x: 7, y: 4 },
      { class: UNIT_CLASS.SCOUT, x: 8, y: 3 },
    ],
    enemyUnits: [
      { class: UNIT_CLASS.VANGUARD, x: 12, y: 1 },
      { class: UNIT_CLASS.VANGUARD, x: 13, y: 2 },
      { class: UNIT_CLASS.VANGUARD, x: 12, y: 3 },
      { class: UNIT_CLASS.ARCANIST, x: 14, y: 1 },
      { class: UNIT_CLASS.ARCANIST, x: 14, y: 3 },
      { class: UNIT_CLASS.SCOUT, x: 13, y: 4 },
    ],
    terrain: [
      { x: 0, y: 0, w: 5, h: 10, type: TERRAIN.MOUNTAIN },
      { x: 11, y: 0, w: 5, h: 10, type: TERRAIN.MOUNTAIN },
      { x: 5, y: 0, w: 6, h: 4, type: TERRAIN.FOREST },
      { x: 5, y: 6, w: 6, h: 4, type: TERRAIN.FOREST },
    ],
  },
  {
    id: 3,
    name: 'Siege Breaker',
    brief: 'Assault the fortified position. Destroy the enemy commander.',
    playerUnits: [
      { class: UNIT_CLASS.VANGUARD, x: 1, y: 2 },
      { class: UNIT_CLASS.VANGUARD, x: 1, y: 4 },
      { class: UNIT_CLASS.ARCANIST, x: 2, y: 3 },
      { class: UNIT_CLASS.SCOUT, x: 1, y: 6 },
      { class: UNIT_CLASS.SENTINEL, x: 2, y: 5 },
    ],
    enemyUnits: [
      { class: UNIT_CLASS.SENTINEL, x: 13, y: 1 },
      { class: UNIT_CLASS.SENTINEL, x: 13, y: 3 },
      { class: UNIT_CLASS.ARCANIST, x: 14, y: 2 },
      { class: UNIT_CLASS.ARCANIST, x: 14, y: 4 },
      { class: UNIT_CLASS.VANGUARD, x: 12, y: 2 },
      { class: UNIT_CLASS.VANGUARD, x: 12, y: 4 },
      { class: UNIT_CLASS.SCOUT, x: 11, y: 3 },
    ],
    terrain: [
      { x: 6, y: 0, w: 4, h: 10, type: TERRAIN.WALL },
      { x: 6, y: 2, w: 1, h: 1, type: TERRAIN.PLAIN }, // Gate
      { x: 6, y: 7, w: 1, h: 1, type: TERRAIN.PLAIN }, // Gate
      { x: 8, y: 1, w: 4, h: 3, type: TERRAIN.FOREST },
      { x: 8, y: 6, w: 4, h: 3, type: TERRAIN.FOREST },
    ],
  },
];

export const Z_INDEX = {
  TERRAIN: 0,
  UNIT: 10,
  RANGE: 5,
  PATH: 6,
  EFFECT: 20,
  UI: 30,
};