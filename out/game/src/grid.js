// Grid system for terrain, movement, and line of sight

import { TERRAIN, TERRAIN_PROPS, GRID_W, GRID_H } from './config.js';

export class Grid {
  constructor(mission) {
    this.w = GRID_W;
    this.h = GRID_H;
    this.terrain = new Uint8Array(this.w * this.h);
    this.terrain.fill(TERRAIN.PLAIN);

    // Apply mission terrain
    for (const t of mission.terrain || []) {
      this.fillRect(t.x, t.y, t.w, t.h, t.type);
    }
  }

  idx(x, y) { return y * this.w + x; }

  get(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return TERRAIN.WALL;
    return this.terrain[this.idx(x, y)];
  }

  set(x, y, type) {
    if (x >= 0 && x < this.w && y >= 0 && y < this.h) {
      this.terrain[this.idx(x, y)] = type;
    }
  }

  fillRect(x, y, w, h, type) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.set(x + dx, y + dy, type);
      }
    }
  }

  getProps(x, y) {
    return TERRAIN_PROPS[this.get(x, y)] || TERRAIN_PROPS[TERRAIN.PLAIN];
  }

  getMoveCost(x, y) {
    return this.getProps(x, y).moveCost;
  }

  getDefBonus(x, y) {
    return this.getProps(x, y).defBonus;
  }

  isPassable(x, y, ignoreUnits = false, units = null) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return false;
    const props = this.getProps(x, y);
    if (props.impassable) return false;
    if (!ignoreUnits && units) {
      const key = `${x},${y}`;
      if (units.has(key)) return false;
    }
    return true;
  }

  blocksLOS(x, y) {
    const props = this.getProps(x, y);
    return props.blocksLOS === true;
  }

  // Get all tiles of a specific terrain type
  getTilesOfType(type) {
    const tiles = [];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y) === type) tiles.push({ x, y });
      }
    }
    return tiles;
  }

  serialize() {
    return {
      w: this.w,
      h: this.h,
      terrain: Array.from(this.terrain),
    };
  }

  static deserialize(data) {
    const grid = new Grid({ terrain: [] });
    grid.w = data.w;
    grid.h = data.h;
    grid.terrain = new Uint8Array(data.terrain);
    return grid;
  }
}