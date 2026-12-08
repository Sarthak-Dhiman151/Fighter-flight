import { AircraftDef, EngineStats, SkinDef, TacticalModId } from '../types';
import { GAME_CONFIG } from '../constants';

export class Player {
  x: number;
  y: number;
  angle: number;
  vx = 0;
  vy = 0;
  speed = 0;
  boostMeter: number;
  maxBoost = 100;
  health: number;
  maxHealth: number;
  invuln = 0;
  boosting = false;
  alive = true;

  shieldTimer = 0;
  overdriveTimer = 0;

  stats: EngineStats;
  def: AircraftDef;
  skin: SkinDef;
  modId: TacticalModId;

  // ability state
  abilityCooldownLeft = 0;
  abilityCooldownEffective: number;
  abilityActive = 0;         // seconds remaining for timed abilities
  abilityReady = true;
  private boostRegenMult = 1;

  constructor(
    x: number,
    y: number,
    def: AircraftDef,
    upgrades: Record<string, number>,
    skin: SkinDef,
    modId: TacticalModId = 'wingtip_dynamo',
    commandBonusMult = 1,
  ) {
    this.x = x;
    this.y = y;
    this.angle = -Math.PI / 2;
    this.def = def;
    this.skin = skin;
    this.modId = modId;
    this.boostMeter = this.maxBoost;

    const engineLvl = upgrades.engine || 0;
    const agilityLvl = upgrades.agility || 0;
    const boostLvl = upgrades.boost || 0;
    const armorLvl = upgrades.armor || 0;

    const speedMult = 1 + engineLvl * 0.08 + (def.abilityId === 'topend' ? 0.18 : 0);
    const turnMult = 1 + agilityLvl * 0.09;
    const boostMult = 1 + boostLvl * 0.12;
    const boostRegen = 1 + boostLvl * 0.12 + (def.abilityId === 'fastregen' ? 0.6 : 0);

    this.stats = {
      maxSpeed: def.maxSpeed * speedMult,
      accel: def.accel * (1 + engineLvl * 0.03),
      turnRate: def.turnRate * turnMult,
      armor: def.armor + armorLvl,
      boostPower: def.boostPower * boostMult,
      boostDrain: def.boostDrain * (def.abilityId === 'fastregen' ? 0.8 : 1),
      coinBonus: (1 + (upgrades.salvage || 0) * 0.25) * commandBonusMult,
    };
    this.boostRegenMult = boostRegen;
    this.maxHealth = this.stats.armor;
    this.health = this.maxHealth;

    const cdMult = modId === 'overclock_core' ? 0.75 : 1;
    this.abilityCooldownEffective = Math.round(def.abilityCooldown * cdMult * 10) / 10;
  }

  get speedRatio(): number {
    return Math.min(1, this.speed / (this.stats.maxSpeed * this.stats.boostPower));
  }

  restoreBoost(amount: number) {
    this.boostMeter = Math.min(this.maxBoost, this.boostMeter + amount);
  }

  update(dt: number, input: {
    left: boolean; right: boolean; brake: boolean; boost: boolean;
    joyDx: number; joyDy: number; joyMag: number; joyActive: boolean;
  }) {
    if (!this.alive) return;

    // ---- steering ----
    let steer = 0;
    if (input.left) steer -= 1;
    if (input.right) steer += 1;

    if (input.joyActive && input.joyMag > 0.04) {
      const target = Math.atan2(input.joyDy, input.joyDx);
      let diff = target - this.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      const authority = 0.5 + 0.5 * input.joyMag;
      const maxTurn = this.stats.turnRate * dt * 1.75 * authority;
      this.angle += Math.max(-maxTurn, Math.min(maxTurn, diff));
    } else {
      this.angle += steer * this.stats.turnRate * dt;
    }

    // ---- throttle ----
    const inOverdrive = this.overdriveTimer > 0;
    this.boosting = (input.boost && this.boostMeter > 1) || inOverdrive;
    let targetSpeed = this.stats.maxSpeed * (inOverdrive ? 1.15 : 1);
    if (this.boosting) {
      targetSpeed *= inOverdrive ? Math.max(1.35, this.stats.boostPower * 0.92) : this.stats.boostPower;
      if (inOverdrive) {
        this.boostMeter = this.maxBoost;
      } else {
        this.boostMeter = Math.max(0, this.boostMeter - this.stats.boostDrain * dt);
      }
    } else {
      this.boostMeter = Math.min(this.maxBoost, this.boostMeter + GAME_CONFIG.BOOST_REGEN * this.boostRegenMult * dt);
    }
    if (input.brake) targetSpeed *= 0.45;

    const accelFactor = 1 - Math.pow(1 - this.stats.accel, dt * 2.2);
    this.speed += (targetSpeed - this.speed) * accelFactor;

    // surge ability: temporary double boost power
    if (this.abilityActive > 0 && this.def.abilityId === 'surge') {
      this.speed = Math.max(this.speed, this.stats.maxSpeed * this.stats.boostPower * 1.9);
    }

    this.vx = Math.cos(this.angle) * this.speed;
    this.vy = Math.sin(this.angle) * this.speed;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // ---- timers ----
    if (this.abilityCooldownLeft > 0) this.abilityCooldownLeft -= dt;
    if (this.abilityActive > 0) this.abilityActive -= dt;
    if (this.shieldTimer > 0) this.shieldTimer = Math.max(0, this.shieldTimer - dt);
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);

    this.abilityReady = this.abilityCooldownLeft <= 0 && this.abilityCooldownEffective > 0;
    if (this.abilityCooldownEffective === 0) this.abilityReady = true;

    if (this.invuln > 0) this.invuln -= dt;
  }

  /** Returns true if ability fired. */
  tryAbility(): boolean {
    if (!this.alive || !this.abilityReady || this.abilityCooldownEffective === 0) return false;
    if (this.def.abilityId === 'surge') {
      this.abilityActive = 3;
      this.abilityCooldownLeft = this.abilityCooldownEffective;
      return true;
    }
    this.abilityCooldownLeft = this.abilityCooldownEffective;
    return true;
  }

  /** Absorbs hit via shield if active; returns 'shield' | 'hull' | 'ignored'. */
  resolveImpact(): 'shield' | 'hull' | 'ignored' {
    if (this.invuln > 0 || !this.alive) return 'ignored';
    if (this.shieldTimer > 0) {
      this.shieldTimer = 0;
      this.invuln = 1.1;
      return 'shield';
    }
    this.health -= 1;
    this.invuln = 1.5;
    if (this.health <= 0) this.alive = false;
    return 'hull';
  }

  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, time: number, viewW = ctx.canvas.width, viewH = ctx.canvas.height) {
    if (!this.alive) return;
    const sx = this.x - ox;
    const sy = this.y - oy;
    if (sx < -90 || sx > viewW + 90 || sy < -90 || sy > viewH + 90) return;

    const body = this.skin.body || this.def.baseColor;
    const accent = this.skin.accent || this.def.accentColor;
    const glow = this.overdriveTimer > 0 ? '#ff4d00' : (this.skin.glow || this.def.glowColor);

    // Heat shimmer behind engine
    if (this.speed > 150) {
      const back = this.angle + Math.PI;
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.strokeStyle = this.overdriveTimer > 0 ? '#ff4d00' : '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const wob = Math.sin(time * 30 + i * 2) * 4;
        const bx = this.x - ox + Math.cos(back) * (14 + i * 7);
        const by = this.y - oy + Math.sin(back) * (14 + i * 7);
        if (i === 0) ctx.moveTo(bx + wob, by);
        else ctx.lineTo(bx + wob, by);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Active Aegis Shield octagonal barrier
    if (this.shieldTimer > 0) {
      const blink = this.shieldTimer < 2 ? (Math.sin(time * 16) > 0 ? 0.35 : 0.9) : 0.85;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(time * 1.4);
      ctx.globalAlpha = blink;
      ctx.strokeStyle = '#38bdf8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const r = 27;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Overdrive speed ring
    if (this.overdriveTimer > 0) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.strokeStyle = 'rgba(255, 77, 0, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(sx, sy);

    // Invulnerability blink
    if (this.invuln > 0 && Math.floor(this.invuln * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }

    ctx.rotate(this.angle);

    // Shadow
    ctx.save();
    ctx.translate(3, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    this.drawBody(ctx, body, accent, glow, time);
    ctx.restore();

    this.drawBody(ctx, body, accent, glow, time);
    ctx.restore();
  }

  private drawBody(ctx: CanvasRenderingContext2D, body: string, accent: string, glow: string, time: number) {
    const flicker = 0.75 + Math.sin(time * 40) * 0.25;
    // wings
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-16, -22);
    ctx.lineTo(-12, -20);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-6, 8);
    ctx.lineTo(-12, 20);
    ctx.lineTo(-16, 22);
    ctx.closePath();
    ctx.fill();

    // tail fins
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-22, -7);
    ctx.lineTo(-18, 0);
    ctx.lineTo(-22, 7);
    ctx.closePath();
    ctx.fill();

    // fuselage
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-4, -4.5);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-4, 4.5);
    ctx.closePath();
    ctx.fill();

    // cockpit
    ctx.fillStyle = '#aee6ff';
    ctx.beginPath();
    ctx.ellipse(6, 0, 5.5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // accent stripe
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-12, 0);
    ctx.stroke();

    // roundel (original IAF-inspired disc)
    ctx.fillStyle = '#0a7d3a';
    ctx.beginPath();
    ctx.arc(-2, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff7f00';
    ctx.beginPath();
    ctx.arc(-2, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // engine flame
    const flameLen = this.overdriveTimer > 0 ? 22 : this.boosting ? 16 : 9;
    ctx.fillStyle = this.overdriveTimer > 0
      ? `rgba(255, 77, 0, ${0.92 * flicker})`
      : this.boosting
        ? `rgba(142, 240, 255, ${0.85 * flicker})`
        : `rgba(255, 170, 60, ${0.7 * flicker})`;
    ctx.beginPath();
    ctx.moveTo(-14, -2.2);
    ctx.lineTo(-14 - flameLen, 0);
    ctx.lineTo(-14, 2.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.moveTo(-14, -1);
    ctx.lineTo(-14 - flameLen * 0.5, 0);
    ctx.lineTo(-14, 1);
    ctx.closePath();
    ctx.fill();

    // wingtip glow while boosting
    if (this.boosting) {
      ctx.fillStyle = glow;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(-16, -22, 2, 0, Math.PI * 2);
      ctx.arc(-16, 22, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
