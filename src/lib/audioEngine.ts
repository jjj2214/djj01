type ZoneWeights = {
  forest: number;
  fire: number;
  ocean: number;
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private forestGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private clickGain: GainNode | null = null;
  private forestFilter: BiquadFilterNode | null = null;
  private fireFilter: BiquadFilterNode | null = null;
  private oceanFilter: BiquadFilterNode | null = null;
  private oceanLfo: OscillatorNode | null = null;
  private oceanLfoGain: GainNode | null = null;
  private fireCrackleInterval: number | null = null;
  private initialized = false;

  async init() {
    if (this.initialized) return;

    this.ctx = new AudioContext();
    await this.ctx.resume();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.6;
    this.masterGain.connect(this.ctx.destination);

    this.clickGain = this.ctx.createGain();
    this.clickGain.gain.value = 1.0;
    this.clickGain.connect(this.masterGain);

    this.forestGain = this.ctx.createGain();
    this.forestGain.gain.value = 0;
    this.forestGain.connect(this.clickGain);

    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    this.fireGain.connect(this.clickGain);

    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0;
    this.oceanGain.connect(this.clickGain);

    this.createForestSound();
    this.createFireSound();
    this.createOceanSound();

    this.initialized = true;
  }

  private createNoiseBuffer(duration: number): AudioBuffer {
    const ctx = this.ctx!;
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * duration;
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let channel = 0; channel < 2; channel++) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    return buffer;
  }

  private createLoopingNoise(buffer: AudioBuffer): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start();
    return source;
  }

  private createForestSound() {
    const ctx = this.ctx!;

    const noiseBuffer = this.createNoiseBuffer(4);
    const noise = this.createLoopingNoise(noiseBuffer);

    this.forestFilter = ctx.createBiquadFilter();
    this.forestFilter.type = 'bandpass';
    this.forestFilter.frequency.value = 2800;
    this.forestFilter.Q.value = 0.4;

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 800;

    noise.connect(this.forestFilter);
    this.forestFilter.connect(highpass);
    highpass.connect(this.forestGain!);

    this.startRainDrops();
  }

  private startRainDrops() {
    const ctx = this.ctx!;
    const scheduleDrop = () => {
      if (!this.ctx || !this.forestGain) return;
      const now = ctx.currentTime;
      const count = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < count; i++) {
        const osc = ctx.createOscillator();
        const dropGain = ctx.createGain();
        const dropFilter = ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.value = 2000 + Math.random() * 4000;

        dropFilter.type = 'bandpass';
        dropFilter.frequency.value = osc.frequency.value;
        dropFilter.Q.value = 5;

        const vol = 0.008 + Math.random() * 0.015;
        const delay = Math.random() * 0.3;
        dropGain.gain.setValueAtTime(0, now + delay);
        dropGain.gain.linearRampToValueAtTime(vol, now + delay + 0.003);
        dropGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.04 + Math.random() * 0.03);

        osc.connect(dropFilter);
        dropFilter.connect(dropGain);
        dropGain.connect(this.forestGain);

        osc.start(now + delay);
        osc.stop(now + delay + 0.1);
      }

      const next = 50 + Math.random() * 200;
      this.fireCrackleInterval = window.setTimeout(scheduleDrop, next);
    };
    scheduleDrop();
  }

  private createFireSound() {
    const ctx = this.ctx!;

    const noiseBuffer = this.createNoiseBuffer(2);
    const noise = this.createLoopingNoise(noiseBuffer);

    this.fireFilter = ctx.createBiquadFilter();
    this.fireFilter.type = 'highpass';
    this.fireFilter.frequency.value = 1200;
    this.fireFilter.Q.value = 0.3;

    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 2500;
    bandpass.Q.value = 0.8;

    noise.connect(this.fireFilter);
    this.fireFilter.connect(bandpass);
    bandpass.connect(this.fireGain!);

    this.startCrackles();
  }

  private crackleTimeouts: number[] = [];

  private startCrackles() {
    const ctx = this.ctx!;
    const scheduleCrackle = () => {
      if (!this.ctx || !this.fireGain) return;
      const now = ctx.currentTime;

      const burstCount = Math.floor(Math.random() * 3) + 1;
      for (let b = 0; b < burstCount; b++) {
        const burstBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate);
        const data = burstBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.15));
        }

        const burst = ctx.createBufferSource();
        burst.buffer = burstBuffer;

        const burstGain = ctx.createGain();
        const vol = 0.03 + Math.random() * 0.08;
        burstGain.gain.value = vol;

        const burstFilter = ctx.createBiquadFilter();
        burstFilter.type = 'highpass';
        burstFilter.frequency.value = 1500 + Math.random() * 2000;

        burst.connect(burstFilter);
        burstFilter.connect(burstGain);
        burstGain.connect(this.fireGain);

        const delay = Math.random() * 0.15;
        burst.start(now + delay);
      }

      const next = 100 + Math.random() * 400;
      const t = window.setTimeout(scheduleCrackle, next);
      this.crackleTimeouts.push(t);
    };
    scheduleCrackle();
  }

  private createOceanSound() {
    const ctx = this.ctx!;

    const noiseBuffer = this.createNoiseBuffer(6);
    const noise = this.createLoopingNoise(noiseBuffer);

    this.oceanFilter = ctx.createBiquadFilter();
    this.oceanFilter.type = 'lowpass';
    this.oceanFilter.frequency.value = 600;
    this.oceanFilter.Q.value = 0.5;

    noise.connect(this.oceanFilter);
    this.oceanFilter.connect(this.oceanGain!);

    this.oceanLfo = ctx.createOscillator();
    this.oceanLfo.type = 'sine';
    this.oceanLfo.frequency.value = 0.12;

    this.oceanLfoGain = ctx.createGain();
    this.oceanLfoGain.gain.value = 0.3;

    this.oceanLfo.connect(this.oceanLfoGain);
    this.oceanLfoGain.connect(this.oceanGain!.gain);
    this.oceanLfo.start();
  }

  updateWeights(weights: ZoneWeights) {
    if (!this.ctx || !this.initialized) return;
    const t = this.ctx.currentTime;
    const smooth = 0.08;

    this.forestGain?.gain.setTargetAtTime(weights.forest, t, smooth);
    this.fireGain?.gain.setTargetAtTime(weights.fire, t, smooth);
    this.oceanGain?.gain.setTargetAtTime(weights.ocean, t, smooth);
  }

  updateYAxis(y: number) {
    if (!this.ctx || !this.initialized) return;
    const t = this.ctx.currentTime;
    const smooth = 0.1;

    if (this.forestFilter) {
      this.forestFilter.frequency.setTargetAtTime(1500 + y * 3000, t, smooth);
    }
    if (this.fireFilter) {
      this.fireFilter.frequency.setTargetAtTime(800 + y * 2000, t, smooth);
    }
    if (this.oceanFilter) {
      this.oceanFilter.frequency.setTargetAtTime(200 + y * 800, t, smooth);
    }
  }

  setClickBoost(pressed: boolean) {
    if (!this.ctx || !this.clickGain) return;
    const t = this.ctx.currentTime;
    this.clickGain.gain.setTargetAtTime(pressed ? 1.8 : 1.0, t, 0.05);
  }

  destroy() {
    this.crackleTimeouts.forEach(clearTimeout);
    if (this.fireCrackleInterval) clearTimeout(this.fireCrackleInterval);
    this.ctx?.close();
    this.initialized = false;
  }
}

export function computeZoneWeights(x: number): ZoneWeights {
  const sigma = 0.12;
  const forest = Math.exp(-((x - 0) ** 2) / (2 * sigma * sigma));
  const fire = Math.exp(-((x - 0.5) ** 2) / (2 * sigma * sigma));
  const ocean = Math.exp(-((x - 1) ** 2) / (2 * sigma * sigma));
  const total = forest + fire + ocean || 1;
  return {
    forest: forest / total,
    fire: fire / total,
    ocean: ocean / total,
  };
}
