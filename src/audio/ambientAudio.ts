// Gentle Web Audio API soundscape: lapping lake water + soft wind chimes

const PENTATONIC_FREQS = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66]; // D5, E5, F#5, A5, B5, D6

export class AmbientLakeAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private waterGain: GainNode | null = null;
  private chimeTimer: number | null = null;
  private isEnabled = false;

  public toggle(): boolean {
    if (this.isEnabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.isEnabled;
  }

  public enable(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.setupWaterLayer();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.isEnabled = true;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.45, now, 0.45);
    }

    this.scheduleNextBreezeChime();
    // Play a subtle welcoming chime note
    this.playChimeNote(PENTATONIC_FREQS[1], 0.07);
  }

  public disable(): void {
    this.isEnabled = false;
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
    }
  }

  public getEnabled(): boolean {
    return this.isEnabled;
  }

  public playRipplePlink(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 390 + Math.random() * 90;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.38, now + 0.11);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playLandmarkChime(): void {
    if (!this.isEnabled || !this.ctx || !this.masterGain) return;
    const indices = [0, 2, 4];
    indices.forEach((idx, step) => {
      const freq = PENTATONIC_FREQS[(idx + Math.floor(Math.random() * 2)) % PENTATONIC_FREQS.length];
      window.setTimeout(() => {
        if (this.isEnabled) {
          this.playChimeNote(freq, 0.065);
        }
      }, step * 150);
    });
  }

  public destroy(): void {
    this.disable();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }

  private setupWaterLayer(): void {
    if (!this.ctx || !this.masterGain) return;

    // Synthesize 4 seconds of soft pink/brown noise for seamless looping
    const sampleRate = this.ctx.sampleRate;
    const bufferSize = sampleRate * 4;
    const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      const pink = b0 + b1 + b2 + white * 0.1848;
      // Smooth blend toward brown noise for deeper calm lake character
      lastOut = (lastOut + 0.04 * (pink * 0.06)) / 1.04;
      data[i] = lastOut * 2.4;
    }

    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    noiseSource.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 380;
    lowpass.Q.value = 0.7;

    this.waterGain = this.ctx.createGain();
    this.waterGain.gain.value = 0.22;

    // Gentle LFO modulating filter cutoff to emulate slow lapping waves
    const filterLfo = this.ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.value = 0.13;
    const filterLfoDepth = this.ctx.createGain();
    filterLfoDepth.gain.value = 145;
    filterLfo.connect(filterLfoDepth);
    filterLfoDepth.connect(lowpass.frequency);

    // Second slow LFO modulating amplitude gently
    const ampLfo = this.ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.value = 0.19;
    const ampLfoDepth = this.ctx.createGain();
    ampLfoDepth.gain.value = 0.075;
    ampLfo.connect(ampLfoDepth);
    ampLfoDepth.connect(this.waterGain.gain);

    noiseSource.connect(lowpass);
    lowpass.connect(this.waterGain);
    this.waterGain.connect(this.masterGain);

    noiseSource.start();
    filterLfo.start();
    ampLfo.start();
  }

  private playChimeNote(freq: number, peakGain = 0.055): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const oscMain = this.ctx.createOscillator();
    const oscShimmer = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();
    const shimmerGain = this.ctx.createGain();

    oscMain.type = 'sine';
    oscMain.frequency.setValueAtTime(freq, now);

    oscShimmer.type = 'triangle';
    oscShimmer.frequency.setValueAtTime(freq * 2.002, now);
    shimmerGain.gain.setValueAtTime(0.18, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(peakGain, now + 0.03);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

    oscMain.connect(noteGain);
    oscShimmer.connect(shimmerGain);
    shimmerGain.connect(noteGain);
    noteGain.connect(this.masterGain);

    oscMain.start(now);
    oscShimmer.start(now);
    oscMain.stop(now + 2.7);
    oscShimmer.stop(now + 2.7);
  }

  private scheduleNextBreezeChime(): void {
    if (!this.isEnabled) return;
    const delay = 6500 + Math.random() * 7500;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.isEnabled) return;
      const freq = PENTATONIC_FREQS[Math.floor(Math.random() * PENTATONIC_FREQS.length)];
      this.playChimeNote(freq, 0.042);
      if (Math.random() > 0.45) {
        const secondFreq = PENTATONIC_FREQS[Math.floor(Math.random() * PENTATONIC_FREQS.length)];
        window.setTimeout(() => {
          if (this.isEnabled) this.playChimeNote(secondFreq, 0.032);
        }, 280);
      }
      this.scheduleNextBreezeChime();
    }, delay);
  }
}
