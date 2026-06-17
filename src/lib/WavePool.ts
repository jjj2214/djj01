const WAVE_COLORS = ['45, 212, 191', '80, 180, 230', '30, 160, 220', '100, 200, 255', '20, 140, 200'];

interface WaveParticle {
  x: number;
  baseY: number;
  layer: number;
  phase: number;
  baseAmp: number;
  vx: number;
  size: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  colorIdx: number;
  oscillationSpeed: number;
}

export class WavePool {
  private particles: WaveParticle[] = [];
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private maxParticles = 500;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  spawn(oceanWeight: number) {
    const count = Math.floor(oceanWeight * 7);

    for (let i = 0; i < count && this.particles.length < this.maxParticles; i++) {
      const layer = Math.floor(Math.random() * 4);
      this.particles.push({
        x: this.width * 0.62 + Math.random() * this.width * 0.4,
        baseY: this.height * (0.2 + layer * 0.2),
        layer,
        phase: Math.random() * Math.PI * 2,
        baseAmp: 10 + Math.random() * 35,
        vx: 0.4 + Math.random() * 0.6 + layer * 0.15,
        size: 1.5 + Math.random() * 3.5,
        alpha: 0.15 + Math.random() * 0.35,
        maxAlpha: 0.15 + Math.random() * 0.35,
        life: 220 + Math.random() * 180,
        maxLife: 220 + Math.random() * 180,
        colorIdx: Math.floor(Math.random() * WAVE_COLORS.length),
        oscillationSpeed: 0.015 + Math.random() * 0.02 + layer * 0.005,
      });
    }
  }

  update(mouseY: number) {
    const ampModifier = 0.4 + mouseY * 1.6;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.phase += p.oscillationSpeed;
      p.x -= p.vx;
      p.life--;

      const lifeRatio = p.life / p.maxLife;
      const fade = Math.min(lifeRatio * 3, 1) * Math.min((p.maxLife - p.life) / 30, 1);
      const shimmer = 0.55 + 0.45 * Math.sin(p.phase * 0.7);
      p.alpha = p.maxAlpha * fade * shimmer;

      if (p.life <= 0 || p.x < -20 || p.alpha < 0.01) {
        this.particles.splice(i, 1);
      }
    }
  }

  getAmplitude(p: WaveParticle, mouseY: number): number {
    return p.baseAmp * (0.3 + mouseY * 1.7);
  }

  render(mouseY: number) {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      const amp = this.getAmplitude(p, mouseY);
      const y = p.baseY + Math.sin(p.phase) * amp;

      ctx.globalAlpha = p.alpha * 0.65;
      const color = WAVE_COLORS[p.colorIdx];
      ctx.fillStyle = `rgb(${color})`;

      ctx.beginPath();
      ctx.arc(p.x, y, p.size, 0, Math.PI * 2);
      ctx.fill();

      if (p.size > 2 && p.alpha > 0.2) {
        ctx.globalAlpha = p.alpha * 0.12;
        ctx.beginPath();
        ctx.arc(p.x, y, p.size * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  drawContinuousWaves(oceanWeight: number, mouseY: number) {
    if (oceanWeight <= 0.05) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    const ampBase = 8 + mouseY * 50;
    const layers = 5;

    for (let layer = 0; layer < layers; layer++) {
      const intensity = oceanWeight * (0.3 + layer * 0.15);
      const yBase = this.height * (0.25 + layer * 0.15);
      const phase = Date.now() * (0.0006 + layer * 0.0002);
      const freq = 0.004 + layer * 0.0008;
      const amp = ampBase * (1 + layer * 0.3);
      const color = WAVE_COLORS[layer % WAVE_COLORS.length];

      ctx.globalAlpha = intensity * 0.08;
      ctx.strokeStyle = `rgb(${color})`;
      ctx.lineWidth = 1 + layer * 0.4;
      ctx.lineCap = 'round';

      ctx.beginPath();
      let started = false;
      for (let x = this.width * 0.55; x <= this.width + 20; x += 3) {
        const y = yBase
          + Math.sin(x * freq + phase) * amp
          + Math.sin(x * freq * 2.5 + phase * 1.3) * amp * 0.35;
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  drawGlow(oceanWeight: number) {
    if (oceanWeight <= 0.05) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    const grad = ctx.createRadialGradient(
      this.width * 0.88, this.height * 0.5, 0,
      this.width * 0.88, this.height * 0.5, this.width * 0.35
    );
    grad.addColorStop(0, `rgba(45, 212, 191, ${oceanWeight * 0.05})`);
    grad.addColorStop(0.5, `rgba(30, 160, 220, ${oceanWeight * 0.02})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.globalCompositeOperation = 'source-over';
  }

  clear() {
    this.particles = [];
  }

  getCount() {
    return this.particles.length;
  }
}
