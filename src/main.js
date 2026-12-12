// 蝉声三百载 · 碎片录 — Main Game Orchestrator & Game-Anything v1 API (window.__GA__)

import { REGIONS, REGION_IDS, SOLID_TILES } from './data/regions.js';
import { SHARDS, SHARD_LIST } from './data/shards.js';
import { ENCOUNTERS } from './data/encounters.js';
import { PROPOSITIONS, EPILOGUE_NVL } from './data/propositions.js';
import { SoundscapeEngine } from './engine/audio.js';
import { WorldRenderer, TILE_SIZE } from './engine/worldRenderer.js';
import { evaluateHistoricalPolicy, SIM_SCENARIOS } from './engine/historySim.js';
import {
  loadSavedState,
  persistState,
  clearSavedState,
  recordSessionSummary,
  getRecentSessions,
} from './engine/saveStore.js';
import { DialogueUI } from './ui/dialogueUI.js';
import { AtlasUI } from './ui/atlasUI.js';
import { LoomUI } from './ui/loomUI.js';

const PLAYER_SPEED = 178; // px/sec
const INTERACT_RANGE = 66;

class ChronicleGame {
  constructor() {
    this.audio = new SoundscapeEngine();
    this.canvas = document.getElementById('worldCanvas');
    this.renderer = new WorldRenderer(this.canvas);

    this.els = {
      titleScreen: document.getElementById('titleScreen'),
      gameStage: document.getElementById('gameStage'),
      btnContinue: document.getElementById('btnContinue'),
      btnStartNew: document.getElementById('btnStartNew'),
      btnTitleMute: document.getElementById('btnTitleMute'),
      recentSessionsBox: document.getElementById('recentSessionsBox'),
      hudRegionName: document.getElementById('hudRegionName'),
      hudEraYears: document.getElementById('hudEraYears'),
      hudStratumName: document.getElementById('hudStratumName'),
      hudShardCount: document.getElementById('hudShardCount'),
      hudPropCount: document.getElementById('hudPropCount'),
      btnHudShards: document.getElementById('btnHudShards'),
      btnHudProps: document.getElementById('btnHudProps'),
      btnSwitchStratum: document.getElementById('btnSwitchStratum'),
      btnOpenAtlas: document.getElementById('btnOpenAtlas'),
      btnOpenLoom: document.getElementById('btnOpenLoom'),
      btnToggleMute: document.getElementById('btnToggleMute'),
      btnPause: document.getElementById('btnPause'),
      ambientQuoteText: document.getElementById('ambientQuoteText'),
      interactPrompt: document.getElementById('interactPrompt'),
      interactPromptText: document.getElementById('interactPromptText'),
      toastStack: document.getElementById('toastStack'),
      pauseOverlay: document.getElementById('pauseOverlay'),
      pauseSummary: document.getElementById('pauseSummary'),
      btnResume: document.getElementById('btnResume'),
      btnPauseAtlas: document.getElementById('btnPauseAtlas'),
      btnPauseLoom: document.getElementById('btnPauseLoom'),
      btnRestart: document.getElementById('btnRestart'),
    };

    this.keys = new Set();
    this.touchDir = null;
    this.running = false;
    this.paused = true; // Game-Anything rule: nothing moves until Start
    this.lastFrameTs = 0;
    this.elapsedSec = 0;
    this.nearestTarget = null;

    this.state = this._createFreshState();

    this.dialogueUI = new DialogueUI(document.getElementById('dialogueOverlay'), this.audio, {
      onDramaticBeat: () => {
        this.renderer.triggerShake(0.25);
        this.renderer.triggerFlash('#7f1d1d', 0.24);
      },
      onComplete: (enc) => this._onEncounterFinished(enc),
    });

    this.atlasUI = new AtlasUI(document.getElementById('atlasOverlay'), this.audio, (rid, stratumIdx) => {
      this.travelTo(rid, stratumIdx);
    });

    this.loomUI = new LoomUI(document.getElementById('loomOverlay'), this.audio, {
      onSolveProposition: (propId) => this.solveProposition(propId),
      onRunSimulation: (scId, polId, result) => {
        this.state.simHistory[scId] = { policyId: polId, score: result.resilienceScore, at: Date.now() };
        persistState(this.state);
      },
    });

    this._bindEvents();
    this._hydrateTitleScreen();
    this._exposeGameAnythingApi();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  _createFreshState() {
    const startStratum = REGIONS.hub.strata[0];
    return {
      regionId: 'hub',
      stratumIndex: 0,
      playerX: (startStratum.spawn.tx + 0.5) * TILE_SIZE,
      playerY: (startStratum.spawn.ty + 0.5) * TILE_SIZE,
      playerDir: 'down',
      playerWalkPhase: 0,
      walkTarget: null,
      collectedShards: new Set(),
      talkedNpcs: new Set(),
      inspectedRelics: new Set(),
      visitedRegions: new Set(['hub']),
      solvedPropositions: new Set(),
      simHistory: {},
      epilogueViewed: false,
      stepsTaken: 0,
    };
  }

  _hydrateTitleScreen() {
    const saved = loadSavedState();
    if (saved) {
      this.els.btnContinue.classList.remove('hidden');
      const shards = Array.isArray(saved.collectedShards) ? saved.collectedShards.length : 0;
      const props = Array.isArray(saved.solvedPropositions) ? saved.solvedPropositions.length : 0;
      this.els.btnContinue.textContent = `继续上次纪行（残片 ${shards}/19 · 洞察 ${props}/6）`;
    } else {
      this.els.btnContinue.classList.add('hidden');
    }

    const sessions = getRecentSessions();
    if (sessions.length > 0) {
      this.els.recentSessionsBox.classList.remove('hidden');
      this.els.recentSessionsBox.innerHTML =
        `<div style="margin-bottom:4px;color:#94a3b8;font-weight:600">最近纪行记录（最多 5 次）</div>` +
        sessions
          .map(
            (s) =>
              `<div class="rs-row"><span>${s.date}</span><span>残片 ${s.shards}/19 · 整体洞察 ${s.props}/6 · 涉足 ${s.regions}/6 域</span></div>`
          )
          .join('');
    }
  }

  startGame(loadSaved = false) {
    if (loadSaved) {
      const saved = loadSavedState();
      if (saved && REGIONS[saved.regionId]) {
        const reg = REGIONS[saved.regionId];
        const sIdx = Math.min(saved.stratumIndex || 0, reg.strata.length - 1);
        this.state = {
          ...this._createFreshState(),
          regionId: saved.regionId,
          stratumIndex: sIdx,
          playerX: typeof saved.playerX === 'number' ? saved.playerX : (reg.strata[sIdx].spawn.tx + 0.5) * TILE_SIZE,
          playerY: typeof saved.playerY === 'number' ? saved.playerY : (reg.strata[sIdx].spawn.ty + 0.5) * TILE_SIZE,
          collectedShards: new Set(saved.collectedShards || []),
          talkedNpcs: new Set(saved.talkedNpcs || []),
          inspectedRelics: new Set(saved.inspectedRelics || []),
          visitedRegions: new Set(saved.visitedRegions || ['hub']),
          solvedPropositions: new Set(saved.solvedPropositions || []),
          simHistory: saved.simHistory || {},
          epilogueViewed: !!saved.epilogueViewed,
          stepsTaken: saved.stepsTaken || 0,
        };
      }
    } else {
      this.state = this._createFreshState();
      persistState(this.state);
    }

    this.running = true;
    this.paused = false;
    this.els.titleScreen.classList.add('hidden');
    this.els.gameStage.classList.remove('hidden');
    this.els.pauseOverlay.classList.add('hidden');
    this.canvas.focus();

    this._syncHudAndAudio();
    this.renderer.triggerFlash('#0b1020', 0.75);
    this.audio.playChime('discover');
    this.showToast('踏入蝉庭 · 自由探索五域双时层，无须循单线顺序');
  }

  restartGame() {
    recordSessionSummary({
      date: new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
      shards: this.state.collectedShards.size,
      props: this.state.solvedPropositions.size,
      regions: this.state.visitedRegions.size,
    });
    clearSavedState();
    this.dialogueUI.close();
    this.atlasUI.close();
    this.loomUI.close();
    this.startGame(false);
    this.showToast('已重开全新纪行');
  }

  pauseGame() {
    if (!this.running) return;
    this.paused = true;
    this.keys.clear();
    this.state.walkTarget = null;
    this.els.pauseSummary.textContent = `已收录 ${this.state.collectedShards.size}/19 枚历史残片 · 已织合 ${this.state.solvedPropositions.size}/6 道整体洞察`;
    this.els.pauseOverlay.classList.remove('hidden');
    this.els.pauseOverlay.setAttribute('aria-hidden', 'false');
    this.audio.setMood('silent');
  }

  resumeGame() {
    if (!this.running) return;
    this.paused = false;
    this.els.pauseOverlay.classList.add('hidden');
    this.els.pauseOverlay.setAttribute('aria-hidden', 'true');
    const stratum = this.getCurrentStratum();
    this.audio.setMood(stratum.mood || 'summer');
    this.canvas.focus();
  }

  getCurrentRegion() {
    return REGIONS[this.state.regionId] || REGIONS.hub;
  }

  getCurrentStratum() {
    const reg = this.getCurrentRegion();
    return reg.strata[this.state.stratumIndex] || reg.strata[0];
  }

  isModalOpen() {
    return this.dialogueUI.active || this.atlasUI.openState || this.loomUI.openState || this.paused;
  }

  travelTo(regionId, stratumIndex = 0) {
    const reg = REGIONS[regionId];
    if (!reg) return false;
    const sIdx = Math.max(0, Math.min(reg.strata.length - 1, stratumIndex));
    const stratum = reg.strata[sIdx];

    this.state.regionId = regionId;
    this.state.stratumIndex = sIdx;
    this.state.playerX = (stratum.spawn.tx + 0.5) * TILE_SIZE;
    this.state.playerY = (stratum.spawn.ty + 0.5) * TILE_SIZE;
    this.state.walkTarget = null;
    this.state.visitedRegions.add(regionId);

    this.renderer.triggerFlash('#0c1428', 0.72);
    this._syncHudAndAudio();
    persistState(this.state);
    this.showToast(`抵达 ${reg.name} · ${stratum.name}`);
    return true;
  }

  switchStratum() {
    const reg = this.getCurrentRegion();
    if (reg.strata.length <= 1) {
      this.showToast('蝉庭中枢超然时外，请先前往五域切换历史时层');
      return false;
    }
    const nextIdx = (this.state.stratumIndex + 1) % reg.strata.length;
    const nextStratum = reg.strata[nextIdx];
    this.state.stratumIndex = nextIdx;
    this.state.walkTarget = null;

    // Ensure player is not standing on a solid tile in the alternate stratum
    const tx = Math.floor(this.state.playerX / TILE_SIZE);
    const ty = Math.floor(this.state.playerY / TILE_SIZE);
    if (!this._isTileWalkable(nextStratum.grid, tx, ty)) {
      this.state.playerX = (nextStratum.spawn.tx + 0.5) * TILE_SIZE;
      this.state.playerY = (nextStratum.spawn.ty + 0.5) * TILE_SIZE;
    }

    this.audio.playChime('shift');
    this.renderer.triggerFlash('#c084fc', 0.36);
    this._syncHudAndAudio();
    persistState(this.state);
    this.showToast(`时层流转 → ${nextStratum.name}`);
    return true;
  }

  solveProposition(propId) {
    const prop = PROPOSITIONS.find((p) => p.id === propId);
    if (!prop) return false;
    const ready = prop.requiredShards.every((sid) => this.state.collectedShards.has(sid));
    if (!ready) return false;

    const already = this.state.solvedPropositions.has(propId);
    this.state.solvedPropositions.add(propId);
    this._syncHudAndAudio();
    persistState(this.state);

    if (!already) {
      this.showToast(`✦ 织合整体洞察：${prop.title.split(' · ')[1]}`);
      if (this.state.solvedPropositions.size === PROPOSITIONS.length && !this.state.epilogueViewed) {
        this.state.epilogueViewed = true;
        persistState(this.state);
        recordSessionSummary({
          date: new Date().toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }),
          shards: this.state.collectedShards.size,
          props: this.state.solvedPropositions.size,
          regions: this.state.visitedRegions.size,
        });
        setTimeout(() => {
          this.loomUI.close();
          this.audio.setMood('dawn');
          this.dialogueUI.openNvlMonologue(EPILOGUE_NVL.title, EPILOGUE_NVL.lines, REGIONS.hub.bgImage);
        }, 650);
      }
    }
    return true;
  }

  _onEncounterFinished(enc) {
    if (enc && enc.shardId && SHARDS[enc.shardId]) {
      const isNew = !this.state.collectedShards.has(enc.shardId);
      this.state.collectedShards.add(enc.shardId);
      if (isNew) {
        this.audio.playChime('discover');
        const sh = SHARDS[enc.shardId];
        this.showToast(`◆ 收录残片【${sh.title}】(${this.state.collectedShards.size}/${SHARD_LIST.length})`);
        // Check if any proposition just became ready
        const readyNow = PROPOSITIONS.find(
          (p) =>
            !this.state.solvedPropositions.has(p.id) &&
            p.requiredShards.includes(enc.shardId) &&
            p.requiredShards.every((id) => this.state.collectedShards.has(id))
        );
        if (readyNow) {
          setTimeout(() => {
            this.showToast(`✦ 因果残片盘可织合新命题！按 K 查看`);
          }, 1100);
        }
      }
      this._syncHudAndAudio();
      persistState(this.state);
    }
  }

  _syncHudAndAudio() {
    const reg = this.getCurrentRegion();
    const stratum = this.getCurrentStratum();

    this.els.hudRegionName.textContent = reg.name;
    this.els.hudEraYears.textContent = stratum.years;
    this.els.hudStratumName.textContent = stratum.name;
    this.els.hudShardCount.textContent = String(this.state.collectedShards.size);
    this.els.hudPropCount.textContent = String(this.state.solvedPropositions.size);
    this.els.ambientQuoteText.textContent = stratum.ambientQuote || '';
    this.els.btnSwitchStratum.disabled = reg.strata.length <= 1;

    if (this.running && !this.paused) {
      this.audio.setMood(stratum.mood || 'summer');
    }
  }

  showToast(msg) {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = msg;
    this.els.toastStack.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.35s';
      setTimeout(() => el.remove(), 380);
    }, 3400);
  }

  _isTileWalkable(grid, tx, ty) {
    if (ty < 0 || ty >= grid.length || tx < 0 || tx >= grid[0].length) return false;
    return !SOLID_TILES.has(grid[ty][tx]);
  }

  _canStandAt(grid, px, py) {
    // Foot-centered compact hitbox for smooth doorway & 1-tile bridge traversal
    const rx = 8.5;
    const ry = 7.5;
    const fy = py + 4;
    const pts = [
      [px - rx, fy - ry],
      [px + rx, fy - ry],
      [px - rx, fy + ry],
      [px + rx, fy + ry],
    ];
    for (const [x, y] of pts) {
      if (!this._isTileWalkable(grid, Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE))) {
        return false;
      }
    }
    return true;
  }

  _findNearestInteractable() {
    const stratum = this.getCurrentStratum();
    const candidates = [];

    for (const npc of stratum.npcs || []) {
      candidates.push({
        kind: 'npc',
        x: (npc.tx + 0.5) * TILE_SIZE,
        y: (npc.ty + 0.5) * TILE_SIZE,
        label: `交谈：${ENCOUNTERS[npc.encounterId]?.title.split(' · ')[0] || '人物'}`,
        data: npc,
      });
    }
    for (const rel of stratum.relics || []) {
      candidates.push({
        kind: 'relic',
        x: (rel.tx + 0.5) * TILE_SIZE,
        y: (rel.ty + 0.5) * TILE_SIZE,
        label: `查勘：${rel.label}`,
        data: rel,
      });
    }
    if (stratum.timeStele) {
      candidates.push({
        kind: 'stele',
        x: (stratum.timeStele.tx + 0.5) * TILE_SIZE,
        y: (stratum.timeStele.ty + 0.5) * TILE_SIZE,
        label: stratum.timeStele.label || '触碰时隙碑（切换时层）',
        data: stratum.timeStele,
      });
    }
    if (stratum.loomPedestal) {
      candidates.push({
        kind: 'loom',
        x: (stratum.loomPedestal.tx + 0.5) * TILE_SIZE,
        y: (stratum.loomPedestal.ty + 0.5) * TILE_SIZE,
        label: '观照：因果残片盘 & 史镜沙盘',
        data: stratum.loomPedestal,
      });
    }
    for (const p of stratum.portals || []) {
      candidates.push({
        kind: 'portal',
        x: (p.tx + 0.5) * TILE_SIZE,
        y: (p.ty + 0.5) * TILE_SIZE,
        label: `前往：${p.label}`,
        data: p,
      });
    }

    let best = null;
    let bestDist = INTERACT_RANGE;
    for (const c of candidates) {
      const d = Math.hypot(c.x - this.state.playerX, c.y - this.state.playerY);
      if (d <= bestDist) {
        bestDist = d;
        best = c;
      }
    }
    return best;
  }

  interactWith(target) {
    if (!target) return false;
    const reg = this.getCurrentRegion();

    if (target.kind === 'npc') {
      const enc = ENCOUNTERS[target.data.encounterId];
      if (!enc) return false;
      this.state.talkedNpcs.add(target.data.id);
      this.audio.playUiTick();
      this.dialogueUI.open(enc, reg.bgImage);
      return true;
    }
    if (target.kind === 'relic') {
      const enc = ENCOUNTERS[target.data.encounterId];
      if (!enc) return false;
      this.state.inspectedRelics.add(target.data.id);
      this.audio.playUiTick();
      this.dialogueUI.open(enc, reg.bgImage);
      return true;
    }
    if (target.kind === 'stele') {
      return this.switchStratum();
    }
    if (target.kind === 'loom') {
      this.audio.playUiTick();
      this.loomUI.open(this.state, 'loom');
      return true;
    }
    if (target.kind === 'portal') {
      this.audio.playChime('shift');
      return this.travelTo(target.data.targetRegion, target.data.targetStratum || 0);
    }
    return false;
  }

  _update(dt) {
    if (!this.running || this.isModalOpen()) return;

    const stratum = this.getCurrentStratum();
    let dx = 0;
    let dy = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchDir === 'up') dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchDir === 'down') dy += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft') || this.touchDir === 'left') dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight') || this.touchDir === 'right') dx += 1;

    if (dx !== 0 || dy !== 0) {
      this.state.walkTarget = null;
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
    } else if (this.state.walkTarget) {
      const wx = this.state.walkTarget.x - this.state.playerX;
      const wy = this.state.walkTarget.y - this.state.playerY;
      const dist = Math.hypot(wx, wy);
      if (dist < 10) {
        const autoInteract = this.state.walkTarget.interactOnArrive;
        this.state.walkTarget = null;
        if (autoInteract) {
          const near = this._findNearestInteractable();
          if (near) this.interactWith(near);
        }
      } else {
        dx = wx / dist;
        dy = wy / dist;
      }
    }

    if (dx !== 0 || dy !== 0) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.state.playerDir = dx > 0 ? 'right' : 'left';
      } else {
        this.state.playerDir = dy > 0 ? 'down' : 'up';
      }

      const stepX = dx * PLAYER_SPEED * dt;
      const stepY = dy * PLAYER_SPEED * dt;
      let moved = false;

      if (stepX !== 0) {
        if (this._canStandAt(stratum.grid, this.state.playerX + stepX, this.state.playerY)) {
          this.state.playerX += stepX;
          moved = true;
        } else {
          // Gentle corner-slide onto 1-tile bridges & gateways
          const nudge = Math.min(12, Math.abs(stepX) * 1.4 + 2);
          if (this._canStandAt(stratum.grid, this.state.playerX + stepX, this.state.playerY - 11)) {
            this.state.playerY -= nudge;
            moved = true;
          } else if (this._canStandAt(stratum.grid, this.state.playerX + stepX, this.state.playerY + 11)) {
            this.state.playerY += nudge;
            moved = true;
          }
        }
      }
      if (stepY !== 0) {
        if (this._canStandAt(stratum.grid, this.state.playerX, this.state.playerY + stepY)) {
          this.state.playerY += stepY;
          moved = true;
        } else {
          const nudge = Math.min(12, Math.abs(stepY) * 1.4 + 2);
          if (this._canStandAt(stratum.grid, this.state.playerX - 11, this.state.playerY + stepY)) {
            this.state.playerX -= nudge;
            moved = true;
          } else if (this._canStandAt(stratum.grid, this.state.playerX + 11, this.state.playerY + stepY)) {
            this.state.playerX += nudge;
            moved = true;
          }
        }
      }

      if (moved) {
        this.state.playerWalkPhase += dt * 11;
        this.state.stepsTaken += 1;
        const tile = stratum.grid[Math.floor(this.state.playerY / TILE_SIZE)]?.[Math.floor(this.state.playerX / TILE_SIZE)];
        this.audio.playFootstep(tile === ',' ? 'stone' : tile === '=' ? 'wood' : 'earth');
      } else {
        this.state.walkTarget = null;
      }
    }

    this.nearestTarget = this._findNearestInteractable();
    if (this.nearestTarget) {
      this.els.interactPrompt.classList.remove('hidden');
      this.els.interactPromptText.textContent = this.nearestTarget.label;
    } else {
      this.els.interactPrompt.classList.add('hidden');
    }
  }

  _loop(ts) {
    const dt = this.lastFrameTs ? Math.min(0.05, (ts - this.lastFrameTs) / 1000) : 0.016;
    this.lastFrameTs = ts;

    if (this.running && !this.paused) {
      this.elapsedSec += dt;
      this._update(dt);
      this.renderer.render(
        dt,
        this.elapsedSec,
        this.getCurrentRegion(),
        this.getCurrentStratum(),
        this.state,
        this.nearestTarget
      );
    }
    requestAnimationFrame(this._loop);
  }

  _bindEvents() {
    this.els.btnStartNew.addEventListener('click', () => this.startGame(false));
    this.els.btnContinue.addEventListener('click', () => this.startGame(true));
    this.els.btnTitleMute.addEventListener('click', () => {
      const m = this.audio.toggleMute();
      this.els.btnTitleMute.textContent = m ? '声景：静音' : '声景：开启';
      this.els.btnToggleMute.textContent = m ? '🔇' : '🔊';
    });

    this.els.btnSwitchStratum.addEventListener('click', () => {
      if (!this.isModalOpen()) this.switchStratum();
    });
    this.els.btnOpenAtlas.addEventListener('click', () => {
      if (this.dialogueUI.active) return;
      this.loomUI.close();
      this.audio.playUiTick();
      this.atlasUI.toggle(this.state);
    });
    this.els.btnOpenLoom.addEventListener('click', () => {
      if (this.dialogueUI.active) return;
      this.atlasUI.close();
      this.audio.playUiTick();
      this.loomUI.toggle(this.state);
    });
    this.els.btnHudShards.addEventListener('click', () => {
      if (this.dialogueUI.active) return;
      this.atlasUI.close();
      this.loomUI.open(this.state, 'archive');
    });
    this.els.btnHudProps.addEventListener('click', () => {
      if (this.dialogueUI.active) return;
      this.atlasUI.close();
      this.loomUI.open(this.state, 'loom');
    });
    this.els.btnToggleMute.addEventListener('click', () => {
      const m = this.audio.toggleMute();
      this.els.btnToggleMute.textContent = m ? '🔇' : '🔊';
    });
    this.els.btnPause.addEventListener('click', () => this.pauseGame());
    this.els.btnResume.addEventListener('click', () => this.resumeGame());
    this.els.btnPauseAtlas.addEventListener('click', () => {
      this.resumeGame();
      this.atlasUI.open(this.state);
    });
    this.els.btnPauseLoom.addEventListener('click', () => {
      this.resumeGame();
      this.loomUI.open(this.state, 'loom');
    });
    this.els.btnRestart.addEventListener('click', () => this.restartGame());

    this.els.interactPrompt.addEventListener('click', () => {
      if (!this.isModalOpen() && this.nearestTarget) {
        this.interactWith(this.nearestTarget);
      }
    });

    // Click-to-walk / Click-to-interact on canvas
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.running || this.isModalOpen()) return;
      this.audio.ensureContext();
      const pt = this.renderer.screenToWorld(e.clientX, e.clientY);

      // Check if clicking close to an interactable
      const stratum = this.getCurrentStratum();
      const interactables = [
        ...(stratum.npcs || []).map((n) => ({ kind: 'npc', x: (n.tx + 0.5) * TILE_SIZE, y: (n.ty + 0.5) * TILE_SIZE, data: n })),
        ...(stratum.relics || []).map((r) => ({ kind: 'relic', x: (r.tx + 0.5) * TILE_SIZE, y: (r.ty + 0.5) * TILE_SIZE, data: r })),
        ...(stratum.portals || []).map((p) => ({ kind: 'portal', x: (p.tx + 0.5) * TILE_SIZE, y: (p.ty + 0.5) * TILE_SIZE, data: p })),
        ...(stratum.timeStele ? [{ kind: 'stele', x: (stratum.timeStele.tx + 0.5) * TILE_SIZE, y: (stratum.timeStele.ty + 0.5) * TILE_SIZE, data: stratum.timeStele }] : []),
        ...(stratum.loomPedestal ? [{ kind: 'loom', x: (stratum.loomPedestal.tx + 0.5) * TILE_SIZE, y: (stratum.loomPedestal.ty + 0.5) * TILE_SIZE, data: stratum.loomPedestal }] : []),
      ];

      const hit = interactables.find((it) => Math.hypot(it.x - pt.x, it.y - pt.y) < 34);
      if (hit) {
        if (Math.hypot(hit.x - this.state.playerX, hit.y - this.state.playerY) <= INTERACT_RANGE + 10) {
          this.interactWith(hit);
        } else {
          this.state.walkTarget = { x: hit.x, y: hit.y, interactOnArrive: true };
        }
      } else {
        this.state.walkTarget = { x: pt.x, y: pt.y, interactOnArrive: false };
      }
    });

    // Touch D-pad
    document.querySelectorAll('.tp-btn[data-dir]').forEach((btn) => {
      const dir = btn.getAttribute('data-dir');
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.touchDir = dir;
      });
      const clear = () => {
        if (this.touchDir === dir) this.touchDir = null;
      };
      btn.addEventListener('pointerup', clear);
      btn.addEventListener('pointerleave', clear);
      btn.addEventListener('pointercancel', clear);
    });
    document.getElementById('tpInteract')?.addEventListener('click', () => {
      if (!this.isModalOpen() && this.nearestTarget) this.interactWith(this.nearestTarget);
    });

    // Keyboard Controls
    window.addEventListener('keydown', (e) => {
      if (!this.running) return;

      // Respect focused buttons for Space/Enter (Game-Anything community accessibility rule!)
      const activeTag = document.activeElement?.tagName;
      const isFocusedButton = activeTag === 'BUTTON' && document.activeElement !== this.canvas;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (this.dialogueUI.active) {
          this.dialogueUI.close();
        } else if (this.atlasUI.openState) {
          this.atlasUI.close();
        } else if (this.loomUI.openState) {
          this.loomUI.close();
        } else if (this.paused) {
          this.resumeGame();
        } else {
          this.pauseGame();
        }
        return;
      }

      if (this.dialogueUI.active) {
        const focusedInsideDialogue =
          activeTag === 'BUTTON' && document.getElementById('dialogueOverlay')?.contains(document.activeElement);
        if ((e.code === 'Space' || e.code === 'Enter') && !focusedInsideDialogue) {
          e.preventDefault();
          this.dialogueUI.advance();
        }
        return;
      }

      if (e.code === 'KeyM' && !this.paused) {
        e.preventDefault();
        this.loomUI.close();
        this.atlasUI.toggle(this.state);
        return;
      }
      if (e.code === 'KeyK' && !this.paused) {
        e.preventDefault();
        this.atlasUI.close();
        this.loomUI.toggle(this.state);
        return;
      }

      if (this.isModalOpen()) return;

      if (e.code === 'KeyT') {
        e.preventDefault();
        this.switchStratum();
        return;
      }
      if ((e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') && !isFocusedButton) {
        if (this.nearestTarget) {
          e.preventDefault();
          this.interactWith(this.nearestTarget);
        }
        return;
      }

      this.keys.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  // Expose standard Game-Anything v1 programmatic interface for verification & RL agents
  _exposeGameAnythingApi() {
    const game = this;
    window.__GA__ = {
      version: 1,
      id: 'chan-sheng-san-bai-zai',
      getState() {
        return {
          running: game.running,
          paused: game.paused,
          regionId: game.state.regionId,
          stratumIndex: game.state.stratumIndex,
          playerGridX: Math.floor(game.state.playerX / TILE_SIZE),
          playerGridY: Math.floor(game.state.playerY / TILE_SIZE),
          collectedShards: Array.from(game.state.collectedShards),
          solvedPropositions: Array.from(game.state.solvedPropositions),
          visitedRegions: Array.from(game.state.visitedRegions),
          nearestInteractable: game.nearestTarget ? game.nearestTarget.kind : null,
          dialogueActive: game.dialogueUI.active,
        };
      },
      getActionMask() {
        const reg = game.getCurrentRegion();
        return {
          move_up: game.running && !game.isModalOpen(),
          move_down: game.running && !game.isModalOpen(),
          move_left: game.running && !game.isModalOpen(),
          move_right: game.running && !game.isModalOpen(),
          interact: game.running && !game.isModalOpen() && !!game.nearestTarget,
          switch_stratum: game.running && !game.isModalOpen() && reg.strata.length > 1,
          travel_region: game.running && !game.paused,
          synthesize_proposition: PROPOSITIONS.some(
            (p) => !game.state.solvedPropositions.has(p.id) && p.requiredShards.every((id) => game.state.collectedShards.has(id))
          ),
          run_simulation_policy: true,
        };
      },
      reset() {
        game.startGame(false);
        return { obs: this.getState(), info: { action_mask: this.getActionMask() } };
      },
      pause() {
        game.pauseGame();
      },
      resume() {
        game.resumeGame();
      },
      step(action) {
        if (!game.running) game.startGame(false);
        let reward = 0;
        const type = typeof action === 'string' ? action : action?.type;

        if (type === 'travel_region' && action?.regionId && REGION_IDS.includes(action.regionId)) {
          const isNewReg = !game.state.visitedRegions.has(action.regionId);
          game.travelTo(action.regionId, action.stratumIndex || 0);
          if (isNewReg) reward += 0.5;
        } else if (type === 'switch_stratum') {
          game.switchStratum();
        } else if (type === 'interact' && game.nearestTarget) {
          const prevShards = game.state.collectedShards.size;
          game.interactWith(game.nearestTarget);
          if (game.dialogueUI.active) game.dialogueUI.close();
          if (game.state.collectedShards.size > prevShards) reward += 1.0;
        } else if (type === 'synthesize_proposition' && action?.propositionId) {
          if (game.solveProposition(action.propositionId)) reward += 3.0;
        } else if (type === 'run_simulation_policy' && action?.scenarioId && action?.policyId) {
          const res = evaluateHistoricalPolicy(action.scenarioId, action.policyId, action.options);
          reward += res.resilienceScore / 100;
          return {
            obs: this.getState(),
            reward,
            terminated: game.state.solvedPropositions.size === PROPOSITIONS.length,
            truncated: false,
            info: { simResult: res, action_mask: this.getActionMask() },
          };
        } else if (type && type.startsWith('move_')) {
          const stratum = game.getCurrentStratum();
          const delta = {
            move_up: [0, -TILE_SIZE],
            move_down: [0, TILE_SIZE],
            move_left: [-TILE_SIZE, 0],
            move_right: [TILE_SIZE, 0],
          }[type];
          if (delta && game._canStandAt(stratum.grid, game.state.playerX + delta[0], game.state.playerY + delta[1])) {
            game.state.playerX += delta[0];
            game.state.playerY += delta[1];
            game.nearestTarget = game._findNearestInteractable();
          }
        }

        return {
          obs: this.getState(),
          reward,
          terminated: game.state.solvedPropositions.size === PROPOSITIONS.length,
          truncated: false,
          info: { action_mask: this.getActionMask() },
        };
      },
      evaluatePolicy(scenarioId, policyId, options) {
        return evaluateHistoricalPolicy(scenarioId, policyId, options);
      },
      scenarios: Object.keys(SIM_SCENARIOS),
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ChronicleGame();
});
