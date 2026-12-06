import { GAME_CONFIG } from '../constants';

export type MissileKind = 'normal' | 'fast';

export class Missile {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  angle: number;
  speed: number;
  maxSpeed: number;
  turnRate: number;
  radius: number;
  kind: MissileKind;
  active = true;
  smokeTimer = 0;
  age = 0;
  readonly lifetime: number;
  color: string;
  trailColor: string;

  constructor(x: number, y: number, angle: number, speed: number, maxSpeed: number, turnRate: number, kind: MissileKind) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.speed = speed;
    this.maxSpeed = maxSpeed;
    this.turnRate = turnRate;
    this.kind = kind;
    this.lifetime = kind === 'fast'
      ? GAME_CONFIG.MISSILE_LIFETIME_FAST
      : GAME_CONFIG.MISSILE_LIFETIME_NORMAL;
    if (kind === 'fast') {
      this.radius = 3.5;
      this.color = '#7dd3fc';
      this.trailColor = 'rgba(125, 211, 252, 0.55)';
    } else {
      this.radius = 5;
      this.color = '#f97316';
      this.trailColor = 'rgba(248, 113, 113, 0.5)';
    }
  }

  update(dt: number, tx: number, ty: number, homingEnabled: boolean): boolean {
    this.prevX = this.x;
    this.prevY = this.y;
    this.age += dt;
    if (homingEnabled) {
      const desired = Math.atan2(ty - this.y, tx - this.x);
      let diff = desired - this.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      const maxTurn = this.turnRate * dt;
      this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    }
    this.speed = Math.min(this.maxSpeed, this.speed + 90 * dt);
    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;

    return this.age >= this.lifetime;
  }

  get lifetimeRatio(): number {
    return Math.max(0, Math.min(1, this.age / this.lifetime));
  }

  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, fogAlpha: number, viewW = ctx.canvas.width, viewH = ctx.canvas.height) {
    const sx = this.x - ox;
    const sy = this.y - oy;
    if (sx < -40 || sx > viewW + 40 || sy < -40 || sy > viewH + 40) return;

    ctx.save();
    ctx.globalAlpha = 1 - fogAlpha;
    ctx.translate(sx, sy);
    ctx.rotate(this.angle);
    if (this.kind === 'fast') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-5, -2.4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 2.4);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-5, -3);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(4, -1, 3, 2);
    }
    // Engine glow
    const flicker = 0.7 + Math.random() * 0.6;
    ctx.fillStyle = `rgba(255, 200, 90, ${0.6 * flicker})`;
    ctx.beginPath();
    ctx.arc(-6, 0, 2.5 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
