// Non-Linear Spatial-Temporal Macro Atlas (天下舆图 · 同步断面)
// Lets players compare simultaneous states of all 5 regions across 4 time slices and jump freely to any region/stratum.

import { REGIONS, SYNCHRONOUS_SLICES } from '../data/regions.js';
import { SHARD_LIST } from '../data/shards.js';

export class AtlasUI {
  constructor(rootEl, audio, onTravel) {
    this.root = rootEl;
    this.audio = audio;
    this.onTravel = onTravel;
    this.openState = false;
    this.sliceIndex = 0;
  }

  open(state) {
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
    const slice = SYNCHRONOUS_SLICES[this.sliceIndex];
    const histRegions = ['pingcheng', 'guanzhong', 'luoyang', 'yecheng', 'jiankang'];

    const countShards = (rid) => {
      const all = SHARD_LIST.filter((s) => s.regionId === rid);
      const got = all.filter((s) => state.collectedShards.has(s.id));
      return { got: got.length, total: all.length };
    };

    this.root.innerHTML = `
      <div class="modal-shell atlas-shell">
        <header class="modal-header">
          <div>
            <span class="modal-kicker">非线性空间与同步断面 · NON-LINEAR ATLAS</span>
            <h2>天下舆图 · 整体与局部的同步对照</h2>
          </div>
          <button type="button" class="btn-ghost modal-close">关闭 [M / Esc]</button>
        </header>

        <div class="slice-bar">
          ${SYNCHRONOUS_SLICES.map(
            (sl, i) => `
            <button type="button" class="slice-tab ${i === this.sliceIndex ? 'active' : ''}" data-slice="${i}">
              <span class="slice-years">${sl.years}</span>
              <span class="slice-name">${sl.title.split(' · ')[1]}</span>
            </button>`
          ).join('')}
        </div>

        <div class="slice-banner">
          <strong>${slice.title}</strong>
          <p>${slice.summary}</p>
        </div>

        <div class="atlas-body">
          <div class="atlas-map-stage">
            <svg viewBox="0 0 100 84" class="atlas-svg-links" aria-hidden="true">
              <!-- Stylized geographic rivers (Yellow River & Yangtze) -->
              <path d="M6,38 Q22,45 36,36 T60,44 T90,38" fill="none" stroke="rgba(251,191,36,0.22)" stroke-width="1.3" stroke-dasharray="2,1.5"/>
              <path d="M10,66 Q38,71 58,68 T92,66" fill="none" stroke="rgba(56,189,248,0.26)" stroke-width="1.6"/>
              <!-- Causal non-linear links between spread region nodes -->
              <line x1="50" y1="15" x2="47" y2="54" stroke="rgba(248,113,113,0.38)" stroke-width="0.65"/>
              <line x1="47" y1="54" x2="76" y2="75" stroke="rgba(56,189,248,0.38)" stroke-width="0.65"/>
              <line x1="18" y1="48" x2="50" y2="15" stroke="rgba(74,222,128,0.38)" stroke-width="0.65"/>
              <line x1="18" y1="48" x2="47" y2="54" stroke="rgba(250,204,21,0.32)" stroke-width="0.65"/>
              <line x1="50" y1="15" x2="78" y2="34" stroke="rgba(250,204,21,0.32)" stroke-width="0.65"/>
              <line x1="78" y1="34" x2="76" y2="75" stroke="rgba(192,132,252,0.34)" stroke-width="0.65"/>
            </svg>

            ${histRegions
              .map((rid) => {
                const r = REGIONS[rid];
                const rs = slice.regionStates[rid];
                const prog = countShards(rid);
                const isHere = state.regionId === rid;
                return `
                  <button type="button" class="atlas-node ${isHere ? 'current' : ''}"
                          style="left:${r.mapPos.x}%; top:${r.mapPos.y}%;"
                          data-region="${rid}" data-stratum="${rs.targetStratum}">
                    <span class="node-tag">${rs.tag}</span>
                    <span class="node-name">${r.shortName}</span>
                    <span class="node-prog">残片 ${prog.got}/${prog.total}</span>
                  </button>
                `;
              })
              .join('')}

            <button type="button" class="atlas-hub-btn ${state.regionId === 'hub' ? 'current' : ''}" data-region="hub" data-stratum="0">
              返归 · 蝉庭中枢
            </button>
          </div>

          <div class="atlas-cards">
            ${histRegions
              .map((rid) => {
                const r = REGIONS[rid];
                const rs = slice.regionStates[rid];
                const prog = countShards(rid);
                const isHere = state.regionId === rid;
                return `
                  <article class="atlas-card ${isHere ? 'current' : ''}">
                    <div class="atlas-card-head">
                      <div>
                        <h4>${r.name}</h4>
                        <span class="card-tag">${rs.tag} · 残片 ${prog.got}/${prog.total}</span>
                      </div>
                      <div class="card-actions">
                        <button type="button" class="btn-mini" data-region="${rid}" data-stratum="0">时层一</button>
                        <button type="button" class="btn-mini" data-region="${rid}" data-stratum="1">时层二</button>
                      </div>
                    </div>
                    <p>${rs.desc}</p>
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('.modal-close')?.addEventListener('click', () => {
      this.audio?.playUiTick();
      this.close();
    });

    this.root.querySelectorAll('.slice-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio?.playUiTick();
        this.sliceIndex = Number(btn.getAttribute('data-slice'));
        this.render(state);
      });
    });

    this.root.querySelectorAll('[data-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rid = btn.getAttribute('data-region');
        const stratum = Number(btn.getAttribute('data-stratum') || 0);
        this.audio?.playChime('shift');
        this.close();
        this.onTravel?.(rid, stratum);
      });
    });
  }
}
