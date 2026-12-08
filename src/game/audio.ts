// Procedural Web Audio engine: SFX + ambient military soundtrack.
// All sounds are synthesized at runtime — no external assets.

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private lastEngineUpdate = 0;

  private musicTimer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private musicOn = false;
  private lastSfx = new Map<string, number>();

  sfxVolume = 0.8;
  musicVolume = 0.45;

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx?.state === 'closed') {
      this.ctx = null;
      this.master = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.noiseBuffer = null;
    }
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.ctx.destination);
        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxVolume;
        this.sfxGain.connect(this.master);
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicVolume;
        this.musicGain.connect(this.master);
        // Pre-build one reusable white-noise buffer.
        const len = this.ctx.sampleRate;
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      } catch {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    return this.ctx;
  }

  private allow(key: string, intervalMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.lastSfx.get(key) ?? -Infinity;
    if (now - last < intervalMs) return false;
    this.lastSfx.set(key, now);
    return true;
  }

  /** Call on first user gesture to unlock audio. */
  unlock() {
    this.ensure();
  }

  suspend() {
    this.stopEngine();
    this.stopMusic();
    if (this.ctx && this.ctx.state === 'running') {
      void this.ctx.suspend().catch(() => undefined);
    }
  }

  resumeContext() {
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
  }

  setVolumes(sfx: number, music: number) {
    this.sfxVolume = sfx;
    this.musicVolume = music;
    if (this.sfxGain) this.sfxGain.gain.value = sfx;
    if (this.musicGain) this.musicGain.gain.value = music;
  }

  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private noise(duration: number, filterFreq: number, gain: number, type: BiquadFilterType = 'lowpass', slideTo?: number) {
    const ctx = this.ensure();
    if (!ctx || !this.noiseBuffer || !this.sfxGain) return;
    try {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(filterFreq, this.now());
      if (slideTo) filter.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), this.now() + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(gain, this.now());
      g.gain.exponentialRampToValueAtTime(0.0001, this.now() + duration);
      src.connect(filter).connect(g).connect(this.sfxGain);
      src.start();
      src.stop(this.now() + duration + 0.02);
    } catch {
      // Audio is optional; a browser audio failure must not stop gameplay.
    }
  }

  private tone(freq: number, duration: number, gain: number, type: OscillatorType = 'sine', slideTo?: number, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain) return;
    try {
      const t0 = this.now() + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g).connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
    } catch {
      // Audio is optional; a browser audio failure must not stop gameplay.
    }
  }

  explosion(size = 1) {
    if (!this.allow('explosion', 90)) return;
    this.noise(0.6 * size + 0.2, 900, 0.55 * size);
    this.tone(120, 0.5, 0.4, 'sine', 30);
    this.tone(60, 0.7, 0.5, 'triangle', 25, 0.02);
  }

  smallExplosion() {
    if (!this.allow('smallExplosion', 35)) return;
    this.noise(0.3, 1400, 0.35);
    this.tone(180, 0.2, 0.3, 'square', 60);
  }

  warning() {
    if (!this.allow('warning', 160)) return;
    this.tone(920, 0.09, 0.22, 'square');
    this.tone(920, 0.09, 0.22, 'square', undefined, 0.14);
  }

  nearMiss() {
    if (!this.allow('nearMiss', 110)) return;
    this.tone(1240, 0.07, 0.18, 'square', undefined, 0.08);
  }

  graze() {
    if (!this.allow('graze', 90)) return;
    this.noise(0.16, 2600, 0.16, 'bandpass', 900);
    this.tone(1120, 0.11, 0.18, 'triangle', 1680);
  }

  emp() {
    if (!this.allow('emp', 180)) return;
    this.noise(0.45, 2200, 0.32, 'bandpass', 220);
    this.tone(480, 0.38, 0.3, 'sawtooth', 75);
    this.tone(960, 0.18, 0.2, 'sine', 240);
  }

  shieldBreak() {
    if (!this.allow('shieldBreak', 150)) return;
    this.noise(0.32, 1800, 0.3, 'highpass', 400);
    this.tone(740, 0.22, 0.28, 'triangle', 190);
  }

  sectorSecured() {
    if (!this.allow('sectorSecured', 220)) return;
    this.tone(587.33, 0.1, 0.22, 'triangle');
    this.tone(783.99, 0.12, 0.24, 'triangle', undefined, 0.09);
    this.tone(1174.66, 0.24, 0.26, 'triangle', undefined, 0.18);
  }

  coin() {
    if (!this.allow('coin', 55)) return;
    this.tone(980, 0.08, 0.2, 'sine');
    this.tone(1470, 0.14, 0.2, 'sine', undefined, 0.06);
  }

  heal() {
    if (!this.allow('heal', 150)) return;
    this.tone(660, 0.1, 0.2, 'sine');
    this.tone(880, 0.16, 0.2, 'sine', undefined, 0.08);
  }

  boost() {
    this.noise(0.5, 500, 0.25, 'bandpass', 2200);
    this.tone(180, 0.4, 0.2, 'sawtooth', 520);
  }

  hit() {
    if (!this.allow('hit', 120)) return;
    this.noise(0.4, 700, 0.5);
    this.tone(90, 0.4, 0.5, 'sawtooth', 40);
  }

  ability() {
    if (!this.allow('ability', 100)) return;
    this.tone(440, 0.12, 0.25, 'triangle');
    this.tone(660, 0.12, 0.25, 'triangle', undefined, 0.09);
    this.tone(880, 0.2, 0.25, 'triangle', undefined, 0.18);
  }

  flareDeploy() {
    if (!this.allow('flareDeploy', 180)) return;
    this.noise(0.18, 1800, 0.12, 'highpass');
    this.tone(260, 0.12, 0.16, 'triangle', 520);
  }

  unlockSound() {
    if (!this.allow('unlock', 120)) return;
    this.tone(523, 0.12, 0.25, 'triangle');
    this.tone(659, 0.12, 0.25, 'triangle', undefined, 0.1);
    this.tone(784, 0.2, 0.28, 'triangle', undefined, 0.2);
    this.tone(1046, 0.35, 0.25, 'triangle', undefined, 0.3);
  }

  uiClick() {
    if (!this.allow('click', 35)) return;
    this.tone(700, 0.05, 0.12, 'square');
  }

  gameOver() {
    if (!this.allow('gameOver', 500)) return;
    this.tone(392, 0.25, 0.3, 'sawtooth', 370);
    this.tone(311, 0.25, 0.3, 'sawtooth', 300, 0.25);
    this.tone(233, 0.6, 0.35, 'sawtooth', 200, 0.5);
  }

  // ---- Engine hum ----
  startEngine() {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain || this.engineOsc) return;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    this.engineFilter = ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 240;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.05;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.sfxGain);
    this.engineOsc.start();
  }

  setEngineSpeed(speedRatio: number) {
    if (!this.ctx || !this.engineOsc || !this.engineFilter || !this.engineGain) return;
    const wallNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (wallNow - this.lastEngineUpdate < 60) return;
    this.lastEngineUpdate = wallNow;
    const safeRatio = Math.max(0, Math.min(1, speedRatio));
    const t = this.now();
    const freq = 45 + safeRatio * 95;
    this.engineOsc.frequency.setTargetAtTime(freq, t, 0.1);
    this.engineFilter.frequency.setTargetAtTime(180 + safeRatio * 420, t, 0.1);
    this.engineGain.gain.setTargetAtTime(0.035 + safeRatio * 0.045, t, 0.15);
  }

  stopEngine() {
    if (this.engineOsc && this.ctx) {
      try {
        this.engineOsc.stop(this.now() + 0.1);
        this.engineOsc.disconnect();
      } catch {
        // Oscillators can already be stopped during route changes.
      }
    }
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
  }

  // ---- Military music sequencer ----
  // A driving 100 BPM loop: low brass pulse + snare + hi-hat + occasional horn motif.
  startMusic() {
    const ctx = this.ensure();
    if (!ctx || this.musicOn || this.musicVolume <= 0) return;
    this.musicOn = true;
    this.step = 0;
    this.nextNoteTime = this.now() + 0.1;
    this.musicTimer = window.setInterval(() => this.scheduleMusic(), 40);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic() {
    try {
      const ctx = this.ensure();
      if (!ctx || !this.musicGain || !this.noiseBuffer) return;
      const SPB = 60 / 100 / 4; // seconds per 16th note at 100 BPM
      while (this.nextNoteTime < this.now() + 0.12) {
        this.playStep(this.step, this.nextNoteTime);
        this.nextNoteTime += SPB;
        this.step = (this.step + 1) % 64;
      }
    } catch {
      this.stopMusic();
    }
  }

  private playStep(step: number, t: number) {
    if (!this.ctx || !this.musicGain) return;
    const bass = [110, 110, 87.3, 87.3, 130.8, 130.8, 98, 98];
    const bassFreq = bass[Math.floor(step / 8) % bass.length];
    const m = this.musicGain;

    // Kick-ish pulse on quarter notes
    if (step % 4 === 0) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g).connect(m);
      osc.start(t);
      osc.stop(t + 0.2);
    }
    // Snare on 2 & 4
    if (step % 8 === 4) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.18, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      src.connect(f).connect(g).connect(m);
      src.start(t);
      src.stop(t + 0.12);
    }
    // Hat on every 8th
    if (step % 2 === 1) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      const f = this.ctx.createBiquadFilter();
      f.type = 'highpass';
      f.frequency.value = 7000;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(f).connect(g).connect(m);
      src.start(t);
      src.stop(t + 0.06);
    }
    // Deep brass pulse every 8th note (alternating pattern)
    if (step % 2 === 0) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = bassFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(m);
      osc.start(t);
      osc.stop(t + 0.24);
    }
    // Horn motif every 2 bars
    const motif = [440, 523.25, 659.25, 523.25];
    if (step % 32 === 0) {
      for (let i = 0; i < 4; i++) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = motif[i];
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 1200;
        const g = this.ctx.createGain();
        const tt = t + i * 0.24;
        g.gain.setValueAtTime(0.0001, tt);
        g.gain.exponentialRampToValueAtTime(0.07, tt + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.22);
        osc.connect(f).connect(g).connect(m);
        osc.start(tt);
        osc.stop(tt + 0.24);
      }
    }
  }
}

export const audio = new AudioEngine();
