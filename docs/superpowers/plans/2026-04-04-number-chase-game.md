# Number Chase Game — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the desktop simulation with a 60-second Number Chase game where users tap numbers in ascending order while theatrical distractions escalate from calm to chaos.

**Architecture:** Delete all desktop sim code (~3000 lines). Create 4 new files (game.js, distractions.js, game.css, game-config.json). Adapt main.js state shape, measurement.js, and scoring.js for game signals. Keep canvas.js, reveal.js, scoring helpers (classifyProfile, mapToEra), chronotypes.json, cohorts.json.

**Tech Stack:** Vanilla JS, CSS transforms/animations, Vibration API, Canvas API (particles), Web Audio API (sound)

---

## File Map

| File | Action | Responsibility |
|------|--------|---------------|
| `js/main.js` | **Rewrite** | New state shape (game signals), PHASE_ORDER = ['intro', 'game', 'reveal'], keep EventBus/PhaseRegistry/PRNG |
| `js/game.js` | **Create** | Number chase core: grid, taps, streaks, timer, phase transitions, decoys, drift |
| `js/distractions.js` | **Create** | Chaos effects (shake, pulse, haptics) + notification overlays |
| `js/measurement.js` | **Rewrite** | Game-signal collection: tap timing, streak breaks, notification taps, tab visibility |
| `js/scoring.js` | **Modify** | New calcPerformanceDelta + calcDistractionScore for game data. Keep classifyProfile, mapToEra, buildBreakdown |
| `css/game.css` | **Create** | Number bubbles, timer bar, streak counter, notifications, chaos animations |
| `data/game-config.json` | **Create** | Phase timing, distraction density, notification templates |
| `index.html` | **Rewrite** | Strip desktop scripts/CSS, add game scripts/CSS, simplify phase divs |
| `js/canvas.js` | **Keep** | Particle engine, convergence (used by reveal + game juice) |
| `js/reveal.js` | **Keep** | Reveal flow, share card, chronotype cards |
| `css/base.css` | **Keep** | Reset, theme, typography |
| `css/reveal.css` | **Keep** | Reveal styling |
| `data/chronotypes.json` | **Keep** | Profile type definitions |
| `data/cohorts.json` | **Keep** | Synthetic baselines |

### Files to Delete

```
js/desktop.js, js/device-shell.js, js/task-runner.js, js/debrief.js
js/app-icons.js, js/experience.js, js/onboarding.js
js/apps/ (entire directory — 13 files)
css/desktop.css, css/devices.css, css/chat.css, css/apps.css
css/notifications.css, css/polish.css
data/personas.json, data/distractions.json
```

---

### Task 1: Clean Slate — Delete Old Files + Scaffold New Ones

Remove all desktop simulation code and create empty scaffolds for the new game files.

**Files:**
- Delete: all files listed in "Files to Delete" above
- Rewrite: `index.html`
- Create: `css/game.css` (empty scaffold)
- Create: `js/game.js` (empty scaffold)
- Create: `js/distractions.js` (empty scaffold)
- Create: `data/game-config.json` (empty scaffold)

- [ ] **Step 1: Delete all desktop simulation files**

```bash
cd ~/development/attention-diagnostic
rm js/desktop.js js/device-shell.js js/task-runner.js js/debrief.js
rm js/app-icons.js js/experience.js js/onboarding.js
rm -rf js/apps/
rm css/desktop.css css/devices.css css/chat.css css/apps.css css/notifications.css css/polish.css
rm data/personas.json data/distractions.json
```

- [ ] **Step 2: Rewrite index.html**

Replace the entire contents of `index.html` with:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>Attention Diagnostic — Intension</title>
  <meta name="description" content="How focused are you? A 60-second attention game by Intension.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/game.css">
  <link rel="stylesheet" href="css/reveal.css">
</head>
<body>
  <canvas id="canvas-overlay"></canvas>

  <div id="phase-intro" class="phase"></div>
  <div id="phase-game" class="phase"></div>
  <div id="phase-reveal" class="phase"></div>

  <footer class="disclaimer" aria-label="Disclaimer" style="
    position: fixed; bottom: 0; left: 0; right: 0;
    padding: 8px 16px; text-align: center;
    font-size: 11px; color: #444; z-index: 200;
    background: rgba(10, 10, 15, 0.9);
  ">
    Awareness tool, not a clinical test. No data transmitted without your action.
    <a href="https://intension.us" style="color: #555; text-decoration: underline;">intension.us</a>
  </footer>

  <script src="js/main.js"></script>
  <script src="js/canvas.js"></script>
  <script src="js/measurement.js"></script>
  <script src="js/scoring.js"></script>
  <script src="js/distractions.js"></script>
  <script src="js/game.js"></script>
  <script src="js/reveal.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create empty scaffolds**

Create `css/game.css`:
```css
/* === game.css — Number Chase game UI === */
```

Create `js/game.js`:
```javascript
// === game.js — Number Chase core mechanic ===
'use strict';
```

Create `js/distractions.js`:
```javascript
// === distractions.js — Chaos effects + notification overlays ===
'use strict';
```

Create `data/game-config.json`:
```json
{}
```

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add -A
git commit -m "refactor: delete desktop simulation, scaffold game files"
```

---

### Task 2: Rewrite main.js — New State Shape + Phase Order

Replace the v0.2 state with game-oriented state. Keep EventBus, PhaseRegistry, PRNG, device detection.

**Files:**
- Rewrite: `js/main.js`

- [ ] **Step 1: Rewrite main.js**

Replace the entire contents of `js/main.js` with:

```javascript
// === ATTENTION DIAGNOSTIC v0.3 — main.js ===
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
  currentPhase: null,
  sessionSeed: Date.now(),
  rng: null,
  flags: {
    liteMode: false,
    reducedMotion: false
  },
  game: {
    currentNumber: 1,
    highestReached: 0,
    streak: 0,
    maxStreak: 0,
    streakBreaks: [],       // { at: number, cause: 'decoy'|'notification'|'timeout', phase: string }
    tapTimes: [],           // { number, timestamp, phase, correct: bool }
    notificationTaps: [],   // { type, category, timestamp, timeSinceAppearance }
    decoyTaps: 0
  },
  phases: {
    calm:    { avgTapInterval: 0, errors: 0, taps: 0 },
    creep:   { avgTapInterval: 0, errors: 0, taps: 0, notificationTaps: 0 },
    chaos:   { avgTapInterval: 0, errors: 0, taps: 0, notificationTaps: 0 },
    silence: { timeToFirstTap: 0, errors: 0, taps: 0, soughtDistractions: false }
  },
  passive: {
    tabSwitches: 0,
    externalInterrupts: 0
  },
  score: {
    raw: 0, attentionSeconds: 0, era: '', eraYear: 0,
    profileType: '', secondaryType: null, percentile: 0, distractionBreakdown: {}
  },
  reset() {
    this.currentPhase = null;
    this.sessionSeed = Date.now();
    this.rng = createPRNG(this.sessionSeed);
    this.game = {
      currentNumber: 1, highestReached: 0, streak: 0, maxStreak: 0,
      streakBreaks: [], tapTimes: [], notificationTaps: [], decoyTaps: 0
    };
    this.phases = {
      calm:    { avgTapInterval: 0, errors: 0, taps: 0 },
      creep:   { avgTapInterval: 0, errors: 0, taps: 0, notificationTaps: 0 },
      chaos:   { avgTapInterval: 0, errors: 0, taps: 0, notificationTaps: 0 },
      silence: { timeToFirstTap: 0, errors: 0, taps: 0, soughtDistractions: false }
    };
    this.passive = { tabSwitches: 0, externalInterrupts: 0 };
    this.score = {
      raw: 0, attentionSeconds: 0, era: '', eraYear: 0,
      profileType: '', secondaryType: null, percentile: 0, distractionBreakdown: {}
    };
    this.flags = {
      liteMode: detectLiteMode(),
      reducedMotion: detectReducedMotion()
    };
  }
};

// ===========================
// DEVICE DETECTION
// ===========================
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
  register(name, runFn) { this._phases[name] = runFn; },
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
const PHASE_ORDER = ['intro', 'game', 'reveal'];

async function startApp() {
  State.reset();
  for (const phase of PHASE_ORDER) {
    try {
      await PhaseRegistry.run(phase);
    } catch (e) {
      console.error(`[DIAG] Phase ${phase} FAILED:`, e);
      break;
    }
  }
}

window.addEventListener('load', startApp);

window.App = { EventBus, State, PhaseRegistry, createPRNG };
```

- [ ] **Step 2: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/main.js
```

- [ ] **Step 3: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/main.js
git commit -m "refactor: rewrite main.js with game state shape and phase order"
```

---

### Task 3: Game Config + Game CSS

Create the data file driving phase timing and distractions, and all game UI styles.

**Files:**
- Create: `data/game-config.json`
- Create: `css/game.css`

- [ ] **Step 1: Write game-config.json**

```json
{
  "phases": {
    "calm":    { "duration": 10, "numberDrift": 0, "decoys": 0, "notifications": 0, "screenShake": false, "colorPulse": false, "haptics": false },
    "creep":   { "duration": 15, "numberDrift": 0.3, "decoys": 2, "notifications": 2, "screenShake": false, "colorPulse": false, "haptics": false },
    "chaos":   { "duration": 25, "numberDrift": 1.0, "decoys": 5, "notifications": 8, "screenShake": true, "colorPulse": true, "haptics": true },
    "silence": { "duration": 10, "numberDrift": 0, "decoys": 0, "notifications": 0, "screenShake": false, "colorPulse": false, "haptics": false }
  },
  "notifications": [
    { "type": "text", "category": "social", "icon": "💬", "from": "Mom", "preview": "Are you free for dinner t...", "position": "top" },
    { "type": "social", "category": "social", "icon": "❤️", "from": "Instagram", "preview": "Alex liked your photo", "position": "top" },
    { "type": "call", "category": "social", "icon": "📱", "from": "Mom", "preview": "Incoming call...", "overlay": true, "position": "center" },
    { "type": "email", "category": "work", "icon": "📧", "from": "Sarah Chen", "preview": "Re: Project deadline moved", "position": "top" },
    { "type": "badge", "category": "work", "icon": "💬", "from": "Slack", "preview": "5 new messages in #general", "position": "top" },
    { "type": "group", "category": "social", "icon": "👥", "from": "Group Chat", "preview": "3 new messages", "position": "top" },
    { "type": "calendar", "category": "work", "icon": "📅", "from": "Calendar", "preview": "Team standup in 5 min", "position": "top" },
    { "type": "promo", "category": "promo", "icon": "🛵", "from": "DoorDash", "preview": "Your order is nearby!", "position": "top" }
  ]
}
```

- [ ] **Step 2: Write game.css**

```css
/* === game.css — Number Chase UI === */

/* ---- Timer bar ---- */
.timer-bar {
  position: fixed; top: 0; left: 0; right: 0; height: 4px;
  z-index: 50; background: rgba(255,255,255,0.05);
}
.timer-bar-fill {
  height: 100%; background: var(--teal);
  transition: width 0.1s linear;
}
.timer-bar-fill.warning { background: var(--amber); }
.timer-bar-fill.critical { background: var(--red); }

/* ---- Streak counter ---- */
.streak-display {
  position: fixed; top: 16px; right: 16px; z-index: 50;
  text-align: right; pointer-events: none;
}
.streak-number {
  font-size: 48px; font-weight: 800; color: var(--teal);
  line-height: 1; transition: transform 0.1s ease;
}
.streak-number.bump { transform: scale(1.2); }
.streak-label {
  font-size: 10px; color: rgba(255,255,255,0.3);
  text-transform: uppercase; letter-spacing: 2px;
}
.streak-milestone {
  position: fixed; top: 50%; left: 50%;
  transform: translate(-50%, -50%); z-index: 60;
  font-size: 32px; font-weight: 800; color: var(--teal);
  text-transform: uppercase; letter-spacing: 4px;
  opacity: 0; pointer-events: none;
  animation: milestone-pop 0.8s ease forwards;
}
@keyframes milestone-pop {
  0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
  20% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1.3) translateY(-30px); }
}

/* ---- Number bubbles ---- */
.game-area {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  overflow: hidden;
}
.number-bubble {
  position: absolute; width: 56px; height: 56px;
  border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 20px; font-weight: 700; font-family: var(--font);
  cursor: pointer; user-select: none; -webkit-user-select: none;
  border: 2px solid rgba(255,255,255,0.1);
  background: rgba(255,255,255,0.05);
  color: rgba(255,255,255,0.5);
  transition: transform 0.15s ease, border-color 0.15s ease, background 0.15s ease;
  -webkit-tap-highlight-color: transparent;
}
.number-bubble:active { transform: scale(0.9); }
.number-bubble.target {
  border-color: var(--teal);
  background: rgba(0, 212, 170, 0.15);
  color: var(--teal);
  animation: target-pulse 1.5s ease-in-out infinite;
}
@keyframes target-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(0, 212, 170, 0.3); }
  50% { box-shadow: 0 0 0 12px rgba(0, 212, 170, 0); }
}
.number-bubble.decoy {
  border-color: rgba(255, 71, 87, 0.3);
  color: rgba(255,255,255,0.4);
}
.number-bubble.correct-flash {
  background: rgba(0, 212, 170, 0.4);
  border-color: var(--teal);
  transform: scale(1.15);
}
.number-bubble.wrong-flash {
  background: rgba(255, 71, 87, 0.3);
  border-color: var(--red);
  animation: shake-bubble 0.3s ease;
}
@keyframes shake-bubble {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}
.number-bubble.pop-out {
  animation: pop-out 0.25s ease forwards;
}
@keyframes pop-out {
  0% { transform: scale(1); opacity: 1; }
  100% { transform: scale(1.5); opacity: 0; }
}

/* ---- Notifications ---- */
.game-notification {
  position: fixed; top: -80px; left: 50%; transform: translateX(-50%);
  z-index: 55; width: min(340px, 90vw);
  background: rgba(30, 30, 40, 0.95); backdrop-filter: blur(12px);
  border: 1px solid rgba(255,255,255,0.1); border-radius: 16px;
  padding: 12px 16px; display: flex; gap: 10px; align-items: center;
  cursor: pointer; animation: slide-in-top 0.3s ease forwards;
  -webkit-tap-highlight-color: transparent;
}
.game-notification.dismiss {
  animation: slide-out-top 0.3s ease forwards;
}
@keyframes slide-in-top {
  to { top: 24px; }
}
@keyframes slide-out-top {
  from { top: 24px; }
  to { top: -80px; }
}
.game-notification .notif-icon { font-size: 24px; flex-shrink: 0; }
.game-notification .notif-body { flex: 1; min-width: 0; }
.game-notification .notif-from {
  font-size: 13px; font-weight: 600; color: #ccc;
}
.game-notification .notif-preview {
  font-size: 12px; color: #888;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.game-notification.call-overlay {
  top: auto; bottom: -120px; left: 50%; transform: translateX(-50%);
  width: min(300px, 85vw); text-align: center;
  flex-direction: column; padding: 20px;
  animation: slide-in-bottom 0.3s ease forwards;
}
.game-notification.call-overlay.dismiss {
  animation: slide-out-bottom 0.3s ease forwards;
}
@keyframes slide-in-bottom {
  to { bottom: 40px; }
}
@keyframes slide-out-bottom {
  from { bottom: 40px; }
  to { bottom: -120px; }
}

/* ---- Chaos effects ---- */
.game-area.shaking {
  animation: screen-shake 0.15s ease infinite;
}
@keyframes screen-shake {
  0%, 100% { transform: translate(0, 0); }
  25% { transform: translate(-3px, 2px); }
  50% { transform: translate(2px, -3px); }
  75% { transform: translate(-2px, -1px); }
}
body.color-pulse {
  animation: color-pulse-bg 2s ease-in-out infinite;
}
@keyframes color-pulse-bg {
  0%, 100% { background-color: var(--bg); }
  50% { background-color: #0f0a15; }
}

/* ---- Intro screen ---- */
.intro-content {
  text-align: center; display: flex; flex-direction: column;
  align-items: center; gap: 24px;
}
.intro-title {
  font-size: 20px; font-weight: 600; color: var(--text);
  line-height: 1.6;
}
.intro-subtitle {
  font-size: 14px; color: var(--text-muted);
}
.intro-start-btn {
  padding: 16px 48px; border-radius: 99px;
  background: var(--teal); color: #000;
  font-size: 18px; font-weight: 700; border: none;
  cursor: pointer; font-family: var(--font);
  transition: transform 0.1s ease, box-shadow 0.1s ease;
}
.intro-start-btn:active {
  transform: scale(0.95);
}
.intro-start-btn:hover {
  box-shadow: 0 0 30px rgba(0, 212, 170, 0.3);
}

/* ---- Responsive ---- */
@media (max-width: 480px) {
  .number-bubble { width: 48px; height: 48px; font-size: 17px; }
  .streak-number { font-size: 36px; }
  .game-notification { width: 92vw; }
}

/* ---- Reduced motion ---- */
@media (prefers-reduced-motion: reduce) {
  .number-bubble.target { animation: none; box-shadow: 0 0 0 4px rgba(0, 212, 170, 0.3); }
  .game-area.shaking { animation: none; }
  body.color-pulse { animation: none; }
  .game-notification { animation: none; top: 24px; }
  .game-notification.call-overlay { animation: none; bottom: 40px; }
  .streak-milestone { animation: none; opacity: 1; }
}
```

- [ ] **Step 3: Verify**

```bash
cd ~/development/attention-diagnostic
python3 -c "import json; json.load(open('data/game-config.json')); print('Valid JSON')"
```

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add data/game-config.json css/game.css
git commit -m "feat: add game config and game CSS"
```

---

### Task 4: Intro Screen

The "Tap the numbers in order. Don't get distracted." start screen. Registers as the 'intro' phase.

**Files:**
- Modify: `js/game.js` (add intro phase registration)

- [ ] **Step 1: Write the intro phase in game.js**

Replace the contents of `js/game.js` with:

```javascript
// === game.js — Number Chase core mechanic ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  // ===========================
  // INTRO PHASE
  // ===========================
  PhaseRegistry.register('intro', runIntro);

  async function runIntro() {
    const container = document.getElementById('phase-intro');
    container.classList.add('active');
    container.innerHTML = `
      <div class="intro-content">
        <div class="intro-title">
          Tap the numbers in order.<br>
          Don't get distracted.
        </div>
        <div class="intro-subtitle">60 seconds. How focused are you?</div>
        <button class="intro-start-btn">START</button>
      </div>
    `;

    await new Promise(resolve => {
      container.querySelector('.intro-start-btn').addEventListener('click', resolve, { once: true });
    });

    container.classList.remove('active');
  }

  // ===========================
  // GAME PHASE (placeholder — built in next task)
  // ===========================
  PhaseRegistry.register('game', async function() {
    // TODO: replaced in Task 5
    console.log('[GAME] placeholder');
  });
})();
```

- [ ] **Step 2: Verify syntax and test in browser**

```bash
cd ~/development/attention-diagnostic
node --check js/game.js
```

Open `http://localhost:8847`. Should see "Tap the numbers in order. Don't get distracted." with a START button on a dark background.

- [ ] **Step 3: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/game.js
git commit -m "feat: add intro screen with start button"
```

---

### Task 5: Game Core — Number Chase Mechanic

The big one. Number grid, tap handling, streaks, timer, phase transitions, decoys, drift.

**Files:**
- Modify: `js/game.js` (replace game phase placeholder with full implementation)

- [ ] **Step 1: Implement the full game phase**

Replace the entire game phase placeholder section in `js/game.js` (from `// GAME PHASE (placeholder` to the closing of that registration) with the full game implementation. The complete `js/game.js` file should be:

```javascript
// === game.js — Number Chase core mechanic ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  let config = null;

  async function loadConfig() {
    if (config) return config;
    const resp = await fetch('data/game-config.json');
    config = await resp.json();
    return config;
  }

  // ===========================
  // INTRO PHASE
  // ===========================
  PhaseRegistry.register('intro', runIntro);

  async function runIntro() {
    const container = document.getElementById('phase-intro');
    container.classList.add('active');
    container.innerHTML = `
      <div class="intro-content">
        <div class="intro-title">
          Tap the numbers in order.<br>
          Don't get distracted.
        </div>
        <div class="intro-subtitle">60 seconds. How focused are you?</div>
        <button class="intro-start-btn">START</button>
      </div>
    `;

    await new Promise(resolve => {
      container.querySelector('.intro-start-btn').addEventListener('click', resolve, { once: true });
    });

    container.classList.remove('active');
  }

  // ===========================
  // GAME PHASE
  // ===========================
  PhaseRegistry.register('game', runGame);

  const TOTAL_DURATION = 60; // seconds
  const GRID_COUNT = 12;     // numbers visible at once
  const BUBBLE_SIZE = 56;    // px, must match CSS
  const MARGIN = 16;         // px from edges

  let gameContainer = null;
  let gameArea = null;
  let timerBarFill = null;
  let streakNumberEl = null;
  let numbers = [];           // { el, value, x, y, isDecoy, isTarget }
  let nextNumber = 1;
  let gameStartTime = 0;
  let gameRunning = false;
  let currentGamePhase = 'calm';
  let lastTapTime = 0;
  let driftInterval = null;
  let phaseTimers = [];

  async function runGame() {
    await loadConfig();
    gameContainer = document.getElementById('phase-game');
    gameContainer.classList.add('active');
    gameContainer.innerHTML = '';

    // Timer bar
    const timerBar = document.createElement('div');
    timerBar.className = 'timer-bar';
    timerBar.innerHTML = '<div class="timer-bar-fill" style="width:100%"></div>';
    gameContainer.appendChild(timerBar);
    timerBarFill = timerBar.querySelector('.timer-bar-fill');

    // Streak display
    const streakDisplay = document.createElement('div');
    streakDisplay.className = 'streak-display';
    streakDisplay.innerHTML = '<div class="streak-number">0</div><div class="streak-label">streak</div>';
    gameContainer.appendChild(streakDisplay);
    streakNumberEl = streakDisplay.querySelector('.streak-number');

    // Game area
    gameArea = document.createElement('div');
    gameArea.className = 'game-area';
    gameContainer.appendChild(gameArea);

    // Init game state
    nextNumber = 1;
    State.game.currentNumber = 1;
    numbers = [];
    gameRunning = true;
    lastTapTime = 0;

    // Spawn initial numbers
    spawnNumbers(GRID_COUNT);
    highlightTarget();

    // Start timer
    gameStartTime = performance.now();
    requestAnimationFrame(updateTimer);

    // Schedule phase transitions
    schedulePhases();

    // Start ambient particles
    if (window.Canvas) window.Canvas.addAmbientDots(15);

    // Wait for game to finish
    await new Promise(resolve => {
      EventBus.on('game:end', resolve);
    });

    // Cleanup
    stopGame();
    gameContainer.classList.remove('active');
  }

  function schedulePhases() {
    const phases = config.phases;
    let elapsed = 0;

    // calm: 0-10s
    currentGamePhase = 'calm';
    State.currentPhase = 'calm';

    // creep: 10-25s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'creep';
      State.currentPhase = 'creep';
      EventBus.emit('phase:change', { phase: 'creep' });
      startDrift(phases.creep.numberDrift);
      spawnDecoys(phases.creep.decoys);
    }, phases.calm.duration * 1000));

    elapsed += phases.calm.duration;

    // chaos: 25-50s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'chaos';
      State.currentPhase = 'chaos';
      EventBus.emit('phase:change', { phase: 'chaos' });
      setDriftSpeed(phases.chaos.numberDrift);
      spawnDecoys(phases.chaos.decoys - (phases.creep.decoys || 0));
    }, (elapsed + phases.creep.duration) * 1000));

    elapsed += phases.creep.duration;

    // silence: 50-60s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'silence';
      State.currentPhase = 'silence';
      EventBus.emit('phase:change', { phase: 'silence' });
      stopDrift();
      removeDecoys();
      // Record time-to-first-tap in silence
      State.phases.silence._silenceStart = performance.now();
    }, (elapsed + phases.chaos.duration) * 1000));

    elapsed += phases.chaos.duration;

    // End
    phaseTimers.push(setTimeout(() => {
      gameRunning = false;
      EventBus.emit('game:end');
    }, elapsed * 1000 + phases.silence.duration * 1000));
  }

  function updateTimer() {
    if (!gameRunning) return;
    const elapsed = (performance.now() - gameStartTime) / 1000;
    const pct = Math.max(0, 1 - elapsed / TOTAL_DURATION) * 100;
    timerBarFill.style.width = pct + '%';

    if (pct < 17) timerBarFill.className = 'timer-bar-fill critical';
    else if (pct < 33) timerBarFill.className = 'timer-bar-fill warning';

    requestAnimationFrame(updateTimer);
  }

  // ===========================
  // NUMBER MANAGEMENT
  // ===========================

  function getRandomPosition() {
    const safeTop = 60;   // below timer + streak
    const safeBottom = 60; // above footer
    const maxX = window.innerWidth - BUBBLE_SIZE - MARGIN;
    const maxY = window.innerHeight - BUBBLE_SIZE - safeBottom;
    const minX = MARGIN;
    const minY = safeTop;

    // Try to avoid overlap with existing numbers
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = minX + State.rng() * (maxX - minX);
      const y = minY + State.rng() * (maxY - minY);
      const tooClose = numbers.some(n =>
        Math.abs(n.x - x) < BUBBLE_SIZE + 8 && Math.abs(n.y - y) < BUBBLE_SIZE + 8
      );
      if (!tooClose) return { x, y };
    }
    // Fallback: just pick random
    return {
      x: minX + State.rng() * (maxX - minX),
      y: minY + State.rng() * (maxY - minY)
    };
  }

  function spawnNumbers(count) {
    for (let i = 0; i < count; i++) {
      const value = nextNumber + i;
      const pos = getRandomPosition();
      const el = createBubble(value, pos.x, pos.y, false);
      numbers.push({ el, value, x: pos.x, y: pos.y, isDecoy: false, isTarget: false });
    }
  }

  function createBubble(value, x, y, isDecoy) {
    const el = document.createElement('div');
    el.className = 'number-bubble' + (isDecoy ? ' decoy' : '');
    el.textContent = value;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', isDecoy ? 'Decoy ' + value : 'Number ' + value);

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleTap(value, isDecoy, el);
    });

    gameArea.appendChild(el);
    return el;
  }

  function highlightTarget() {
    numbers.forEach(n => {
      n.el.classList.toggle('target', n.value === State.game.currentNumber && !n.isDecoy);
      n.isTarget = n.value === State.game.currentNumber && !n.isDecoy;
    });
  }

  function spawnDecoys(count) {
    for (let i = 0; i < count; i++) {
      // Decoy: a number near the current target to confuse
      const offset = (State.rng() > 0.5 ? 1 : -1) * Math.ceil(State.rng() * 3);
      let decoyValue = State.game.currentNumber + offset;
      if (decoyValue < 1) decoyValue = State.game.currentNumber + Math.abs(offset);

      const pos = getRandomPosition();
      const el = createBubble(decoyValue, pos.x, pos.y, true);
      numbers.push({ el, value: decoyValue, x: pos.x, y: pos.y, isDecoy: true, isTarget: false });
    }
  }

  function removeDecoys() {
    numbers = numbers.filter(n => {
      if (n.isDecoy) {
        n.el.classList.add('pop-out');
        setTimeout(() => n.el.remove(), 250);
        return false;
      }
      return true;
    });
  }

  // ===========================
  // TAP HANDLING
  // ===========================

  function handleTap(value, isDecoy, el) {
    if (!gameRunning) return;
    const now = performance.now();

    // Silence: record time-to-first-tap
    if (currentGamePhase === 'silence' && State.phases.silence.timeToFirstTap === 0) {
      const silenceStart = State.phases.silence._silenceStart || now;
      State.phases.silence.timeToFirstTap = now - silenceStart;
    }

    if (isDecoy) {
      // Wrong — decoy tap
      el.classList.add('wrong-flash');
      setTimeout(() => el.classList.remove('wrong-flash'), 300);
      State.game.decoyTaps++;
      State.phases[currentGamePhase].errors++;
      breakStreak('decoy');
      navigator.vibrate?.([30, 50, 30]);
      EventBus.emit('game:wrong-tap', { type: 'decoy', phase: currentGamePhase });
      return;
    }

    if (value !== State.game.currentNumber) {
      // Wrong — not the target
      el.classList.add('wrong-flash');
      setTimeout(() => el.classList.remove('wrong-flash'), 300);
      State.phases[currentGamePhase].errors++;
      breakStreak('wrong');
      navigator.vibrate?.([30, 50, 30]);
      EventBus.emit('game:wrong-tap', { type: 'wrong', phase: currentGamePhase });
      return;
    }

    // Correct tap!
    const tapInterval = lastTapTime > 0 ? now - lastTapTime : 0;
    lastTapTime = now;

    State.game.tapTimes.push({ number: value, timestamp: now, phase: currentGamePhase, correct: true });
    State.game.currentNumber++;
    State.game.highestReached = Math.max(State.game.highestReached, value);
    State.game.streak++;
    State.game.maxStreak = Math.max(State.game.maxStreak, State.game.streak);
    State.phases[currentGamePhase].taps++;

    // Update avg tap interval for phase
    const phaseTaps = State.game.tapTimes.filter(t => t.phase === currentGamePhase && t.correct);
    if (phaseTaps.length >= 2) {
      const intervals = [];
      for (let i = 1; i < phaseTaps.length; i++) {
        intervals.push(phaseTaps[i].timestamp - phaseTaps[i - 1].timestamp);
      }
      State.phases[currentGamePhase].avgTapInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    }

    // Visual feedback
    el.classList.add('correct-flash');
    navigator.vibrate?.(15);
    if (window.Canvas) {
      const rect = el.getBoundingClientRect();
      window.Canvas.addRipple(rect.left + rect.width / 2, rect.top + rect.height / 2, '#00d4aa');
    }

    // Update streak display
    updateStreakDisplay();

    // Check streak milestones
    if (State.game.streak > 0 && State.game.streak % 5 === 0) {
      showMilestone(State.game.streak);
      navigator.vibrate?.(50);
    }

    // Remove tapped number and spawn replacement
    setTimeout(() => {
      const idx = numbers.findIndex(n => n.el === el);
      if (idx !== -1) {
        numbers[idx].el.classList.add('pop-out');
        setTimeout(() => numbers[idx].el.remove(), 250);
        numbers.splice(idx, 1);
      }

      // Spawn a new number to maintain density
      const maxVisible = numbers.filter(n => !n.isDecoy).length;
      if (maxVisible < GRID_COUNT) {
        const newValue = Math.max(...numbers.filter(n => !n.isDecoy).map(n => n.value), State.game.currentNumber) + 1;
        const pos = getRandomPosition();
        const newEl = createBubble(newValue, pos.x, pos.y, false);
        numbers.push({ el: newEl, value: newValue, x: pos.x, y: pos.y, isDecoy: false, isTarget: false });
      }

      highlightTarget();
    }, 100);

    EventBus.emit('game:correct-tap', { number: value, streak: State.game.streak, phase: currentGamePhase });
  }

  function breakStreak(cause) {
    if (State.game.streak > 0) {
      State.game.streakBreaks.push({
        at: State.game.currentNumber,
        cause: cause,
        phase: currentGamePhase,
        streakLength: State.game.streak
      });
    }
    State.game.streak = 0;
    updateStreakDisplay();
  }

  function updateStreakDisplay() {
    if (!streakNumberEl) return;
    streakNumberEl.textContent = State.game.streak;
    streakNumberEl.classList.add('bump');
    setTimeout(() => streakNumberEl.classList.remove('bump'), 100);
  }

  function showMilestone(streak) {
    const el = document.createElement('div');
    el.className = 'streak-milestone';
    el.textContent = streak + 'x FOCUS';
    gameContainer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // ===========================
  // NUMBER DRIFT
  // ===========================

  function startDrift(speed) {
    if (driftInterval) clearInterval(driftInterval);
    setDriftSpeed(speed);
  }

  function setDriftSpeed(speed) {
    if (driftInterval) clearInterval(driftInterval);
    if (speed <= 0) return;

    driftInterval = setInterval(() => {
      numbers.forEach(n => {
        const dx = (State.rng() - 0.5) * speed * 4;
        const dy = (State.rng() - 0.5) * speed * 4;
        n.x = Math.max(MARGIN, Math.min(window.innerWidth - BUBBLE_SIZE - MARGIN, n.x + dx));
        n.y = Math.max(60, Math.min(window.innerHeight - BUBBLE_SIZE - 60, n.y + dy));
        n.el.style.left = n.x + 'px';
        n.el.style.top = n.y + 'px';
      });
    }, 50);
  }

  function stopDrift() {
    if (driftInterval) {
      clearInterval(driftInterval);
      driftInterval = null;
    }
  }

  // ===========================
  // CLEANUP
  // ===========================

  function stopGame() {
    gameRunning = false;
    stopDrift();
    phaseTimers.forEach(t => clearTimeout(t));
    phaseTimers = [];
    numbers.forEach(n => n.el.remove());
    numbers = [];
    if (window.Canvas) window.Canvas.clearDots();
  }

  // Expose for distractions.js
  window.Game = {
    getGameArea: () => gameArea,
    isRunning: () => gameRunning,
    getCurrentPhase: () => currentGamePhase,
    breakStreak
  };
})();
```

- [ ] **Step 2: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/game.js
```

- [ ] **Step 3: Test in browser**

Open `http://localhost:8847`. Click START. Should see 12 number bubbles on dark background, timer bar counting down, streak counter. Tapping the highlighted (teal) number should advance the sequence.

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/game.js
git commit -m "feat: implement Number Chase core mechanic"
```

---

### Task 6: Distractions — Chaos Effects + Notification Overlays

Screen shake, color pulse, haptics, notification overlays that slide in and are tappable.

**Files:**
- Write: `js/distractions.js`

- [ ] **Step 1: Implement distractions.js**

```javascript
// === distractions.js — Chaos effects + notification overlays ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let config = null;
  let activeNotifications = [];
  let notifTimers = [];
  let chaosInterval = null;

  async function loadConfig() {
    if (config) return config;
    const resp = await fetch('data/game-config.json');
    config = await resp.json();
    return config;
  }

  // ===========================
  // PHASE LISTENER
  // ===========================

  EventBus.on('phase:change', async ({ phase }) => {
    await loadConfig();
    const phaseConfig = config.phases[phase];
    if (!phaseConfig) return;

    // Clear previous phase effects
    stopChaos();
    clearNotifications();

    // Notifications
    if (phaseConfig.notifications > 0) {
      scheduleNotifications(phase, phaseConfig.notifications);
    }

    // Chaos effects
    if (phaseConfig.screenShake) startShake();
    if (phaseConfig.colorPulse) startColorPulse();
    if (phaseConfig.haptics && !State.flags.reducedMotion) startHapticLoop();

    // Silence: clear everything
    if (phase === 'silence') {
      stopChaos();
      clearNotifications();
    }
  });

  // ===========================
  // NOTIFICATIONS
  // ===========================

  function scheduleNotifications(phase, count) {
    const phaseConfig = config.phases[phase];
    const duration = phaseConfig.duration * 1000;
    const templates = [...config.notifications];

    // Shuffle using seeded PRNG
    for (let i = templates.length - 1; i > 0; i--) {
      const j = Math.floor(State.rng() * (i + 1));
      [templates[i], templates[j]] = [templates[j], templates[i]];
    }

    const selected = templates.slice(0, count);
    selected.forEach((notif, i) => {
      const delay = (duration / (count + 1)) * (i + 1) + (State.rng() - 0.5) * 2000;
      const timer = setTimeout(() => {
        if (!window.Game?.isRunning()) return;
        showNotification(notif);
      }, Math.max(500, delay));
      notifTimers.push(timer);
    });
  }

  function showNotification(notif) {
    const el = document.createElement('div');
    const isCall = notif.overlay;
    el.className = 'game-notification' + (isCall ? ' call-overlay' : '');
    el.innerHTML = `
      <div class="notif-icon">${notif.icon}</div>
      <div class="notif-body">
        <div class="notif-from">${notif.from}</div>
        <div class="notif-preview">${notif.preview}</div>
      </div>
    `;

    const appearedAt = performance.now();

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      // Log notification tap
      State.game.notificationTaps.push({
        type: notif.type,
        category: notif.category,
        timestamp: performance.now(),
        timeSinceAppearance: performance.now() - appearedAt
      });
      const phase = window.Game?.getCurrentPhase() || State.currentPhase;
      if (State.phases[phase]) {
        State.phases[phase].notificationTaps = (State.phases[phase].notificationTaps || 0) + 1;
      }
      window.Game?.breakStreak('notification');
      EventBus.emit('game:notification-tap', { notif, phase });
      dismissNotification(el);
    });

    document.body.appendChild(el);
    activeNotifications.push(el);

    // Auto-dismiss after 4 seconds
    const dismissTimer = setTimeout(() => dismissNotification(el), 4000);
    notifTimers.push(dismissTimer);
  }

  function dismissNotification(el) {
    if (!el || !el.parentNode) return;
    el.classList.add('dismiss');
    setTimeout(() => {
      el.remove();
      activeNotifications = activeNotifications.filter(n => n !== el);
    }, 300);
  }

  function clearNotifications() {
    notifTimers.forEach(t => clearTimeout(t));
    notifTimers = [];
    activeNotifications.forEach(el => {
      el.remove();
    });
    activeNotifications = [];
  }

  // ===========================
  // CHAOS EFFECTS
  // ===========================

  function startShake() {
    const gameArea = window.Game?.getGameArea();
    if (gameArea && !State.flags.reducedMotion) {
      gameArea.classList.add('shaking');
    }
  }

  function startColorPulse() {
    if (!State.flags.reducedMotion) {
      document.body.classList.add('color-pulse');
    }
  }

  let hapticLoop = null;
  function startHapticLoop() {
    hapticLoop = setInterval(() => {
      if (!window.Game?.isRunning()) { clearInterval(hapticLoop); return; }
      navigator.vibrate?.([10, 200, 10]);
    }, 3000);
  }

  function stopChaos() {
    const gameArea = window.Game?.getGameArea();
    if (gameArea) gameArea.classList.remove('shaking');
    document.body.classList.remove('color-pulse');
    if (hapticLoop) { clearInterval(hapticLoop); hapticLoop = null; }
  }

  window.Distractions = { clearNotifications, stopChaos };
})();
```

- [ ] **Step 2: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/distractions.js
```

- [ ] **Step 3: Test in browser**

Play through to the creep phase (10s in). Notifications should slide in from top. In chaos phase (25s in), screen should shake and background should pulse. Tapping a notification should dismiss it and break the streak.

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/distractions.js
git commit -m "feat: add distraction engine with chaos effects and notifications"
```

---

### Task 7: Measurement — Adapted for Game Signals

Simplified measurement focused on game signals: tab visibility, notification taps (already handled in game.js/distractions.js), and distraction-seeking detection in silence.

**Files:**
- Rewrite: `js/measurement.js`

- [ ] **Step 1: Rewrite measurement.js**

```javascript
// === measurement.js — Game signal collection ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let silenceClickHandler = null;

  // Tab visibility tracking
  function onVisibility() {
    if (document.hidden) {
      State.passive.tabSwitches++;
      window.Canvas?.pause();
    } else {
      window.Canvas?.resume();
    }
  }

  function onBlur() {
    State.passive.externalInterrupts++;
  }

  // In silence phase, detect clicks where notifications WERE
  // (distraction-seeking behavior)
  function trackSilenceClicks() {
    silenceClickHandler = (e) => {
      // Any click on the body that isn't a number bubble = seeking distraction
      const isNumberBubble = e.target.closest('.number-bubble');
      if (!isNumberBubble) {
        State.phases.silence.soughtDistractions = true;
      }
    };
    document.addEventListener('pointerdown', silenceClickHandler);
  }

  function stopSilenceTracking() {
    if (silenceClickHandler) {
      document.removeEventListener('pointerdown', silenceClickHandler);
      silenceClickHandler = null;
    }
  }

  // Start/stop
  function startTracking() {
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
  }

  function stopTracking() {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    stopSilenceTracking();
  }

  // Listen for silence phase to start distraction-seeking detection
  EventBus.on('phase:change', ({ phase }) => {
    if (phase === 'silence') {
      trackSilenceClicks();
    }
  });

  // Auto-start tracking when game begins
  EventBus.on('phase:start', ({ phase }) => {
    if (phase === 'game') startTracking();
  });
  EventBus.on('phase:end', ({ phase }) => {
    if (phase === 'game') stopTracking();
  });

  window.Measurement = { startTracking, stopTracking };
})();
```

- [ ] **Step 2: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/measurement.js
```

- [ ] **Step 3: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/measurement.js
git commit -m "refactor: rewrite measurement for game signals"
```

---

### Task 8: Scoring — Adapted for Game Inputs

Rewrite `calcPerformanceDelta` and `calcDistractionScore` to work with game data (tap intervals, streaks). Keep `classifyProfile`, `mapToEra`, `calculatePercentile`, `buildBreakdown` as-is.

**Files:**
- Modify: `js/scoring.js`

- [ ] **Step 1: Rewrite scoring.js**

Replace the entire contents of `js/scoring.js` with:

```javascript
'use strict';

(function() {
  const { State } = window.App;

  function calcPerformanceDelta(phases, game) {
    // Tap speed ratio: chaos avg interval / calm avg interval
    const calmInterval = phases.calm.avgTapInterval || 1;
    const chaosInterval = phases.chaos.avgTapInterval || calmInterval;
    const speedRatio = chaosInterval / calmInterval;
    const speedScore = Math.max(0, 100 - (Math.min(speedRatio, 4) - 1) * 33.3);

    // Error rate delta: chaos errors - calm errors
    const errorDelta = phases.chaos.errors - phases.calm.errors;
    const errorScore = Math.max(0, 100 - errorDelta * 15);

    // Recovery: time-to-first-tap in silence (lower = better)
    const refocusMs = phases.silence.timeToFirstTap || 0;
    const refocusScore = Math.max(0, 100 - (Math.min(refocusMs, 8000) / 8000) * 100);

    // Streak bonus: max streak as percentage of highest reached
    const streakRatio = game.highestReached > 0 ? game.maxStreak / game.highestReached : 0;
    const streakBonus = Math.min(streakRatio * 20, 15);

    return Math.max(0, Math.min(100, speedScore * 0.35 + errorScore * 0.2 + refocusScore * 0.3 + streakBonus));
  }

  function calcDistractionScore(game, phases) {
    const notifTaps = game.notificationTaps.length;
    const notifPenalty = Math.min(notifTaps * 12, 60);
    const decoyPenalty = Math.min(game.decoyTaps * 8, 30);
    const seekPenalty = phases.silence.soughtDistractions ? 15 : 0;
    return Math.max(0, 100 - notifPenalty - decoyPenalty - seekPenalty);
  }

  function calcPassiveScore(passive) {
    let score = 80;
    score -= Math.min(passive.tabSwitches * 10, 30);
    return Math.max(0, Math.min(100, score));
  }

  function calculateScore(phases, passive, game) {
    const perfScore = calcPerformanceDelta(phases, game);
    const distractScore = calcDistractionScore(game, phases);
    const passiveScore = calcPassiveScore(passive);
    const raw = perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15;
    const attentionSeconds = Math.round(15 + (raw / 100) * 60);
    const clamped = Math.max(15, Math.min(75, attentionSeconds));

    const allClicked = game.notificationTaps;
    const gradualDrift = phases.chaos.avgTapInterval > phases.calm.avgTapInterval * 2 && allClicked.length <= 1;
    const profile = classifyProfile(allClicked, gradualDrift, phases);
    const era = mapToEra(clamped);

    return {
      raw: Math.round(raw),
      attentionSeconds: clamped,
      era: era.label,
      eraYear: era.year,
      profileType: profile.primary,
      secondaryType: profile.secondary,
      percentile: 0,
      distractionBreakdown: buildBreakdown(allClicked)
    };
  }

  function classifyProfile(clickedNotifications, gradualDrift, phases) {
    const result = { primary: 'drifter', secondary: null };

    if (clickedNotifications.length === 0) {
      const calmInterval = phases.calm.avgTapInterval || 1;
      const chaosInterval = phases.chaos.avgTapInterval || 0;
      const perfDelta = calmInterval > 0 ? chaosInterval / calmInterval : 1;
      result.primary = perfDelta < 1.5 ? 'fortress' : 'drifter';
      return result;
    }

    if (gradualDrift && clickedNotifications.length <= 1) {
      result.primary = 'drifter';
      return result;
    }

    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = clickedNotifications.length;

    const avgDwell = clickedNotifications.reduce((s, n) => s + (n.timeSinceAppearance || 0), 0) / total;
    if (total >= 4 && avgDwell < 2000 && sorted.length >= 2) {
      const topRatio = sorted[0][1] / total;
      if (topRatio < 0.5) {
        result.primary = 'checker';
        result.secondary = categoryToType(sorted[0][0]);
        return result;
      }
    }

    const dominant = sorted[0];
    const dominanceRatio = dominant[1] / total;
    if (dominanceRatio >= 0.4) {
      result.primary = categoryToType(dominant[0]);
      if (sorted.length > 1) result.secondary = categoryToType(sorted[1][0]);
    } else {
      result.primary = 'checker';
    }

    return result;
  }

  function categoryToType(cat) {
    switch (cat) {
      case 'social': return 'magnet';
      case 'content': return 'rabbit';
      case 'work': case 'promo': return 'checker';
      default: return 'drifter';
    }
  }

  function mapToEra(seconds) {
    if (seconds >= 60) return { year: 2004, label: 'The Before Times' };
    if (seconds >= 50) return { year: 2008, label: 'The Facebook Era' };
    if (seconds >= 40) return { year: 2012, label: 'The Smartphone Shift' };
    if (seconds >= 30) return { year: 2020, label: 'The Scroll Age' };
    return { year: 2024, label: 'The Age of Agents' };
  }

  function calculatePercentile(attentionSeconds, cohortMedian) {
    const ratio = attentionSeconds / cohortMedian;
    return Math.min(99, Math.max(1, Math.round(ratio * 50)));
  }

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

  window.Scoring = { calculateScore, classifyProfile, mapToEra, calculatePercentile, buildBreakdown };
})();
```

- [ ] **Step 2: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/scoring.js
```

- [ ] **Step 3: Update tests**

Read `tests/scoring.test.js` and update test calls to pass the new 3rd argument (`game` object) to `calculateScore`. The function signature changed from `calculateScore(phases, passive)` to `calculateScore(phases, passive, game)`.

- [ ] **Step 4: Run tests**

```bash
cd ~/development/attention-diagnostic
node --experimental-vm-modules tests/scoring.test.js
```

- [ ] **Step 5: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/scoring.js tests/scoring.test.js
git commit -m "refactor: adapt scoring for game signals (tap intervals, streaks)"
```

---

### Task 9: Wire Reveal to Game Data

The reveal.js `runReveal` function calls `Scoring.calculateScore(State.phases, State.passive)`. It needs to pass `State.game` as the third argument.

**Files:**
- Modify: `js/reveal.js` (one line change in `runReveal`)

- [ ] **Step 1: Update the calculateScore call in reveal.js**

In `js/reveal.js`, find the `runReveal` function. Around line 27 (inside the function, early on), find:

```javascript
const scoreResult = window.Scoring.calculateScore(State.phases, State.passive);
```

Change to:

```javascript
const scoreResult = window.Scoring.calculateScore(State.phases, State.passive, State.game);
```

- [ ] **Step 2: Update the meta moment copy**

In the `showMeta` function, find the text about "How many tasks did you just do" and update it for the game context. Change:

```javascript
<p>How many tasks did you just do in that time?<br>How distracted did you feel?</p>
```

to:

```javascript
<p>How many numbers did you reach?<br>How distracted did you feel?</p>
```

- [ ] **Step 3: Verify syntax**

```bash
cd ~/development/attention-diagnostic && node --check js/reveal.js
```

- [ ] **Step 4: Test end-to-end**

Open `http://localhost:8847`. Play through the full 60-second game. After silence, the reveal should show:
- Particle convergence with attention seconds number
- Chronotype card with correct profile type
- Share card with stats
- Intension CTA

- [ ] **Step 5: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/reveal.js
git commit -m "feat: wire reveal to game scoring data"
```

---

## Execution Order

Tasks 1-2 are foundational (everything depends on them). Tasks 3-4 build the visible game. Tasks 5-8 add the secondary systems. Task 9 connects the game to the reveal.

```
Task 1 (cleanup) → Task 2 (main.js) → Task 3 (config + CSS) → Task 4 (intro)
→ Task 5 (game core) → Task 6 (distractions) → Task 7 (measurement)
→ Task 8 (scoring) → Task 9 (wire reveal)
```

All tasks are sequential — each builds on the previous. No parallelization possible for this plan because each task modifies shared files or depends on state from prior tasks.

## Post-Plan

After all 9 tasks, the game should be fully playable end-to-end: START → 60-second Number Chase with escalating distractions → silence → reveal with profile type and share card. Test by playing through at `http://localhost:8847`.
