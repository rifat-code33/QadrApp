import type { SoundPreset } from './types';

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

class SoundEngineClass {
  enabled = true;
  preset: SoundPreset = 'chime';
  ctx: AudioContext | null = null;

  getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const win = window as WindowWithWebkitAudio;
    if (!this.ctx && (window.AudioContext || win.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || win.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  triggerHaptic(ms = 18): void {
    if (typeof navigator === 'undefined') return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch {
      // Ignore unsupported vibrate
    }
  }

  playTone(
    freq = 520,
    duration = 0.14,
    type: OscillatorType = 'sine',
    gainVal = 0.08
  ): void {
    if (!this.enabled || typeof window === 'undefined') return;
    try {
      const ctx = this.getContext();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore AudioContext error
    }
  }

  playTap(): void {
    this.triggerHaptic(12);
    this.playTone(this.preset === 'soft' ? 420 : 560, 0.08, 'sine', 0.05);
  }

  playSuccess(): void {
    this.triggerHaptic(25);
    if (this.preset === 'bell') {
      this.playTone(660, 0.28, 'triangle', 0.09);
      setTimeout(() => this.playTone(880, 0.35, 'sine', 0.08), 110);
    } else {
      this.playTone(523.25, 0.18, 'sine', 0.08);
      setTimeout(() => this.playTone(659.25, 0.22, 'sine', 0.08), 90);
      setTimeout(() => this.playTone(783.99, 0.28, 'sine', 0.08), 180);
    }
  }

  playAlert(): void {
    this.triggerHaptic(30);
    this.playTone(390, 0.18, 'triangle', 0.08);
    setTimeout(() => this.playTone(330, 0.22, 'triangle', 0.07), 120);
  }
}

export const SoundEngine = new SoundEngineClass();
