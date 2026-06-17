const RAIN_COLORS = ['76, 139, 82', '90, 145, 95', '110, 90, 68', '139, 115, 85', '68, 125, 75'];

interface RainParticle {
  x: number;
  y: number;
  vy: number;
  length: number;
  size: number;
  alpha: number;
  colorIdx: number;
  splash: boolean;
}

export class RainPool {
  private particles: RainParticle[] = [];
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private maxParticles = 600;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  spawn(forestWeight: number, mouseX: number) {
    const densityMultiplier = 1 + (1 - Math.min(mouseX, 1)) * 3;
    const baseCount = Math.floor(forestWeight * 10 * densityMultiplier);
    const spawnCount = Math.max(0, baseCount);

    for (let i = 0; i < spawnCount && this.particles.length < this.maxParticles; i++) {
      const colorIdx = Math.floor(Math.random() * RAIN_COLORS.length);
      this.particles.push({
        x: Math.random() * this.width * 0.45,
        y: -10 - Math.random() * 80,
        vy: 2 + Math.random() * 3,
        length: 12 + Math.random() * 18,
        size: 0.6 + Math.random() * 1.2,
        alpha: 0.25 + Math.random() * 0.45,
        colorIdx,
        splash: false,
      });
    }
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.y += p.vy;

      if (p.y > this.height - 20) {
        if (!p.splash) {
          p.splash = true;
          p.length = 2;
          p.alpha *= 0.5;
        }
        p.alpha *= 0.92;
        if (p.alpha < 0.02) {
          this.particles.splice(i, 1);
        }
        continue;
      }

      if (p.y > this.height - 40 && !p.splash) {
        p.alpha *= (this.height - p.y) / 40;
      }
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      ctx.globalAlpha = p.alpha;
      const color = RAIN_COLORS[p.colorIdx];
      ctx.strokeStyle = `rgb(${color})`;
      ctx.lineWidth = p.size;
      ctx.lineCap = 'round';

      ctx.beginPath();
      if (p.splash) {
        ctx.moveTo(p.x - 4, p.y);
        ctx.lineTo(p.x + 4, p.y);
      } else {
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 0.5, p.y + p.length);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  drawGlow(forestWeight: number) {
    if (forestWeight <= 0.05) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    const grad = ctx.createRadialGradient(
      this.width * 0.15, this.height * 0.5, 0,
      this.width * 0.15, this.height * 0.5, this.width * 0.35
    );
    grad.addColorStop(0, `rgba(76, 139, 82, ${forestWeight * 0.05})`);
    grad.addColorStop(0.6, `rgba(110, 90, 68, ${forestWeight * 0.02})`);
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
