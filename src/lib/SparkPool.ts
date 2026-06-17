const SPARK_COLORS = [
  '255, 107, 53',
  '255, 140, 50',
  '255, 180, 80',
  '255, 80, 30',
  '255, 200, 100',
  '255, 60, 20',
];

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSize: number;
  size: number;
  alpha: number;
  maxAlpha: number;
  life: number;
  maxLife: number;
  colorIdx: number;
  driftPhase: number;
  driftSpeed: number;
  flickerPhase: number;
}

export class SparkPool {
  private particles: SparkParticle[] = [];
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private maxParticles = 400;

  constructor(ctx: CanvasRenderingContext2D) {
    this.ctx = ctx;
  }

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  spawn(fireWeight: number, isPressed: boolean) {
    const baseCount = Math.floor(fireWeight * 6);
    const pressBoost = isPressed ? 2 : 1;
    const count = baseCount * pressBoost;

    for (let i = 0; i < count && this.particles.length < this.maxParticles; i++) {
      const centerX = this.width * 0.5;
      const spread = this.width * 0.18;
      const sizeBase = 1 + Math.random() * 2.5;

      this.particles.push({
        x: centerX + (Math.random() - 0.5) * spread,
        y: this.height * 0.82 + Math.random() * this.height * 0.16,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -(1.5 + Math.random() * 3.2),
        baseSize: sizeBase,
        size: sizeBase,
        alpha: 0.65 + Math.random() * 0.35,
        maxAlpha: 0.65 + Math.random() * 0.35,
        life: 90 + Math.random() * 140,
        maxLife: 90 + Math.random() * 140,
        colorIdx: Math.floor(Math.random() * SPARK_COLORS.length),
        driftPhase: Math.random() * Math.PI * 2,
        driftSpeed: 0.02 + Math.random() * 0.04,
        flickerPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(isPressed: boolean) {
    const sizeBoost = isPressed ? 1.6 : 1;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      p.driftPhase += p.driftSpeed;
      p.flickerPhase += 0.15;

      const driftX = Math.sin(p.driftPhase) * 0.6;
      const driftY = Math.cos(p.driftPhase * 0.7) * 0.2;

      p.x += p.vx + driftX + (Math.random() - 0.5) * 0.4;
      p.y += p.vy + driftY;

      p.vx *= 0.985;
      p.vy *= 0.99;

      p.life--;
      const lifeRatio = p.life / p.maxLife;
      const flicker = 0.75 + 0.25 * Math.sin(p.flickerPhase);
      p.alpha = p.maxAlpha * lifeRatio * flicker;

      p.size = p.baseSize * sizeBoost * (0.5 + 0.5 * Math.sqrt(lifeRatio));

      if (p.life <= 0 || p.alpha < 0.01 || p.y < -10) {
        this.particles.splice(i, 1);
      }
    }
  }

  render(isPressed: boolean) {
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    for (const p of this.particles) {
      const color = SPARK_COLORS[p.colorIdx];
      const size = p.size;

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = `rgb(${color})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
      ctx.fill();

      if (size > 1.2 && p.alpha > 0.3) {
        ctx.globalAlpha = p.alpha * (isPressed ? 0.45 : 0.28);
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = p.alpha * (isPressed ? 0.2 : 0.1);
        ctx.beginPath();
        ctx.arc(p.x, p.y, size * 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  }

  drawFireBase(fireWeight: number, isPressed: boolean) {
    if (fireWeight <= 0.05) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    const centerX = this.width * 0.5;
    const bottomY = this.height * 0.95;
    const baseWidth = this.width * 0.3 * fireWeight;
    const baseHeight = this.height * 0.15 * fireWeight;
    const intensity = isPressed ? 1.3 : 1;

    const glowGrad = ctx.createRadialGradient(
      centerX, bottomY - baseHeight * 0.3, 0,
      centerX, bottomY - baseHeight * 0.3, baseWidth
    );
    glowGrad.addColorStop(0, `rgba(255, 160, 60, ${fireWeight * 0.25 * intensity})`);
    glowGrad.addColorStop(0.3, `rgba(255, 90, 30, ${fireWeight * 0.12 * intensity})`);
    glowGrad.addColorStop(0.6, `rgba(200, 40, 15, ${fireWeight * 0.05 * intensity})`);
    glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.globalAlpha = fireWeight * 0.5 * intensity;
    const bottomGrad = ctx.createLinearGradient(centerX - baseWidth, bottomY, centerX + baseWidth, bottomY - baseHeight * 1.5);
    bottomGrad.addColorStop(0, 'rgba(0,0,0,0)');
    bottomGrad.addColorStop(0.3, 'rgba(255, 60, 20, 0.4)');
    bottomGrad.addColorStop(0.5, 'rgba(255, 140, 50, 0.7)');
    bottomGrad.addColorStop(0.7, 'rgba(255, 60, 20, 0.4)');
    bottomGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bottomGrad;
    ctx.beginPath();
    ctx.ellipse(centerX, bottomY, baseWidth, baseHeight * 0.3, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  drawGlow(fireWeight: number, isPressed: boolean) {
    if (fireWeight <= 0.05) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'lighter';

    const intensity = isPressed ? 1.4 : 1;
    const grad = ctx.createRadialGradient(
      this.width * 0.5, this.height * 0.78, 0,
      this.width * 0.5, this.height * 0.78, this.width * 0.32
    );
    grad.addColorStop(0, `rgba(255, 120, 50, ${fireWeight * 0.08 * intensity})`);
    grad.addColorStop(0.5, `rgba(255, 60, 20, ${fireWeight * 0.03 * intensity})`);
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
