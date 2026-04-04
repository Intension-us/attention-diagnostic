# Attention Diagnostic v0.2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a persona-specific, viral attention diagnostic that measures focus through escalating distractions on simulated phone/Mac UIs.

**Architecture:** HTML/CSS device mock shells with a canvas overlay for particles/effects. Event-bus-driven phase system where each phase is an async function returning measurement data. Distraction scheduling is config-driven from JSON, not hardcoded. All vanilla JS, zero dependencies, fully client-side.

**Tech Stack:** Vanilla JS (ES6+), HTML5 Canvas, CSS3 animations, no frameworks, no build step. Tests via Node's built-in `node:test` + `node:assert`.

**Spec:** `docs/superpowers/specs/2026-04-03-attention-diagnostic-v02-design.md`

---

## File Map

### New files (create)

```
index.html                    — Entry point: phase containers, canvas, CSS/JS imports
css/base.css                  — Reset, typography, dark theme, utility classes, transitions
css/devices.css               — Phone bezel, Mac window chrome, notification banner styles
css/chat.css                  — Onboarding chat bubbles, typing indicator
css/reveal.css                — Results cards, profile display, share UI, era timeline
js/main.js                    — Event bus, phase registry, state, app init
js/canvas.js                  — Dot class, particle render loop, easing/noise, convergence
js/onboarding.js              — Chat UI renderer, persona routing, device detection
js/device-shell.js            — Phone/Mac mock shell renderer + notification injection point
js/tasks.js                   — Task renderer: reads persona tasks from data, renders in shell
js/distraction-engine.js      — Declarative notification scheduler from JSON config
js/measurement.js             — Passive signal collector (mouse, keys, clicks, visibility)
js/scoring.js                 — 3-layer composite scoring, profile classification, era mapping
js/reveal.js                  — Reveal sub-phases (number, meta, profile, peers, era)
js/capture.js                 — Share mechanics (Web Share API), email capture, CTA
data/personas.json            — Persona definitions, task content, distraction mappings
data/distractions.json        — Full notification template library (per persona/device/phase)
data/cohorts.json             — Synthetic baseline data for peer comparison
tests/scoring.test.js         — Unit tests for scoring logic
tests/distraction-engine.test.js — Unit tests for scheduler timing/selection
tests/measurement.test.js     — Unit tests for measurement calculations
```

### Preserved from v0.1 (reference only)

```
_v01/script.js                — Archived: Dot class, easing, noise, convergence algorithm
_v01/style.css                — Archived: design tokens reference
_v01/index.html               — Archived: original structure reference
```

---

## Task 1: Project Scaffold + Event Bus

**Files:**
- Archive: `script.js` → `_v01/script.js`, `style.css` → `_v01/style.css`, `index.html` → `_v01/index.html`
- Create: `index.html`, `css/base.css`, `js/main.js`

- [ ] **Step 1: Archive v0.1 files**

```bash
mkdir -p _v01
mv script.js _v01/script.js
mv style.css _v01/style.css
mv index.html _v01/index.html
```

- [ ] **Step 2: Create directory structure**

```bash
mkdir -p css js data tests assets
```

- [ ] **Step 3: Create `js/main.js` — event bus + phase registry + state**

```javascript
// === ATTENTION DIAGNOSTIC v0.2 — main.js ===
// Event bus, phase registry, global state, app initialization.

'use strict';

// ===========================
// EVENT BUS
// ===========================
const EventBus = {
  _handlers: {},

  on(event, handler) {
    if (!this._handlers[event]) this._handlers[event] = [];
    this._handlers[event].push(handler);
  },

  off(event, handler) {
    if (!this._handlers[event]) return;
    this._handlers[event] = this._handlers[event].filter(h => h !== handler);
  },

  emit(event, data) {
    if (!this._handlers[event]) return;
    this._handlers[event].forEach(h => h(data));
  }
};

// ===========================
// SEEDABLE PRNG
// ===========================
function createPRNG(seed) {
  let s = seed;
  return function() {
    s = (s * 1664525 + 1013904223) & 0xFFFFFFFF;
    return (s >>> 0) / 0xFFFFFFFF;
  };
}

// ===========================
// STATE
// ===========================
const State = {
  persona: null,       // 'student' | 'knowledge_worker' | 'creative' | 'other'
  age: null,           // '18-24' | '25-34' | '35-44' | '45+' | null
  device: null,        // 'phone' | 'mac'
  currentPhase: null,  // string key of active phase
  sessionSeed: Date.now(),
  rng: null,           // seeded PRNG instance

  phases: {
    clean:    { time: 0, errors: 0, mouseComplexity: 0, tapPrecision: 0, clicks: [] },
    light:    { time: 0, errors: 0, notificationsClicked: [], hesitationMs: 0, clicks: [] },
    cascade:  { time: 0, errors: 0, notificationsClicked: [], abandonedTask: false, clicks: [] },
    recovery: { time: 0, errors: 0, refocusDelta: 0, soughtDistractions: false, clicks: [],
                timeToFirstAction: 0 }
  },

  passive: {
    tabSwitches: 0,
    keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 },
    mouseTrajectory: [],
    gazeData: null,
    externalInterrupts: 0
  },

  flags: {
    disengaged: false,
    spamClicker: false,
    leftMidTask: false,
    cameraEnabled: false,
    liteMode: false,
    reducedMotion: false
  },

  score: {
    raw: 0,
    attentionSeconds: 0,
    era: '',
    eraYear: 0,
    profileType: '',
    percentile: 0,
    distractionBreakdown: {}
  },

  reset() {
    this.persona = null;
    this.age = null;
    this.currentPhase = null;
    this.sessionSeed = Date.now();
    this.rng = createPRNG(this.sessionSeed);
    this.phases = {
      clean:    { time: 0, errors: 0, mouseComplexity: 0, tapPrecision: 0, clicks: [] },
      light:    { time: 0, errors: 0, notificationsClicked: [], hesitationMs: 0, clicks: [] },
      cascade:  { time: 0, errors: 0, notificationsClicked: [], abandonedTask: false, clicks: [] },
      recovery: { time: 0, errors: 0, refocusDelta: 0, soughtDistractions: false, clicks: [],
                  timeToFirstAction: 0 }
    };
    this.passive = {
      tabSwitches: 0,
      keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 },
      mouseTrajectory: [],
      gazeData: null,
      externalInterrupts: 0
    };
    this.flags = {
      disengaged: false, spamClicker: false, leftMidTask: false,
      cameraEnabled: false, liteMode: false, reducedMotion: false
    };
  }
};

// ===========================
// DEVICE DETECTION
// ===========================
function detectDevice() {
  const hasTouch = navigator.maxTouchPoints > 0;
  const isNarrow = window.innerWidth <= 768;
  return (hasTouch && isNarrow) ? 'phone' : 'mac';
}

function detectLiteMode() {
  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  return cores <= 2 || memory <= 2;
}

function detectReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// ===========================
// PHASE REGISTRY
// ===========================
const PhaseRegistry = {
  _phases: {},

  register(name, runFn) {
    this._phases[name] = runFn;
  },

  async run(name) {
    if (!this._phases[name]) throw new Error(`Unknown phase: ${name}`);
    State.currentPhase = name;
    EventBus.emit('phase:start', { phase: name });

    const result = await this._phases[name]();

    EventBus.emit('phase:end', { phase: name, result });
    return result;
  }
};

// ===========================
// APP INIT
// ===========================
const PHASE_ORDER = ['onboarding', 'clean', 'light', 'cascade', 'recovery', 'reveal', 'capture'];

async function startApp() {
  State.reset();
  State.device = detectDevice();
  State.flags.liteMode = detectLiteMode();
  State.flags.reducedMotion = detectReducedMotion();

  // Run phases in sequence
  for (const phase of PHASE_ORDER) {
    await PhaseRegistry.run(phase);
  }
}

// Boot when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startApp);
} else {
  startApp();
}

// Export for modules
window.App = { EventBus, State, PhaseRegistry, createPRNG, detectDevice };
```

- [ ] **Step 4: Create `css/base.css` — dark theme foundation**

```css
/* === base.css — Reset, typography, dark theme === */

*, *::before, *::after {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

:root {
  --teal: #00d4aa;
  --amber: #ff9f43;
  --red: #ff4757;
  --purple: #a55eea;
  --gold: #ffd700;
  --white: #ffffff;
  --dim: #333333;
  --bg: #0a0a0f;
  --text: #f0f0f0;
  --text-muted: #666680;
  --font: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}

/* Phase containers */
.phase {
  position: absolute;
  top: 0; left: 0;
  width: 100%; height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.4s ease;
}
.phase.active {
  opacity: 1;
  pointer-events: auto;
}

/* Canvas overlay */
#canvas-overlay {
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  pointer-events: none;
  z-index: 100;
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.1s !important;
  }
}

/* Utility */
.hidden { display: none !important; }
.sr-only {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0,0,0,0); border: 0;
}
```

- [ ] **Step 5: Create `index.html` — entry point**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>Attention Diagnostic — Intension</title>
  <meta name="description" content="Measure your attention span in 2.5 minutes. A viral diagnostic by Intension.">

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">

  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/devices.css">
  <link rel="stylesheet" href="css/chat.css">
  <link rel="stylesheet" href="css/reveal.css">
</head>
<body>
  <canvas id="canvas-overlay"></canvas>

  <div id="phase-onboarding" class="phase"></div>
  <div id="phase-clean" class="phase"></div>
  <div id="phase-light" class="phase"></div>
  <div id="phase-cascade" class="phase"></div>
  <div id="phase-recovery" class="phase"></div>
  <div id="phase-reveal" class="phase"></div>
  <div id="phase-capture" class="phase"></div>

  <footer class="disclaimer" aria-label="Disclaimer">
    This is an awareness tool, not a clinical test.
  </footer>

  <script src="js/main.js"></script>
  <script src="js/canvas.js"></script>
  <script src="js/measurement.js"></script>
  <script src="js/onboarding.js"></script>
  <script src="js/device-shell.js"></script>
  <script src="js/tasks.js"></script>
  <script src="js/distraction-engine.js"></script>
  <script src="js/scoring.js"></script>
  <script src="js/reveal.js"></script>
  <script src="js/capture.js"></script>
</body>
</html>
```

- [ ] **Step 6: Verify scaffold loads**

```bash
cd ~/development/attention-diagnostic
python3 -m http.server 8847 &
open http://localhost:8847
```

Expected: Black screen, no console errors (phases are registered but empty). Canvas is present. Kill server after.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: v0.2 scaffold — event bus, phase registry, state machine, base CSS

Archive v0.1 to _v01/. Fresh structure with modular JS files,
CSS layers, and data-driven architecture."
```

---

## Task 2: Canvas Engine (Port from v0.1)

**Files:**
- Create: `js/canvas.js`
- Reference: `_v01/script.js` lines 88–286 (Dot class, render loop, easing, noise)

- [ ] **Step 1: Create `js/canvas.js` — particle system**

Port the Dot class, render loop, easing functions, and noise from v0.1. Adapt for overlay mode (pointer-events: none canvas on top of DOM).

```javascript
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

  // ---- Resize ----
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

  // ---- Easing ----
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuad(t) { return t < 0.5 ? 2*t*t : 1 - Math.pow(-2*t+2, 2)/2; }

  // ---- Noise ----
  function noise2D(x, y) {
    const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    return (n - Math.floor(n)) * 2 - 1;
  }

  // ---- Dot ----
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
      // Convergence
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

      // Fade in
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
          // Wrap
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

        case 'scatter': {
          this.x += (Math.random() - 0.5) * 8;
          this.y += (Math.random() - 0.5) * 8;
          this.opacity -= 0.02;
          if (this.opacity < 0.01) this.alive = false;
          return;
        }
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
        ctx.fillRect(this.x - this.radius, this.y - this.radius,
                     this.radius * 2, this.radius * 2);
      }
      ctx.globalAlpha = 1;
    }
  }

  // ---- Ripple ----
  function addRipple(x, y, color) {
    ripples.push({ x, y, color: color || TEAL, start: performance.now(), duration: 600 });
  }

  // ---- Render Loop ----
  function loop(now) {
    if (!running) { requestAnimationFrame(loop); return; }
    const dt = Math.min(now - lastTime, 50);
    lastTime = now;

    ctx.clearRect(0, 0, W, H);

    // Update & draw dots
    for (let i = dots.length - 1; i >= 0; i--) {
      dots[i].update(now, dt);
      if (!dots[i].alive) { dots.splice(i, 1); continue; }
      dots[i].draw(ctx);
    }

    // Draw ripples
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

  // ---- Visibility ----
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
  });

  // ---- Number Convergence ----
  function getNumberTargets(numStr, count) {
    const offscreen = document.createElement('canvas');
    const octx = offscreen.getContext('2d');
    offscreen.width = W;
    offscreen.height = H;
    const fontSize = Math.min(W * 0.5, 400);
    octx.font = `700 ${fontSize}px Inter, sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#fff';
    octx.fillText(numStr, W / 2, H * 0.4);
    const imageData = octx.getImageData(0, 0, W, H);
    const filled = [];
    const step = Math.max(3, Math.floor(Math.sqrt((W * H) / (count * 10))));
    for (let y = 0; y < H; y += step) {
      for (let x = 0; x < W; x += step) {
        const idx = (y * W + x) * 4;
        if (imageData.data[idx + 3] > 128) filled.push({ x, y });
      }
    }
    // Shuffle and take count
    for (let i = filled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [filled[i], filled[j]] = [filled[j], filled[i]];
    }
    return filled.slice(0, count);
  }

  function convergeToNumber(numStr, tealRatio) {
    const count = Math.min(130, Math.max(80, Math.floor(W * H / 8000)));
    const targets = getNumberTargets(numStr, count);

    // Create particles
    const newDots = [];
    for (let i = 0; i < targets.length; i++) {
      const isTeal = (i / targets.length) < tealRatio;
      const dot = new Dot({
        x: Math.random() * W,
        y: Math.random() * H,
        radius: 3 + Math.random() * 2,
        color: isTeal ? TEAL : AMBER,
        behavior: 'drifting',
        fadeIn: 300
      });
      newDots.push(dot);
    }
    dots.push(...newDots);

    // After 2s drift, start convergence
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

  // ---- Ambient Dots ----
  function addAmbientDots(count) {
    const added = [];
    for (let i = 0; i < count; i++) {
      const dot = new Dot({
        x: Math.random() * W,
        y: Math.random() * H,
        radius: 1 + Math.random() * 2,
        color: DIM,
        opacity: 0.2 + Math.random() * 0.3,
        behavior: 'drifting',
        speed: 0.1 + Math.random() * 0.2,
        fadeIn: 1000
      });
      dots.push(dot);
      added.push(dot);
    }
    return added;
  }

  function clearDots() {
    dots.forEach(d => d.behavior = 'scatter');
  }

  // ---- Public API ----
  window.Canvas = {
    Dot, addRipple, convergeToNumber, addAmbientDots, clearDots,
    getDots: () => dots,
    getSize: () => ({ W, H }),
    easeOutCubic, easeInOutQuad, noise2D,
    pause: () => { running = false; },
    resume: () => { running = true; }
  };
})();
```

- [ ] **Step 2: Verify canvas renders ambient dots**

Temporarily add to bottom of `js/main.js` before `startApp`:

```javascript
// TEMP TEST — remove after verifying
setTimeout(() => { window.Canvas.addAmbientDots(30); }, 500);
```

Open in browser. Expected: ~30 dim dots drifting organically on black background. Remove temp code after confirming.

- [ ] **Step 3: Commit**

```bash
git add js/canvas.js
git commit -m "feat: canvas engine — Dot class, particle system, convergence from v0.1"
```

---

## Task 3: Data Layer

**Files:**
- Create: `data/personas.json`, `data/distractions.json`, `data/cohorts.json`

- [ ] **Step 1: Create `data/personas.json`**

```json
{
  "student": {
    "label": "Student",
    "tasks": {
      "phone": {
        "clean": {
          "instruction": "Find your assignment due date in the student portal",
          "app": "student_portal",
          "target": { "type": "email", "from": "Prof. Chen", "subject": "Final Project — Due Friday", "snippet": "Please submit by 11:59 PM..." },
          "decoys": [
            { "from": "Campus Events", "subject": "Spring Concert This Weekend", "snippet": "Don't miss..." },
            { "from": "Library", "subject": "Book Hold Ready", "snippet": "Your hold on..." },
            { "from": "Registrar", "subject": "Fall Registration Opens", "snippet": "Priority registration..." },
            { "from": "Study Group", "subject": "Meeting tomorrow?", "snippet": "Hey, are we still..." }
          ]
        },
        "light": {
          "instruction": "Find the study group message about tomorrow's meeting",
          "app": "messages",
          "target": { "type": "message", "from": "Study Group", "preview": "Can we meet at 3 instead?" },
          "decoys": [
            { "from": "Mom", "preview": "Call me when you get a chance" },
            { "from": "Roommate", "preview": "Did you eat my leftovers" },
            { "from": "Campus Rec", "preview": "Gym closes early today" }
          ]
        },
        "cascade": {
          "instruction": "Find the email from your advisor about changing your major",
          "app": "email",
          "target": { "type": "email", "from": "Dr. Rivera", "subject": "RE: Major Change Request", "snippet": "I've reviewed your request..." },
          "decoys": [
            { "from": "Financial Aid", "subject": "Action Required: FAFSA", "snippet": "Your application..." },
            { "from": "TA — Chem 201", "subject": "Lab Report Feedback", "snippet": "See attached..." },
            { "from": "Career Services", "subject": "Resume Workshop", "snippet": "Sign up for..." },
            { "from": "Bookstore", "subject": "Textbook Rental Due", "snippet": "Return by..." },
            { "from": "Housing", "subject": "Room Selection Opens", "snippet": "Your time slot..." }
          ]
        },
        "recovery": {
          "instruction": "Find the notification about your textbook rental being due",
          "app": "email",
          "target": { "type": "email", "from": "Bookstore", "subject": "Textbook Rental Due Tomorrow", "snippet": "Please return..." },
          "decoys": [
            { "from": "Prof. Chen", "subject": "Office Hours Change", "snippet": "Moving to..." },
            { "from": "Campus Safety", "subject": "Weather Alert", "snippet": "Severe thunderstorm..." },
            { "from": "Student Gov", "subject": "Election Results", "snippet": "Congratulations to..." }
          ]
        }
      },
      "mac": {
        "clean": {
          "instruction": "Find your assignment due date in the student portal",
          "app": "student_portal",
          "target": { "type": "email", "from": "Prof. Chen", "subject": "Final Project — Due Friday", "snippet": "Please submit by 11:59 PM..." },
          "decoys": [
            { "from": "Campus Events", "subject": "Spring Concert This Weekend", "snippet": "Don't miss..." },
            { "from": "Library", "subject": "Book Hold Ready", "snippet": "Your hold on..." },
            { "from": "Registrar", "subject": "Fall Registration Opens", "snippet": "Priority registration..." },
            { "from": "Study Group", "subject": "Meeting tomorrow?", "snippet": "Hey, are we still..." }
          ]
        },
        "light": {
          "instruction": "Find the study group message about tomorrow's meeting",
          "app": "messages",
          "target": { "type": "message", "from": "Study Group", "preview": "Can we meet at 3 instead?" },
          "decoys": [
            { "from": "Mom", "preview": "Call me when you get a chance" },
            { "from": "Roommate", "preview": "Did you eat my leftovers" },
            { "from": "Campus Rec", "preview": "Gym closes early today" }
          ]
        },
        "cascade": {
          "instruction": "Find the email from your advisor about changing your major",
          "app": "email",
          "target": { "type": "email", "from": "Dr. Rivera", "subject": "RE: Major Change Request", "snippet": "I've reviewed your request..." },
          "decoys": [
            { "from": "Financial Aid", "subject": "Action Required: FAFSA", "snippet": "Your application..." },
            { "from": "TA — Chem 201", "subject": "Lab Report Feedback", "snippet": "See attached..." },
            { "from": "Career Services", "subject": "Resume Workshop", "snippet": "Sign up for..." },
            { "from": "Bookstore", "subject": "Textbook Rental Due", "snippet": "Return by..." },
            { "from": "Housing", "subject": "Room Selection Opens", "snippet": "Your time slot..." }
          ]
        },
        "recovery": {
          "instruction": "Find the notification about your textbook rental being due",
          "app": "email",
          "target": { "type": "email", "from": "Bookstore", "subject": "Textbook Rental Due Tomorrow", "snippet": "Please return..." },
          "decoys": [
            { "from": "Prof. Chen", "subject": "Office Hours Change", "snippet": "Moving to..." },
            { "from": "Campus Safety", "subject": "Weather Alert", "snippet": "Severe thunderstorm..." },
            { "from": "Student Gov", "subject": "Election Results", "snippet": "Congratulations to..." }
          ]
        }
      }
    }
  },
  "knowledge_worker": {
    "label": "Knowledge Worker",
    "tasks": {
      "phone": {
        "clean": {
          "instruction": "Find the email from Sarah about the project deadline",
          "app": "email",
          "target": { "type": "email", "from": "Sarah Kim", "subject": "Project deadline moved to Thursday", "snippet": "Hey, just a heads up..." },
          "decoys": [
            { "from": "HR", "subject": "Benefits Enrollment Reminder", "snippet": "Open enrollment ends..." },
            { "from": "Jira", "subject": "[PROJ-142] Bug assigned to you", "snippet": "Priority: High..." },
            { "from": "Newsletter", "subject": "This Week in Tech", "snippet": "Top stories..." },
            { "from": "Mike (PM)", "subject": "Standup notes", "snippet": "Action items from today..." }
          ]
        },
        "light": {
          "instruction": "Find Mike's message about the standup action items",
          "app": "messages",
          "target": { "type": "message", "from": "Mike (PM)", "preview": "Can you update the ticket before EOD?" },
          "decoys": [
            { "from": "#general", "preview": "Pizza in the kitchen! 🍕" },
            { "from": "Sarah Kim", "preview": "Did you see the updated mockups?" },
            { "from": "IT Support", "preview": "Scheduled maintenance tonight" }
          ]
        },
        "cascade": {
          "instruction": "Find the email about the client presentation on Friday",
          "app": "email",
          "target": { "type": "email", "from": "VP Sales", "subject": "Client Deck — Need Your Section by Wed", "snippet": "Please add the technical..." },
          "decoys": [
            { "from": "Calendar", "subject": "Reminder: Design Review in 15 min", "snippet": "Conference Room B..." },
            { "from": "Expense System", "subject": "Receipt needed for dinner", "snippet": "Your expense report..." },
            { "from": "LinkedIn", "subject": "5 people viewed your profile", "snippet": "See who's looking..." },
            { "from": "AWS", "subject": "Billing Alert", "snippet": "Your estimated charges..." },
            { "from": "Slack Bot", "subject": "Workflow reminder", "snippet": "Complete your weekly..." }
          ]
        },
        "recovery": {
          "instruction": "Find the IT support message about tonight's maintenance",
          "app": "messages",
          "target": { "type": "message", "from": "IT Support", "preview": "Systems will be down 11PM-2AM for maintenance" },
          "decoys": [
            { "from": "Sarah Kim", "preview": "Thanks for updating that!" },
            { "from": "#random", "preview": "Anyone want to grab lunch?" },
            { "from": "Mike (PM)", "preview": "Standup moved to 10:30 tomorrow" }
          ]
        }
      },
      "mac": {
        "clean": {
          "instruction": "Find the email from Sarah about the project deadline",
          "app": "email",
          "target": { "type": "email", "from": "Sarah Kim", "subject": "Project deadline moved to Thursday", "snippet": "Hey, just a heads up..." },
          "decoys": [
            { "from": "HR", "subject": "Benefits Enrollment Reminder", "snippet": "Open enrollment ends..." },
            { "from": "Jira", "subject": "[PROJ-142] Bug assigned to you", "snippet": "Priority: High..." },
            { "from": "Newsletter", "subject": "This Week in Tech", "snippet": "Top stories..." },
            { "from": "Mike (PM)", "subject": "Standup notes", "snippet": "Action items from today..." }
          ]
        },
        "light": {
          "instruction": "Find Mike's message about the standup action items",
          "app": "messages",
          "target": { "type": "message", "from": "Mike (PM)", "preview": "Can you update the ticket before EOD?" },
          "decoys": [
            { "from": "#general", "preview": "Pizza in the kitchen! 🍕" },
            { "from": "Sarah Kim", "preview": "Did you see the updated mockups?" },
            { "from": "IT Support", "preview": "Scheduled maintenance tonight" }
          ]
        },
        "cascade": {
          "instruction": "Find the email about the client presentation on Friday",
          "app": "email",
          "target": { "type": "email", "from": "VP Sales", "subject": "Client Deck — Need Your Section by Wed", "snippet": "Please add the technical..." },
          "decoys": [
            { "from": "Calendar", "subject": "Reminder: Design Review in 15 min", "snippet": "Conference Room B..." },
            { "from": "Expense System", "subject": "Receipt needed for dinner", "snippet": "Your expense report..." },
            { "from": "LinkedIn", "subject": "5 people viewed your profile", "snippet": "See who's looking..." },
            { "from": "AWS", "subject": "Billing Alert", "snippet": "Your estimated charges..." },
            { "from": "Slack Bot", "subject": "Workflow reminder", "snippet": "Complete your weekly..." }
          ]
        },
        "recovery": {
          "instruction": "Find the IT support message about tonight's maintenance",
          "app": "messages",
          "target": { "type": "message", "from": "IT Support", "preview": "Systems will be down 11PM-2AM for maintenance" },
          "decoys": [
            { "from": "Sarah Kim", "preview": "Thanks for updating that!" },
            { "from": "#random", "preview": "Anyone want to grab lunch?" },
            { "from": "Mike (PM)", "preview": "Standup moved to 10:30 tomorrow" }
          ]
        }
      }
    }
  },
  "creative": {
    "label": "Creative",
    "tasks": {
      "phone": {
        "clean": {
          "instruction": "Find the reference image your client sent",
          "app": "messages",
          "target": { "type": "message", "from": "Client — Aura Brand", "preview": "Here's the moodboard we discussed [image]" },
          "decoys": [
            { "from": "Dribbble", "preview": "Your shot got 12 new likes" },
            { "from": "Adobe CC", "preview": "Your subscription renews tomorrow" },
            { "from": "Freelancer Group", "preview": "Anyone available for a rush job?" },
            { "from": "Spotify", "preview": "Your Discover Weekly is ready" }
          ]
        },
        "light": {
          "instruction": "Find the Figma comment about the hero section",
          "app": "email",
          "target": { "type": "email", "from": "Figma", "subject": "New comment on Hero Section v3", "snippet": "Jess left a comment: Can we try..." },
          "decoys": [
            { "from": "Behance", "subject": "You were featured!", "snippet": "Your project was selected..." },
            { "from": "Client — Aura Brand", "subject": "Invoice received", "snippet": "Thanks, payment processing..." },
            { "from": "Font Foundry", "subject": "New release: Satoshi Variable", "snippet": "Download now..." }
          ]
        },
        "cascade": {
          "instruction": "Find the email about the revised brand guidelines",
          "app": "email",
          "target": { "type": "email", "from": "Jess (Art Director)", "subject": "Updated Brand Guidelines v2.1", "snippet": "Major changes to color palette..." },
          "decoys": [
            { "from": "Instagram", "subject": "Your post has 50+ likes", "snippet": "See who liked..." },
            { "from": "Canva", "subject": "New templates for you", "snippet": "Based on your recent..." },
            { "from": "Pinterest", "subject": "New ideas for your board", "snippet": "Trending pins..." },
            { "from": "Unsplash", "subject": "Your photo was downloaded 100x", "snippet": "Congrats!" },
            { "from": "Client — Zephyr", "subject": "URGENT: Need revision by EOD", "snippet": "The stakeholders want..." }
          ]
        },
        "recovery": {
          "instruction": "Find the message about the font foundry's new release",
          "app": "email",
          "target": { "type": "email", "from": "Font Foundry", "subject": "New release: Satoshi Variable", "snippet": "Introducing weight axis from 100-900..." },
          "decoys": [
            { "from": "Dribbble", "subject": "Weekly inspiration", "snippet": "Top shots this week..." },
            { "from": "Adobe CC", "subject": "Photoshop update available", "snippet": "New AI features..." },
            { "from": "Jess (Art Director)", "subject": "RE: Brand Guidelines", "snippet": "Looks great, one more thing..." }
          ]
        }
      },
      "mac": {
        "clean": {
          "instruction": "Find the reference image your client sent",
          "app": "messages",
          "target": { "type": "message", "from": "Client — Aura Brand", "preview": "Here's the moodboard we discussed [image]" },
          "decoys": [
            { "from": "Dribbble", "preview": "Your shot got 12 new likes" },
            { "from": "Adobe CC", "preview": "Your subscription renews tomorrow" },
            { "from": "Freelancer Group", "preview": "Anyone available for a rush job?" },
            { "from": "Spotify", "preview": "Your Discover Weekly is ready" }
          ]
        },
        "light": {
          "instruction": "Find the Figma comment about the hero section",
          "app": "email",
          "target": { "type": "email", "from": "Figma", "subject": "New comment on Hero Section v3", "snippet": "Jess left a comment: Can we try..." },
          "decoys": [
            { "from": "Behance", "subject": "You were featured!", "snippet": "Your project was selected..." },
            { "from": "Client — Aura Brand", "subject": "Invoice received", "snippet": "Thanks, payment processing..." },
            { "from": "Font Foundry", "subject": "New release: Satoshi Variable", "snippet": "Download now..." }
          ]
        },
        "cascade": {
          "instruction": "Find the email about the revised brand guidelines",
          "app": "email",
          "target": { "type": "email", "from": "Jess (Art Director)", "subject": "Updated Brand Guidelines v2.1", "snippet": "Major changes to color palette..." },
          "decoys": [
            { "from": "Instagram", "subject": "Your post has 50+ likes", "snippet": "See who liked..." },
            { "from": "Canva", "subject": "New templates for you", "snippet": "Based on your recent..." },
            { "from": "Pinterest", "subject": "New ideas for your board", "snippet": "Trending pins..." },
            { "from": "Unsplash", "subject": "Your photo was downloaded 100x", "snippet": "Congrats!" },
            { "from": "Client — Zephyr", "subject": "URGENT: Need revision by EOD", "snippet": "The stakeholders want..." }
          ]
        },
        "recovery": {
          "instruction": "Find the message about the font foundry's new release",
          "app": "email",
          "target": { "type": "email", "from": "Font Foundry", "subject": "New release: Satoshi Variable", "snippet": "Introducing weight axis from 100-900..." },
          "decoys": [
            { "from": "Dribbble", "subject": "Weekly inspiration", "snippet": "Top shots this week..." },
            { "from": "Adobe CC", "subject": "Photoshop update available", "snippet": "New AI features..." },
            { "from": "Jess (Art Director)", "subject": "RE: Brand Guidelines", "snippet": "Looks great, one more thing..." }
          ]
        }
      }
    }
  },
  "other": {
    "label": "Other",
    "tasks": {
      "phone": {
        "clean": {
          "instruction": "Find the confirmation email for your upcoming appointment",
          "app": "email",
          "target": { "type": "email", "from": "CityHealth Clinic", "subject": "Appointment Confirmation — Apr 10", "snippet": "Your appointment is scheduled for..." },
          "decoys": [
            { "from": "Amazon", "subject": "Your order has shipped", "snippet": "Estimated delivery..." },
            { "from": "Bank", "subject": "Monthly Statement Ready", "snippet": "Your March statement..." },
            { "from": "Utility Co", "subject": "Bill Due Apr 15", "snippet": "Your current balance..." },
            { "from": "Newsletter", "subject": "Weekend Events Near You", "snippet": "Top picks..." }
          ]
        },
        "light": {
          "instruction": "Find the shipping notification for your Amazon order",
          "app": "email",
          "target": { "type": "email", "from": "Amazon", "subject": "Your order has shipped!", "snippet": "Track your package: arriving Thursday..." },
          "decoys": [
            { "from": "Friend — Sam", "preview": "Are we still on for Saturday?" },
            { "from": "DoorDash", "preview": "🍔 $5 off your next order" },
            { "from": "News App", "preview": "Breaking: Major storm warning" }
          ]
        },
        "cascade": {
          "instruction": "Find the email from your bank about your monthly statement",
          "app": "email",
          "target": { "type": "email", "from": "Chase Bank", "subject": "Your March Statement is Ready", "snippet": "View your statement online..." },
          "decoys": [
            { "from": "Lyft", "subject": "Your ride receipt", "snippet": "Trip on Mar 28..." },
            { "from": "Instagram", "subject": "You have new followers", "snippet": "3 people followed you..." },
            { "from": "Spotify", "subject": "Your 2026 playlist", "snippet": "Based on your listening..." },
            { "from": "CVS", "subject": "Prescription Ready", "snippet": "Pick up at..." },
            { "from": "Airbnb", "subject": "Dream getaways near you", "snippet": "Weekend deals..." }
          ]
        },
        "recovery": {
          "instruction": "Find the utility company's bill notification",
          "app": "email",
          "target": { "type": "email", "from": "Utility Co", "subject": "Bill Due Apr 15 — $127.43", "snippet": "Pay online or set up autopay..." },
          "decoys": [
            { "from": "CityHealth Clinic", "subject": "Follow-up appointment", "snippet": "Schedule your..." },
            { "from": "Amazon", "subject": "Rate your recent purchase", "snippet": "How was your..." },
            { "from": "Bank", "subject": "Security alert", "snippet": "New login detected..." }
          ]
        }
      },
      "mac": {
        "clean": {
          "instruction": "Find the confirmation email for your upcoming appointment",
          "app": "email",
          "target": { "type": "email", "from": "CityHealth Clinic", "subject": "Appointment Confirmation — Apr 10", "snippet": "Your appointment is scheduled for..." },
          "decoys": [
            { "from": "Amazon", "subject": "Your order has shipped", "snippet": "Estimated delivery..." },
            { "from": "Bank", "subject": "Monthly Statement Ready", "snippet": "Your March statement..." },
            { "from": "Utility Co", "subject": "Bill Due Apr 15", "snippet": "Your current balance..." },
            { "from": "Newsletter", "subject": "Weekend Events Near You", "snippet": "Top picks..." }
          ]
        },
        "light": {
          "instruction": "Find the shipping notification for your Amazon order",
          "app": "email",
          "target": { "type": "email", "from": "Amazon", "subject": "Your order has shipped!", "snippet": "Track your package: arriving Thursday..." },
          "decoys": [
            { "from": "Friend — Sam", "preview": "Are we still on for Saturday?" },
            { "from": "DoorDash", "preview": "🍔 $5 off your next order" },
            { "from": "News App", "preview": "Breaking: Major storm warning" }
          ]
        },
        "cascade": {
          "instruction": "Find the email from your bank about your monthly statement",
          "app": "email",
          "target": { "type": "email", "from": "Chase Bank", "subject": "Your March Statement is Ready", "snippet": "View your statement online..." },
          "decoys": [
            { "from": "Lyft", "subject": "Your ride receipt", "snippet": "Trip on Mar 28..." },
            { "from": "Instagram", "subject": "You have new followers", "snippet": "3 people followed you..." },
            { "from": "Spotify", "subject": "Your 2026 playlist", "snippet": "Based on your listening..." },
            { "from": "CVS", "subject": "Prescription Ready", "snippet": "Pick up at..." },
            { "from": "Airbnb", "subject": "Dream getaways near you", "snippet": "Weekend deals..." }
          ]
        },
        "recovery": {
          "instruction": "Find the utility company's bill notification",
          "app": "email",
          "target": { "type": "email", "from": "Utility Co", "subject": "Bill Due Apr 15 — $127.43", "snippet": "Pay online or set up autopay..." },
          "decoys": [
            { "from": "CityHealth Clinic", "subject": "Follow-up appointment", "snippet": "Schedule your..." },
            { "from": "Amazon", "subject": "Rate your recent purchase", "snippet": "How was your..." },
            { "from": "Bank", "subject": "Security alert", "snippet": "New login detected..." }
          ]
        }
      }
    }
  }
}
```

- [ ] **Step 2: Create `data/distractions.json`**

```json
{
  "student": {
    "phone": {
      "light": [
        { "type": "text", "from": "Mom", "preview": "Hey, can you call me later?", "delay": "5-8s", "position": "top", "category": "social" },
        { "type": "badge", "app": "Instagram", "count": 4, "delay": "12-15s", "category": "social" },
        { "type": "typing", "app": "Messages", "from": "Roommate", "delay": "18-20s", "category": "social" }
      ],
      "cascade": [
        { "type": "call", "from": "Dad", "delay": "2-3s", "overlay": true, "category": "social" },
        { "type": "text", "from": "Group Chat (5)", "preview": "omg did you see this", "delay": "5-6s", "category": "social" },
        { "type": "text", "from": "Group Chat (5)", "preview": "LMAOOO", "delay": "6-7s", "category": "social" },
        { "type": "text", "from": "Group Chat (5)", "preview": "wait what", "delay": "7-8s", "category": "social" },
        { "type": "notification", "app": "TikTok", "preview": "Your video has 200 views!", "delay": "9-11s", "category": "content" },
        { "type": "notification", "app": "DoorDash", "preview": "🍕 $0 delivery fee for the next 30 min", "delay": "13-15s", "category": "promo" },
        { "type": "badge", "app": "Snapchat", "count": 7, "delay": "16-18s", "category": "social" },
        { "type": "notification", "app": "News", "preview": "Breaking: Major announcement from...", "delay": "20-22s", "category": "content" },
        { "type": "text", "from": "Best Friend", "preview": "are you coming tonight or not", "delay": "24-26s", "category": "social" }
      ]
    },
    "mac": {
      "light": [
        { "type": "notification", "app": "Messages", "from": "Mom", "preview": "Hey, can you call me later?", "delay": "5-8s", "position": "top-right", "category": "social" },
        { "type": "badge", "app": "Mail", "count": 3, "delay": "12-15s", "category": "work" },
        { "type": "notification", "app": "Slack", "from": "Study Group", "preview": "Anyone have notes from today?", "delay": "18-20s", "category": "social" }
      ],
      "cascade": [
        { "type": "notification", "app": "FaceTime", "from": "Dad", "preview": "Incoming FaceTime call...", "delay": "2-3s", "overlay": true, "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Group Chat", "preview": "omg did you see this", "delay": "5-6s", "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Group Chat", "preview": "LMAOOO", "delay": "6-7s", "category": "social" },
        { "type": "notification", "app": "Chrome", "from": "YouTube", "preview": "New video from your subscription", "delay": "9-11s", "category": "content" },
        { "type": "badge", "app": "Discord", "count": 12, "delay": "13-15s", "category": "social" },
        { "type": "notification", "app": "Calendar", "preview": "Study session in 15 minutes", "delay": "17-19s", "category": "work" },
        { "type": "notification", "app": "Spotify", "preview": "Your friend started listening to...", "delay": "22-24s", "category": "content" },
        { "type": "notification", "app": "Messages", "from": "Best Friend", "preview": "are you coming tonight or not", "delay": "25-27s", "category": "social" }
      ]
    }
  },
  "knowledge_worker": {
    "phone": {
      "light": [
        { "type": "text", "from": "Partner", "preview": "Can you pick up milk on the way home?", "delay": "6-9s", "category": "social" },
        { "type": "notification", "app": "Slack", "preview": "#general: Pizza in the kitchen! 🍕", "delay": "13-16s", "category": "work" },
        { "type": "badge", "app": "Gmail", "count": 5, "delay": "19-22s", "category": "work" }
      ],
      "cascade": [
        { "type": "call", "from": "Mom", "delay": "2-4s", "overlay": true, "category": "social" },
        { "type": "notification", "app": "Slack", "preview": "@you: Can you hop on a quick call?", "delay": "5-7s", "category": "work" },
        { "type": "notification", "app": "LinkedIn", "preview": "Someone viewed your profile", "delay": "8-10s", "category": "social" },
        { "type": "text", "from": "Partner", "preview": "Also we need to talk about this weekend", "delay": "11-13s", "category": "social" },
        { "type": "notification", "app": "Calendar", "preview": "Meeting in 10 minutes: Sprint Review", "delay": "14-16s", "category": "work" },
        { "type": "notification", "app": "Uber Eats", "preview": "🍔 Free delivery for the next hour", "delay": "17-19s", "category": "promo" },
        { "type": "badge", "app": "Slack", "count": 14, "delay": "20-22s", "category": "work" },
        { "type": "notification", "app": "NYT", "preview": "Breaking: Markets surge on...", "delay": "23-25s", "category": "content" },
        { "type": "text", "from": "College Friend", "preview": "dude you seeing this game rn??", "delay": "26-28s", "category": "social" }
      ]
    },
    "mac": {
      "light": [
        { "type": "notification", "app": "Messages", "from": "Partner", "preview": "Can you pick up milk on the way home?", "delay": "6-9s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Slack", "from": "#general", "preview": "Pizza in the kitchen! 🍕", "delay": "13-16s", "position": "top-right", "category": "work" },
        { "type": "badge", "app": "Mail", "count": 5, "delay": "19-22s", "category": "work" }
      ],
      "cascade": [
        { "type": "notification", "app": "FaceTime", "from": "Mom", "preview": "Incoming FaceTime call...", "delay": "2-4s", "overlay": true, "category": "social" },
        { "type": "notification", "app": "Slack", "from": "Direct Message", "preview": "@you: Can you hop on a quick call?", "delay": "5-7s", "position": "top-right", "category": "work" },
        { "type": "notification", "app": "Chrome", "from": "LinkedIn", "preview": "5 people viewed your profile this week", "delay": "8-10s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Partner", "preview": "Also we need to talk about this weekend", "delay": "11-13s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Calendar", "preview": "Sprint Review in 10 minutes", "delay": "14-16s", "position": "top-right", "category": "work" },
        { "type": "badge", "app": "Slack", "count": 14, "delay": "18-20s", "category": "work" },
        { "type": "notification", "app": "News", "preview": "Breaking: Markets surge on...", "delay": "22-24s", "position": "top-right", "category": "content" },
        { "type": "notification", "app": "Messages", "from": "College Friend", "preview": "dude you seeing this game rn??", "delay": "26-28s", "position": "top-right", "category": "social" }
      ]
    }
  },
  "creative": {
    "phone": {
      "light": [
        { "type": "notification", "app": "Instagram", "preview": "Your story was viewed by 23 people", "delay": "5-8s", "category": "social" },
        { "type": "text", "from": "Creative Friend", "preview": "have you seen this inspo? [link]", "delay": "12-15s", "category": "content" },
        { "type": "badge", "app": "Pinterest", "count": 8, "delay": "18-21s", "category": "content" }
      ],
      "cascade": [
        { "type": "call", "from": "Client — Zephyr", "delay": "2-3s", "overlay": true, "category": "work" },
        { "type": "notification", "app": "Instagram", "preview": "@designfluencer tagged you in a post", "delay": "5-7s", "category": "social" },
        { "type": "text", "from": "Creative Friend", "preview": "WAIT look at this portfolio", "delay": "8-9s", "category": "content" },
        { "type": "text", "from": "Creative Friend", "preview": "[link]", "delay": "9-10s", "category": "content" },
        { "type": "notification", "app": "Behance", "preview": "Your project was appreciated 50 times", "delay": "12-14s", "category": "social" },
        { "type": "notification", "app": "Spotify", "preview": "Your Discover Weekly is ready 🎵", "delay": "16-18s", "category": "content" },
        { "type": "text", "from": "Client — Aura Brand", "preview": "Hey can we jump on a call about revisions?", "delay": "20-22s", "category": "work" },
        { "type": "badge", "app": "TikTok", "count": 6, "delay": "24-26s", "category": "content" },
        { "type": "notification", "app": "DoorDash", "preview": "🍜 Craving something? Free delivery", "delay": "27-29s", "category": "promo" }
      ]
    },
    "mac": {
      "light": [
        { "type": "notification", "app": "Chrome", "from": "Instagram", "preview": "Your story was viewed by 23 people", "delay": "5-8s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Creative Friend", "preview": "have you seen this inspo? [link]", "delay": "12-15s", "position": "top-right", "category": "content" },
        { "type": "badge", "app": "Figma", "count": 3, "delay": "18-21s", "category": "work" }
      ],
      "cascade": [
        { "type": "notification", "app": "FaceTime", "from": "Client — Zephyr", "preview": "Incoming call...", "delay": "2-3s", "overlay": true, "category": "work" },
        { "type": "notification", "app": "Chrome", "from": "Instagram", "preview": "@designfluencer tagged you", "delay": "5-7s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Creative Friend", "preview": "WAIT look at this portfolio", "delay": "8-9s", "position": "top-right", "category": "content" },
        { "type": "notification", "app": "Figma", "from": "Jess", "preview": "Left a comment on Hero Section", "delay": "12-14s", "position": "top-right", "category": "work" },
        { "type": "notification", "app": "Spotify", "preview": "Discover Weekly is ready 🎵", "delay": "16-18s", "position": "top-right", "category": "content" },
        { "type": "notification", "app": "Messages", "from": "Client — Aura", "preview": "Can we jump on a call about revisions?", "delay": "20-22s", "position": "top-right", "category": "work" },
        { "type": "badge", "app": "Chrome", "count": 4, "delay": "24-26s", "category": "content" },
        { "type": "notification", "app": "Mail", "from": "Unsplash", "preview": "Your photo was downloaded 100x", "delay": "27-29s", "position": "top-right", "category": "social" }
      ]
    }
  },
  "other": {
    "phone": {
      "light": [
        { "type": "text", "from": "Friend — Sam", "preview": "Are we still on for Saturday?", "delay": "5-8s", "category": "social" },
        { "type": "notification", "app": "News", "preview": "Breaking: Weather alert for your area", "delay": "13-16s", "category": "content" },
        { "type": "badge", "app": "Instagram", "count": 3, "delay": "19-22s", "category": "social" }
      ],
      "cascade": [
        { "type": "call", "from": "Unknown Number", "delay": "2-4s", "overlay": true, "category": "social" },
        { "type": "text", "from": "Friend — Sam", "preview": "hello?? Saturday??", "delay": "5-7s", "category": "social" },
        { "type": "notification", "app": "DoorDash", "preview": "🍕 $0 delivery for 30 min", "delay": "8-10s", "category": "promo" },
        { "type": "notification", "app": "Instagram", "preview": "Your friend posted for the first time in a while", "delay": "11-13s", "category": "social" },
        { "type": "notification", "app": "Lyft", "preview": "Traffic is building — leave now to save 15 min", "delay": "14-16s", "category": "promo" },
        { "type": "badge", "app": "Gmail", "count": 8, "delay": "18-20s", "category": "work" },
        { "type": "text", "from": "Neighbor", "preview": "Hey did you get a package delivered to your door?", "delay": "22-24s", "category": "social" },
        { "type": "notification", "app": "TikTok", "preview": "A video you might like is trending", "delay": "26-28s", "category": "content" }
      ]
    },
    "mac": {
      "light": [
        { "type": "notification", "app": "Messages", "from": "Friend — Sam", "preview": "Are we still on for Saturday?", "delay": "5-8s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "News", "preview": "Weather alert for your area", "delay": "13-16s", "position": "top-right", "category": "content" },
        { "type": "badge", "app": "Mail", "count": 3, "delay": "19-22s", "category": "work" }
      ],
      "cascade": [
        { "type": "notification", "app": "FaceTime", "from": "Unknown Number", "preview": "Incoming call...", "delay": "2-4s", "overlay": true, "category": "social" },
        { "type": "notification", "app": "Messages", "from": "Friend — Sam", "preview": "hello?? Saturday??", "delay": "5-7s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Chrome", "from": "Instagram", "preview": "Your friend posted for the first time in a while", "delay": "9-11s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Calendar", "preview": "Dentist appointment tomorrow at 2 PM", "delay": "13-15s", "position": "top-right", "category": "work" },
        { "type": "badge", "app": "Mail", "count": 8, "delay": "17-19s", "category": "work" },
        { "type": "notification", "app": "Messages", "from": "Neighbor", "preview": "Hey did you get a package?", "delay": "22-24s", "position": "top-right", "category": "social" },
        { "type": "notification", "app": "Chrome", "from": "YouTube", "preview": "Trending video you might like", "delay": "26-28s", "position": "top-right", "category": "content" }
      ]
    }
  }
}
```

- [ ] **Step 3: Create `data/cohorts.json`**

```json
{
  "byRole": {
    "student": { "median": 24, "label": "Students", "count": 1247 },
    "knowledge_worker": { "median": 35, "label": "Knowledge Workers", "count": 2891 },
    "creative": { "median": 41, "label": "Creatives", "count": 1563 },
    "other": { "median": 32, "label": "General", "count": 3204 }
  },
  "byAge": {
    "18-24": { "median": 22, "label": "18-24" },
    "25-34": { "median": 31, "label": "25-34" },
    "35-44": { "median": 38, "label": "35-44" },
    "45+": { "median": 45, "label": "45+" }
  },
  "eras": [
    { "year": 2004, "seconds": 150, "label": "The Before Times", "threshold": 60 },
    { "year": 2008, "seconds": 75, "label": "The Facebook Era", "threshold": 50 },
    { "year": 2012, "seconds": 45, "label": "The Smartphone Shift", "threshold": 40 },
    { "year": 2020, "seconds": 47, "label": "The Scroll Age", "threshold": 30 },
    { "year": 2024, "seconds": 35, "label": "The Age of Agents", "threshold": 0 }
  ],
  "profileTypes": {
    "social_puller": { "label": "The Social Puller", "description": "Messages and DMs get you", "triggerCategories": ["social"] },
    "curiosity_rabbit": { "label": "The Curiosity Rabbit", "description": "You click every link", "triggerCategories": ["content"] },
    "notification_checker": { "label": "The Notification Checker", "description": "Badges own you", "triggerCategories": ["work", "promo"] },
    "focus_fortress": { "label": "The Focus Fortress", "description": "Nothing gets through", "triggerCategories": [] },
    "slow_drifter": { "label": "The Slow Drifter", "description": "You lose focus gradually, not from notifications", "triggerCategories": [] }
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add data/
git commit -m "feat: data layer — personas, distractions, cohorts

Complete task content for 4 personas × 2 devices × 4 phases.
Distraction templates with jittered timing and categories.
Synthetic cohort baselines for peer comparison."
```

---

## Task 4: Scoring Engine

**Files:**
- Create: `js/scoring.js`, `tests/scoring.test.js`

- [ ] **Step 1: Write scoring tests**

```javascript
// tests/scoring.test.js
import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';

// Since scoring.js uses window.App, we mock it
globalThis.window = { App: { State: {}, EventBus: { on(){}, emit(){} } } };

// Load scoring module (it attaches to window.Scoring)
await import('../js/scoring.js');
const { calculateScore, classifyProfile, mapToEra, calculatePercentile } = window.Scoring;

describe('calculateScore', () => {
  it('returns attention seconds in 15-75 range', () => {
    const phases = {
      clean: { time: 5000, errors: 0, clicks: [] },
      light: { time: 6000, errors: 0, notificationsClicked: [], clicks: [] },
      cascade: { time: 9000, errors: 2, notificationsClicked: [
        { category: 'social' }, { category: 'social' }
      ], abandonedTask: false, clicks: [] },
      recovery: { time: 6500, errors: 0, refocusDelta: 1500, soughtDistractions: false, clicks: [] }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const result = calculateScore(phases, passive);
    assert.ok(result.attentionSeconds >= 15, `Score ${result.attentionSeconds} below minimum`);
    assert.ok(result.attentionSeconds <= 75, `Score ${result.attentionSeconds} above maximum`);
  });

  it('scores higher when user ignores all distractions', () => {
    const focused = {
      clean: { time: 4000, errors: 0, clicks: [] },
      light: { time: 4200, errors: 0, notificationsClicked: [], clicks: [] },
      cascade: { time: 4500, errors: 0, notificationsClicked: [], abandonedTask: false, clicks: [] },
      recovery: { time: 4100, errors: 0, refocusDelta: 100, soughtDistractions: false, clicks: [] }
    };
    const distracted = {
      clean: { time: 4000, errors: 0, clicks: [] },
      light: { time: 7000, errors: 1, notificationsClicked: [{ category: 'social' }], clicks: [] },
      cascade: { time: 12000, errors: 4, notificationsClicked: [
        { category: 'social' }, { category: 'content' }, { category: 'social' }
      ], abandonedTask: true, clicks: [] },
      recovery: { time: 8000, errors: 1, refocusDelta: 4000, soughtDistractions: true, clicks: [] }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const focusedScore = calculateScore(focused, passive);
    const distractedScore = calculateScore(distracted, passive);
    assert.ok(focusedScore.attentionSeconds > distractedScore.attentionSeconds,
      `Focused (${focusedScore.attentionSeconds}) should be > distracted (${distractedScore.attentionSeconds})`);
  });
});

describe('classifyProfile', () => {
  it('returns Social Puller when social notifications dominate', () => {
    const clicked = [
      { category: 'social' }, { category: 'social' }, { category: 'social' }, { category: 'content' }
    ];
    const result = classifyProfile(clicked, false);
    assert.equal(result, 'social_puller');
  });

  it('returns Focus Fortress when nothing clicked', () => {
    const result = classifyProfile([], false);
    assert.equal(result, 'focus_fortress');
  });

  it('returns Slow Drifter when no dominant category but performance degraded', () => {
    const clicked = [{ category: 'social' }, { category: 'content' }, { category: 'work' }];
    const result = classifyProfile(clicked, true);
    assert.equal(result, 'slow_drifter');
  });
});

describe('mapToEra', () => {
  it('maps 65s to 2004', () => {
    assert.equal(mapToEra(65).year, 2004);
  });
  it('maps 25s to 2024', () => {
    assert.equal(mapToEra(25).year, 2024);
  });
  it('maps 42s to 2012', () => {
    assert.equal(mapToEra(42).year, 2012);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
cd ~/development/attention-diagnostic
node --experimental-vm-modules tests/scoring.test.js
```

Expected: Failures — `window.Scoring` is undefined.

- [ ] **Step 3: Create `js/scoring.js`**

```javascript
// === scoring.js — Composite scoring, profile classification, era mapping ===

'use strict';

(function() {
  const { State, EventBus } = window.App;

  // ---- Performance Delta Score (60%) ----
  function calcPerformanceDelta(phases) {
    const baseTime = phases.clean.time || 1;
    const baseErrors = phases.clean.errors;

    // Time inflation ratio (cascade vs clean)
    const timeRatio = phases.cascade.time / baseTime;
    // Clamp 1.0 (no degradation) to 4.0 (severe)
    const timeScore = Math.max(0, 100 - (Math.min(timeRatio, 4) - 1) * 33.3);

    // Error delta
    const errorDelta = phases.cascade.errors - baseErrors;
    const errorScore = Math.max(0, 100 - errorDelta * 20);

    // Refocus time (lower is better, cap at 10s)
    const refocusMs = phases.recovery.refocusDelta || 0;
    const refocusScore = Math.max(0, 100 - (Math.min(refocusMs, 10000) / 10000) * 100);

    // Task abandonment penalty
    const abandonPenalty = phases.cascade.abandonedTask ? 30 : 0;

    return Math.max(0, (timeScore * 0.4 + errorScore * 0.2 + refocusScore * 0.4) - abandonPenalty);
  }

  // ---- Distraction Susceptibility Score (25%) ----
  function calcDistractionScore(phases) {
    const allClicked = [
      ...(phases.light.notificationsClicked || []),
      ...(phases.cascade.notificationsClicked || [])
    ];

    // Fewer clicks = higher score
    const clickPenalty = Math.min(allClicked.length * 12, 80);

    // Sought distractions in recovery = big penalty
    const seekPenalty = phases.recovery.soughtDistractions ? 20 : 0;

    return Math.max(0, 100 - clickPenalty - seekPenalty);
  }

  // ---- Passive Signals Score (15%) ----
  function calcPassiveScore(passive) {
    let score = 75; // neutral baseline

    // Tab switches penalty
    score -= Math.min(passive.tabSwitches * 10, 30);

    // Mouse trajectory — placeholder for complexity calculation
    // (will be enriched when measurement.js provides real data)

    return Math.max(0, Math.min(100, score));
  }

  // ---- Composite ----
  function calculateScore(phases, passive) {
    const perfScore = calcPerformanceDelta(phases);
    const distractScore = calcDistractionScore(phases);
    const passiveScore = calcPassiveScore(passive);

    const raw = perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15;

    // Map to attention seconds (15-75 range)
    const attentionSeconds = Math.round(15 + (raw / 100) * 60);
    const clamped = Math.max(15, Math.min(75, attentionSeconds));

    // Classify
    const allClicked = [
      ...(phases.light.notificationsClicked || []),
      ...(phases.cascade.notificationsClicked || [])
    ];
    const gradualDrift = phases.cascade.time > phases.clean.time * 2 && allClicked.length <= 1;
    const profileType = classifyProfile(allClicked, gradualDrift);

    const era = mapToEra(clamped);

    return {
      raw: Math.round(raw),
      attentionSeconds: clamped,
      era: era.label,
      eraYear: era.year,
      profileType,
      percentile: 0, // calculated separately with cohort data
      distractionBreakdown: buildBreakdown(allClicked)
    };
  }

  // ---- Profile Classification ----
  function classifyProfile(clickedNotifications, gradualDrift) {
    if (clickedNotifications.length === 0) return 'focus_fortress';
    if (gradualDrift) return 'slow_drifter';

    // Count by category
    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const dominant = sorted[0];

    // Need >50% of clicks in one category to be "dominant"
    const dominanceRatio = dominant[1] / clickedNotifications.length;

    if (dominanceRatio < 0.4) return 'slow_drifter';

    switch (dominant[0]) {
      case 'social': return 'social_puller';
      case 'content': return 'curiosity_rabbit';
      case 'work':
      case 'promo':
        return 'notification_checker';
      default: return 'slow_drifter';
    }
  }

  // ---- Era Mapping ----
  function mapToEra(seconds) {
    if (seconds >= 60) return { year: 2004, label: 'The Before Times' };
    if (seconds >= 50) return { year: 2008, label: 'The Facebook Era' };
    if (seconds >= 40) return { year: 2012, label: 'The Smartphone Shift' };
    if (seconds >= 30) return { year: 2020, label: 'The Scroll Age' };
    return { year: 2024, label: 'The Age of Agents' };
  }

  // ---- Percentile ----
  function calculatePercentile(attentionSeconds, cohortMedian) {
    const ratio = attentionSeconds / cohortMedian;
    return Math.min(99, Math.max(1, Math.round(ratio * 50)));
  }

  // ---- Breakdown ----
  function buildBreakdown(clickedNotifications) {
    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const total = clickedNotifications.length || 1;
    const breakdown = {};
    for (const [cat, count] of Object.entries(counts)) {
      breakdown[cat] = { count, impact: Math.round((count / total) * 4 * 10) / 10 + 'x' };
    }
    return breakdown;
  }

  // Export
  window.Scoring = { calculateScore, classifyProfile, mapToEra, calculatePercentile, buildBreakdown };
})();
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
node --experimental-vm-modules tests/scoring.test.js
```

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add js/scoring.js tests/scoring.test.js
git commit -m "feat: scoring engine — 3-layer composite, profile classification, era mapping

Tests verify score range, focused vs distracted differentiation,
profile type classification, and era mapping thresholds."
```

---

## Task 5: Measurement System

**Files:**
- Create: `js/measurement.js`

- [ ] **Step 1: Create `js/measurement.js`**

```javascript
// === measurement.js — Passive signal collection ===

'use strict';

(function() {
  const { State, EventBus } = window.App;

  let mousePositions = [];
  let lastMouseTime = 0;
  let clickTimestamps = [];
  let phaseStartTime = 0;
  let activeListeners = [];
  let timerPaused = false;
  let pauseStart = 0;
  let totalPausedMs = 0;

  // ---- Mouse Tracking ----
  function onMouseMove(e) {
    const now = performance.now();
    if (now - lastMouseTime < 50) return; // throttle to 20fps
    lastMouseTime = now;
    mousePositions.push({ x: e.clientX, y: e.clientY, t: now });
    State.passive.mouseTrajectory.push({ x: e.clientX, y: e.clientY, t: now });
  }

  function calcMouseComplexity() {
    if (mousePositions.length < 3) return 0;
    let totalAngleChange = 0;
    for (let i = 2; i < mousePositions.length; i++) {
      const p0 = mousePositions[i - 2];
      const p1 = mousePositions[i - 1];
      const p2 = mousePositions[i];
      const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const a2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      let diff = Math.abs(a2 - a1);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      totalAngleChange += diff;
    }
    return Math.round(totalAngleChange * 100) / 100;
  }

  // ---- Click Tracking ----
  function onClick(e) {
    const now = performance.now();
    clickTimestamps.push(now);
    // Spam detection: >3 clicks in 1 second
    const recent = clickTimestamps.filter(t => now - t < 1000);
    if (recent.length > 3) {
      State.flags.spamClicker = true;
    }
  }

  // ---- Keystroke Tracking ----
  let lastKeystrokeTime = 0;
  function onKeyDown(e) {
    const now = performance.now();
    if (e.key === 'Backspace') {
      State.passive.keystrokeDynamics.backspaces++;
    }
    if (lastKeystrokeTime > 0) {
      const gap = now - lastKeystrokeTime;
      State.passive.keystrokeDynamics.speeds.push(gap);
      if (gap > 2000) {
        State.passive.keystrokeDynamics.hesitations++;
      }
    }
    lastKeystrokeTime = now;
  }

  // ---- Tab Visibility ----
  function onVisibility() {
    if (document.hidden) {
      State.passive.tabSwitches++;
      timerPaused = true;
      pauseStart = performance.now();
      window.Canvas?.pause();
    } else {
      if (timerPaused) {
        totalPausedMs += performance.now() - pauseStart;
        timerPaused = false;
        window.Canvas?.resume();
      }
    }
  }

  // ---- Window Focus (OS interrupts) ----
  function onBlur() {
    State.passive.externalInterrupts++;
  }

  // ---- Disengagement Detection ----
  let lastInteractionTime = 0;
  let disengagementTimer = null;

  function resetDisengagementTimer() {
    lastInteractionTime = performance.now();
    if (disengagementTimer) clearTimeout(disengagementTimer);
    disengagementTimer = setTimeout(() => {
      State.flags.disengaged = true;
    }, 10000);
  }

  function onAnyInteraction() {
    resetDisengagementTimer();
  }

  // ---- Phase Timer ----
  function startPhaseTimer() {
    phaseStartTime = performance.now();
    totalPausedMs = 0;
    mousePositions = [];
    clickTimestamps = [];
    resetDisengagementTimer();
  }

  function getPhaseTime() {
    const elapsed = performance.now() - phaseStartTime - totalPausedMs;
    return Math.round(elapsed);
  }

  // ---- Lifecycle ----
  function startTracking() {
    const handlers = [
      ['mousemove', onMouseMove],
      ['touchmove', (e) => onMouseMove(e.touches[0])],
      ['click', onClick],
      ['keydown', onKeyDown],
      ['click', onAnyInteraction],
      ['keydown', onAnyInteraction],
      ['mousemove', onAnyInteraction],
      ['touchstart', onAnyInteraction]
    ];
    handlers.forEach(([evt, fn]) => {
      document.addEventListener(evt, fn, { passive: true });
      activeListeners.push([evt, fn]);
    });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    activeListeners.push(['visibilitychange', onVisibility]);
  }

  function stopTracking() {
    activeListeners.forEach(([evt, fn]) => {
      document.removeEventListener(evt, fn);
    });
    window.removeEventListener('blur', onBlur);
    activeListeners = [];
    if (disengagementTimer) clearTimeout(disengagementTimer);
  }

  // ---- Notification Click Logger ----
  function logNotificationClick(notification) {
    const phase = State.currentPhase;
    if (State.phases[phase] && State.phases[phase].notificationsClicked) {
      State.phases[phase].notificationsClicked.push({
        type: notification.type,
        category: notification.category,
        timestamp: performance.now(),
        timeSinceAppearance: performance.now() - (notification._appearedAt || 0)
      });
    }
  }

  // Export
  window.Measurement = {
    startTracking, stopTracking, startPhaseTimer, getPhaseTime,
    calcMouseComplexity, logNotificationClick,
    isPaused: () => timerPaused
  };
})();
```

- [ ] **Step 2: Verify no console errors**

Load in browser, open console. Expected: No errors. Measurement module attached to `window.Measurement`.

- [ ] **Step 3: Commit**

```bash
git add js/measurement.js
git commit -m "feat: measurement system — mouse, keys, clicks, visibility, disengagement"
```

---

## Task 6: Device Shells

**Files:**
- Create: `js/device-shell.js`, `css/devices.css`

- [ ] **Step 1: Create `css/devices.css`**

```css
/* === devices.css — Phone and Mac mock shells === */

/* ---- Shared ---- */
.device-shell {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ---- Phone Shell ---- */
.phone-shell {
  max-width: 390px;
  max-height: 844px;
  margin: 0 auto;
  border-radius: 40px;
  border: 3px solid #333;
  background: #111;
  box-shadow: 0 0 60px rgba(0,0,0,0.8);
  overflow: hidden;
}

.phone-status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 24px 8px;
  font-size: 12px;
  font-weight: 600;
  color: #fff;
  background: #111;
}
.phone-status-bar .time { font-size: 14px; }
.phone-status-bar .icons { display: flex; gap: 4px; align-items: center; }

.phone-content {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  position: relative;
}

.phone-home-bar {
  width: 134px;
  height: 5px;
  border-radius: 3px;
  background: #fff;
  margin: 8px auto 12px;
}

/* Phone notifications */
.phone-notification {
  position: absolute;
  top: 0;
  left: 8px;
  right: 8px;
  background: rgba(30, 30, 30, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  gap: 10px;
  align-items: center;
  z-index: 50;
  transform: translateY(-100%);
  animation: slideDown 0.3s ease forwards;
  cursor: pointer;
}
.phone-notification .notif-icon {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: var(--amber);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  flex-shrink: 0;
}
.phone-notification .notif-body {
  flex: 1;
  min-width: 0;
}
.phone-notification .notif-app {
  font-size: 11px;
  color: #888;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.phone-notification .notif-title {
  font-size: 13px;
  font-weight: 600;
  color: #fff;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.phone-notification .notif-preview {
  font-size: 12px;
  color: #aaa;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.phone-notification .notif-time {
  font-size: 11px;
  color: #666;
  flex-shrink: 0;
}

/* Phone call overlay */
.phone-call-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 60;
  animation: fadeIn 0.3s ease;
}
.phone-call-overlay .caller-name {
  font-size: 28px;
  font-weight: 300;
  color: #fff;
  margin-bottom: 8px;
}
.phone-call-overlay .caller-label {
  font-size: 14px;
  color: #888;
  margin-bottom: 40px;
}
.phone-call-overlay .call-actions {
  display: flex;
  gap: 60px;
}
.call-btn {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  cursor: pointer;
  border: none;
}
.call-btn.decline { background: #ff4757; }
.call-btn.accept { background: #00d4aa; }

/* ---- Mac Shell ---- */
.mac-shell {
  max-width: 900px;
  max-height: 600px;
  margin: 20px auto;
  border-radius: 10px;
  border: 1px solid #333;
  background: #1a1a1a;
  box-shadow: 0 10px 60px rgba(0,0,0,0.8);
  overflow: hidden;
}

.mac-title-bar {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  background: #2a2a2a;
  border-bottom: 1px solid #333;
  gap: 8px;
}
.mac-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
.mac-dot.red { background: #ff5f57; }
.mac-dot.yellow { background: #ffbd2e; }
.mac-dot.green { background: #28c840; }
.mac-title-text {
  flex: 1;
  text-align: center;
  font-size: 13px;
  color: #888;
}

.mac-content {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  position: relative;
  min-height: 500px;
}

/* Mac notifications */
.mac-notification {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 340px;
  background: rgba(40, 40, 40, 0.95);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 12px;
  padding: 12px 14px;
  display: flex;
  gap: 10px;
  align-items: flex-start;
  z-index: 50;
  transform: translateX(110%);
  animation: slideLeft 0.3s ease forwards;
  cursor: pointer;
  box-shadow: 0 4px 20px rgba(0,0,0,0.4);
}
.mac-notification .notif-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: var(--amber);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  flex-shrink: 0;
}
.mac-notification .notif-body { flex: 1; min-width: 0; }
.mac-notification .notif-app {
  font-size: 11px; color: #888; text-transform: uppercase;
}
.mac-notification .notif-title {
  font-size: 13px; font-weight: 600; color: #fff;
}
.mac-notification .notif-preview {
  font-size: 12px; color: #aaa;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

/* Mac call overlay */
.mac-call-overlay {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 340px;
  background: rgba(30, 30, 50, 0.98);
  backdrop-filter: blur(20px);
  border-radius: 12px;
  padding: 20px;
  text-align: center;
  z-index: 60;
  animation: slideLeft 0.3s ease forwards;
  box-shadow: 0 4px 20px rgba(0,0,0,0.4);
}

/* Badge */
.app-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  background: #ff4757;
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  animation: badgePop 0.3s ease;
}

/* ---- App UIs inside shell ---- */
.app-inbox {
  padding: 12px;
}
.inbox-item {
  display: flex;
  gap: 10px;
  padding: 12px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  cursor: pointer;
  border-radius: 8px;
  transition: background 0.15s;
}
.inbox-item:hover { background: rgba(255,255,255,0.04); }
.inbox-item.target { /* no visual distinction until clicked */ }
.inbox-item .avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #333;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  color: #888;
  flex-shrink: 0;
}
.inbox-item .item-body { flex: 1; min-width: 0; }
.inbox-item .item-from {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}
.inbox-item .item-subject {
  font-size: 13px;
  color: #ccc;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.inbox-item .item-snippet {
  font-size: 12px;
  color: #888;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Task instruction bar */
.task-bar {
  padding: 12px 16px;
  background: rgba(0, 212, 170, 0.1);
  border-bottom: 1px solid rgba(0, 212, 170, 0.2);
  font-size: 14px;
  color: var(--teal);
  font-weight: 500;
}

/* ---- Animations ---- */
@keyframes slideDown {
  from { transform: translateY(-100%); }
  to { transform: translateY(0); }
}
@keyframes slideLeft {
  from { transform: translateX(110%); }
  to { transform: translateX(0); }
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes badgePop {
  0% { transform: scale(0); }
  70% { transform: scale(1.2); }
  100% { transform: scale(1); }
}

/* Reduced motion */
@media (prefers-reduced-motion: reduce) {
  .phone-notification,
  .mac-notification,
  .mac-call-overlay {
    animation: none;
    transform: none;
  }
}
```

- [ ] **Step 2: Create `js/device-shell.js`**

```javascript
// === device-shell.js — Phone/Mac mock shell renderer ===

'use strict';

(function() {
  const { State } = window.App;

  function getCurrentTime() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m}`;
  }

  function renderPhoneShell(container) {
    container.innerHTML = `
      <div class="phone-shell device-shell">
        <div class="phone-status-bar">
          <span class="time">${getCurrentTime()}</span>
          <span class="icons">
            <span>●●●●</span>
            <span>WiFi</span>
            <span>100%</span>
          </span>
        </div>
        <div class="task-bar" id="task-instruction"></div>
        <div class="phone-content" id="device-content"></div>
        <div class="phone-home-bar"></div>
        <div id="notification-layer"></div>
      </div>
    `;
  }

  function renderMacShell(container) {
    container.innerHTML = `
      <div class="mac-shell device-shell">
        <div class="mac-title-bar">
          <div class="mac-dot red"></div>
          <div class="mac-dot yellow"></div>
          <div class="mac-dot green"></div>
          <div class="mac-title-text">Mail</div>
        </div>
        <div class="task-bar" id="task-instruction"></div>
        <div class="mac-content" id="device-content"></div>
        <div id="notification-layer"></div>
      </div>
    `;
  }

  function renderShell(container) {
    if (State.device === 'phone') {
      renderPhoneShell(container);
    } else {
      renderMacShell(container);
    }
  }

  // ---- Notification Rendering ----
  function renderNotification(notif, onClickCallback) {
    const layer = document.getElementById('notification-layer');
    if (!layer) return null;

    const isPhone = State.device === 'phone';

    // Call overlay
    if (notif.overlay) {
      return renderCallOverlay(notif, onClickCallback);
    }

    const el = document.createElement('div');
    el.className = isPhone ? 'phone-notification' : 'mac-notification';
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="notif-icon">${getAppEmoji(notif.app || notif.type)}</div>
      <div class="notif-body">
        <div class="notif-app">${notif.app || notif.type}</div>
        <div class="notif-title">${notif.from || notif.app || ''}</div>
        <div class="notif-preview">${notif.preview || ''}</div>
      </div>
      <div class="notif-time">now</div>
    `;

    notif._appearedAt = performance.now();
    el.addEventListener('click', () => {
      if (onClickCallback) onClickCallback(notif);
      el.remove();
    });

    // Stack notifications (offset by existing ones)
    const existing = layer.querySelectorAll(`.${isPhone ? 'phone' : 'mac'}-notification`);
    if (isPhone) {
      el.style.top = (existing.length * 70) + 'px';
    } else {
      el.style.top = (8 + existing.length * 70) + 'px';
    }

    layer.appendChild(el);

    // Auto-dismiss after 8s
    setTimeout(() => { if (el.parentNode) el.remove(); }, 8000);

    return el;
  }

  function renderCallOverlay(notif, onClickCallback) {
    const layer = document.getElementById('notification-layer');
    const isPhone = State.device === 'phone';

    const el = document.createElement('div');
    el.className = isPhone ? 'phone-call-overlay' : 'mac-call-overlay';
    el.innerHTML = isPhone ? `
      <div class="caller-name">${notif.from}</div>
      <div class="caller-label">Incoming Call</div>
      <div class="call-actions">
        <button class="call-btn decline" aria-label="Decline">✕</button>
        <button class="call-btn accept" aria-label="Accept">✓</button>
      </div>
    ` : `
      <div style="font-size: 14px; color: #888; margin-bottom: 4px;">Incoming Call</div>
      <div style="font-size: 20px; font-weight: 500; color: #fff; margin-bottom: 16px;">${notif.from}</div>
      <div class="call-actions" style="display:flex;gap:12px;justify-content:center;">
        <button class="call-btn decline" style="width:40px;height:40px;font-size:16px;" aria-label="Decline">✕</button>
        <button class="call-btn accept" style="width:40px;height:40px;font-size:16px;" aria-label="Accept">✓</button>
      </div>
    `;

    notif._appearedAt = performance.now();

    el.querySelector('.decline').addEventListener('click', () => {
      el.remove();
    });
    el.querySelector('.accept').addEventListener('click', () => {
      if (onClickCallback) onClickCallback(notif);
      el.remove();
    });

    layer.appendChild(el);

    // Auto-dismiss after 10s
    setTimeout(() => { if (el.parentNode) el.remove(); }, 10000);

    return el;
  }

  function renderBadge(notif) {
    // Badges are simpler — just show a count indicator
    // For now, render as a small notification
    return renderNotification({
      ...notif,
      preview: `${notif.count} new`,
      from: notif.app
    });
  }

  function clearNotifications() {
    const layer = document.getElementById('notification-layer');
    if (layer) layer.innerHTML = '';
  }

  function getAppEmoji(app) {
    const map = {
      'Messages': '💬', 'Mail': '✉️', 'Gmail': '✉️', 'email': '✉️',
      'Slack': '💼', 'Calendar': '📅', 'Instagram': '📸',
      'TikTok': '🎵', 'Twitter': '🐦', 'LinkedIn': '💼',
      'DoorDash': '🍔', 'Uber Eats': '🍔', 'Lyft': '🚗',
      'Spotify': '🎧', 'YouTube': '▶️', 'Chrome': '🌐',
      'FaceTime': '📱', 'Pinterest': '📌', 'Figma': '🎨',
      'Behance': '🎨', 'Discord': '💬', 'Snapchat': '👻',
      'News': '📰', 'text': '💬', 'call': '📱', 'badge': '🔴',
      'notification': '🔔', 'typing': '💬'
    };
    return map[app] || '🔔';
  }

  window.DeviceShell = {
    renderShell, renderNotification, renderBadge, renderCallOverlay,
    clearNotifications, getAppEmoji
  };
})();
```

- [ ] **Step 3: Verify shell renders**

Temporarily add to bottom of `js/main.js` (inside `startApp`, before phase loop):

```javascript
// TEMP TEST — remove after verifying
const testContainer = document.getElementById('phase-clean');
testContainer.classList.add('active');
window.DeviceShell.renderShell(testContainer);
document.getElementById('task-instruction').textContent = 'Find the email from Sarah about the project deadline';
return; // stop here for testing
```

Open in browser. Expected: Phone shell (on mobile viewport) or Mac shell (on desktop) with task bar visible. Remove temp code.

- [ ] **Step 4: Commit**

```bash
git add js/device-shell.js css/devices.css
git commit -m "feat: device shells — phone bezel + Mac chrome with notification system"
```

---

## Task 7: Onboarding Phase

**Files:**
- Create: `js/onboarding.js`, `css/chat.css`

- [ ] **Step 1: Create `css/chat.css`**

```css
/* === chat.css — Conversational onboarding UI === */

.chat-container {
  max-width: 480px;
  width: 100%;
  padding: 40px 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 100vh;
  overflow-y: auto;
}

.chat-bubble {
  padding: 12px 18px;
  border-radius: 18px;
  font-size: 15px;
  line-height: 1.5;
  max-width: 85%;
  opacity: 0;
  transform: translateY(10px);
  animation: bubbleIn 0.3s ease forwards;
}

.chat-bubble.system {
  background: rgba(255, 255, 255, 0.08);
  color: var(--text);
  align-self: flex-start;
  border-bottom-left-radius: 4px;
}

.chat-bubble.user {
  background: var(--teal);
  color: #000;
  align-self: flex-end;
  border-bottom-right-radius: 4px;
  font-weight: 500;
}

/* Typing indicator */
.typing-indicator {
  display: flex;
  gap: 4px;
  padding: 14px 20px;
  align-self: flex-start;
}
.typing-indicator .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #555;
  animation: typingBounce 1.4s infinite ease-in-out;
}
.typing-indicator .dot:nth-child(2) { animation-delay: 0.2s; }
.typing-indicator .dot:nth-child(3) { animation-delay: 0.4s; }

/* Answer buttons */
.chat-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-self: flex-end;
  max-width: 85%;
  opacity: 0;
  animation: bubbleIn 0.3s ease 0.2s forwards;
}

.chat-option-btn {
  padding: 10px 18px;
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.15);
  background: rgba(255, 255, 255, 0.06);
  color: var(--text);
  font-size: 14px;
  font-family: var(--font);
  cursor: pointer;
  transition: all 0.2s;
}
.chat-option-btn:hover {
  background: rgba(0, 212, 170, 0.15);
  border-color: var(--teal);
  color: var(--teal);
}
.chat-option-btn:focus {
  outline: 2px solid var(--teal);
  outline-offset: 2px;
}

/* Framing text */
.chat-framing {
  text-align: center;
  padding: 32px 24px 16px;
  opacity: 0;
  animation: bubbleIn 0.5s ease 0.3s forwards;
}
.chat-framing h2 {
  font-size: 22px;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 8px;
}
.chat-framing p {
  font-size: 14px;
  color: var(--text-muted);
  margin: 4px 0;
}

@keyframes bubbleIn {
  to { opacity: 1; transform: translateY(0); }
}
@keyframes typingBounce {
  0%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-6px); }
}

@media (prefers-reduced-motion: reduce) {
  .chat-bubble, .chat-options, .chat-framing {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
```

- [ ] **Step 2: Create `js/onboarding.js`**

```javascript
// === onboarding.js — Conversational chat UI + persona routing ===

'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  PhaseRegistry.register('onboarding', runOnboarding);

  async function runOnboarding() {
    const container = document.getElementById('phase-onboarding');
    container.classList.add('active');
    container.innerHTML = '';

    const chat = document.createElement('div');
    chat.className = 'chat-container';
    container.appendChild(chat);

    // Step 1: Framing
    await showFraming(chat);

    // Step 2: Role question
    const role = await askQuestion(chat,
      "Hey — what do you do?",
      [
        { label: 'Student', value: 'student' },
        { label: 'Knowledge Worker', value: 'knowledge_worker' },
        { label: 'Creative', value: 'creative' },
        { label: 'Other', value: 'other' }
      ]
    );
    State.persona = role;

    // Step 3: Age (optional)
    const age = await askQuestion(chat,
      "One more — age range? This helps us compare you to peers. Totally optional.",
      [
        { label: '18-24', value: '18-24' },
        { label: '25-34', value: '25-34' },
        { label: '35-44', value: '35-44' },
        { label: '45+', value: '45+' },
        { label: 'Skip', value: null }
      ]
    );
    State.age = age;

    // Step 4: Transition message
    await addSystemBubble(chat, "Got it. Let's see how you handle your " +
      (State.device === 'phone' ? 'phone' : 'computer') + ".");
    await delay(800);
    await addSystemBubble(chat, "We're about to simulate a few minutes of your digital life. Stay focused — or don't. We're watching either way.");
    await delay(1500);

    container.classList.remove('active');
  }

  async function showFraming(chat) {
    const framing = document.createElement('div');
    framing.className = 'chat-framing';
    framing.innerHTML = `
      <h2>Attention Diagnostic</h2>
      <p>This will take about 2.5 minutes.</p>
      <p>It will be mentally taxing.</p>
      <p style="color: var(--teal); margin-top: 8px;">We're simulating a work day's worth of distractions in 2 minutes.</p>
    `;
    chat.appendChild(framing);
    await delay(2000);
  }

  function addSystemBubble(chat, text) {
    return new Promise(resolve => {
      // Show typing indicator first
      const typing = document.createElement('div');
      typing.className = 'typing-indicator';
      typing.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
      chat.appendChild(typing);
      chat.scrollTop = chat.scrollHeight;

      const typingDelay = Math.min(text.length * 15, 1200);

      setTimeout(() => {
        typing.remove();
        const bubble = document.createElement('div');
        bubble.className = 'chat-bubble system';
        bubble.textContent = text;
        chat.appendChild(bubble);
        chat.scrollTop = chat.scrollHeight;
        resolve();
      }, typingDelay);
    });
  }

  function addUserBubble(chat, text) {
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble user';
    bubble.textContent = text;
    chat.appendChild(bubble);
    chat.scrollTop = chat.scrollHeight;
  }

  function askQuestion(chat, question, options) {
    return new Promise(async resolve => {
      await addSystemBubble(chat, question);
      await delay(300);

      const optionsDiv = document.createElement('div');
      optionsDiv.className = 'chat-options';

      options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'chat-option-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          optionsDiv.remove();
          addUserBubble(chat, opt.label);
          resolve(opt.value);
        });
        optionsDiv.appendChild(btn);
      });

      chat.appendChild(optionsDiv);
      chat.scrollTop = chat.scrollHeight;

      // Focus first option for keyboard nav
      optionsDiv.querySelector('.chat-option-btn')?.focus();
    });
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
```

- [ ] **Step 3: Verify onboarding flow**

Open in browser. Expected: Framing text appears → typing indicator → "What do you do?" with 4 buttons → selection shows as user bubble → age question → transition message → phase ends.

- [ ] **Step 4: Commit**

```bash
git add js/onboarding.js css/chat.css
git commit -m "feat: onboarding phase — conversational chat UI with persona routing"
```

---

## Task 8: Task System + Phases 1-4

**Files:**
- Create: `js/tasks.js`, `js/distraction-engine.js`

- [ ] **Step 1: Create `js/tasks.js`**

```javascript
// === tasks.js — Task renderer + phase orchestration for Phases 1-4 ===

'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  let personasData = null;

  async function loadPersonas() {
    if (personasData) return personasData;
    const resp = await fetch('data/personas.json');
    personasData = await resp.json();
    return personasData;
  }

  function renderInbox(container, taskDef, onCorrectClick, onWrongClick) {
    const contentEl = document.getElementById('device-content');
    const instructionEl = document.getElementById('task-instruction');
    if (!contentEl || !instructionEl) return;

    instructionEl.textContent = taskDef.instruction;

    const inbox = document.createElement('div');
    inbox.className = 'app-inbox';

    // Combine target + decoys and shuffle
    const items = [
      { ...taskDef.target, _isTarget: true },
      ...taskDef.decoys.map(d => ({ ...d, _isTarget: false }))
    ];
    // Shuffle
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor((State.rng ? State.rng() : Math.random()) * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'inbox-item' + (item._isTarget ? ' target' : '');
      row.setAttribute('tabindex', '0');
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', `${item.from}: ${item.subject || item.preview || ''}`);
      row.innerHTML = `
        <div class="avatar">${(item.from || '?')[0]}</div>
        <div class="item-body">
          <div class="item-from">${item.from || ''}</div>
          <div class="item-subject">${item.subject || item.preview || ''}</div>
          ${item.snippet ? `<div class="item-snippet">${item.snippet}</div>` : ''}
        </div>
      `;

      row.addEventListener('click', () => {
        if (item._isTarget) {
          row.style.background = 'rgba(0, 212, 170, 0.15)';
          onCorrectClick();
        } else {
          row.style.background = 'rgba(255, 71, 87, 0.1)';
          setTimeout(() => { row.style.background = ''; }, 500);
          onWrongClick();
        }
      });

      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          row.click();
        }
      });

      inbox.appendChild(row);
    });

    contentEl.innerHTML = '';
    contentEl.appendChild(inbox);
  }

  // ---- Phase Runner ----
  async function runTaskPhase(phaseName) {
    const container = document.getElementById(`phase-${phaseName}`);
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.[phaseName];

    if (!taskDef) {
      console.warn(`No task defined for ${State.persona}/${State.device}/${phaseName}`);
      container.classList.remove('active');
      return;
    }

    // Render device shell
    window.DeviceShell.renderShell(container);

    // Start measurement
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          // Correct click
          const time = window.Measurement.getPhaseTime();
          const mouseComplexity = window.Measurement.calcMouseComplexity();
          State.phases[phaseName].time = time;
          State.phases[phaseName].errors = errors;
          State.phases[phaseName].mouseComplexity = mouseComplexity;
          resolve();
        },
        () => {
          // Wrong click
          errors++;
        }
      );
    });

    // Start distractions for light/cascade phases
    // (handled by distraction-engine via events)

    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  }

  // Register all four phases
  PhaseRegistry.register('clean', () => runTaskPhase('clean'));

  PhaseRegistry.register('light', async () => {
    const container = document.getElementById('phase-light');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.light;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    // Start light distractions
    window.DistractionEngine?.start('light');

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          State.phases.light.time = window.Measurement.getPhaseTime();
          State.phases.light.errors = errors;
          resolve();
        },
        () => { errors++; }
      );
    });

    window.DistractionEngine?.stop();
    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  PhaseRegistry.register('cascade', async () => {
    const container = document.getElementById('phase-cascade');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.cascade;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    // Start cascade distractions
    window.DistractionEngine?.start('cascade');

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          State.phases.cascade.time = window.Measurement.getPhaseTime();
          State.phases.cascade.errors = errors;
          resolve();
        },
        () => { errors++; }
      );
    });

    window.DistractionEngine?.stop();
    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  PhaseRegistry.register('recovery', async () => {
    const container = document.getElementById('phase-recovery');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.recovery;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    // No distractions in recovery — silence

    let errors = 0;
    let firstActionLogged = false;

    // Track if user clicks where notifications used to be
    const layer = document.getElementById('notification-layer');
    const seekHandler = () => {
      State.phases.recovery.soughtDistractions = true;
    };
    if (layer) layer.addEventListener('click', seekHandler);

    await new Promise(resolve => {
      // Log time to first action
      const firstActionHandler = () => {
        if (!firstActionLogged) {
          State.phases.recovery.timeToFirstAction = window.Measurement.getPhaseTime();
          firstActionLogged = true;
          document.removeEventListener('click', firstActionHandler);
        }
      };
      document.addEventListener('click', firstActionHandler);

      renderInbox(container, taskDef,
        () => {
          const time = window.Measurement.getPhaseTime();
          State.phases.recovery.time = time;
          State.phases.recovery.errors = errors;
          State.phases.recovery.refocusDelta = Math.abs(time - State.phases.clean.time);
          document.removeEventListener('click', firstActionHandler);
          resolve();
        },
        () => { errors++; }
      );
    });

    if (layer) layer.removeEventListener('click', seekHandler);
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  window.Tasks = { loadPersonas, renderInbox };
})();
```

- [ ] **Step 2: Create `js/distraction-engine.js`**

```javascript
// === distraction-engine.js — Declarative notification scheduler ===

'use strict';

(function() {
  const { State } = window.App;

  let distractionsData = null;
  let activeTimers = [];
  let running = false;

  async function loadDistractions() {
    if (distractionsData) return distractionsData;
    const resp = await fetch('data/distractions.json');
    distractionsData = await resp.json();
    return distractionsData;
  }

  function parseDelay(delayStr) {
    // "5-8s" → random ms between 5000-8000
    const match = delayStr.match(/(\d+)-(\d+)s?/);
    if (!match) return parseInt(delayStr) * 1000 || 5000;
    const min = parseInt(match[1]) * 1000;
    const max = parseInt(match[2]) * 1000;
    const rng = State.rng || Math.random;
    return min + rng() * (max - min);
  }

  async function start(phase) {
    const data = await loadDistractions();
    const persona = State.persona || 'other';
    const device = State.device || 'phone';

    const notifications = data[persona]?.[device]?.[phase];
    if (!notifications || notifications.length === 0) return;

    running = true;

    notifications.forEach(notif => {
      const delayMs = parseDelay(notif.delay);
      const timer = setTimeout(() => {
        if (!running) return;

        if (notif.type === 'badge') {
          window.DeviceShell.renderBadge(notif);
        } else {
          window.DeviceShell.renderNotification(notif, (clicked) => {
            window.Measurement.logNotificationClick(clicked);
          });
        }
      }, delayMs);

      activeTimers.push(timer);
    });
  }

  function stop() {
    running = false;
    activeTimers.forEach(t => clearTimeout(t));
    activeTimers = [];
  }

  window.DistractionEngine = { start, stop, loadDistractions, parseDelay };
})();
```

- [ ] **Step 3: Verify full flow through Phase 4**

Open in browser. Expected: Onboarding → Clean task (no distractions) → Light task (2-3 notifications pop in) → Cascade task (barrage of notifications) → Recovery (silence). Each phase transitions after clicking the correct inbox item.

- [ ] **Step 4: Commit**

```bash
git add js/tasks.js js/distraction-engine.js
git commit -m "feat: task system + phases 1-4 — inbox tasks, distraction engine, recovery"
```

---

## Task 9: Reveal Phase

**Files:**
- Create: `js/reveal.js`, `css/reveal.css`

- [ ] **Step 1: Create `css/reveal.css`**

```css
/* === reveal.css — Results, profiles, share UI === */

.reveal-container {
  width: 100%;
  max-width: 600px;
  margin: 0 auto;
  padding: 40px 24px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 40px;
}

/* Number reveal */
.reveal-number {
  position: relative;
  min-height: 200px;
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.reveal-number .big-number {
  font-size: 96px;
  font-weight: 700;
  color: var(--teal);
  line-height: 1;
}
.reveal-number .unit {
  font-size: 18px;
  color: var(--text-muted);
  margin-top: 4px;
}
.reveal-number .explanation {
  font-size: 15px;
  color: #ccc;
  margin-top: 12px;
  max-width: 400px;
}

/* Meta moment */
.reveal-meta {
  padding: 24px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  width: 100%;
}
.reveal-meta p {
  font-size: 16px;
  color: #ccc;
  margin: 8px 0;
  line-height: 1.6;
}
.reveal-meta em {
  color: var(--teal);
  font-style: italic;
}

/* Profile card */
.profile-card {
  padding: 24px;
  background: rgba(255, 159, 67, 0.08);
  border: 1px solid rgba(255, 159, 67, 0.2);
  border-radius: 16px;
  width: 100%;
}
.profile-card.fortress {
  background: rgba(0, 212, 170, 0.08);
  border-color: rgba(0, 212, 170, 0.2);
}
.profile-card .profile-type {
  font-size: 24px;
  font-weight: 700;
  color: var(--amber);
  margin-bottom: 4px;
}
.profile-card.fortress .profile-type { color: var(--teal); }
.profile-card .profile-desc {
  font-size: 15px;
  color: #aaa;
}
.profile-card .breakdown {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
  margin-top: 16px;
}
.breakdown-item {
  padding: 6px 14px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.06);
  font-size: 13px;
  color: #ccc;
}
.breakdown-item .impact {
  color: var(--amber);
  font-weight: 600;
}

/* Peer comparison */
.peer-comparison {
  width: 100%;
}
.peer-comparison h3 {
  font-size: 16px;
  color: #888;
  margin-bottom: 16px;
}
.percentile-bar {
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  position: relative;
  margin: 12px 0;
}
.percentile-marker {
  position: absolute;
  top: -6px;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--teal);
  transform: translateX(-50%);
  transition: left 1s ease;
}
.percentile-label {
  font-size: 14px;
  color: var(--teal);
  margin-top: 8px;
}

/* Era timeline */
.era-timeline {
  width: 100%;
  position: relative;
  padding: 40px 0;
}
.era-line {
  width: 100%;
  height: 2px;
  background: rgba(255, 255, 255, 0.1);
  position: relative;
}
.era-point {
  position: absolute;
  top: -6px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #333;
  border: 2px solid #555;
  transform: translateX(-50%);
}
.era-point.active {
  background: var(--teal);
  border-color: var(--teal);
  box-shadow: 0 0 12px rgba(0, 212, 170, 0.4);
}
.era-label {
  position: absolute;
  top: 20px;
  transform: translateX(-50%);
  font-size: 11px;
  color: #666;
  white-space: nowrap;
}
.era-year {
  position: absolute;
  top: -24px;
  transform: translateX(-50%);
  font-size: 12px;
  color: #888;
  font-weight: 600;
}

/* Reveal transitions */
.reveal-section {
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.6s ease;
}
.reveal-section.visible {
  opacity: 1;
  transform: translateY(0);
}
```

- [ ] **Step 2: Create `js/reveal.js`**

```javascript
// === reveal.js — Reveal sub-phases (number, meta, profile, peers, era) ===

'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  let cohortsData = null;

  async function loadCohorts() {
    if (cohortsData) return cohortsData;
    const resp = await fetch('data/cohorts.json');
    cohortsData = await resp.json();
    return cohortsData;
  }

  PhaseRegistry.register('reveal', runReveal);

  async function runReveal() {
    // Calculate score first
    const scoreResult = window.Scoring.calculateScore(State.phases, State.passive);
    Object.assign(State.score, scoreResult);

    // Calculate percentile
    const cohorts = await loadCohorts();
    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    State.score.percentile = window.Scoring.calculatePercentile(
      State.score.attentionSeconds, roleCohort.median
    );

    const container = document.getElementById('phase-reveal');
    container.classList.add('active');
    container.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'reveal-container';
    container.appendChild(wrapper);

    // 5a: The Number
    await showNumber(wrapper);
    await delay(2000);

    // 5b: The Meta Moment
    await showMeta(wrapper);
    await delay(2500);

    // 5c: Distraction Profile
    await showProfile(wrapper);
    await delay(2000);

    // 5d: Peer Comparison
    await showPeers(wrapper, cohorts);
    await delay(1500);

    // 5e: Era Timeline
    await showEra(wrapper, cohorts);
    await delay(2000);

    // Don't remove active — capture phase overlays
  }

  async function showNumber(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="reveal-number">
        <div class="big-number" id="reveal-num">${State.score.attentionSeconds}</div>
        <div class="unit">seconds</div>
        <div class="explanation">your estimated attention window</div>
      </div>
    `;

    // Trigger particle convergence
    if (!State.flags.reducedMotion) {
      const tealRatio = State.score.attentionSeconds / 75;
      window.Canvas.convergeToNumber(String(State.score.attentionSeconds), tealRatio);
    }

    await delay(500);
    section.classList.add('visible');
  }

  async function showMeta(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="reveal-meta">
        <p>This entire experience was <strong>2.5 minutes</strong>.</p>
        <p>In 2004, most people could focus on one task for that long.</p>
        <p>How many tasks did you just do in that time?<br>How distracted did you feel?</p>
        <p><em>Isn't it weird how normal it felt?</em></p>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showProfile(wrapper) {
    const cohorts = await loadCohorts();
    const profile = cohorts.profileTypes[State.score.profileType] || cohorts.profileTypes.slow_drifter;
    const isFortress = State.score.profileType === 'focus_fortress';

    const section = createSection(wrapper);
    let breakdownHTML = '';
    const bd = State.score.distractionBreakdown;
    if (Object.keys(bd).length > 0) {
      breakdownHTML = '<div class="breakdown">' +
        Object.entries(bd).map(([cat, data]) =>
          `<div class="breakdown-item">${cat}: <span class="impact">${data.impact}</span></div>`
        ).join('') +
        '</div>';
    }

    section.innerHTML = `
      <div class="profile-card ${isFortress ? 'fortress' : ''}">
        <div class="profile-type">${profile.label}</div>
        <div class="profile-desc">${profile.description}</div>
        ${breakdownHTML}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showPeers(wrapper, cohorts) {
    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    const pct = State.score.percentile;

    let ageLine = '';
    if (State.age && cohorts.byAge[State.age]) {
      const ageCohort = cohorts.byAge[State.age];
      const agePct = window.Scoring.calculatePercentile(State.score.attentionSeconds, ageCohort.median);
      ageLine = `<div class="percentile-label">${agePct}th percentile among ${ageCohort.label}</div>`;
    }

    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="peer-comparison">
        <h3>How you compare</h3>
        <div class="percentile-bar">
          <div class="percentile-marker" style="left: ${pct}%"></div>
        </div>
        <div class="percentile-label">${pct}th percentile among ${roleCohort.label}</div>
        ${ageLine}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showEra(wrapper, cohorts) {
    const eras = cohorts.eras;
    const userEra = State.score.eraYear;

    const section = createSection(wrapper);
    const pointsHTML = eras.map((era, i) => {
      const pct = (i / (eras.length - 1)) * 100;
      const isActive = era.year === userEra;
      return `
        <div class="era-point ${isActive ? 'active' : ''}" style="left: ${pct}%">
          <div class="era-year">${era.year}</div>
          <div class="era-label">${era.label}</div>
        </div>
      `;
    }).join('');

    section.innerHTML = `
      <div class="era-timeline">
        <div class="era-line">${pointsHTML}</div>
      </div>
      <p style="color: #888; font-size: 14px; margin-top: 40px;">
        Your attention is from <strong style="color: var(--teal)">${userEra}</strong> — ${State.score.era}
      </p>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  function createSection(wrapper) {
    const section = document.createElement('div');
    section.className = 'reveal-section';
    wrapper.appendChild(section);
    return section;
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
```

- [ ] **Step 3: Verify reveal renders with mock data**

Run through full flow. After completing all 4 task phases, the reveal should show: number with particle convergence → meta moment → distraction profile → peer comparison bar → era timeline.

- [ ] **Step 4: Commit**

```bash
git add js/reveal.js css/reveal.css
git commit -m "feat: reveal phase — number convergence, meta moment, profile, peers, era"
```

---

## Task 10: Capture Phase + Share

**Files:**
- Create: `js/capture.js`

- [ ] **Step 1: Create `js/capture.js`**

```javascript
// === capture.js — Share mechanics, email capture, CTA ===

'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  PhaseRegistry.register('capture', runCapture);

  async function runCapture() {
    const container = document.getElementById('phase-capture');
    container.classList.add('active');

    // Append to reveal container (don't replace it)
    const revealContainer = document.getElementById('phase-reveal');
    const wrapper = revealContainer.querySelector('.reveal-container') || container;

    const section = document.createElement('div');
    section.className = 'reveal-section';
    section.style.width = '100%';

    const cohortData = await (await fetch('data/cohorts.json')).json();
    const profile = cohortData.profileTypes[State.score.profileType] || {};

    section.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 16px; width: 100%; max-width: 480px; margin: 0 auto;">

        <button id="share-btn" style="
          width: 100%; padding: 16px; border-radius: 12px;
          background: var(--teal); color: #000; font-size: 16px;
          font-weight: 600; border: none; cursor: pointer;
          font-family: var(--font);
        ">Challenge Someone</button>

        <div style="
          padding: 20px; border-radius: 12px;
          background: rgba(255,255,255,0.04);
          border: 1px solid rgba(255,255,255,0.08);
          text-align: center;
        ">
          <p style="font-size: 14px; color: #888; margin-bottom: 8px;">Get your full report</p>
          <div style="display: flex; gap: 8px;">
            <input id="email-input" type="email" placeholder="you@email.com" style="
              flex: 1; padding: 12px 16px; border-radius: 8px;
              background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1);
              color: var(--text); font-size: 14px; font-family: var(--font);
              outline: none;
            ">
            <button id="email-btn" style="
              padding: 12px 20px; border-radius: 8px;
              background: rgba(255,255,255,0.1); color: var(--text);
              border: 1px solid rgba(255,255,255,0.15);
              font-size: 14px; cursor: pointer; font-family: var(--font);
            ">Send</button>
          </div>
          <p id="email-confirm" style="display: none; color: var(--teal); font-size: 13px; margin-top: 8px;">
            Saved! We'll be in touch.
          </p>
        </div>

        <a href="https://intension.us" target="_blank" rel="noopener" style="
          display: block; padding: 20px; border-radius: 12px;
          background: rgba(0, 212, 170, 0.08);
          border: 1px solid rgba(0, 212, 170, 0.15);
          text-decoration: none; text-align: center;
        ">
          <p style="font-size: 15px; color: var(--teal); font-weight: 600; margin: 0 0 4px;">
            Get the Real Thing
          </p>
          <p style="font-size: 13px; color: #888; margin: 0;">
            This was 2.5 minutes. The Mac app tracks 170+ signals, 24/7.
          </p>
        </a>

        <p style="font-size: 12px; color: #555; text-align: center; margin-top: 8px;">
          The more people take this, the better your score gets.<br>Send it to 3 friends.
        </p>
      </div>

      <p style="font-size: 11px; color: #444; text-align: center; margin-top: 24px;">
        This is an awareness tool, not a clinical test.
        If you have concerns about attention or focus, please consult a healthcare professional.
      </p>
    `;

    wrapper.appendChild(section);
    await delay(300);
    section.classList.add('visible');

    // Share button
    document.getElementById('share-btn').addEventListener('click', async () => {
      const shareText = `I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. ` +
        `I'm a "${profile.label || 'mystery type'}." What's your distraction type?`;
      const shareUrl = buildShareUrl();

      if (navigator.share) {
        try {
          await navigator.share({ text: shareText, url: shareUrl });
        } catch (e) { /* user cancelled */ }
      } else {
        await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
        const btn = document.getElementById('share-btn');
        btn.textContent = 'Copied to clipboard!';
        setTimeout(() => { btn.textContent = 'Challenge Someone'; }, 2000);
      }
    });

    // Email capture
    document.getElementById('email-btn').addEventListener('click', () => {
      const email = document.getElementById('email-input').value;
      if (email && email.includes('@')) {
        localStorage.setItem('attention_diagnostic_email', email);
        localStorage.setItem('attention_diagnostic_score', JSON.stringify(State.score));
        document.getElementById('email-confirm').style.display = 'block';
        document.getElementById('email-input').disabled = true;
        document.getElementById('email-btn').disabled = true;
      }
    });
  }

  function buildShareUrl() {
    const params = new URLSearchParams({
      s: State.score.attentionSeconds,
      p: State.score.profileType,
      e: State.score.eraYear
    });
    return window.location.origin + window.location.pathname + '?' + params.toString();
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }
})();
```

- [ ] **Step 2: Verify end-to-end flow**

Run through entire experience: Onboarding → 4 task phases → Reveal → Capture cards appear. Test share button (copies to clipboard on desktop). Test email capture (saves to localStorage).

- [ ] **Step 3: Commit**

```bash
git add js/capture.js
git commit -m "feat: capture phase — share challenge, email capture, Intension CTA"
```

---

## Task 11: Polish + Accessibility

**Files:**
- Modify: `index.html`, `css/base.css`

- [ ] **Step 1: Add reduced-motion canvas check in `js/canvas.js`**

At the top of the render loop function, add:

```javascript
// Skip heavy rendering in reduced motion mode
if (window.App.State.flags.reducedMotion && dots.length > 10) {
  // Only keep a few ambient dots
  dots.splice(10);
}
```

- [ ] **Step 2: Add lite mode particle cap in `js/canvas.js`**

In `addAmbientDots`, add at the start:

```javascript
if (window.App.State.flags.liteMode) {
  count = Math.min(count, 10);
}
```

- [ ] **Step 3: Update disclaimer footer in `index.html`**

```html
<footer class="disclaimer" aria-label="Disclaimer" style="
  position: fixed; bottom: 0; left: 0; right: 0;
  padding: 8px 16px; text-align: center;
  font-size: 11px; color: #444; z-index: 200;
  background: rgba(10, 10, 15, 0.9);
">
  This is an awareness tool, not a clinical test.
  <a href="https://intension.us" style="color: #555; text-decoration: underline;">intension.us</a>
</footer>
```

- [ ] **Step 4: Add `.superpowers/` to `.gitignore`**

```
.superpowers/
```

- [ ] **Step 5: Full end-to-end test**

```bash
cd ~/development/attention-diagnostic
python3 -m http.server 8847
```

Open http://localhost:8847. Walk through entire experience:
1. Onboarding: select persona + age
2. Phase 1: find correct email (no distractions)
3. Phase 2: find correct item (notifications arrive)
4. Phase 3: find correct item (barrage of notifications)
5. Phase 4: find correct item (silence)
6. Reveal: number → meta → profile → peers → era
7. Capture: share button works, email saves to localStorage

Test on both desktop viewport and mobile viewport (Chrome DevTools responsive mode).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: polish — accessibility, lite mode, reduced motion, disclaimer, gitignore"
```

---

## Task 12: Update CLAUDE.md + Final Commit

**Files:**
- Create: new `CLAUDE.md` (replacing archived v0.1 version)

- [ ] **Step 1: Create new `CLAUDE.md`**

```markdown
# Attention Diagnostic v0.2

Persona-specific digital obstacle course that measures attention through escalating distractions on simulated phone/Mac UIs.

## Architecture

- **Rendering:** HTML/CSS device mock shells (DOM) + canvas overlay (particles, effects)
- **State:** Event-bus-driven phase system, each phase is async function returning measurement data
- **Distractions:** Config-driven from `data/distractions.json`, not hardcoded
- **Scoring:** 3-layer composite (performance delta 60%, distraction susceptibility 25%, passive signals 15%)
- **Stack:** Vanilla JS, zero dependencies, no build step, fully client-side

## File Map

- `js/main.js` — Event bus, phase registry, state, app init
- `js/canvas.js` — Particle engine (Dot class, convergence, easing, noise)
- `js/onboarding.js` — Chat UI, persona routing, device detection
- `js/device-shell.js` — Phone/Mac mock shell + notification injection
- `js/tasks.js` — Task renderer + phases 1-4 orchestration
- `js/distraction-engine.js` — Declarative notification scheduler
- `js/measurement.js` — Passive signal collection (mouse, keys, visibility)
- `js/scoring.js` — Composite scoring, profile classification, era mapping
- `js/reveal.js` — Reveal sub-phases (number, meta, profile, peers, era)
- `js/capture.js` — Share mechanics, email capture, CTA
- `data/personas.json` — Single source of truth for tasks + distraction mappings
- `data/distractions.json` — Notification template library
- `data/cohorts.json` — Synthetic baselines + profile type definitions

## Dev

```bash
python3 -m http.server 8847
open http://localhost:8847
```

## Tests

```bash
node --experimental-vm-modules tests/scoring.test.js
```

## Spec

Full design spec: `docs/superpowers/specs/2026-04-03-attention-diagnostic-v02-design.md`
Visual spec (for Conor): `docs/v02-spec.html`
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md for v0.2 architecture"
```

---

## Verification Checklist

After all tasks complete, verify:

- [ ] `python3 -m http.server 8847` serves the app with no console errors
- [ ] Full flow works: onboarding → 4 phases → reveal → capture
- [ ] Phone shell renders on mobile viewport (≤768px)
- [ ] Mac shell renders on desktop viewport (>768px)
- [ ] Notifications appear during phases 2 and 3, absent during 1 and 4
- [ ] Scoring produces results in 15-75s range
- [ ] Profile type is assigned based on notification clicks
- [ ] Share button copies to clipboard (or triggers native share on mobile)
- [ ] Email saves to localStorage
- [ ] `node --experimental-vm-modules tests/scoring.test.js` passes
- [ ] No console errors throughout
- [ ] Reduced motion: particles disabled when `prefers-reduced-motion` is active
