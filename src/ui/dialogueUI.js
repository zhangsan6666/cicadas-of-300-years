// Classic early-2000s anime Visual Novel ADV & NVL dialogue overlay controller
// Supports typewriter cadence, multi-expression SVG portraits, investigative choices, and silence-drop dramatic beats.

import { CHARACTERS, renderPortraitSVG } from '../art/portraits.js';

export class DialogueUI {
  constructor(rootEl, audio, callbacks) {
    this.root = rootEl;
    this.audio = audio;
    this.callbacks = callbacks || {};
    this.active = false;
    this.encounter = null;
    this.stepIndex = 0;
    this.typing = false;
    this.fullText = '';
    this.shownChars = 0;
    this.typeTimer = null;
    this.pendingReply = null;
    this.choicesOpen = false;
    this.bgImageUrl = '';

    this.root.addEventListener('click', (e) => {
      if (!this.active) return;
      if (e.target.closest('.vn-choice-btn') || e.target.closest('.vn-close-btn')) return;
      this.advance();
    });
  }

  open(encounter, bgImageUrl) {
    this.encounter = encounter;
    this.bgImageUrl = bgImageUrl || '';
    this.stepIndex = 0;
    this.pendingReply = null;
    this.choicesOpen = false;
    this.active = true;
    this.root.classList.remove('hidden');
    this.root.setAttribute('aria-hidden', 'false');
    if (document.activeElement && typeof document.activeElement.blur === 'function') {
      document.activeElement.blur();
    }
    this.root.setAttribute('tabindex', '-1');
    this.root.focus({ preventScroll: true });
    this._renderStep();
  }

  openNvlMonologue(title, lines, bgImageUrl) {
    this.open(
      {
        id: 'nvl_special',
        title,
        steps: [{ mode: 'nvl', lines }],
      },
      bgImageUrl
    );
  }

  close() {
    this._stopTyping();
    this.active = false;
    const finishedEncounter = this.encounter;
    this.encounter = null;
    this.pendingReply = null;
    this.choicesOpen = false;
    this.root.classList.add('hidden');
    this.root.setAttribute('aria-hidden', 'true');
    this.root.innerHTML = '';
    if (finishedEncounter && this.callbacks.onComplete) {
      this.callbacks.onComplete(finishedEncounter);
    }
  }

  advance() {
    if (!this.active) return;
    if (this.choicesOpen) return;

    if (this.typing) {
      this._finishTypingImmediate();
      return;
    }

    this.audio?.playUiTick();

    if (this.pendingReply) {
      const replyStep = this.pendingReply;
      this.pendingReply = null;
      this._renderAdvStep(replyStep, false);
      return;
    }

    this.stepIndex += 1;
    if (!this.encounter || this.stepIndex >= this.encounter.steps.length) {
      this.close();
      return;
    }
    this._renderStep();
  }

  _stopTyping() {
    if (this.typeTimer) {
      clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
    this.typing = false;
  }

  _finishTypingImmediate() {
    this._stopTyping();
    const textEl = this.root.querySelector('.vn-text-body');
    if (textEl) textEl.textContent = this.fullText;
    const nextHint = this.root.querySelector('.vn-next-indicator');
    if (nextHint) nextHint.classList.add('ready');
    this._revealChoicesIfAny();
  }

  _renderStep() {
    const step = this.encounter.steps[this.stepIndex];
    if (!step) {
      this.close();
      return;
    }
    if (step.silenceDrop) {
      this.audio?.triggerSilenceDrop(2100);
      this.callbacks.onDramaticBeat?.();
    }
    if (step.mode === 'nvl') {
      this._renderNvlStep(step);
    } else {
      this._renderAdvStep(step, true);
    }
  }

  _renderAdvStep(step, allowChoices) {
    this._stopTyping();
    const char = CHARACTERS[step.charId] || CHARACTERS.shushi;
    const expr = step.expr || 'calm';
    const isTense = expr === 'grave' || expr === 'piercing';

    this.fullText = step.text || '';
    this.shownChars = 0;
    this.choicesOpen = false;
    this._currentChoices = allowChoices && step.choices ? step.choices : null;

    this.root.innerHTML = `
      <div class="vn-backdrop ${isTense ? 'tense' : ''}" style="background-image:url('${this.bgImageUrl}')"></div>
      <div class="vn-veil ${isTense ? 'tense' : ''}"></div>
      <div class="vn-stage">
        <div class="vn-top-bar">
          <span class="vn-scene-title">${this.encounter.title || ''}</span>
          <button type="button" class="vn-close-btn" title="结束对话 [Esc]">收卷 ✕</button>
        </div>
        <div class="vn-portrait-wrap ${isTense ? 'portrait-tense' : ''}">
          ${renderPortraitSVG(char.id, expr)}
        </div>
        <div class="vn-adv-box">
          <div class="vn-speaker-row">
            <span class="vn-speaker-name">${char.name}</span>
            <span class="vn-speaker-title">${char.title}</span>
          </div>
          <p class="vn-text-body"></p>
          <div class="vn-choices-wrap hidden"></div>
          <div class="vn-next-indicator">点击或按 空格 / Enter 继续 ▾</div>
        </div>
      </div>
    `;

    this.root.querySelector('.vn-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });

    const textEl = this.root.querySelector('.vn-text-body');
    this.typing = true;
    this.typeTimer = setInterval(() => {
      this.shownChars += 2;
      if (this.shownChars >= this.fullText.length) {
        this._finishTypingImmediate();
      } else if (textEl) {
        textEl.textContent = this.fullText.slice(0, this.shownChars);
      }
    }, 22);
  }

  _revealChoicesIfAny() {
    if (!this._currentChoices || this._currentChoices.length === 0) return;
    const wrap = this.root.querySelector('.vn-choices-wrap');
    const hint = this.root.querySelector('.vn-next-indicator');
    if (!wrap) return;

    this.choicesOpen = true;
    if (hint) hint.classList.add('hidden');
    wrap.classList.remove('hidden');
    wrap.innerHTML = this._currentChoices
      .map(
        (ch, idx) =>
          `<button type="button" class="vn-choice-btn" data-idx="${idx}"><span class="choice-num">${idx + 1}</span> ${ch.label}</button>`
      )
      .join('') + `<button type="button" class="vn-choice-btn choice-skip" data-idx="-1">暂不追问，继续踏查 →</button>`;

    wrap.querySelectorAll('.vn-choice-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio?.playUiTick();
        const idx = Number(btn.getAttribute('data-idx'));
        this.choicesOpen = false;
        this._currentChoices = null;
        if (idx >= 0 && this.encounter.steps[this.stepIndex]?.choices?.[idx]) {
          const reply = this.encounter.steps[this.stepIndex].choices[idx].reply;
          if (reply.silenceDrop) {
            this.audio?.triggerSilenceDrop(2000);
            this.callbacks.onDramaticBeat?.();
          }
          this._renderAdvStep(reply, false);
        } else {
          this.advance();
        }
      });
    });
  }

  _renderNvlStep(step) {
    this._stopTyping();
    const lines = step.lines || [];
    this.fullText = lines.join('\n\n');
    this.typing = false;
    this._currentChoices = null;
    this.choicesOpen = false;

    this.root.innerHTML = `
      <div class="vn-backdrop nvl-bg" style="background-image:url('${this.bgImageUrl}')"></div>
      <div class="vn-nvl-overlay">
        <div class="vn-nvl-panel">
          <div class="vn-nvl-header">
            <span class="vn-nvl-badge">史迹沉思 · NVL</span>
            <h3>${this.encounter.title || ''}</h3>
            <button type="button" class="vn-close-btn">收卷 ✕</button>
          </div>
          <div class="vn-nvl-body">
            ${lines.map((line, i) => `<p class="vn-nvl-line" style="animation-delay:${i * 180}ms">${line}</p>`).join('')}
          </div>
          <div class="vn-next-indicator ready">点击任意处或按 空格 / Enter 合卷 ▾</div>
        </div>
      </div>
    `;

    this.root.querySelector('.vn-close-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });
  }
}
