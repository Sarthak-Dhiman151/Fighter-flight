import { GAME_CONFIG } from '../constants';

type ParticleKind = 'fire' | 'smoke' | 'spark' | 'ring' | 'flash' | 'cloud' | 'contrail';

interface Particle {
  kind: ParticleKind;
  x: number; y: number;
  vx: number; vy: number;
  life: number; maxLife: number;
  size: number; endSize: number;
  color: string;
  drag: number;
  grav: number;
  rot: number; rotSpeed: number;
  active: boolean;
}

const POOL_SIZE = GAME_CONFIG.MAX_PARTICLES;

export class ParticleSystem {
  private pool: Particle[] = [];
  private cursor = 0;

  constructor() {
    for (let i = 0; i < POOL_SIZE; i++) {
      this.pool.push({
        kind: 'smoke', x: 0, y: 0, vx: 0, vy: 0,
        life: 0, maxLife: 1, size: 1, endSize: 1,
        color: '#fff', drag: 0.98, grav: 0, rot: 0, rotSpeed: 0, active: false,
      });
    }
  }

  spawn(p: Partial<Particle> & { kind: ParticleKind; x: number; y: number }) {
    const part = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % POOL_SIZE;
    part.kind = p.kind;
    part.x = p.x; part.y = p.y;
    part.vx = p.vx ?? 0; part.vy = p.vy ?? 0;
    part.maxLife = p.maxLife ?? 1;
    part.life = part.maxLife;
    part.size = p.size ?? 4;
    part.endSize = p.endSize ?? part.size * 2;
    part.color = p.color ?? '#ffffff';
    part.drag = p.drag ?? 0.98;
    part.grav = p.grav ?? 0;
    part.rot = Math.random() * Math.PI * 2;
    part.rotSpeed = (Math.random() - 0.5) * 6;
    part.active = true;
  }

  /** Explosion: flash + fireball + sparks + smoke + shockwave ring. */
  explosion(x: number, y: number, color = '#ffb347', scale = 1) {
    this.spawn({ kind: 'flash', x, y, size: 30 * scale, endSize: 30 * scale, maxLife: 0.12, color: '#fff8e1' });
    this.spawn({ kind: 'ring', x, y, size: 6, endSize: 90 * scale, maxLife: 0.4, color });
    const n = Math.floor(16 * scale);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (80 + Math.random() * 160) * scale;
      this.spawn({
        kind: 'fire', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: (4 + Math.random() * 5) * scale, endSize: 1,
        maxLife: 0.4 + Math.random() * 0.35,
        color: Math.random() < 0.5 ? color : '#ff6b35', drag: 0.92,
      });
    }
    for (let i = 0; i < 10 * scale; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (150 + Math.random() * 260) * scale;
      this.spawn({
        kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: 2, endSize: 0.5, maxLife: 0.5 + Math.random() * 0.4,
        color: '#ffd700', drag: 0.9, grav: 40,
      });
    }
    for (let i = 0; i < 8 * scale; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 60;
      this.spawn({
        kind: 'smoke', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: (8 + Math.random() * 8) * scale, endSize: (26 + Math.random() * 18) * scale,
        maxLife: 0.9 + Math.random() * 0.7,
        color: Math.random() < 0.5 ? '#555a60' : '#2e3338', drag: 0.94,
      });
    }
  }

  smallBurst(x: number, y: number, color = '#ffb347') {
    this.spawn({ kind: 'flash', x, y, size: 16, endSize: 16, maxLife: 0.1, color: '#fff' });
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * 120;
      this.spawn({
        kind: 'fire', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: 3 + Math.random() * 3, endSize: 1, maxLife: 0.25 + Math.random() * 0.2,
        color, drag: 0.9,
      });
    }
  }

  coinSparkle(x: number, y: number) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.spawn({
        kind: 'spark', x, y, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70,
        size: 2, endSize: 0.5, maxLife: 0.3, color: '#ffe066', drag: 0.88,
      });
    }
  }

  engineExhaust(x: number, y: number, angle: number, boosting: boolean, color: string) {
    const back = angle + Math.PI;
    const spread = boosting ? 0.25 : 0.5;
    const a = back + (Math.random() - 0.5) * spread;
    const sp = boosting ? 190 : 90;
    this.spawn({
      kind: 'fire', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      size: boosting ? 6 : 3.5, endSize: 1,
      maxLife: boosting ? 0.22 : 0.16,
      color: boosting ? '#8ef0ff' : color, drag: 0.9,
    });
    if (Math.random() < (boosting ? 0.7 : 0.3)) {
      this.spawn({
        kind: 'smoke', x, y, vx: Math.cos(back) * 40 + (Math.random() - 0.5) * 20,
        vy: Math.sin(back) * 40 + (Math.random() - 0.5) * 20,
        size: 3, endSize: 10, maxLife: 0.6, color: '#7d848c', drag: 0.95,
      });
    }
  }

  missileTrail(x: number, y: number, color: string) {
    this.spawn({
      kind: 'smoke', x, y, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12,
      size: 2.5, endSize: 7, maxLife: 0.55, color, drag: 0.96,
    });
  }

  contrail(x: number, y: number) {
    this.spawn({
      kind: 'contrail', x, y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
      size: 4, endSize: 16, maxLife: 1.4, color: '#ffffff', drag: 0.97,
    });
  }

  flare(x: number, y: number) {
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn({
        kind: 'spark', x, y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50,
        size: 2.5, endSize: 0.5, maxLife: 0.5, color: '#ff9d4d', drag: 0.9,
      });
    }
  }

  update(dt: number) {
    for (const p of this.pool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.vy += p.grav * dt;
      p.rot += p.rotSpeed * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, lowQuality: boolean, viewW: number, viewH: number) {
    const maxDraw = lowQuality ? 350 : POOL_SIZE;
    let drawn = 0;
    for (const p of this.pool) {
      if (!p.active) continue;
      if (drawn++ >= maxDraw) break;
      const t = p.life / p.maxLife;
      const sx = p.x - ox;
      const sy = p.y - oy;
      // Cull offscreen
      if (sx < -80 || sx > viewW + 80 || sy < -80 || sy > viewH + 80) continue;
      const size = p.size + (p.endSize - p.size) * (1 - t);
      ctx.globalAlpha = t;
      switch (p.kind) {
        case 'fire':
        case 'flash': {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.5, size), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'smoke':
        case 'contrail': {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = t * 0.5;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(0.5, size), 0, Math.PI * 2);
          ctx.fill();
          break;
        }
        case 'spark': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = size;
          ctx.globalAlpha = t;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - p.vx * 0.04, sy - p.vy * 0.04);
          ctx.stroke();
          break;
        }
        case 'ring': {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * t;
          ctx.globalAlpha = t * 0.8;
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, size), 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  clear() {
    for (const p of this.pool) p.active = false;
  }
}
