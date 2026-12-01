// All of EMBERFALL's sound is synthesised with WebAudio: short oscillator
// bleeps and filtered noise bursts, no audio files at all. The context is
// created lazily on the first user gesture (browsers block audio before one),
// and every effect is a small helper so the game code reads like the sound
// it wants: sfx.shoot(), sfx.collect(combo), sfx.explode(), ...
export class Sfx {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.lastShotAt = 0;
  }

  /** Create (or resume) the audio context. Call from a user gesture. */
  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.context) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.32;
    return this.muted;
  }

  /** A tone: oscillator from `fromHz` to `toHz` over `seconds`, then silence. */
  tone({ fromHz, toHz = fromHz, seconds = 0.1, type = 'square', volume = 0.5, when = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(fromHz, start);
    if (toHz !== fromHz) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.02);
  }

  /** A burst of filtered noise, for explosions and impacts. */
  noise({ seconds = 0.25, volume = 0.5, lowHz = 400, when = 0 }) {
    if (!this.context || this.muted) return;
    const start = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowHz;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  /** The auto-fire blip. Throttled so a full second of firing stays light. */
  shoot() {
    const now = performance.now();
    if (now - this.lastShotAt < 70) return;
    this.lastShotAt = now;
    this.tone({ fromHz: 880, toHz: 520, seconds: 0.06, type: 'square', volume: 0.12 });
  }

  /** An ember caught: a chime that climbs with the combo step. */
  collect(comboStep) {
    const base = 523 * Math.pow(2, Math.min(comboStep, 8) / 12);
    this.tone({ fromHz: base, seconds: 0.12, type: 'sine', volume: 0.35 });
    this.tone({ fromHz: base * 1.5, seconds: 0.14, type: 'sine', volume: 0.25, when: 0.05 });
  }

  /** An enemy destroyed: a pop plus a short noise burst. */
  explode() {
    this.tone({ fromHz: 220, toHz: 40, seconds: 0.22, type: 'sawtooth', volume: 0.35 });
    this.noise({ seconds: 0.22, volume: 0.3, lowHz: 900 });
  }

  /** The player is hit: a low thud and a longer burst. */
  hit() {
    this.tone({ fromHz: 160, toHz: 30, seconds: 0.4, type: 'sawtooth', volume: 0.5 });
    this.noise({ seconds: 0.4, volume: 0.4, lowHz: 500 });
  }

  /** The nova bomb: a rising sweep, then a deep boom. */
  nova() {
    this.tone({ fromHz: 200, toHz: 1400, seconds: 0.35, type: 'sawtooth', volume: 0.3 });
    this.tone({ fromHz: 90, toHz: 28, seconds: 0.6, type: 'sine', volume: 0.55, when: 0.3 });
    this.noise({ seconds: 0.55, volume: 0.4, lowHz: 700, when: 0.3 });
  }

  /** A wave cleared: a short three-note fanfare. */
  waveClear() {
    [523, 659, 784].forEach((hz, i) => {
      this.tone({ fromHz: hz, seconds: 0.16, type: 'triangle', volume: 0.35, when: i * 0.09 });
    });
  }

  /** Game over: four descending notes. */
  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) => {
      this.tone({ fromHz: hz, seconds: 0.28, type: 'triangle', volume: 0.35, when: i * 0.16 });
    });
  }
}
