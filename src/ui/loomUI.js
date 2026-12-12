// Kakera Causal Loom (因果残片盘) + Systemic Historical Sandbox Simulator (史镜沙盘) + Primary Source Ledger (残片图鉴)
// Implements Game-Anything's domain-rule simulation & groundTruth ablation contrast directly inside gameplay.

import { PROPOSITIONS } from '../data/propositions.js';
import { SHARDS, SHARD_LIST } from '../data/shards.js';
import { MACRO_KEYS, SIM_SCENARIOS, evaluateHistoricalPolicy } from '../engine/historySim.js';

export class LoomUI {
  constructor(rootEl, audio, callbacks) {
    this.root = rootEl;
    this.audio = audio;
    this.callbacks = callbacks || {};
    this.openState = false;
    this.activeTab = 'loom'; // 'loom' | 'sim' | 'archive'
    this.selectedScenarioId = 'sim_liuzhen';
    this.lastSimResult = null;
    this.ablationPreview = false;
    this.archiveFilter = 'all';
  }

  open(state, initialTab) {
    if (initialTab) this.activeTab = initialTab;
    this.openState = true;
    this.root.classList.remove('hidden');
    this.root.setAttribute('aria-hidden', 'false');
    this.render(state);
  }

  close() {
    this.openState = false;
    this.root.classList.add('hidden');
    this.root.setAttribute('aria-hidden', 'true');
  }

  toggle(state) {
    if (this.openState) this.close();
    else this.open(state);
  }

  render(state) {
    this.root.innerHTML = `
      <div class="modal-shell loom-shell">
        <header class="modal-header">
          <div>
            <span class="modal-kicker">因果织网与史镜沙盘 · KAKERA LOOM & SYSTEMIC SIMULATOR</span>
            <h2>整体与局部 · 历史因果推演盘</h2>
          </div>
          <button type="button" class="btn-ghost modal-close">关闭 [K / Esc]</button>
        </header>

        <nav class="loom-tabs">
          <button type="button" class="loom-tab ${this.activeTab === 'loom' ? 'active' : ''}" data-tab="loom">
            ✦ 碎片织网 (${state.solvedPropositions.size}/${PROPOSITIONS.length})
          </button>
          <button type="button" class="loom-tab ${this.activeTab === 'sim' ? 'active' : ''}" data-tab="sim">
            ⚖ 史镜沙盘 · 制度耦合推演
          </button>
          <button type="button" class="loom-tab ${this.activeTab === 'archive' ? 'active' : ''}" data-tab="archive">
            ❖ 残片史料库 (${state.collectedShards.size}/${SHARD_LIST.length})
          </button>
        </nav>

        <div class="loom-content">
          ${this.activeTab === 'loom' ? this._renderLoomTab(state) : ''}
          ${this.activeTab === 'sim' ? this._renderSimTab(state) : ''}
          ${this.activeTab === 'archive' ? this._renderArchiveTab(state) : ''}
        </div>
      </div>
    `;

    this.root.querySelector('.modal-close')?.addEventListener('click', () => {
      this.audio?.playUiTick();
      this.close();
    });

    this.root.querySelectorAll('.loom-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.playUiTick();
        this.activeTab = btn.getAttribute('data-tab');
        this.render(state);
      });
    });

    this._bindTabHandlers(state);
  }

  _renderLoomTab(state) {
    return `
      <p class="loom-intro">
        魏晋南北朝的剧变从来不是孤立事件。从不同地域与时层收集<strong>历史残片</strong>后，在此将其跨区域织合，揭开“局部抉择”如何震荡“整体格局”的深层因果。
      </p>
      <div class="prop-grid">
        ${PROPOSITIONS.map((p) => {
          const solved = state.solvedPropositions.has(p.id);
          const ready = p.requiredShards.every((id) => state.collectedShards.has(id));
          return `
            <article class="prop-card ${solved ? 'solved' : ready ? 'ready' : ''}">
              <div class="prop-head">
                <span class="prop-scale">${p.scaleTag}</span>
                <span class="prop-status">${solved ? '已织合洞察 ✓' : ready ? '残片已齐 · 可织合 ✦' : '探索收集中'}</span>
              </div>
              <h3>${p.title}</h3>
              <p class="prop-q">${p.question}</p>
              <div class="shard-pills">
                ${p.requiredShards
                  .map((sid) => {
                    const sh = SHARDS[sid];
                    const has = state.collectedShards.has(sid);
                    return `<span class="shard-pill ${has ? 'owned' : 'missing'}" title="${sh.regionName} · ${sh.era}">
                      ${has ? '◆' : '◇'} ${sh.title} <em>(${sh.regionName.split('·')[0]})</em>
                    </span>`;
                  })
                  .join('')}
              </div>
              ${
                solved
                  ? `<div class="prop-insight">
                       <strong>【整体洞察】</strong>${p.insight}
                       <div class="prop-source">史源参证：${p.sourceRef}</div>
                     </div>`
                  : ''
              }
              <div class="prop-actions">
                ${
                  !solved && ready
                    ? `<button type="button" class="btn-primary weave-btn" data-prop="${p.id}">织合残片 · 映照因果 ✦</button>`
                    : ''
                }
                <button type="button" class="btn-secondary open-sim-btn" data-scenario="${p.scenarioId}">
                  进入史镜沙盘推演 →
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  _renderSimTab(state) {
    const scenarios = Object.values(SIM_SCENARIOS);
    const sc = SIM_SCENARIOS[this.selectedScenarioId] || scenarios[0];
    const res =
      this.lastSimResult && this.lastSimResult.scenarioId === sc.id ? this.lastSimResult : null;

    return `
      <div class="sim-layout">
        <aside class="sim-sidebar">
          <div class="sim-side-title">选择历史推演切片</div>
          ${scenarios
            .map(
              (s) => `
              <button type="button" class="sim-sc-btn ${s.id === sc.id ? 'active' : ''}" data-sc="${s.id}">
                <span class="sim-sc-year">${s.year}</span>
                <span class="sim-sc-title">${s.title.split(' · ')[1]}</span>
                ${state.simHistory?.[s.id] ? '<span class="sim-done-dot">●</span>' : ''}
              </button>`
            )
            .join('')}

          <div class="ablation-box">
            <label class="ablation-toggle">
              <input type="checkbox" id="ablationToggle" ${this.ablationPreview ? 'checked' : ''} />
              <span>史学规则消融对照 (Ground-Truth Ablation)</span>
            </label>
            <p class="ablation-hint">
              勾选后临时移除当前局面的“跨区域耦合规则”（如六镇边缘化反噬或白籍免役税源流失），直观对比：若忽略结构性规律，推演结果将如何失真。
            </p>
          </div>
        </aside>

        <section class="sim-main">
          <div class="sim-header-card">
            <span class="sim-era-badge">${sc.year}</span>
            <h3>${sc.title}</h3>
            <p>${sc.premise}</p>
          </div>

          <div class="sim-metrics">
            ${MACRO_KEYS.map((m) => {
              const baseVal = sc.initial[m.id];
              const curVal = res ? res.after[m.id] : baseVal;
              const diff = curVal - baseVal;
              const diffLabel = res ? (diff > 0 ? `+${diff}` : `${diff}`) : '';
              const goodShift = m.invertGood ? diff < 0 : diff > 0;
              return `
                <div class="metric-row">
                  <div class="metric-meta">
                    <span class="metric-name">${m.label}</span>
                    <span class="metric-val">
                      ${curVal}
                      ${
                        res && diff !== 0
                          ? `<em class="metric-delta ${goodShift ? 'pos' : 'neg'}">(${diffLabel})</em>`
                          : ''
                      }
                    </span>
                  </div>
                  <div class="metric-track">
                    <div class="metric-base" style="left:${baseVal}%"></div>
                    <div class="metric-fill" style="width:${curVal}%; background:${m.color}"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="sim-policies">
            <div class="sim-pol-heading">择一施政路径，观测局部收益与整体涟漪：</div>
            ${sc.policies
              .map(
                (pol) => `
                <button type="button" class="policy-btn ${res?.policyId === pol.id ? 'selected' : ''}" data-pol="${pol.id}">
                  <span class="pol-title">${pol.label}</span>
                </button>`
              )
              .join('')}
          </div>

          ${
            res
              ? `
            <div class="sim-result tone-${res.verdictTone}">
              <div class="sim-res-top">
                <strong>${res.verdict}</strong>
                <span>结构韧性指数：<b>${res.resilienceScore}</b> / 100 ${res.ablated ? '（已消融耦合规则）' : ''}</span>
              </div>
              <p><strong>局部效果：</strong>${res.localGain}</p>
              <p><strong>整体涟漪：</strong>${res.systemicRipple}</p>
              ${res.crisisAlert ? `<div class="sim-alert">⚠ ${res.crisisAlert}</div>` : ''}
            </div>
          `
              : `<div class="sim-placeholder">点击上方任意施政方案，推演局部政策如何在跨地域结构中产生正反馈或反噬。</div>`
          }
        </section>
      </div>
    `;
  }

  _renderArchiveTab(state) {
    const filters = [
      { id: 'all', label: '全部五域' },
      { id: 'luoyang', label: '洛阳·河洛' },
      { id: 'jiankang', label: '建康·江左' },
      { id: 'yecheng', label: '邺城·坞堡' },
      { id: 'pingcheng', label: '平城·六镇' },
      { id: 'guanzhong', label: '长安·关陇' },
    ];
    const list =
      this.archiveFilter === 'all'
        ? SHARD_LIST
        : SHARD_LIST.filter((s) => s.regionId === this.archiveFilter);

    return `
      <div class="archive-filters">
        ${filters
          .map(
            (f) =>
              `<button type="button" class="filter-pill ${this.archiveFilter === f.id ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
          )
          .join('')}
      </div>
      <div class="archive-grid">
        ${list
          .map((sh) => {
            const owned = state.collectedShards.has(sh.id);
            return `
              <article class="archive-card ${owned ? 'owned' : 'locked'}">
                <div class="archive-head">
                  <span class="archive-region">${sh.regionName} · ${sh.era}</span>
                  <span class="archive-scale">${sh.scale}</span>
                </div>
                <h4>${owned ? `◆ ${sh.title}` : `◇ 未拾取的残片（线索：${sh.regionName}）`}</h4>
                ${
                  owned
                    ? `
                    <blockquote>${sh.primaryQuote}</blockquote>
                    <p>${sh.summary}</p>
                    <p class="archive-nuance"><strong>客观辨析：</strong>${sh.nuance}</p>
                    <div class="archive-src">出处：${sh.source}</div>
                  `
                    : `<p class="archive-locked-msg">前往 ${sh.regionName} 的对应时层踏查人物或碑牍，即可收录此枚历史残片。</p>`
                }
              </article>
            `;
          })
          .join('')}
      </div>
    `;
  }

  _bindTabHandlers(state) {
    // Weave proposition buttons
    this.root.querySelectorAll('.weave-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-prop');
        this.audio?.playChime('insight');
        this.callbacks.onSolveProposition?.(pid);
        this.render(state);
      });
    });

    // Jump from proposition to scenario simulator
    this.root.querySelectorAll('.open-sim-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.playUiTick();
        this.selectedScenarioId = btn.getAttribute('data-scenario');
        this.lastSimResult = null;
        this.activeTab = 'sim';
        this.render(state);
      });
    });

    // Scenario sidebar
    this.root.querySelectorAll('.sim-sc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.playUiTick();
        this.selectedScenarioId = btn.getAttribute('data-sc');
        this.lastSimResult = null;
        this.render(state);
      });
    });

    // Ablation checkbox
    this.root.querySelector('#ablationToggle')?.addEventListener('change', (e) => {
      this.ablationPreview = !!e.target.checked;
      if (this.lastSimResult) {
        const sc = SIM_SCENARIOS[this.selectedScenarioId];
        const pol = sc.policies.find((p) => p.id === this.lastSimResult.policyId);
        if (pol) {
          this.lastSimResult = evaluateHistoricalPolicy(sc.id, pol.id, {
            ablatedRuleId: this.ablationPreview ? pol.ruleId : null,
          });
        }
      }
      this.render(state);
    });

    // Policy action buttons
    this.root.querySelectorAll('.policy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sc = SIM_SCENARIOS[this.selectedScenarioId];
        const polId = btn.getAttribute('data-pol');
        const pol = sc.policies.find((p) => p.id === polId);
        if (!pol) return;
        const result = evaluateHistoricalPolicy(sc.id, pol.id, {
          ablatedRuleId: this.ablationPreview ? pol.ruleId : null,
        });
        this.lastSimResult = result;
        if (result.verdictTone === 'danger') {
          this.audio?.playClapper();
        } else {
          this.audio?.playChime('discover');
        }
        this.callbacks.onRunSimulation?.(sc.id, pol.id, result);
        this.render(state);
      });
    });

    // Archive filters
    this.root.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.playUiTick();
        this.archiveFilter = btn.getAttribute('data-filter');
        this.render(state);
      });
    });
  }
}
