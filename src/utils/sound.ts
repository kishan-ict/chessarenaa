// Zero-cost Web Audio API chess sound synthesizer
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.15,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  move() {
    this.playTone(220, 0.06, 'triangle', 0.18, 140);
  }

  capture() {
    this.playTone(320, 0.09, 'sawtooth', 0.15, 110);
  }

  check() {
    this.playTone(540, 0.12, 'square', 0.12, 420);
  }

  castle() {
    this.playTone(240, 0.05, 'triangle', 0.15, 160);
    setTimeout(() => this.playTone(280, 0.06, 'triangle', 0.15, 180), 65);
  }

  promote() {
    this.playTone(440, 0.08, 'sine', 0.14);
    setTimeout(() => this.playTone(660, 0.14, 'sine', 0.14), 70);
  }

  gameStart() {
    this.playTone(330, 0.08, 'sine', 0.14);
    setTimeout(() => this.playTone(440, 0.12, 'sine', 0.14), 80);
  }

  gameEnd() {
    this.playTone(440, 0.1, 'sine', 0.14);
    setTimeout(() => this.playTone(349, 0.18, 'sine', 0.14), 100);
  }

  illegal() {
    this.playTone(150, 0.12, 'sawtooth', 0.12, 100);
  }

  puzzleCorrect() {
    this.playTone(523.25, 0.08, 'sine', 0.14);
    setTimeout(() => this.playTone(659.25, 0.12, 'sine', 0.14), 80);
  }

  puzzleWrong() {
    this.playTone(200, 0.15, 'sawtooth', 0.12, 130);
  }

  lowTime() {
    this.playTone(880, 0.05, 'sine', 0.08);
  }
}

export const soundEngine = new SoundEngine();
