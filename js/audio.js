/**
 * Procedural Web Audio synthesizer for Pocket Surgeon v2.
 * Zero external audio assets; lazily initializes AudioContext on user gesture
 * and fails silently in restricted or headless environments.
 */
export class AudioManager {
  /**
   * Create an AudioManager instance with default state.
   */
  constructor() {
    /** @type {AudioContext | null} */
    this.ctx = null;
    /** @type {boolean} */
    this.muted = false;
    /** @type {number} */
    this.heartbeatTimer = 0;
    /** @type {number} */
    this.lastSwabTime = -1000;
    /** @type {number} */
    this.lastScalpelTime = -1000;
    /** @type {number} */
    this.lastProximityTime = -1000;
  }

  /**
   * Return monotonic timestamp in milliseconds for SFX throttling.
   * @returns {number}
   * @private
   */
  _nowMs() {
    return typeof performance !== 'undefined' ? performance.now() : Date.now();
  }

  /**
   * Create a mono white-noise AudioBuffer of the given duration in seconds.
   * @param {number} duration
   * @returns {AudioBuffer | null}
   * @private
   */
  _createNoiseBuffer(duration) {
    if (!this.ctx) return null;
    try {
      const sampleRate = this.ctx.sampleRate || 44100;
      const frameCount = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < frameCount; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    } catch (_) {
      return null;
    }
  }

  /**
   * Lazily create the AudioContext and resume it if suspended.
   */
  unlock() {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        const promise = this.ctx.resume();
        if (promise && typeof promise.catch === 'function') {
          promise.catch(() => {});
        }
      }
    } catch (_) {}
  }

  /**
   * Toggle audio mute state.
   * @returns {boolean} The updated muted state.
   */
  toggleMute() {
    try {
      this.muted = !this.muted;
      return this.muted;
    } catch (_) {
      return this.muted;
    }
  }

  /**
   * Check whether audio is currently muted.
   * @returns {boolean} True when muted.
   */
  isMuted() {
    return Boolean(this.muted);
  }

  /**
   * Play a short oscillator tone with a smooth gain envelope.
   * @param {Object} opts
   * @param {OscillatorType} opts.type
   * @param {number} opts.freqStart
   * @param {number} [opts.freqEnd]
   * @param {number} opts.duration
   * @param {number} [opts.gain=0.12]
   * @param {number} [opts.delay=0]
   * @private
   */
  _playTone({ type, freqStart, freqEnd, duration, gain = 0.12, delay = 0 }) {
    if (this.muted || !this.ctx) return;
    try {
      const start = this.ctx.currentTime + delay;
      const stop = start + duration;
      const osc = this.ctx.createOscillator();
      const amp = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freqStart), start);
      if (typeof freqEnd === 'number' && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), stop);
      }

      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.linearRampToValueAtTime(gain, start + Math.min(0.008, duration * 0.25));
      amp.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc.connect(amp);
      amp.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(stop + 0.01);
    } catch (_) {}
  }

  /**
   * Play a crisp 680Hz UI click when selecting a surgical tool.
   */
  playToolSelect() {
    this._playTone({
      type: 'triangle',
      freqStart: 680,
      duration: 0.04,
      gain: 0.1,
    });
  }

  /**
   * Play a realistic dual-layer lub-dub low thump + ICU monitor ping.
   * @param {boolean} [critical=false] Whether stability or time is critical.
   */
  playHeartbeat(critical = false) {
    if (this.muted || !this.ctx) return;
    try {
      // Layer 1: Lub-dub low cardiac thump (70Hz -> 42Hz sine, 75ms + secondary dub)
      this._playTone({
        type: 'sine',
        freqStart: 70,
        freqEnd: 42,
        duration: 0.075,
        gain: critical ? 0.15 : 0.11,
        delay: 0,
      });
      this._playTone({
        type: 'sine',
        freqStart: 62,
        freqEnd: 38,
        duration: 0.065,
        gain: critical ? 0.1 : 0.07,
        delay: 0.13,
      });

      // Layer 2: ICU monitor ping (880Hz normal, 1080Hz critical, 80ms)
      this._playTone({
        type: 'sine',
        freqStart: critical ? 1080 : 880,
        duration: 0.08,
        gain: critical ? 0.095 : 0.06,
        delay: 0,
      });
    } catch (_) {}
  }

  /**
   * Advance the heartbeat monitor timer and trigger beats synced to BPM.
   * @param {number} dt Elapsed time in seconds.
   * @param {number} stability Current patient stability (0-100).
   * @param {number} timeLeft Remaining time in seconds.
   * @param {boolean} isPlaying Whether the game is actively playing.
   * @param {number} [bpm=75] Current patient heart rate in beats per minute.
   */
  updateHeartbeat(dt, stability, timeLeft, isPlaying, bpm = 75) {
    try {
      if (!isPlaying || this.muted) return;
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        const critical = stability < 35 || timeLeft < 15;
        this.playHeartbeat(critical);
        const safeBpm = typeof bpm === 'number' && Number.isFinite(bpm) ? bpm : 75;
        this.heartbeatTimer = 60 / Math.max(55, safeBpm);
      }
    } catch (_) {}
  }

  /**
   * Play a throttled (>=80ms) filtered white-noise antiseptic scrub (1300Hz -> 2200Hz bandpass).
   */
  playSwabWipe() {
    if (this.muted || !this.ctx) return;
    try {
      const nowMs = this._nowMs();
      if (nowMs - this.lastSwabTime < 80) return;
      this.lastSwabTime = nowMs;

      const duration = 0.075;
      const buffer = this._createNoiseBuffer(duration);
      if (!buffer) return;

      const start = this.ctx.currentTime;
      const stop = start + duration;
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(1.8, start);
      filter.frequency.setValueAtTime(1300, start);
      filter.frequency.exponentialRampToValueAtTime(2200, stop);

      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.linearRampToValueAtTime(0.14, start + 0.01);
      amp.gain.exponentialRampToValueAtTime(0.0001, stop);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(this.ctx.destination);
      src.start(start);
      src.stop(stop + 0.01);
    } catch (_) {}
  }

  /**
   * Play a bubbly ascending pop when a germ colony is fully sterilized.
   * @param {number} [combo=1] Current combo multiplier.
   */
  playGermPop(combo = 1) {
    if (this.muted || !this.ctx) return;
    try {
      const safeCombo = Math.max(1, Number(combo) || 1);
      const pitchMult = Math.min(1.5, 1 + (safeCombo - 1) * 0.08);
      this._playTone({
        type: 'sine',
        freqStart: 580,
        freqEnd: 1180 * pitchMult,
        duration: 0.095,
        gain: 0.13,
      });
    } catch (_) {}
  }

  /**
   * Play a throttled (>=65ms) surgical blade glide (2600Hz bandpass noise + sine harmonic, 55ms).
   * @param {number} [progress=0.5] Normalized incision progress (0-1).
   */
  playScalpelSlice(progress = 0.5) {
    if (this.muted || !this.ctx) return;
    try {
      const nowMs = this._nowMs();
      if (nowMs - this.lastScalpelTime < 65) return;
      this.lastScalpelTime = nowMs;

      const p = Math.max(0, Math.min(1, Number(progress) || 0));
      const duration = 0.055;
      const buffer = this._createNoiseBuffer(duration);
      if (buffer) {
        const start = this.ctx.currentTime;
        const stop = start + duration;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(2.6, start);
        filter.frequency.setValueAtTime(2600, start);

        const amp = this.ctx.createGain();
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.linearRampToValueAtTime(0.085, start + 0.008);
        amp.gain.exponentialRampToValueAtTime(0.0001, stop);

        src.connect(filter);
        filter.connect(amp);
        amp.connect(this.ctx.destination);
        src.start(start);
        src.stop(stop + 0.01);
      }

      this._playTone({
        type: 'sine',
        freqStart: 640 + 320 * p,
        duration,
        gain: 0.045,
      });
    } catch (_) {}
  }

  /**
   * Play a throttled (>=105ms) Geiger-like proximity warning tick near channel walls.
   * @param {number} [intensity=0.5] Normalized wall proximity intensity (0-1).
   */
  playProximityTick(intensity = 0.5) {
    if (this.muted || !this.ctx) return;
    try {
      const nowMs = this._nowMs();
      if (nowMs - this.lastProximityTime < 105) return;
      this.lastProximityTime = nowMs;

      const norm = Math.max(0, Math.min(1, Number(intensity) || 0));
      const freq = 1350 + 650 * norm;
      this._playTone({
        type: 'square',
        freqStart: freq,
        duration: 0.022,
        gain: 0.05,
      });
    } catch (_) {}
  }

  /**
   * Play a metallic stainless kidney-dish clink when an extracted shard drops into the tray.
   */
  playTrayClink() {
    if (this.muted || !this.ctx) return;
    try {
      const partials = [
        { freq: 2420, gain: 0.11, duration: 0.21 },
        { freq: 3790, gain: 0.075, duration: 0.21 },
        { freq: 5240, gain: 0.05, duration: 0.21 },
      ];
      for (const p of partials) {
        this._playTone({
          type: 'sine',
          freqStart: p.freq,
          duration: p.duration,
          gain: p.gain,
        });
      }
    } catch (_) {}
  }

  /**
   * Play a soothing pneumatic hiss (1800Hz -> 900Hz, 90ms) + healing major shimmer.
   */
  playBioGel() {
    if (this.muted || !this.ctx) return;
    try {
      const hissDuration = 0.09;
      const buffer = this._createNoiseBuffer(hissDuration);
      if (buffer) {
        const start = this.ctx.currentTime;
        const stop = start + hissDuration;
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1.5, start);
        filter.frequency.setValueAtTime(1800, start);
        filter.frequency.exponentialRampToValueAtTime(900, stop);

        const amp = this.ctx.createGain();
        amp.gain.setValueAtTime(0.0001, start);
        amp.gain.linearRampToValueAtTime(0.11, start + 0.012);
        amp.gain.exponentialRampToValueAtTime(0.0001, stop);

        src.connect(filter);
        filter.connect(amp);
        amp.connect(this.ctx.destination);
        src.start(start);
        src.stop(stop + 0.01);
      }

      const shimmerNotes = [523.25, 659.25, 987.77];
      shimmerNotes.forEach((freq, idx) => {
        this._playTone({
          type: 'sine',
          freqStart: freq,
          duration: 0.22,
          gain: 0.09,
          delay: 0.02 + idx * 0.045,
        });
      });
    } catch (_) {}
  }

  /**
   * Play a classic dissonant dual-oscillator Operation buzz (110Hz saw + 116Hz square, 260ms).
   */
  playBuzzer() {
    if (this.muted || !this.ctx) return;
    try {
      const duration = 0.26;
      const start = this.ctx.currentTime;
      const stop = start + duration;

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(110, start);

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(116, start);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, start);

      const amp = this.ctx.createGain();
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.linearRampToValueAtTime(0.14, start + 0.012);
      amp.gain.setValueAtTime(0.14, stop - 0.04);
      amp.gain.exponentialRampToValueAtTime(0.0001, stop);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(amp);
      amp.connect(this.ctx.destination);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(stop + 0.01);
      osc2.stop(stop + 0.01);
    } catch (_) {}
  }

  /**
   * Play a suture thread-pull sweep, plus a crisp knot-snap when completed.
   * @param {number} [progress=1] Normalized suture completion (0-1).
   * @param {boolean} [completed=false] Whether the stitch was knotted shut.
   */
  playSutureZip(progress = 1, completed = false) {
    if (this.muted || !this.ctx) return;
    try {
      const p = Math.max(0, Math.min(1, Number(progress) || 0));
      this._playTone({
        type: 'triangle',
        freqStart: 520,
        freqEnd: 920 + 380 * p,
        duration: 0.08,
        gain: 0.11,
      });

      if (completed === true) {
        this._playTone({
          type: 'sine',
          freqStart: 1320,
          duration: 0.045,
          gain: 0.12,
          delay: 0.055,
        });
      }
    } catch (_) {}
  }

  /**
   * Play a 2-note chime when advancing to the next surgical step.
   */
  playStepComplete() {
    this._playTone({ type: 'sine', freqStart: 523.25, duration: 0.12, gain: 0.12, delay: 0 });
    this._playTone({ type: 'sine', freqStart: 783.99, duration: 0.18, gain: 0.12, delay: 0.09 });
  }

  /**
   * Play a 4-note major arpeggio when the surgery succeeds.
   */
  playWinJingle() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this._playTone({
        type: 'triangle',
        freqStart: freq,
        duration: idx === notes.length - 1 ? 0.3 : 0.14,
        gain: 0.13,
        delay: idx * 0.09,
      });
    });
  }

  /**
   * Play a 3-note descending minor motif followed by a flatline tone on failure.
   */
  playLoseJingle() {
    const notes = [440, 349.23, 293.66];
    notes.forEach((freq, idx) => {
      this._playTone({
        type: 'triangle',
        freqStart: freq,
        duration: 0.15,
        gain: 0.12,
        delay: idx * 0.14,
      });
    });
    this._playTone({
      type: 'sine',
      freqStart: 440,
      duration: 0.45,
      gain: 0.1,
      delay: notes.length * 0.14 + 0.04,
    });
  }
}
