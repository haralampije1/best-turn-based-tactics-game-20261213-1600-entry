// Math utilities for grid-based tactics

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function dist2(x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return dx * dx + dy * dy;
}

export function manhattan(x1, y1, x2, y2) {
  return Math.abs(x2 - x1) + Math.abs(y2 - y1);
}

export function inBounds(x, y, w, h) {
  return x >= 0 && x < w && y >= 0 && y < h;
}

export function posToKey(x, y) {
  return `${x},${y}`;
}

export function keyToPos(key) {
  const [x, y] = key.split(',').map(Number);
  return { x, y };
}

// A* pathfinding
export function findPath(grid, startX, startY, endX, endY, maxCost, passableFn) {
  const open = [];
  const cameFrom = new Map();
  const gScore = new Map();
  const fScore = new Map();

  const startKey = posToKey(startX, startY);
  const endKey = posToKey(endX, endY);

  gScore.set(startKey, 0);
  fScore.set(startKey, manhattan(startX, startY, endX, endY));
  open.push(startKey);

  while (open.length > 0) {
    // Find lowest fScore
    let bestIdx = 0;
    let bestScore = fScore.get(open[0]) || Infinity;
    for (let i = 1; i < open.length; i++) {
      const s = fScore.get(open[i]) || Infinity;
      if (s < bestScore) {
        bestScore = s;
        bestIdx = i;
      }
    }
    const current = open.splice(bestIdx, 1)[0];
    if (current === endKey) {
      // Reconstruct path
      const path = [];
      let curr = current;
      while (cameFrom.has(curr)) {
        path.push(keyToPos(curr));
        curr = cameFrom.get(curr);
      }
      path.push(keyToPos(curr));
      return path.reverse();
    }

    const { x: cx, y: cy } = keyToPos(current);
    const currentG = gScore.get(current) || 0;

    // Check neighbors
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inBounds(nx, ny, grid.w, grid.h)) continue;
      if (!passableFn(nx, ny)) continue;

      const neighborKey = posToKey(nx, ny);
      const moveCost = grid.getMoveCost(nx, ny);
      const tentativeG = currentG + moveCost;

      if (tentativeG > maxCost) continue;
      if (tentativeG >= (gScore.get(neighborKey) || Infinity)) continue;

      cameFrom.set(neighborKey, current);
      gScore.set(neighborKey, tentativeG);
      fScore.set(neighborKey, tentativeG + manhattan(nx, ny, endX, endY));
      if (!open.includes(neighborKey)) open.push(neighborKey);
    }
  }
  return null; // No path found
}

// Get all reachable tiles within move range
export function getReachableTiles(grid, startX, startY, movePoints, passableFn) {
  const reachable = new Map();
  const queue = [{ x: startX, y: startY, cost: 0 }];
  reachable.set(posToKey(startX, startY), 0);

  while (queue.length > 0) {
    const { x, y, cost } = queue.shift();
    if (cost >= movePoints) continue;

    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(nx, ny, grid.w, grid.h)) continue;
      if (!passableFn(nx, ny)) continue;

      const moveCost = grid.getMoveCost(nx, ny);
      const newCost = cost + moveCost;
      if (newCost > movePoints) continue;

      const key = posToKey(nx, ny);
      if (!reachable.has(key) || newCost < reachable.get(key)) {
        reachable.set(key, newCost);
        queue.push({ x: nx, y: ny, cost: newCost });
      }
    }
  }
  return reachable;
}

// Get all tiles in attack range
export function getAttackRange(grid, unitX, unitY, range, minRange = 1) {
  const tiles = [];
  for (let dx = -range; dx <= range; dx++) {
    for (let dy = -range; dy <= range; dy++) {
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist >= minRange && dist <= range) {
        const x = unitX + dx;
        const y = unitY + dy;
        if (inBounds(x, y, grid.w, grid.h)) {
          tiles.push({ x, y, dist });
        }
      }
    }
  }
  return tiles;
}

// Check line of sight (Bresenham)
export function hasLOS(grid, x1, y1, x2, y2) {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const sx = x1 < x2 ? 1 : -1;
  const sy = y1 < y2 ? 1 : -1;
  let err = dx - dy;

  let x = x1;
  let y = y1;

  while (true) {
    if (x === x2 && y === y2) return true;
    if (x !== x1 || y !== y1) {
      if (grid.blocksLOS(x, y)) return false;
    }
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}