/* =========================================================================
   Effects layer
   -------------------------------------------------------------------------
   A canvas overlay over the board for merge bursts: gem shards fly out
   with gravity and fade, plus an expanding ring for big merges. Pure
   presentation — the board logic never depends on it.
   ========================================================================= */

const TIER_HUES = {
  2:    ["#f7f2e7", "#cdbfa4"],
  4:    ["#ffe9b8", "#e8b45a"],
  8:    ["#c9f0d8", "#4fbf8b"],
  16:   ["#bfeaf2", "#3fb5c9"],
  32:   ["#e3ccf5", "#9a5fd0"],
  64:   ["#ffd2cf", "#e05a54"],
  128:  ["#d7e2ff", "#5f83e0"],
  256:  ["#ffe6ad", "#eaa727"],
  512:  ["#c9f5dc", "#2fae6e"],
  1024: ["#fff1bd", "#d9a83c"],
  2048: ["#e6fbff", "#57c8e8"],
  4096: ["#f2d9ff", "#b45ce0"],
};

function hueFor(value) {
  if (TIER_HUES[value]) return TIER_HUES[value];
  const index = Object.keys(TIER_HUES).length;
  const offset = (value % 7) * 51;
  const a = "hsl(" + ((offset + 25) % 360) + ", 85%, 82%)";
  const b = "hsl(" + ((offset + 55) % 360) + ", 72%, 58%)";
  return index >= 0 ? [a, b] : ["#ffffff", "#888888"];
}

export class EffectsLayer {
  constructor(canvas, host) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.host = host || document.body;
    this.particles = [];
    this.rings = [];
    this.running = false;
    this.dpr = 1;
    this.reduced = document.documentElement.classList.contains("reduce-motion");
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  setReducedMotion(on) {
    this.reduced = !!on;
  }

  resize() {
    const rect = this.host.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.canvas.style.width = rect.width + "px";
    this.canvas.style.height = rect.height + "px";
  }

  /* Fire a gem burst at a DOM anchor (a tile element or board cell). */
  burstAt(el, value) {
    if (this.reduced || !el) return;
    const hostRect = this.host.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const x = (rect.left + rect.width / 2 - hostRect.left) * this.dpr;
    const y = (rect.top + rect.height / 2 - hostRect.top) * this.dpr;
    const [light, deep] = hueFor(value);
    const big = value >= 128;
    const count = big ? 22 : 13;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (big ? 190 : 130) * (0.45 + Math.random() * 0.75) * this.dpr;
      this.particles.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70 * this.dpr,
        size: (big ? 3.4 : 2.6) * (0.7 + Math.random() * 0.9) * this.dpr,
        life: 1,
        decay: 1.6 + Math.random() * 1.1,
        spin: (Math.random() - 0.5) * 9,
        rot: Math.random() * Math.PI,
        color: Math.random() < 0.55 ? light : deep,
        shard: Math.random() < 0.7,
      });
    }

    if (big) {
      this.rings.push({ x: x, y: y, r: 6 * this.dpr, max: (big ? 84 : 54) * this.dpr, life: 1, color: light });
    }
    this.start();
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.update(dt);
      this.draw();
      if (this.particles.length || this.rings.length) {
        requestAnimationFrame(tick);
      } else {
        this.running = false;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };
    requestAnimationFrame(tick);
  }

  update(dt) {
    const gravity = 520 * this.dpr;
    for (const p of this.particles) {
      p.vy += gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      p.life -= p.decay * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const r of this.rings) {
      r.r += (r.max - r.r) * Math.min(1, dt * 9);
      r.life -= dt * 2.4;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (const r of this.rings) {
      ctx.globalAlpha = Math.max(0, r.life) * 0.5;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.2 * this.dpr * r.life;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      if (p.shard) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.5);
        ctx.lineTo(s, 0);
        ctx.lineTo(0, s * 1.5);
        ctx.lineTo(-s, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}
