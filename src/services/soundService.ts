/**
 * Synthesized 3D Arcade & Mobile Game Sound Engine using Web Audio API.
 * Works across mobile & desktop browsers without external MP3 failures.
 */

class SoundService {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private volume: number = 0.75;
  private vibrationEnabled: boolean = true;

  constructor() {
    try {
      const savedMute = localStorage.getItem('greedy_cat_muted');
      if (savedMute !== null) {
        this.muted = JSON.parse(savedMute);
      }
      const savedVol = localStorage.getItem('greedy_cat_volume');
      if (savedVol !== null) {
        this.volume = Number(savedVol);
      }
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    try {
      localStorage.setItem('greedy_cat_muted', JSON.stringify(mute));
    } catch {
      // ignore
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    if (!this.muted) {
      this.playClick();
    }
    return this.muted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    try {
      localStorage.setItem('greedy_cat_volume', String(this.volume));
    } catch {
      // ignore
    }
  }

  public isVibrationEnabled(): boolean {
    return this.vibrationEnabled;
  }

  public setVibrationEnabled(enabled: boolean): void {
    this.vibrationEnabled = enabled;
  }

  public toggleVibration(): boolean {
    this.vibrationEnabled = !this.vibrationEnabled;
    if (this.vibrationEnabled) {
      this.vibrate(25);
    }
    return this.vibrationEnabled;
  }

  public playButtonClick(): void {
    this.playClick();
  }

  public playChipPlace(): void {
    this.playChipSelect();
    this.vibrate(10);
  }

  public vibrate(pattern: number | number[]): void {
    if (!this.vibrationEnabled) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch {
      // ignore on unsupported devices
    }
  }

  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);

    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playChipSelect(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(1680, now + 0.055);

    gain.gain.setValueAtTime(0.22 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playPlateBet(plateIndex: number = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
    const freq = scale[plateIndex % scale.length];
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.09);

    gain.gain.setValueAtTime(0.26 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
    this.vibrate(12);
  }

  /**
   * Plays a crisp marimba/light-chaser tick as the wheel spotlight moves from dish to dish.
   * @param progress 0 (start of spin) to 1 (landing)
   */
  public playWheelTick(progress: number = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Pitch rises slightly then settles cleanly as wheel decelerates
    const baseFreq = 420 + (1 - progress) * 260;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.045);

    gain.gain.setValueAtTime(0.22 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playWin(isBigWin: boolean = false): void {
    const ctx = this.getContext();
    this.vibrate(isBigWin ? [60, 40, 100, 40, 160] : [45, 30, 80]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = isBigWin
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
      : [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startTime = now + idx * 0.085;
      const duration = idx === notes.length - 1 ? 0.45 : 0.16;

      osc.frequency.setValueAtTime(freq, startTime);
      gain.gain.setValueAtTime(0.28 * this.volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    });
  }

  public playLoss(): void {
    const ctx = this.getContext();
    this.vibrate(35);
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [392.0, 349.23, 311.13];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const startTime = now + idx * 0.12;
      osc.frequency.setValueAtTime(freq, startTime);
      osc.frequency.linearRampToValueAtTime(freq * 0.92, startTime + 0.14);

      gain.gain.setValueAtTime(0.2 * this.volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.18);
    });
  }

  public playChestOpen(): void {
    const ctx = this.getContext();
    this.vibrate([30, 30, 90]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const chord = [587.33, 739.99, 880, 1174.66, 1479.98];
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.06;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.25 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.37);
    });
  }

  /**
   * Cute synthesized Cat Meow + Purr when clicking/interacting with the Greedy Cat
   */
  public playCatMeow(): void {
    const ctx = this.getContext();
    this.vibrate([20, 30, 20]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    subOsc.type = 'sine';

    // Expressive "Meee-ow!" pitch contour
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(1120, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.34);

    subOsc.frequency.setValueAtTime(270, now);
    subOsc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    subOsc.frequency.exponentialRampToValueAtTime(340, now + 0.34);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.26 * this.volume, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    osc.connect(gain);
    subOsc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 0.38);
    subOsc.stop(now + 0.38);
  }

  /**
   * Soft playful purr trill when hovering over the Greedy Cat
   */
  public playCatPurr(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.12 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }

  /**
   * Distinct futuristic casino power-up sweep for the Lucky Spin Coin Mini-Game
   */
  public playLuckySpinStart(): void {
    const ctx = this.getContext();
    this.vibrate([25, 20, 40]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.28);

    gain.gain.setValueAtTime(0.18 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /**
   * Metallic crystal peg click unique to the Lucky Spin Mini-Game wheel
   */
  public playLuckySpinPeg(progress: number = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();

    const freq = 780 + (1 - progress) * 420;
    osc.type = 'triangle';
    harmonic.type = 'sine';

    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.04);

    harmonic.frequency.setValueAtTime(freq * 1.5, now);
    harmonic.frequency.exponentialRampToValueAtTime(freq * 1.1, now + 0.04);

    gain.gain.setValueAtTime(0.2 * this.volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(gain);
    harmonic.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 0.05);
    harmonic.stop(now + 0.05);
  }

  /**
   * Celebratory multi-stage jackpot fanfare for the Lucky Spin Mini-Game
   */
  public playLuckySpinJackpot(isMega: boolean = false): void {
    const ctx = this.getContext();
    this.vibrate(isMega ? [70, 30, 120, 30, 200] : [45, 25, 90]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = isMega
      ? [587.33, 739.99, 880, 1174.66, 1479.98, 1760, 2349.32]
      : [523.25, 659.25, 783.99, 1046.5, 1318.5];

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + i * 0.07;
      const dur = i === notes.length - 1 ? 0.55 : 0.18;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.26 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    });
  }

  /**
   * Celestial harp glissando when the Golden Fish Jackpot appears on the wheel dishes
   */
  public playJackpotFishAppear(): void {
    const ctx = this.getContext();
    this.vibrate([40, 20, 60]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const chimeFreqs = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0];
    chimeFreqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.22 * this.volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  /**
   * Massive celebratory fanfare with coin resonance when winning the 100x Golden Fish Jackpot
   */
  public playGoldenFishJackpotWin(): void {
    const ctx = this.getContext();
    this.vibrate([100, 40, 150, 40, 250, 50, 400]);
    if (!ctx) return;

    const now = ctx.currentTime;
    // Ascending royal brass chords
    const chord1 = [440, 554.37, 659.25, 880];
    const chord2 = [587.33, 739.99, 880, 1174.66];
    const chord3 = [880, 1108.73, 1318.51, 1760, 2093.0];

    const playChord = (freqs: number[], startTime: number, duration: number) => {
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, startTime);
        gain.gain.setValueAtTime(0.2 * this.volume, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.05);
      });
    };

    playChord(chord1, now, 0.22);
    playChord(chord2, now + 0.2, 0.24);
    playChord(chord3, now + 0.42, 0.95);
  }

  /**
   * Magical sparkly synthesized chime for triggering the "Lucky Treat" bonus round
   */
  public playLuckyTreatTrigger(): void {
    const ctx = this.getContext();
    this.vibrate([30, 40, 30, 100]);
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [880, 1108.73, 1318.51, 1760, 2093, 2637.02];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const start = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, start + 0.2);
      
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.25 * this.volume, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }
}

export const soundService = new SoundService();

