/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynth {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private bgmInterval: any = null;
  private bgmStep: number = 0;
  private bgmPlaying: boolean = false;

  constructor() {
    // Audio Context is initialized lazily upon user interaction
  }

  private initCtx() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.bgmPlaying) {
      this.stopBGM();
    } else if (!this.isMuted && !this.bgmPlaying) {
      this.startBGM();
    }
    return this.isMuted;
  }

  getMuted() {
    return this.isMuted;
  }

  playLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  }

  playDoubleLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // First shot
    this.playLaser();
    // Micro delay second shot
    setTimeout(() => {
      if (!this.isMuted) this.playLaser();
    }, 50);
  }

  playTripleLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    this.playLaser();
    setTimeout(() => {
      if (!this.isMuted) this.playLaser();
    }, 40);
    setTimeout(() => {
      if (!this.isMuted) this.playLaser();
    }, 80);
  }

  playHeavyLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(80, this.ctx.currentTime + 0.3);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.3);
  }

  playEnemyLaser() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  }

  playExplosion(type: 'small' | 'large' | 'boss') {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const duration = type === 'small' ? 0.2 : type === 'large' ? 0.4 : 1.2;
    const volume = type === 'small' ? 0.12 : type === 'large' ? 0.25 : 0.45;

    // Noise buffer generation
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noiseNode = this.ctx.createBufferSource();
    noiseNode.buffer = buffer;

    // Filter noise for boom texture
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'small' ? 300 : type === 'large' ? 150 : 80, this.ctx.currentTime);
    if (type === 'boss') {
      filter.frequency.exponentialRampToValueAtTime(20, this.ctx.currentTime + duration);
    }

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    gainNode.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + duration);

    noiseNode.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(this.ctx.destination);

    noiseNode.start();
    noiseNode.stop(this.ctx.currentTime + duration);

    // Add high oscillator sweep for boss explosions
    if (type === 'boss') {
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, this.ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.8);
      oscGain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      oscGain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.8);
      osc.connect(oscGain);
      oscGain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.8);
    }
  }

  playPowerup() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    const now = this.ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
      gain.gain.linearRampToValueAtTime(0.001, now + idx * 0.08 + 0.15);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.2);
    });
  }

  playDamage() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.setValueAtTime(100, this.ctx.currentTime + 0.08);
    osc.frequency.setValueAtTime(60, this.ctx.currentTime + 0.16);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.22);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.22);
  }

  playShieldHit() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(450, this.ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.12);
  }

  playBombBlast() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode1 = this.ctx.createGain();
    const gainNode2 = this.ctx.createGain();

    const now = this.ctx.currentTime;

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(120, now);
    osc1.frequency.exponentialRampToValueAtTime(30, now + 1.0);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(150, now);
    osc2.frequency.exponentialRampToValueAtTime(20, now + 1.2);

    gainNode1.gain.setValueAtTime(0.25, now);
    gainNode1.gain.exponentialRampToValueAtTime(0.001, now + 1.0);

    gainNode2.gain.setValueAtTime(0.25, now);
    gainNode2.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    osc1.connect(gainNode1);
    gainNode1.connect(this.ctx.destination);

    osc2.connect(gainNode2);
    gainNode2.connect(this.ctx.destination);

    osc1.start();
    osc2.start();

    osc1.stop(now + 1.0);
    osc2.stop(now + 1.2);
  }

  playBossWarning() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx) return;

    // Play three distinct hazard alerts
    const now = this.ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now + i * 0.4);
      osc.frequency.setValueAtTime(440, now + i * 0.4 + 0.2);

      gain.gain.setValueAtTime(0.12, now + i * 0.4);
      gain.gain.linearRampToValueAtTime(0, now + i * 0.4 + 0.38);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + i * 0.4);
      osc.stop(now + i * 0.4 + 0.4);
    }
  }

  startBGM() {
    if (this.isMuted) return;
    this.initCtx();
    if (!this.ctx || this.bgmPlaying) return;

    this.bgmPlaying = true;
    this.bgmStep = 0;

    // Simple procedural synthwave baseline chord loop
    // Plays notes every 200ms
    const tempo = 240; // Beat interval in ms
    
    // Simple 4-chord bass progression: Am (A,A,A,A) -> F (F,F,F,F) -> C (C,C,C,C) -> G (G,G,G,G)
    const prog = [
      110, 110, 110, 110, // A2 (8th notes-ish)
      110, 110, 110, 130.81, // A2 -> C3
      87.31, 87.31, 87.31, 87.31, // F2
      87.31, 87.31, 87.31, 104.82, // F2 -> G#2
      130.81, 130.81, 130.81, 130.81, // C3
      130.81, 130.81, 130.81, 146.83, // C3 -> D3
      97.99, 97.99, 97.99, 97.99, // G2
      97.99, 97.99, 146.83, 196.00 // G2 -> D3 -> G3
    ];

    this.bgmInterval = setInterval(() => {
      if (this.isMuted || !this.ctx) return;
      
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      const noteHz = prog[this.bgmStep % prog.length];
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(noteHz, now);
      
      // Plucky synth filter-like envelope
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (tempo / 1000) * 0.9);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(now);
      osc.stop(now + tempo / 1000);
      
      // Melody addition on offbeat sometimes
      if (this.bgmStep % 8 === 2 || this.bgmStep % 8 === 5) {
        const melOsc = this.ctx.createOscillator();
        const melGain = this.ctx.createGain();
        
        // Pick melody note matching chord scale (A minor pentatonic)
        const scale = [220, 261.63, 293.66, 329.63, 392.00, 440];
        const randomMelNote = scale[Math.floor(Math.sin(this.bgmStep) * 3 + 3) % scale.length];
        
        melOsc.type = 'sine';
        melOsc.frequency.setValueAtTime(randomMelNote, now);
        
        melGain.gain.setValueAtTime(0.02, now);
        melGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        
        melOsc.connect(melGain);
        melGain.connect(this.ctx.destination);
        melOsc.start(now);
        melOsc.stop(now + 0.2);
      }

      this.bgmStep++;
    }, tempo);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmInterval) {
      clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }
}

export const audio = new AudioSynth();
