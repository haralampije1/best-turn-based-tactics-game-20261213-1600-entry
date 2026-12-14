// Renderer for the tactics game

import { TILE_SIZE, GRID_W, GRID_H, CANVAS_W, CANVAS_H, TERRAIN, TERRAIN_PROPS, Z_INDEX, UNIT_CLASS } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;

  // Offscreen canvas for static terrain
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = CANVAS_W;
  terrainCanvas.height = CANVAS_H;
  const tctx = terrainCanvas.getContext('2d');

  let terrainDirty = true;
  let grid = null;

  function drawTerrain(gridRef) {
    grid = gridRef;
    if (!terrainDirty) return;
    terrainDirty = false;

    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const type = grid.get(x, y);
        const props = TERRAIN_PROPS[type];
        const px = x * TILE_SIZE;
        const py = y * TILE_SIZE;

        // Base tile
        tctx.fillStyle = props.color;
        tctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

        // Grid lines
        tctx.strokeStyle = '#0d1117';
        tctx.lineWidth = 0.5;
        tctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);

        // Terrain details
        if (type === TERRAIN.FOREST) {
          drawTree(tctx, px, py);
        } else if (type === TERRAIN.MOUNTAIN) {
          drawMountain(tctx, px, py);
        } else if (type === TERRAIN.WATER) {
          drawWater(tctx, px, py);
        } else if (type === TERRAIN.WALL) {
          drawWall(tctx, px, py);
        }
      }
    }
  }

  function drawTree(ctx, px, py) {
    ctx.fillStyle = '#2d5a2d';
    // Trunk
    ctx.fillRect(px + TILE_SIZE/2 - 2, py + TILE_SIZE - 8, 4, 8);
    // Foliage
    ctx.beginPath();
    ctx.moveTo(px + TILE_SIZE/2, py + 4);
    ctx.lineTo(px + TILE_SIZE - 4, py + TILE_SIZE - 10);
    ctx.lineTo(px + 4, py + TILE_SIZE - 10);
    ctx.closePath();
    ctx.fill();
  }

  function drawMountain(ctx, px, py) {
    ctx.fillStyle = '#3a3a3a';
    ctx.beginPath();
    ctx.moveTo(px + TILE_SIZE/2, py + 2);
    ctx.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE - 2);
    ctx.lineTo(px + 2, py + TILE_SIZE - 2);
    ctx.closePath();
    ctx.fill();
    // Highlight
    ctx.fillStyle = '#4a4a4a';
    ctx.beginPath();
    ctx.moveTo(px + TILE_SIZE/2, py + 4);
    ctx.lineTo(px + TILE_SIZE/2 + 6, py + TILE_SIZE - 6);
    ctx.lineTo(px + TILE_SIZE/2, py + TILE_SIZE - 6);
    ctx.closePath();
    ctx.fill();
  }

  function drawWater(ctx, px, py) {
    ctx.fillStyle = '#1a3a5a';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    ctx.strokeStyle = '#2a5a7a';
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const oy = py + 6 + i * 10;
      ctx.beginPath();
      ctx.moveTo(px, oy);
      ctx.bezierCurveTo(px + 10, oy - 3, px + 30, oy - 3, px + 40, oy);
      ctx.stroke();
    }
  }

  function drawWall(ctx, px, py) {
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
    // Brick pattern
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 1;
    for (let y = 0; y < TILE_SIZE; y += 8) {
      const offset = (y / 8) % 2 === 0 ? 0 : 10;
      for (let x = offset; x < TILE_SIZE; x += 20) {
        ctx.strokeRect(px + x, py + y, 18, 6);
      }
    }
  }

  // Particle system for effects
  const particles = [];

  function addParticle(x, y, color, type = 'hit') {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4 - 2,
      life: 1,
      decay: 0.02 + Math.random() * 0.03,
      color,
      size: 3 + Math.random() * 4,
      type,
    });
  }

  function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.vy += 0.1 * dt * 60; // gravity
      p.life -= p.decay;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawParticles() {
    for (const p of particles) {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Floating damage numbers
  const floatingText = [];

  function addFloatingText(x, y, text, color) {
    floatingText.push({
      x, y,
      text,
      color,
      life: 1,
      vy: -0.5,
    });
  }

  function updateFloatingText(dt) {
    for (let i = floatingText.length - 1; i >= 0; i--) {
      const f = floatingText[i];
      f.y += f.vy * dt * 60;
      f.life -= 0.01 * dt * 60;
      if (f.life <= 0) floatingText.splice(i, 1);
    }
  }

  function drawFloatingText() {
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const f of floatingText) {
      ctx.globalAlpha = f.life;
      ctx.fillStyle = f.color;
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.globalAlpha = 1;
    }
  }

  function draw(world) {
    // Clear
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw terrain
    drawTerrain(world.grid);
    ctx.drawImage(terrainCanvas, 0, 0);

    // Draw move range
    if (world.showMoveRange) {
      drawMoveRange(world);
    }

    // Draw attack range
    if (world.showAttackRange) {
      drawAttackRange(world);
    }

    // Draw move path
    if (world.movePath && world.movePath.length > 1) {
      drawPath(world.movePath);
    }

    // Draw units
    drawUnits(world);

    // Draw selection highlight
    if (world.selectedUnit) {
      drawSelection(world.selectedUnit);
    }

    // Draw hover highlight
    if (world.hoveredTile) {
      drawHover(world.hoveredTile);
    }

    // Draw particles
    drawParticles();

    // Draw floating text
    drawFloatingText();
  }

  function drawMoveRange(world) {
    const reachable = world.getReachableTiles();
    for (const [key, cost] of reachable) {
      if (cost === 0) continue;
      const x = +key.split(',')[0];
      const y = +key.split(',')[1];
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      ctx.fillStyle = 'rgba(56, 139, 253, 0.25)';
      ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeStyle = '#388bfd';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
  }

  function drawAttackRange(world) {
    const tiles = world.getAttackRangeTiles();
    for (const { x, y } of tiles) {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      ctx.fillStyle = 'rgba(248, 81, 73, 0.2)';
      ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.strokeStyle = '#f85149';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      ctx.setLineDash([]);
    }
  }

  function drawPath(path) {
    ctx.strokeStyle = '#58a6ff';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(path[0].x * TILE_SIZE + TILE_SIZE/2, path[0].y * TILE_SIZE + TILE_SIZE/2);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x * TILE_SIZE + TILE_SIZE/2, path[i].y * TILE_SIZE + TILE_SIZE/2);
    }
    ctx.stroke();
    // Arrow at end
    const last = path[path.length - 1];
    const prev = path[path.length - 2];
    const dx = last.x - prev.x;
    const dy = last.y - prev.y;
    const cx = last.x * TILE_SIZE + TILE_SIZE/2;
    const cy = last.y * TILE_SIZE + TILE_SIZE/2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-8, 5);
    ctx.stroke();
    ctx.restore();
  }

  function drawUnits(world) {
    // Sort by Y for proper overlap
    const units = Array.from(world.units.values()).sort((a, b) => a.y - b.y);
    for (const unit of units) {
      if (!unit.isAlive()) continue;
      drawUnit(unit, world);
    }
  }

  function drawUnit(unit, world) {
    const px = unit.x * TILE_SIZE + TILE_SIZE/2;
    const py = unit.y * TILE_SIZE + TILE_SIZE/2;
    const isCurrent = world.getCurrentUnit()?.id === unit.id;
    const isSelected = world.selectedUnit?.id === unit.id;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(px, py + TILE_SIZE/2 - 4, TILE_SIZE/2 - 4, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Health bar background
    const barW = TILE_SIZE - 4;
    const barH = 4;
    const barX = px - barW/2;
    const barY = py - TILE_SIZE/2 - 8;
    ctx.fillStyle = '#21262d';
    ctx.fillRect(barX, barY, barW, barH);
    // Health bar fill
    const hpRatio = unit.hp / unit.maxHp;
    ctx.fillStyle = hpRatio > 0.5 ? '#3fb950' : hpRatio > 0.25 ? '#d29922' : '#f85149';
    ctx.fillRect(barX, barY, barW * hpRatio, barH);

    // Turn indicator
    if (isCurrent) {
      ctx.strokeStyle = '#58a6ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, TILE_SIZE/2 + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Unit body
    const radius = TILE_SIZE/2 - 4;
    const gradient = ctx.createRadialGradient(px - 3, py - 3, 0, px, py, radius);
    gradient.addColorStop(0, lightenColor(unit.color, 0.3));
    gradient.addColorStop(1, unit.color);
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();

    // Unit border
    ctx.strokeStyle = isSelected ? '#fff' : '#0d1117';
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.stroke();

    // Team indicator
    if (unit.isEnemy()) {
      ctx.fillStyle = '#f85149';
      ctx.beginPath();
      ctx.arc(px + radius - 4, py - radius + 4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', px + radius - 4, py - radius + 4);
    }

    // Class icon
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unit.icon, px, py + 2);

    // Action status indicators
    if (unit.hasMoved) {
      drawStatusIcon(ctx, px - radius + 6, py - radius + 6, '👟');
    }
    if (unit.hasActed) {
      drawStatusIcon(ctx, px + radius - 14, py - radius + 6, '⚔');
    }
  }

  function drawStatusIcon(ctx, x, y, text) {
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.beginPath();
    ctx.arc(x + 6, y + 6, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 6, y + 6);
  }

  function drawSelection(unit) {
    const px = unit.x * TILE_SIZE + TILE_SIZE/2;
    const py = unit.y * TILE_SIZE + TILE_SIZE/2;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(px, py, TILE_SIZE/2 + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawHover(tile) {
    const px = tile.x * TILE_SIZE;
    const py = tile.y * TILE_SIZE;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
  }

  function lightenColor(color, amount) {
    const hex = color.replace('#', '');
    const r = Math.min(255, parseInt(hex.slice(0,2), 16) + amount * 255);
    const g = Math.min(255, parseInt(hex.slice(2,4), 16) + amount * 255);
    const b = Math.min(255, parseInt(hex.slice(4,6), 16) + amount * 255);
    return `rgb(${r|0},${g|0},${b|0})`;
  }

  return {
    draw(world) {
      draw(world);
    },
    updateSystems(dt, world) {
      updateParticles(dt);
      updateFloatingText(dt);
    },
    addHitEffect(x, y, color) {
      for (let i = 0; i < 8; i++) {
        addParticle(x, y, color);
      }
    },
    addDamageText(x, y, text, color) {
      addFloatingText(x, y, text, color);
    },
    markTerrainDirty() { terrainDirty = true; },
  };
}