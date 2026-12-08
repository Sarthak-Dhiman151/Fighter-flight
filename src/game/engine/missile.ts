import { GAME_CONFIG } from '../constants';

export type MissileKind = 'normal' | 'fast' | 'splitter' | 'stealth';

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
  grazed = false;
  enteredNearZone = false;
  hasSplit = false;

  constructor(
    x: number,
    y: number,
    angle: number,
    speed: number,
    maxSpeed: number,
    turnRate: number,
    kind: MissileKind,
  ) {
    this.x = x;
    this.y = y;
    this.prevX = x;
    this.prevY = y;
    this.angle = angle;
    this.speed = speed;
    this.maxSpeed = maxSpeed;
    this.turnRate = turnRate;
    this.kind = kind;

    switch (kind) {
      case 'fast':
        this.lifetime = GAME_CONFIG.MISSILE_LIFETIME_FAST;
        this.radius = 3.5;
        this.color = '#7dd3fc';
        this.trailColor = 'rgba(125, 211, 252, 0.55)';
        break;
      case 'splitter':
        this.lifetime = GAME_CONFIG.MISSILE_LIFETIME_SPLITTER;
        this.radius = 6.5;
        this.color = '#f43f5e';
        this.trailColor = 'rgba(244, 63, 94, 0.55)';
        break;
      case 'stealth':
        this.lifetime = GAME_CONFIG.MISSILE_LIFETIME_STEALTH;
        this.radius = 4.2;
        this.color = '#c4b5fd';
        this.trailColor = 'rgba(196, 181, 253, 0.22)';
        break;
      default:
        this.lifetime = GAME_CONFIG.MISSILE_LIFETIME_NORMAL;
        this.radius = 5;
        this.color = '#f97316';
        this.trailColor = 'rgba(248, 113, 113, 0.5)';
        break;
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
    const accel = this.kind === 'fast' ? 115 : this.kind === 'splitter' ? 70 : 90;
    this.speed = Math.min(this.maxSpeed, this.speed + accel * dt);
    this.x += Math.cos(this.angle) * this.speed * dt;
    this.y += Math.sin(this.angle) * this.speed * dt;

    return this.age >= this.lifetime;
  }

  get shouldSplit(): boolean {
    return this.kind === 'splitter' && !this.hasSplit && this.age >= GAME_CONFIG.SPLITTER_FUSE_TIME;
  }

  get lifetimeRatio(): number {
    return Math.max(0, Math.min(1, this.age / this.lifetime));
  }

  draw(
    ctx: CanvasRenderingContext2D,
    ox: number,
    oy: number,
    fogAlpha: number,
    viewW = ctx.canvas.width,
    viewH = ctx.canvas.height,
  ) {
    const sx = this.x - ox;
    const sy = this.y - oy;
    if (sx < -48 || sx > viewW + 48 || sy < -48 || sy > viewH + 48) return;

    ctx.save();
    let vis = 1 - fogAlpha;
    if (this.kind === 'stealth') {
      // Stealth seeker phases between ghosted cloak and periodic radar glint
      const phase = 0.5 + 0.5 * Math.cos(this.age * 3.8);
      vis *= 0.16 + 0.84 * Math.pow(phase, 2.4);
    }
    ctx.globalAlpha = Math.max(0.08, vis);
    ctx.translate(sx, sy);

    // Splitter MIRV countdown ring (drawn unrotated for crisp readability)
    if (this.kind === 'splitter') {
      const fuseRatio = Math.min(1, this.age / GAME_CONFIG.SPLITTER_FUSE_TIME);
      ctx.strokeStyle = fuseRatio > 0.75 ? '#fbbf24' : 'rgba(244, 63, 94, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - fuseRatio));
      ctx.stroke();
    }

    ctx.rotate(this.angle);
    if (this.kind === 'fast') {
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(9.5, 0);
      ctx.lineTo(-5, -2.4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 2.4);
      ctx.closePath();
      ctx.fill();
    } else if (this.kind === 'splitter') {
      // Heavy armored MIRV diamond warhead
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(1, -5.2);
      ctx.lineTo(-7, -3.5);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-7, 3.5);
      ctx.lineTo(1, 5.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(2, -1.5, 4, 3);
    } else if (this.kind === 'stealth') {
      // Angular delta-dart stealth seeker
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-1.5, 0);
      ctx.lineTo(-4, 4);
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
    ctx.fillStyle =
      this.kind === 'stealth'
        ? `rgba(196, 181, 253, ${0.45 * flicker})`
        : `rgba(255, 200, 90, ${0.6 * flicker})`;
    ctx.beginPath();
    ctx.arc(-6, 0, 2.5 * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
