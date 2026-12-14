export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
  }

  unlockAndToggle() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.enabled = !this.enabled;
    return this.enabled;
  }

  playTone(freq = 440, duration = 0.09, type = 'sine', gainVal = 0.08) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Ignora erro de áudio em navegadores restritivos
    }
  }

  playTap() {
    this.playTone(520, 0.05, 'triangle', 0.05);
  }

  playSplash() {
    this.playTone(210, 0.18, 'sine', 0.1);
    setTimeout(() => this.playTone(320, 0.14, 'sine', 0.07), 70);
  }

  playPlace() {
    this.playTone(180, 0.08, 'square', 0.04);
  }

  playPlant() {
    this.playTone(390, 0.08, 'triangle', 0.06);
  }
}
