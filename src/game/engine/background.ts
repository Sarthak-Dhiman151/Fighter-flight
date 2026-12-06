type WeatherKind = 'clear' | 'rain' | 'storm' | 'fog';

const TERRAIN_CELL = 720;
const CLOUD_CELL = 620;
const TERRAIN_COLORS = ['#2c7a4b', '#2f6b3f', '#38633f', '#3d6b46'];

/** Infinite deterministic backdrop generated from visible world cells. */
export class Background {
  weather: WeatherKind = 'clear';
  weatherTimer = 0;
  private dayPhase = 0;
  private lightningTimer = 0;
  private lightningFlash = 0;
  private wind = 0;
  private elapsed = 0;
  private stars: { x: number; y: number; r: number }[] = [];

  constructor() {
    for (let i = 0; i < 140; i++) {
      this.stars.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3 });
    }
  }

  update(dt: number) {
    this.elapsed += dt;
    this.dayPhase = (this.dayPhase + dt / 480) % 1;
    this.wind = Math.sin(this.elapsed / 20) * 12;
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      const roll = Math.random();
      if (this.weather === 'clear') {
        this.weather = roll < 0.45 ? 'clear' : roll < 0.7 ? 'rain' : roll < 0.85 ? 'fog' : 'storm';
      } else {
        this.weather = roll < 0.5 ? 'clear' : this.weather;
      }
      this.weatherTimer = 45 + Math.random() * 45;
    }
    if (this.weather === 'storm') {
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningFlash = 0.35;
        this.lightningTimer = 3 + Math.random() * 6;
      }
    }
    this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.2);
  }

  get isNight(): boolean { return this.dayPhase > 0.55; }

  atmosphere(): { top: string; bottom: string; fog: number; overlay: string } {
    const phase = this.dayPhase;
    let top = '#5b9bd5';
    let bottom = '#a8c9e8';
    if (phase > 0.55) {
      const t = (phase - 0.55) / 0.45;
      top = lerpColor('#5b9bd5', '#0a1628', t);
      bottom = lerpColor('#a8c9e8', '#1c2f4a', t);
    } else if (phase > 0.3) {
      const t = (phase - 0.3) / 0.25;
      top = lerpColor('#5b9bd5', '#e8846b', t);
      bottom = lerpColor('#a8c9e8', '#f2b98a', t);
    }
    let fog = 0;
    let overlay = 'rgba(0,0,0,0)';
    if (this.weather === 'rain') overlay = 'rgba(60, 80, 110, 0.16)';
    if (this.weather === 'storm') { overlay = 'rgba(20, 30, 45, 0.42)'; fog = 0.18; }
    if (this.weather === 'fog') fog = 0.72;
    if (this.lightningFlash > 0) overlay = `rgba(220, 235, 255, ${this.lightningFlash})`;
    return { top, bottom, fog, overlay };
  }

  draw(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number, time: number) {
    const atmo = this.atmosphere();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, atmo.top);
    grad.addColorStop(1, atmo.bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    if (this.dayPhase > 0.55) {
      const night = (this.dayPhase - 0.55) / 0.45;
      ctx.fillStyle = `rgba(255,255,255,${0.85 * night})`;
      for (const star of this.stars) {
        ctx.globalAlpha = (0.4 + Math.sin(time + star.x * 40) * 0.3) * night;
        ctx.beginPath();
        ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    this.drawTerrain(ctx, ox, oy, w, h);
    this.drawGrid(ctx, ox, oy, w, h);
    this.drawClouds(ctx, ox, oy, time, w, h);
    if (atmo.fog > 0.02) {
      ctx.fillStyle = `rgba(210, 220, 230, ${atmo.fog * 0.55})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (atmo.overlay !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = atmo.overlay;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawRain(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, lowQuality = false) {
    if (this.weather !== 'rain' && this.weather !== 'storm') return;
    const density = lowQuality ? 45 : this.weather === 'storm' ? 180 : 90;
    ctx.strokeStyle = `rgba(190, 210, 235, ${this.weather === 'storm' ? 0.5 : 0.35})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < density; i++) {
      const seed = i * 137.5;
      const x = ((seed * 13.37 + time * 260) % (w + 40)) - 20;
      const y = ((seed * 7.77 + time * 620) % (h + 30)) - 15;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 14);
    }
    ctx.stroke();
  }

  private drawGrid(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
    const grid = 240;
    const nightDim = this.dayPhase > 0.55 ? 0.35 : 1;
    const x0 = Math.floor(ox / grid) * grid;
    const y0 = Math.floor(oy / grid) * grid;
    ctx.strokeStyle = `rgba(30, 60, 90, ${0.22 * nightDim})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = x0; x < ox + w + grid; x += grid) { ctx.moveTo(x - ox, 0); ctx.lineTo(x - ox, h); }
    for (let y = y0; y < oy + h + grid; y += grid) { ctx.moveTo(0, y - oy); ctx.lineTo(w, y - oy); }
    ctx.stroke();
    ctx.strokeStyle = `rgba(20, 50, 80, ${0.3 * nightDim})`;
    ctx.beginPath();
    const majorX = Math.floor(ox / (grid * 5)) * grid * 5;
    const majorY = Math.floor(oy / (grid * 5)) * grid * 5;
    for (let x = majorX; x < ox + w + grid * 5; x += grid * 5) { ctx.moveTo(x - ox, 0); ctx.lineTo(x - ox, h); }
    for (let y = majorY; y < oy + h + grid * 5; y += grid * 5) { ctx.moveTo(0, y - oy); ctx.lineTo(w, y - oy); }
    ctx.stroke();
  }

  private drawTerrain(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
    const nightDim = this.dayPhase > 0.55 ? 0.5 : 1;
    const minX = Math.floor((ox - 500) / TERRAIN_CELL);
    const maxX = Math.floor((ox + w + 500) / TERRAIN_CELL);
    const minY = Math.floor((oy - 500) / TERRAIN_CELL);
    const maxY = Math.floor((oy + h + 500) / TERRAIN_CELL);
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        if (hash2(cx, cy, 11) < 0.28) continue;
        const px = cx * TERRAIN_CELL + hash2(cx, cy, 21) * TERRAIN_CELL;
        const py = cy * TERRAIN_CELL + hash2(cx, cy, 31) * TERRAIN_CELL;
        const radius = 130 + hash2(cx, cy, 41) * 330;
        const color = TERRAIN_COLORS[Math.floor(hash2(cx, cy, 51) * TERRAIN_COLORS.length)];
        const sx = px - ox;
        const sy = py - oy;
        ctx.globalAlpha = 0.22 * nightDim;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(sx, sy, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.14 * nightDim;
        ctx.beginPath();
        ctx.arc(sx + radius * 0.2, sy - radius * 0.1, radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  private drawClouds(ctx: CanvasRenderingContext2D, ox: number, oy: number, time: number, w: number, h: number) {
    const alpha = this.dayPhase > 0.55 ? 0.12 : 0.3;
    const drift = this.elapsed * (10 + this.wind * 0.25);
    const minX = Math.floor((ox - drift - 260) / CLOUD_CELL);
    const maxX = Math.floor((ox + w - drift + 260) / CLOUD_CELL);
    const minY = Math.floor((oy - 260) / CLOUD_CELL);
    const maxY = Math.floor((oy + h + 260) / CLOUD_CELL);
    for (let cy = minY; cy <= maxY; cy++) {
      for (let cx = minX; cx <= maxX; cx++) {
        if (hash2(cx, cy, 71) < 0.42) continue;
        const worldX = cx * CLOUD_CELL + hash2(cx, cy, 81) * CLOUD_CELL + drift;
        const worldY = cy * CLOUD_CELL + hash2(cx, cy, 91) * CLOUD_CELL;
        const scale = 0.65 + hash2(cx, cy, 101) * 1.25;
        const puffCount = 3 + Math.floor(hash2(cx, cy, 111) * 4);
        ctx.save();
        ctx.translate(worldX - ox, worldY - oy);
        ctx.scale(scale, scale * 0.7);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < puffCount; i++) {
          const dx = (hash2(cx, cy, 120 + i * 3) - 0.5) * 90;
          const dy = (hash2(cx, cy, 121 + i * 3) - 0.5) * 30;
          const radius = 26 + hash2(cx, cy, 122 + i * 3) * 46;
          ctx.beginPath();
          ctx.arc(dx + Math.sin(time * 0.4 + dx * 0.05) * 2, dy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
}

function hash2(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function lerpColor(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(ca.r + (cb.r - ca.r) * t)},${Math.round(ca.g + (cb.g - ca.g) * t)},${Math.round(ca.b + (cb.b - ca.b) * t)})`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const value = parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}