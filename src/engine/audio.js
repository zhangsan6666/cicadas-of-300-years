// Procedural Web Audio soundscape inspired by summer-cicada visual novels (100% original synthesis)

export class SoundscapeEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.muted = false;
    this.currentMood = 'silent'; // 'summer' | 'dusk' | 'rain' | 'dread' | 'dawn' | 'silent'
    this.masterGain = null;
    this.ambientGain = null;
    this.cicadaNodes = null;
    this.droneNodes = null;
    this.motifTimer = null;
    this.lastFootstepAt = 0;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.001;
      this.ambientGain.connect(this.masterGain);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = !!muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, now, 0.08);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setMood(mood) {
    if (this.currentMood === mood && this.cicadaNodes) return;
    this.currentMood = mood;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this._stopAmbientLayers();

    if (mood === 'silent') return;

    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(0.001, now);
    this.ambientGain.gain.linearRampToValueAtTime(1.0, now + 0.9);

    if (mood === 'summer' || mood === 'dusk' || mood === 'dawn') {
      this._startCicadas(mood === 'dusk' ? 0.13 : mood === 'dawn' ? 0.05 : 0.11, mood === 'dusk' ? 4300 : 4900);
    }
    if (mood === 'rain') {
      this._startRain(0.09);
    }
    if (mood === 'dread' || mood === 'dusk') {
      this._startDrone(mood === 'dread' ? 0.12 : 0.045, mood === 'dread' ? 58 : 73.4);
    }

    this._startPentatonicMotif(mood);
  }

  // Sudden eerie silence beat (classic atmospheric contrast on heavy historical revelations)
  triggerSilenceDrop(durationMs = 1900) {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return;
    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setTargetAtTime(0.001, now, 0.04);
    this.playClapper();

    setTimeout(() => {
      if (!this.ctx || !this.ambientGain) return;
      const t = this.ctx.currentTime;
      this.ambientGain.gain.setTargetAtTime(0.85, t, 0.7);
    }, durationMs);
  }

  _stopAmbientLayers() {
    if (this.motifTimer) {
      clearInterval(this.motifTimer);
      this.motifTimer = null;
    }
    if (this.cicadaNodes) {
      for (const n of this.cicadaNodes) {
        try { n.stop?.(); } catch {}
        try { n.disconnect?.(); } catch {}
      }
      this.cicadaNodes = null;
    }
    if (this.droneNodes) {
      for (const n of this.droneNodes) {
        try { n.stop?.(); } catch {}
        try { n.disconnect?.(); } catch {}
      }
      this.droneNodes = null;
    }
  }

  _createNoiseBuffer(seconds = 3) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // Synthesized late-summer cicada shimmer (pulsing high-bandpass filtered carrier + gentle LFO swell)
  _startCicadas(level, centerFreq) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(4);
    src.loop = true;

    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.value = centerFreq;
    bp1.Q.value = 6.5;

    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'bandpass';
    bp2.frequency.value = centerFreq * 1.42;
    bp2.Q.value = 9.0;

    // Slow rhythmic "kana-kana / tsuku-tsuku" amplitude swell
    const pulseGain = ctx.createGain();
    pulseGain.gain.value = level * 0.55;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.28;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = level * 0.35;
    lfo.connect(lfoDepth);
    lfoDepth.connect(pulseGain.gain);

    // Subtle high shimmer oscillation
    const shimmer = ctx.createOscillator();
    shimmer.type = 'triangle';
    shimmer.frequency.value = 14.5;
    const shimmerDepth = ctx.createGain();
    shimmerDepth.gain.value = 180;
    shimmer.connect(shimmerDepth);
    shimmerDepth.connect(bp1.frequency);

    src.connect(bp1);
    src.connect(bp2);
    bp1.connect(pulseGain);
    bp2.connect(pulseGain);
    pulseGain.connect(this.ambientGain);

    src.start();
    lfo.start();
    shimmer.start();
    this.cicadaNodes = [src, lfo, shimmer, bp1, bp2, pulseGain, lfoDepth, shimmerDepth];
  }

  _startRain(level) {
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(3);
    src.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1650;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 340;

    const gain = ctx.createGain();
    gain.gain.value = level;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(gain);
    gain.connect(this.ambientGain);
    src.start();
    this.cicadaNodes = [src, hp, lp, gain];
  }

  _startDrone(level, baseFreq) {
    const ctx = this.ctx;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.value = baseFreq;
    osc2.frequency.value = baseFreq * 1.498; // fifth/diminished tension

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 240;

    const gain = ctx.createGain();
    gain.gain.value = level;

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(gain);
    gain.connect(this.ambientGain);

    osc1.start();
    osc2.start();
    this.droneNodes = [osc1, osc2, lp, gain];
  }

  _startPentatonicMotif(mood) {
    // Traditional Chinese pentatonic / melancholic Yu mode scales
    const scales = {
      summer: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
      dusk: [261.63, 293.66, 349.23, 392.0, 466.16],
      rain: [220.0, 261.63, 293.66, 329.63, 392.0],
      dread: [196.0, 207.65, 261.63, 293.66],
      dawn: [293.66, 329.63, 440.0, 493.88, 587.33, 659.25],
    };
    const notes = scales[mood] || scales.summer;
    const interval = mood === 'dread' ? 5600 : 4200;

    this.motifTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
      if (Math.random() > 0.65) return;
      const freq = notes[Math.floor(Math.random() * notes.length)];
      this._pluckGuqin(freq, mood === 'dread' ? 0.06 : 0.075, mood === 'dread' ? 2.6 : 2.1);
    }, interval);
  }

  _pluckGuqin(freq, volume = 0.08, decay = 2.0) {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    // Subtle authentic string slide settle
    osc.frequency.exponentialRampToValueAtTime(freq * 0.996, now + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.2, now);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, now + decay);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + decay + 0.05);
  }

  playFootstep(surface = 'earth') {
    const nowMs = performance.now();
    if (nowMs - this.lastFootstepAt < 210) return;
    this.lastFootstepAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this._createNoiseBuffer(0.07);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = surface === 'stone' ? 1150 : surface === 'wood' ? 680 : 520;
    filter.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.065);
  }

  playChime(type = 'discover') {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const freqs =
      type === 'insight'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'shift'
          ? [392.0, 293.66, 440.0]
          : [587.33, 880.0];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = f;
      const g = ctx.createGain();
      const t = now + idx * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  playClapper() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 820;
    bp.Q.value = 3.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.075);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playUiTick() {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 660;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.04, now);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }
}
