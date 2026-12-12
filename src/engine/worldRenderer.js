// 60fps HTML5 Canvas 2D Top-Down Painterly RPG World Renderer
// Renders walkable tiles, historical architecture, swaying trees, water ripples, atmospheric weather & interactive markers.

import { CHARACTERS } from '../art/portraits.js';

export const TILE_SIZE = 48;

export class WorldRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.lastWeatherKey = '';
    this.cameraX = 0;
    this.cameraY = 0;
    this.viewScale = 1;
    this.shakeTime = 0;
    this.flashAlpha = 0;
    this.flashColor = '#ffffff';
    this._pendingLabels = [];
  }

  triggerFlash(color = '#ffffff', alpha = 0.55) {
    this.flashColor = color;
    this.flashAlpha = alpha;
  }

  triggerShake(duration = 0.28) {
    this.shakeTime = duration;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));
    if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
      this.canvas.width = Math.floor(w * dpr);
      this.canvas.height = Math.floor(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  _syncParticles(weatherKey, worldW, worldH) {
    if (this.lastWeatherKey === weatherKey && this.particles.length > 0) return;
    this.lastWeatherKey = weatherKey;
    this.particles = [];
    const count = weatherKey === 'rain' ? 95 : weatherKey === 'ash' ? 65 : 42;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * worldW,
        y: Math.random() * worldH,
        vx: weatherKey === 'rain' ? -55 : weatherKey === 'wind' ? 48 + Math.random() * 40 : (Math.random() - 0.5) * 16,
        vy: weatherKey === 'rain' ? 340 + Math.random() * 140 : weatherKey === 'ash' ? 16 + Math.random() * 20 : -8 - Math.random() * 14,
        size: weatherKey === 'rain' ? 12 + Math.random() * 8 : 2 + Math.random() * 3.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  render(dt, timeSec, region, stratum, state, nearestTarget) {
    const { w, h } = this.resize();
    const ctx = this.ctx;
    const grid = stratum.grid;
    const rows = grid.length;
    const cols = grid[0].length;
    const worldW = cols * TILE_SIZE;
    const worldH = rows * TILE_SIZE;

    // Adaptive widescreen zoom so 1280x720 fills cleanly with zero dead side voids
    const baseScale = w >= 960 ? Math.max(1, Math.min(1.24, w / worldW)) : 1;
    this.viewScale = baseScale;
    const viewW = w / baseScale;
    const viewH = h / baseScale;

    // HUD-safe vertical margins so top relics and bottom portals never hide behind HUD bars
    const hudTopPad = 76 / baseScale;
    const hudBottomPad = 58 / baseScale;

    const targetCamX = state.playerX - viewW / 2;
    const targetCamY = state.playerY - viewH / 2;
    const minCamX = worldW <= viewW ? -(viewW - worldW) / 2 : 0;
    const maxCamX = worldW <= viewW ? minCamX : worldW - viewW;
    const minCamY = -hudTopPad;
    const maxCamY = Math.max(minCamY, worldH - viewH + hudBottomPad);

    const clampedX = Math.max(minCamX, Math.min(maxCamX, targetCamX));
    const clampedY = Math.max(minCamY, Math.min(maxCamY, targetCamY));

    this.cameraX += (clampedX - this.cameraX) * Math.min(1, dt * 8);
    this.cameraY += (clampedY - this.cameraY) * Math.min(1, dt * 8);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const amp = this.shakeTime * 18;
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }

    // Painterly ink-mist outer surround (replaces flat void on ultrawide screens)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, stratum.palette.bg || '#141c2c');
    bgGrad.addColorStop(1, '#090e1a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    this._pendingLabels = [];
    ctx.save();
    ctx.scale(baseScale, baseScale);
    ctx.translate(-Math.round(this.cameraX + shakeX), -Math.round(this.cameraY + shakeY));

    // 1. Ground Tiles
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        this._drawTile(ctx, ch, c * TILE_SIZE, r * TILE_SIZE, c, r, timeSec, stratum.palette);
      }
    }

    // 2. Click-to-move destination ring
    if (state.walkTarget) {
      const pulse = 0.6 + 0.4 * Math.sin(timeSec * 6);
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.75 * pulse})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.walkTarget.x, state.walkTarget.y, 10 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Collect all Y-sorted entities (props, portals, stratum stele, relics, NPCs, player)
    const drawables = [];

    // Trees & structures from tile layer that overlap depth
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ch = grid[r][c];
        if (ch === 'T' || ch === 'P' || ch === 'B' || ch === 'G') {
          drawables.push({
            y: (r + 0.9) * TILE_SIZE,
            draw: () => this._drawTallTileProp(ctx, ch, c * TILE_SIZE, r * TILE_SIZE, c, r, timeSec, stratum.palette),
          });
        }
      }
    }

    // Portals
    for (const p of stratum.portals || []) {
      const px = (p.tx + 0.5) * TILE_SIZE;
      const py = (p.ty + 0.5) * TILE_SIZE;
      const isNear = nearestTarget && nearestTarget.kind === 'portal' && nearestTarget.data.id === p.id;
      drawables.push({
        y: py,
        draw: () => this._drawPortal(ctx, px, py, p, timeSec, isNear),
      });
    }

    // Stratum Time Stele (时隙碑)
    if (stratum.timeStele) {
      const sx = (stratum.timeStele.tx + 0.5) * TILE_SIZE;
      const sy = (stratum.timeStele.ty + 0.5) * TILE_SIZE;
      const isNear = nearestTarget && nearestTarget.kind === 'stele';
      drawables.push({
        y: sy,
        draw: () => this._drawTimeStele(ctx, sx, sy, stratum.timeStele.label, timeSec, isNear),
      });
    }

    // Kakera Loom Pedestal (Hub only)
    if (stratum.loomPedestal) {
      const lx = (stratum.loomPedestal.tx + 0.5) * TILE_SIZE;
      const ly = (stratum.loomPedestal.ty + 0.5) * TILE_SIZE;
      const isNear = nearestTarget && nearestTarget.kind === 'loom';
      drawables.push({
        y: ly,
        draw: () => this._drawLoomPedestal(ctx, lx, ly, timeSec, isNear, state.solvedPropositions.size),
      });
    }

    // Relics / Primary-source objects
    for (const rel of stratum.relics || []) {
      const rx = (rel.tx + 0.5) * TILE_SIZE;
      const ry = (rel.ty + 0.5) * TILE_SIZE;
      const collected = rel.shardId && state.collectedShards.has(rel.shardId);
      const isNear = nearestTarget && nearestTarget.kind === 'relic' && nearestTarget.data.id === rel.id;
      drawables.push({
        y: ry,
        draw: () => this._drawRelic(ctx, rx, ry, rel, timeSec, collected, isNear),
      });
    }

    // NPCs
    for (const npc of stratum.npcs || []) {
      const nx = (npc.tx + 0.5) * TILE_SIZE;
      const ny = (npc.ty + 0.5) * TILE_SIZE;
      const hasUncollected = npc.shardId && !state.collectedShards.has(npc.shardId);
      const isNear = nearestTarget && nearestTarget.kind === 'npc' && nearestTarget.data.id === npc.id;
      drawables.push({
        y: ny,
        draw: () => this._drawNpc(ctx, nx, ny, npc, timeSec, hasUncollected, isNear),
      });
    }

    // Player
    drawables.push({
      y: state.playerY,
      draw: () => this._drawPlayer(ctx, state.playerX, state.playerY, state.playerDir, state.playerWalkPhase, timeSec),
    });

    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.draw();

    // 4. Weather & ambient particles in world space
    this._syncParticles(stratum.weather || 'sunmotes', worldW, worldH);
    this._drawWeatherParticles(ctx, dt, timeSec, stratum.weather || 'sunmotes', worldW, worldH);

    // 4b. Topmost World Labels pass (never occluded by tree canopies or eaves)
    for (const lb of this._pendingLabels) {
      this._renderWorldLabelNow(ctx, lb.x, lb.y, lb.text, lb.color, lb.highlighted);
    }

    ctx.restore();

    // 5. Screen-space atmospheric tint, sunlight shafts & Higurashi-inspired vignette
    this._drawAtmosphereOverlay(ctx, w, h, timeSec, stratum);

    // 6. Flash transition
    if (this.flashAlpha > 0.005) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.6);
    }
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / this.viewScale + this.cameraX,
      y: (clientY - rect.top) / this.viewScale + this.cameraY,
    };
  }

  _drawTile(ctx, ch, x, y, c, r, t, pal) {
    const hash = ((c * 73856093) ^ (r * 19349663)) & 255;
    // Base ground
    ctx.fillStyle = pal.ground;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);

    // Subtle painterly texture variation
    if (hash % 3 === 0) {
      ctx.fillStyle = pal.groundAlt;
      ctx.globalAlpha = 0.35;
      ctx.fillRect(x + (hash % 14), y + ((hash * 3) % 14), 18, 12);
      ctx.globalAlpha = 1;
    }

    if (ch === '.' || ch === 'T' || ch === 'P' || ch === 'G') {
      // Grass blades or earth pebbles
      if (hash % 5 === 0) {
        ctx.fillStyle = pal.accentFlora || 'rgba(255,255,255,0.08)';
        ctx.fillRect(x + (hash % 32) + 6, y + ((hash * 7) % 30) + 8, 3, 6);
        ctx.fillRect(x + (hash % 32) + 11, y + ((hash * 7) % 30) + 10, 2, 5);
      }
    } else if (ch === ',') {
      // Road / courtyard stone path
      ctx.fillStyle = pal.road;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = 'rgba(25,22,20,0.16)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      if (hash % 2 === 0) {
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(x + 6, y + 6, 16, 12);
      }
    } else if (ch === '~') {
      // Animated river / canal / oasis water
      ctx.fillStyle = pal.water;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      const wave = Math.sin(t * 2.2 + c * 0.9 + r * 0.5) * 4;
      ctx.strokeStyle = pal.waterHighlight || 'rgba(210,240,255,0.34)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + 6 + wave, y + 16);
      ctx.lineTo(x + 24 + wave, y + 16);
      ctx.moveTo(x + 20 - wave, y + 34);
      ctx.lineTo(x + 38 - wave, y + 34);
      ctx.stroke();
    } else if (ch === '=') {
      // Timber bridge over water
      ctx.fillStyle = pal.water;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = '#8b6848';
      ctx.fillRect(x, y + 4, TILE_SIZE, TILE_SIZE - 8);
      ctx.strokeStyle = '#4e3724';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < TILE_SIZE; i += 8) {
        ctx.beginPath();
        ctx.moveTo(x + i, y + 4);
        ctx.lineTo(x + i, y + TILE_SIZE - 4);
        ctx.stroke();
      }
      ctx.fillStyle = '#5e422b';
      ctx.fillRect(x, y + 3, TILE_SIZE, 4);
      ctx.fillRect(x, y + TILE_SIZE - 7, TILE_SIZE, 4);
    } else if (ch === '#') {
      // Rammed-earth wall / stone rampart / cliff
      ctx.fillStyle = pal.wallTop || '#665b50';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = pal.wallFace || '#453c35';
      ctx.fillRect(x, y + TILE_SIZE - 14, TILE_SIZE, 14);
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
      // Battlement highlight
      ctx.fillStyle = 'rgba(255,245,225,0.08)';
      ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, 5);
    } else if (ch === 'F') {
      // Wheat / mulberry farmland furrows
      ctx.fillStyle = pal.field || '#8c7d42';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      ctx.strokeStyle = 'rgba(55,46,20,0.34)';
      ctx.lineWidth = 2;
      for (let ly = 8; ly < TILE_SIZE; ly += 10) {
        ctx.beginPath();
        ctx.moveTo(x + 2, y + ly);
        ctx.lineTo(x + TILE_SIZE - 2, y + ly);
        ctx.stroke();
      }
    } else if (ch === 'B') {
      // Building footprint shadow
      ctx.fillStyle = pal.road;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
  }

  _drawTallTileProp(ctx, ch, x, y, c, r, t, pal) {
    const sway = Math.sin(t * 1.7 + c * 0.8 + r * 0.6) * 2.5;
    if (ch === 'T') {
      // Lush summer locust / willow / poplar tree
      ctx.fillStyle = 'rgba(12,16,24,0.28)';
      ctx.beginPath();
      ctx.ellipse(x + 24, y + 40, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#5c412c';
      ctx.fillRect(x + 20, y + 18, 8, 22);

      ctx.fillStyle = pal.treeDark || '#244734';
      ctx.beginPath();
      ctx.arc(x + 24 + sway * 0.6, y + 12, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pal.treeLight || '#3d6e4c';
      ctx.beginPath();
      ctx.arc(x + 19 + sway, y + 6, 15, 0, Math.PI * 2);
      ctx.arc(x + 31 + sway, y + 10, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (ch === 'B') {
      // Historical timber hall / courtyard eave roof
      ctx.fillStyle = 'rgba(10,12,20,0.32)';
      ctx.fillRect(x - 2, y + 10, TILE_SIZE + 6, TILE_SIZE - 6);
      // Wall base
      ctx.fillStyle = pal.buildingWall || '#cfc4b2';
      ctx.fillRect(x + 3, y + 16, TILE_SIZE - 6, TILE_SIZE - 16);
      // Curved clay roof
      ctx.fillStyle = pal.roof || '#39414f';
      ctx.beginPath();
      ctx.moveTo(x - 4, y + 20);
      ctx.lineTo(x + TILE_SIZE / 2, y - 6);
      ctx.lineTo(x + TILE_SIZE + 4, y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      // Timber pillars
      ctx.fillStyle = '#6e2f2b';
      ctx.fillRect(x + 7, y + 20, 4, 26);
      ctx.fillRect(x + TILE_SIZE - 11, y + 20, 4, 26);
    } else if (ch === 'P') {
      // Stone stele / carved pillar / cliff Buddha niche
      ctx.fillStyle = 'rgba(10,12,20,0.28)';
      ctx.beginPath();
      ctx.ellipse(x + 24, y + 40, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b8378';
      ctx.fillRect(x + 14, y + 4, 20, 34);
      ctx.fillStyle = '#a89f92';
      ctx.fillRect(x + 12, y + 2, 24, 6);
      ctx.fillStyle = '#5c554c';
      ctx.fillRect(x + 17, y + 12, 14, 2);
      ctx.fillRect(x + 17, y + 18, 12, 2);
      ctx.fillRect(x + 17, y + 24, 14, 2);
    } else if (ch === 'G') {
      // Frontier beacon brazier / flickering fire
      ctx.fillStyle = '#4f4640';
      ctx.fillRect(x + 14, y + 18, 20, 22);
      const flick = Math.sin(t * 11 + c) * 3;
      const grad = ctx.createRadialGradient(x + 24, y + 12, 2, x + 24, y + 12, 28);
      grad.addColorStop(0, 'rgba(255,215,110,0.85)');
      grad.addColorStop(0.5, 'rgba(249,115,22,0.38)');
      grad.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x + 24, y + 12, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.moveTo(x + 17, y + 19);
      ctx.quadraticCurveTo(x + 24 + flick * 0.5, y - 2 + flick, x + 31, y + 19);
      ctx.fill();
    }
  }

  _drawPortal(ctx, x, y, portal, t, isNear) {
    const pulse = 0.65 + 0.35 * Math.sin(t * 3 + x);
    // Stone lantern or gate pedestal
    const grad = ctx.createRadialGradient(x, y - 6, 3, x, y - 6, isNear ? 38 : 28);
    grad.addColorStop(0, portal.color || 'rgba(125,211,252,0.85)');
    grad.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 6, isNear ? 38 : 28, 0, Math.PI * 2);
    ctx.fill();

    // Stone lantern body
    ctx.fillStyle = '#6c6a66';
    ctx.fillRect(x - 7, y - 4, 14, 18);
    ctx.fillStyle = '#8b8882';
    ctx.beginPath();
    ctx.moveTo(x - 14, y - 10);
    ctx.lineTo(x, y - 22);
    ctx.lineTo(x + 14, y - 10);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = `rgba(255, 240, 195, ${0.7 + 0.3 * pulse})`;
    ctx.fillRect(x - 5, y - 10, 10, 8);

    this._drawWorldLabel(ctx, x, y - 30, portal.label, isNear ? '#fde68a' : '#e2e8f0', isNear);
  }

  _drawTimeStele(ctx, x, y, label, t, isNear) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.4);
    const grad = ctx.createRadialGradient(x, y - 10, 4, x, y - 10, 36);
    grad.addColorStop(0, `rgba(192,132,252,${0.62 * pulse + 0.2})`);
    grad.addColorStop(1, 'rgba(192,132,252,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y - 10, 36, 0, Math.PI * 2);
    ctx.fill();

    // Crystalline-inlaid stone monolith
    ctx.fillStyle = '#3f4254';
    ctx.fillRect(x - 11, y - 26, 22, 38);
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x - 11, y - 26, 22, 38);
    ctx.fillStyle = `rgba(216,180,254,${0.65 + 0.35 * pulse})`;
    ctx.beginPath();
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x + 5, y - 8);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x - 5, y - 8);
    ctx.closePath();
    ctx.fill();

    this._drawWorldLabel(ctx, x, y - 36, label || '时隙碑 [T]', isNear ? '#f5d0fe' : '#e9d5ff', isNear);
  }

  _drawLoomPedestal(ctx, x, y, t, isNear, solvedCount) {
    // Reflective water basin with floating Kakera shards
    ctx.fillStyle = '#4c5261';
    ctx.beginPath();
    ctx.arc(x, y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b3552';
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting shard lights
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + (i * Math.PI * 2) / 6;
      const ox = x + Math.cos(a) * 14;
      const oy = y + Math.sin(a) * 10 - 6;
      ctx.fillStyle = i < solvedCount ? '#fde047' : '#7dd3fc';
      ctx.beginPath();
      ctx.arc(ox, oy, i < solvedCount ? 3.5 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    this._drawWorldLabel(ctx, x, y - 34, `因果残片盘 [K] (${solvedCount}/6)`, isNear ? '#fde047' : '#bae6fd', isNear);
  }

  _drawRelic(ctx, x, y, relic, t, collected, isNear) {
    const bob = Math.sin(t * 3 + x) * 2.5;
    if (!collected) {
      const grad = ctx.createRadialGradient(x, y - 6, 2, x, y - 6, 24);
      grad.addColorStop(0, 'rgba(251,191,36,0.75)');
      grad.addColorStop(1, 'rgba(251,191,36,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y - 6, 24, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden slip table / stone relic plinth
    ctx.fillStyle = '#5c4b3c';
    ctx.fillRect(x - 10, y - 2, 20, 14);
    ctx.fillStyle = collected ? '#94a3b8' : '#fef08a';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 + bob);
    ctx.lineTo(x + 7, y - 7 + bob);
    ctx.lineTo(x, y + 2 + bob);
    ctx.lineTo(x - 7, y - 7 + bob);
    ctx.closePath();
    ctx.fill();

    if (isNear || !collected) {
      this._drawWorldLabel(ctx, x, y - 26, relic.label, collected ? '#cbd5e1' : '#fef08a', isNear);
    }
  }

  _drawNpc(ctx, x, y, npc, t, hasUncollected, isNear) {
    const c = CHARACTERS[npc.charId] || CHARACTERS.shushi;
    const breath = Math.sin(t * 2.4 + x) * 1.2;

    // Ground shadow
    ctx.fillStyle = 'rgba(10,12,20,0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Robe body
    ctx.fillStyle = c.robeMain;
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10 + breath, 20, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#151822';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Accent lapel
    ctx.fillStyle = c.robeAccent;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 9 + breath);
    ctx.lineTo(x, y + 2 + breath);
    ctx.lineTo(x + 5, y - 9 + breath);
    ctx.fill();

    // Head
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(x, y - 18 + breath, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b1d26';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Hair cap
    if (c.hairStyle !== 'monk_shaved') {
      ctx.fillStyle = c.hair;
      ctx.beginPath();
      ctx.arc(x, y - 20 + breath, 10, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Floating shard/chat indicator
    if (hasUncollected) {
      const floatY = Math.sin(t * 4.5) * 3;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(x, y - 37 + floatY, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e1b4b';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', x, y - 33.5 + floatY);
    }

    this._drawWorldLabel(ctx, x, y - 48, c.name, isNear ? '#fef08a' : '#f1f5f9', isNear);
  }

  _drawPlayer(ctx, x, y, dir, walkPhase, t) {
    const bob = Math.abs(Math.sin(walkPhase)) * 2.8;

    // Shadow
    ctx.fillStyle = 'rgba(10,12,20,0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle selection ring under player
    ctx.strokeStyle = 'rgba(125,211,252,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 13, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Traveler cloak (deep indigo & parchment sash)
    ctx.fillStyle = '#1f365c';
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10 - bob, 20, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#0e172a';
    ctx.lineWidth = 1.7;
    ctx.stroke();

    // Scarf / sash
    ctx.fillStyle = '#e2d4b7';
    ctx.fillRect(x - 6, y - 8 - bob, 12, 4);

    // Head
    ctx.fillStyle = '#fae2cf';
    ctx.beginPath();
    ctx.arc(x, y - 19 - bob, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#151926';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Hair
    ctx.fillStyle = '#1b2030';
    ctx.beginPath();
    ctx.arc(x, y - 21 - bob, 10.2, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();

    // Directional eyes when not facing up
    if (dir !== 'up') {
      const ex = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x - 4 + ex, y - 19 - bob, 2, 3);
      ctx.fillRect(x + 2 + ex, y - 19 - bob, 2, 3);
    }
  }

  _drawWorldLabel(ctx, x, y, text, color, highlighted) {
    this._pendingLabels.push({ x, y, text, color, highlighted });
  }

  _renderWorldLabelNow(ctx, x, y, text, color, highlighted) {
    ctx.font = highlighted ? '600 11.5px "Noto Serif SC", "Microsoft YaHei", serif' : '500 10.5px "Noto Serif SC", "Microsoft YaHei", serif';
    const w = ctx.measureText(text).width + 13;
    ctx.fillStyle = highlighted ? 'rgba(18, 28, 56, 0.94)' : 'rgba(11, 17, 34, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - 9.5, w, 18, 5);
    ctx.fill();
    if (highlighted) {
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y + 3.2);
  }

  _drawWeatherParticles(ctx, dt, t, weather, worldW, worldH) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 0) p.x += worldW;
      if (p.x > worldW) p.x -= worldW;
      if (p.y < 0) p.y += worldH;
      if (p.y > worldH) p.y -= worldH;

      if (weather === 'rain') {
        ctx.strokeStyle = 'rgba(186, 220, 255, 0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 4, p.y + p.size);
        ctx.stroke();
      } else if (weather === 'ash') {
        ctx.fillStyle = `rgba(253, 186, 116, ${0.42 + 0.3 * Math.sin(t * 3 + p.phase)})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(t + p.phase) * 4, p.y, p.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      } else if (weather === 'wind') {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + p.size * 3.5, p.y + 1);
        ctx.stroke();
      } else {
        // Warm summer sunlight motes / firefly dust
        const alpha = 0.25 + 0.35 * Math.sin(t * 2 + p.phase);
        ctx.fillStyle = `rgba(254, 240, 168, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(t * 0.8 + p.phase) * 6, p.y, p.size * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawAtmosphereOverlay(ctx, w, h, t, stratum) {
    // Diagonal summer sunlight shafts for bright/dusk eras
    if (stratum.mood === 'summer' || stratum.mood === 'dusk' || stratum.mood === 'dawn') {
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, w * 0.75, h);
      if (stratum.mood === 'dusk') {
        grad.addColorStop(0, 'rgba(234, 88, 12, 0.16)');
        grad.addColorStop(0.6, 'rgba(180, 50, 40, 0.08)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.26)');
      } else if (stratum.mood === 'dawn') {
        grad.addColorStop(0, 'rgba(125, 211, 252, 0.12)');
        grad.addColorStop(1, 'rgba(30, 41, 59, 0.18)');
      } else {
        grad.addColorStop(0, 'rgba(254, 243, 199, 0.14)');
        grad.addColorStop(0.55, 'rgba(253, 224, 71, 0.03)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.16)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (stratum.mood === 'dread') {
      // Subtle crimson-indigo tension tint
      ctx.fillStyle = `rgba(76, 17, 29, ${0.14 + 0.04 * Math.sin(t * 2)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (stratum.mood === 'rain') {
      ctx.fillStyle = 'rgba(22, 37, 59, 0.22)';
      ctx.fillRect(0, 0, w, h);
    }

    // Soft painterly vignette
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(6,10,22,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
