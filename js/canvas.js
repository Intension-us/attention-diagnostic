// === canvas.js — Particle engine, easing, noise, convergence ===

'use strict';

(function() {
  const { EventBus, State } = window.App;

  const TEAL = '#00d4aa';
  const AMBER = '#ff9f43';
  const WHITE = '#ffffff';
  const DIM = '#333333';

  const canvas = document.getElementById('canvas-overlay');
  const ctx = canvas.getContext('2d');
  let W, H, dpr;
  let dots = [];
  let ripples = [];
  let running = true;
  let lastTime = 0;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuad(t) { return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; }

  function noise2D(x, y) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  }

  class Dot {
    constructor(opts = {}) {
      this.x = opts.x ?? W / 2;
      this.y = opts.y ?? H / 2;
      this.radius = opts.radius ?? 3;
      this.baseRadius = this.radius;
      this.color = opts.color ?? TEAL;
      this.opacity = opts.opacity ?? 1;
      this.baseOpacity = this.opacity;
      this.behavior = opts.behavior ?? 'drifting';
      this.target = opts.target ?? null;
      this.speed = opts.speed ?? 0.3;
      this.phase = opts.phase ?? Math.random() * Math.PI * 2;
      this.noiseOffset = opts.noiseOffset ?? Math.random() * 1000;
      this.alive = true;
      this.birth = performance.now();
      this.fadeIn = opts.fadeIn ?? 0;
      this.shape = opts.shape ?? 'circle';
      this.orbitRadius = 0;
      this.orbitAngle = Math.random() * Math.PI * 2;
      this.convergeStart = 0;
      this.convergeDuration = opts.convergeDuration ?? 2500;
      this.convergeDelay = opts.convergeDelay ?? 0;
      this.startX = this.x;
      this.startY = this.y;
    }

    update(now, dt) {
      const age = now - this.birth;
      let scale = 1;
      let opacity = this.baseOpacity;

      if (this.fadeIn > 0 && age < this.fadeIn) {
        opacity *= age / this.fadeIn;
      }

      switch (this.behavior) {
        case 'breathing':
          scale = 1 + 0.05 * Math.sin(now * 0.002 + this.phase);
          opacity = this.baseOpacity * (0.8 + 0.2 * Math.sin(now * 0.002 + this.phase));
          break;
        case 'pulsing':
          scale = 1 + 0.15 * Math.sin(now * 0.005 + this.phase);
          break;
        case 'drifting': {
          const nx = noise2D(this.x * 0.003 + this.noiseOffset, now * 0.0003);
          const ny = noise2D(this.y * 0.003 + this.noiseOffset + 100, now * 0.0003);
          this.x += nx * this.speed * (dt / 16);
          this.y += ny * this.speed * (dt / 16);
          if (this.x < -20) this.x = W + 20;
          if (this.x > W + 20) this.x = -20;
          if (this.y < -20) this.y = H + 20;
          if (this.y > H + 20) this.y = -20;
          break;
        }
        case 'converging': {
          const elapsed = now - this.convergeStart - this.convergeDelay;
          if (elapsed < 0) break;
          const t = Math.min(1, elapsed / this.convergeDuration);
          const e = easeOutCubic(t);
          this.x = this.startX + (this.target.x - this.startX) * e;
          this.y = this.startY + (this.target.y - this.startY) * e;
          if (t >= 1) {
            this.behavior = 'orbiting';
            this.orbitRadius = 3 + Math.random() * 2;
          }
          break;
        }
        case 'orbiting':
          if (this.target) {
            this.orbitAngle += 0.02;
            this.x = this.target.x + Math.cos(this.orbitAngle) * this.orbitRadius;
            this.y = this.target.y + Math.sin(this.orbitAngle) * this.orbitRadius;
          }
          break;
        case 'scatter':
          this.x += (Math.random() - 0.5) * 8;
          this.y += (Math.random() - 0.5) * 8;
          this.opacity -= 0.02;
          if (this.opacity < 0.01) this.alive = false;
          return;
      }

      this.opacity = opacity;
      this.radius = this.baseRadius * scale;
    }

    draw(ctx) {
      if (this.opacity <= 0) return;
      ctx.globalAlpha = this.opacity;
      ctx.fillStyle = this.color;
      if (this.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.shape === 'diamond') {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-this.radius, -this.radius, this.radius * 2, this.radius * 2);
        ctx.restore();
      } else if (this.shape === 'square') {
        ctx.fillRect(this.x - this.radius, this.y - this.radius, this.radius * 2, this.radius * 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  function addRipple(x, y, color) {
    ripples.push({ x, y, color: color || TEAL, start: performance.now(), duration: 600 });
  }

  function loop(now) {
    if (!running) { requestAnimationFrame(loop); return; }
    const dt = Math.min(now - lastTime, 50);
    lastTime = now;

    ctx.clearRect(0, 0, W, H);

    // Lite mode cap
    if (State.flags.liteMode && dots.length > 10) {
      dots.splice(10);
    }
    // Reduced motion cap
    if (State.flags.reducedMotion && dots.length > 10) {
      dots.splice(10);
    }

    for (let i = dots.length - 1; i >= 0; i--) {
      dots[i].update(now, dt);
      if (!dots[i].alive) { dots.splice(i, 1); continue; }
      dots[i].draw(ctx);
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      const t = (now - r.start) / r.duration;
      if (t > 1) { ripples.splice(i, 1); continue; }
      const radius = 20 + 40 * easeOutCubic(t);
      const alpha = 0.4 * (1 - t);
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
  });

  function getNumberTargets(numStr, count) {
    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext('2d');
    offscreen.width = W;
    offscreen.height = H;
    const fontSize = Math.min(W * 0.4, H * 0.25, 300);
    octx.font = `700 ${fontSize}px Inter, sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#fff';
    octx.fillText(numStr, W / 2, H * 0.38);
    const imageData = octx.getImageData(0, 0, W, H);
    const filled = [];
    const step = Math.max(3, Math.floor(Math.sqrt((W * H) / (count * 10))));
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const idx = (y * W + x) * 4;
        if (imageData.data[idx + 3] > 128) filled.push({ x, y });
      }
    }
    for (let i = filled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filled[i], filled[j]] = [filled[j], filled[i]];
    }
    return filled.slice(0, count);
  }

  function convergeToNumber(numStr, tealRatio) {
    const count = Math.min(130, Math.max(80, Math.floor(W * H / 8000)));
    const targets = getNumberTargets(numStr, count);
    const newDots = [];
    for (let i = 0; i < targets.length; i++) {
      const isTeal = (i / targets.length) < tealRatio;
      const dot = new Dot({
        x: Math.random() * W, y: Math.random() * H,
        radius: 3 + Math.random() * 2,
        color: isTeal ? TEAL : AMBER,
        behavior: 'drifting', fadeIn: 300
      });
      newDots.push(dot);
    }
    dots.push(...newDots);

    setTimeout(() => {
      const now = performance.now();
      newDots.forEach((dot, i) => {
        if (i < targets.length) {
          dot.target = targets[i];
          dot.behavior = 'converging';
          dot.convergeStart = now;
          dot.convergeDelay = Math.random() * 400;
          dot.convergeDuration = 2500;
          dot.startX = dot.x;
          dot.startY = dot.y;
        }
      });
    }, 2000);

    return newDots;
  }

  function addAmbientDots(count) {
    if (State.flags.liteMode) count = Math.min(count, 10);
    const added = [];
    for (let i = 0; i < count; i++) {
      const dot = new Dot({
        x: Math.random() * W, y: Math.random() * H,
        radius: 1 + Math.random() * 2,
        color: DIM, opacity: 0.2 + Math.random() * 0.3,
        behavior: 'drifting', speed: 0.1 + Math.random() * 0.2, fadeIn: 1000
      });
      dots.push(dot);
      added.push(dot);
    }
    return added;
  }

  function clearDots() {
    dots.forEach(d => d.behavior = 'scatter');
  }

  window.Canvas = {
    Dot, addRipple, convergeToNumber, addAmbientDots, clearDots,
    getDots: () => dots, getSize: () => ({ W, H }),
    easeOutCubic, easeInOutQuad, noise2D,
    pause: () => { running = false; },
    resume: () => { running = true; }
  };
})();
