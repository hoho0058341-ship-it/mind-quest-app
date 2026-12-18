class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(params: {
    freq: number;
    endFreq?: number;
    duration: number;
    type?: OscillatorType;
    gain?: number;
    delay?: number;
  }): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + (params.delay ?? 0);
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = params.type ?? 'sine';
      osc.frequency.setValueAtTime(params.freq, now);
      if (params.endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, params.endFreq), now + params.duration);
      }
      const peak = params.gain ?? 0.08;
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(peak, now + 0.015);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + params.duration);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + params.duration + 0.02);
    } catch {
      // Fail silently on restricted audio contexts
    }
  }

  playClick(): void {
    this.playTone({ freq: 520, endFreq: 420, duration: 0.06, type: 'triangle', gain: 0.045 });
  }

  playCorrect(): void {
    this.playTone({ freq: 523.25, duration: 0.14, type: 'sine', gain: 0.08, delay: 0 });
    this.playTone({ freq: 659.25, duration: 0.18, type: 'sine', gain: 0.08, delay: 0.07 });
    this.playTone({ freq: 783.99, duration: 0.28, type: 'sine', gain: 0.075, delay: 0.14 });
  }

  playWrong(): void {
    this.playTone({ freq: 240, endFreq: 175, duration: 0.18, type: 'triangle', gain: 0.07, delay: 0 });
    this.playTone({ freq: 185, endFreq: 138, duration: 0.24, type: 'triangle', gain: 0.065, delay: 0.09 });
  }

  playHint(): void {
    this.playTone({ freq: 620, duration: 0.12, type: 'sine', gain: 0.06, delay: 0 });
    this.playTone({ freq: 830, duration: 0.18, type: 'sine', gain: 0.055, delay: 0.08 });
  }

  playTick(): void {
    this.playTone({ freq: 880, duration: 0.035, type: 'square', gain: 0.018 });
  }

  playFinish(highScore: boolean): void {
    const notes = highScore ? [523.25, 659.25, 783.99, 1046.5] : [440, 523.25, 659.25];
    notes.forEach((freq, i) => {
      this.playTone({ freq, duration: 0.34, type: 'sine', gain: 0.075, delay: i * 0.1 });
    });
  }
}

export const soundEngine = new SoundEngine();
