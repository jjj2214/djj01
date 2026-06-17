import { RainPool } from './RainPool';
import { WavePool } from './WavePool';
import { SparkPool } from './SparkPool';

export interface ParticleParams {
  mouseX: number;
  mouseY: number;
  isPressed: boolean;
  weights: {
    forest: number;
    fire: number;
    ocean: number;
  };
}

export class ParticleSystem {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;

  public rainPool: RainPool;
  public wavePool: WavePool;
  public sparkPool: SparkPool;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.rainPool = new RainPool(this.ctx);
    this.wavePool = new WavePool(this.ctx);
    this.sparkPool = new SparkPool(this.ctx);

    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.scale(dpr, dpr);

    this.rainPool.setSize(this.width, this.height);
    this.wavePool.setSize(this.width, this.height);
    this.sparkPool.setSize(this.width, this.height);
  }

  update(params: ParticleParams) {
    const { mouseX, mouseY, isPressed, weights } = params;

    if (weights.forest > 0.05) {
      this.rainPool.spawn(weights.forest, mouseX);
    }
    if (weights.fire > 0.05) {
      this.sparkPool.spawn(weights.fire, isPressed);
    }
    if (weights.ocean > 0.05) {
      this.wavePool.spawn(weights.ocean);
    }

    this.rainPool.update();
    this.sparkPool.update(isPressed);
    this.wavePool.update(mouseY);
  }

  render(params: ParticleParams) {
    const { mouseX, mouseY, isPressed, weights } = params;
    const ctx = this.ctx;

    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(0, 0, this.width, this.height);

    this.rainPool.drawGlow(weights.forest);
    this.wavePool.drawGlow(weights.ocean);
    this.sparkPool.drawGlow(weights.fire, isPressed);

    this.wavePool.drawContinuousWaves(weights.ocean, mouseY);

    this.rainPool.render();
    this.wavePool.render(mouseY);
    this.sparkPool.render(isPressed);

    this.sparkPool.drawFireBase(weights.fire, isPressed);

    this.drawCursorGlow(mouseX, mouseY, weights, isPressed);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  private drawCursorGlow(
    mouseX: number,
    mouseY: number,
    weights: { forest: number; fire: number; ocean: number },
    isPressed: boolean,
  ) {
    const ctx = this.ctx;
    const px = mouseX * this.width;
    const py = mouseY * this.height;
    const size = (isPressed ? 140 : 90) * (0.6 + Math.max(weights.forest, weights.fire, weights.ocean) * 0.4);

    let r = 160, g = 160, b = 160;
    if (weights.forest > weights.fire && weights.forest > weights.ocean) {
      r = 76; g = 139; b = 82;
    } else if (weights.ocean > weights.fire) {
      r = 45; g = 212; b = 191;
    } else {
      r = 255; g = 120; b = 50;
    }

    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(px, py, 0, px, py, size);
    grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.12)`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.arc(px, py, isPressed ? 3.5 : 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  destroy() {
    this.rainPool.clear();
    this.wavePool.clear();
    this.sparkPool.clear();
  }
}
