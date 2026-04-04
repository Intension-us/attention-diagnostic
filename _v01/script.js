// === ONE DOT — script.js ===
// Viral attention span quiz. No frameworks. No dependencies.

(() => {
'use strict';

// ===========================
// CONSTANTS
// ===========================
const TEAL = '#00d4aa';
const AMBER = '#ff9f43';
const WHITE = '#ffffff';
const DIM = '#333333';
const BG = '#000000';

const QUESTIONS = [
  {
    text: 'What do you do?',
    options: ['Founder', 'Designer', 'Engineer', 'Student', 'Creative', 'Knowledge Worker', 'Other'],
    key: 'role',
    horizontal: true
  },
  {
    text: 'How long could you read a book right now without checking your phone?',
    options: ['Less than 5 minutes', '5–15 minutes', '15–30 minutes', '30+ minutes'],
    key: 'bookFocus',
    scores: [20, 45, 70, 90]
  },
  {
    text: 'How many tabs do you have open right now?',
    options: ['Less than 5', '5–15', '15–30', 'I stopped counting'],
    key: 'tabs',
    scores: [80, 50, 30, 15]
  },
  {
    text: 'Last time you finished an article without skimming?',
    options: ['Today', 'This week', 'This month', "Can't remember"],
    key: 'article',
    scores: [90, 60, 35, 15]
  },
  {
    text: 'Age range? (optional — for the study)',
    options: ['18–24', '25–34', '35–44', '45+', 'Skip'],
    key: 'age'
  }
];

const COHORT_DATA = {
  Designer:          { median: 44, label: 'Designers' },
  Creative:          { median: 41, label: 'Creatives' },
  Engineer:          { median: 38, label: 'Engineers' },
  'Knowledge Worker':{ median: 35, label: 'Workers' },
  Founder:           { median: 31, label: 'Founders' },
  Student:           { median: 24, label: 'Students' },
  Other:             { median: 32, label: 'Others' }
};

const ERA_POINTS = [
  { year: 2004, score: '2:30', label: 'The Before Times', pct: 0.05 },
  { year: 2008, score: '1:15', label: 'The Facebook Era', pct: 0.275 },
  { year: 2012, score: '0:75', label: 'The Smartphone Shift', pct: 0.5 },
  { year: 2020, score: '0:47', label: 'The Scroll Age', pct: 0.725 },
  { year: 2024, score: '~0:35', label: 'The Age of Agents', pct: 0.95 }
];

// ===========================
// STATE
// ===========================
const state = {
  phase: 'landing',
  quizIndex: 0,
  answers: {},
  // Patience measurement
  patience: { taps: 0, scrolls: 0, mouseDistance: 0, leftPage: false, firstAction: null, tapTimestamps: [] },
  // Challenge measurement
  challenge: { hits: 0, misses: 0, falsePositives: 0, reactionTimes: [], changeIndex: -1, inWindow: false, windowStart: 0 },
  // Computed
  score: null,
  attentionSeconds: null,
  era: null,
  eraYear: null,
  tealRatio: 0.5
};

// ===========================
// CANVAS & DOT ENGINE
// ===========================
const canvas = document.getElementById('dotCanvas');
const ctx = canvas.getContext('2d');
let W, H, dpr;

function resizeCanvas() {
  dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Simplex-ish noise for drift
function noise2D(x, y) {
  const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

// Dot class
class Dot {
  constructor(opts = {}) {
    this.x = opts.x ?? W / 2;
    this.y = opts.y ?? H / 2;
    this.radius = opts.radius ?? 3;
    this.baseRadius = this.radius;
    this.color = opts.color ?? TEAL;
    this.opacity = opts.opacity ?? 1;
    this.baseOpacity = this.opacity;
    this.behavior = opts.behavior ?? 'idle';
    this.target = opts.target ?? null;    // { x, y } for convergence
    this.speed = opts.speed ?? 1;
    this.phase = Math.random() * Math.PI * 2; // phase offset for breathing
    this.noiseOffX = Math.random() * 1000;
    this.noiseOffY = Math.random() * 1000;
    this.alive = true;
    this.birth = performance.now();
    this.fadeIn = opts.fadeIn ?? 0;        // ms to fade in
    this.orbitRadius = opts.orbitRadius ?? 0;
    this.orbitAngle = Math.random() * Math.PI * 2;
    this.convergeStart = 0;
    this.convergeDuration = opts.convergeDuration ?? 2500;
    this.convergeDelay = opts.convergeDelay ?? 0;
    this.startX = this.x;
    this.startY = this.y;
    this.shape = opts.shape ?? 'circle'; // circle, diamond, square
  }
}

const dots = [];
const ripples = [];

// The main guide dot
let guideDot = null;

function addDot(opts) {
  const d = new Dot(opts);
  dots.push(d);
  return d;
}

function removeDot(d) { d.alive = false; }

function addRipple(x, y, color = TEAL, maxRadius = 60) {
  ripples.push({ x, y, color, radius: 0, maxRadius, opacity: 0.6, birth: performance.now() });
}

// Easing
function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

// Render loop
let lastTime = 0;
function renderLoop(now) {
  requestAnimationFrame(renderLoop);
  const dt = Math.min(now - (lastTime || now), 50); // cap at 50ms
  lastTime = now;

  ctx.clearRect(0, 0, W, H);

  // Update & draw dots
  for (let i = dots.length - 1; i >= 0; i--) {
    const d = dots[i];
    if (!d.alive) { dots.splice(i, 1); continue; }

    const age = now - d.birth;

    // Fade in
    let fadeAlpha = 1;
    if (d.fadeIn > 0 && age < d.fadeIn) fadeAlpha = age / d.fadeIn;

    // Behavior
    let drawRadius = d.radius;
    let drawOpacity = d.opacity * fadeAlpha;

    switch (d.behavior) {
      case 'breathing': {
        const breathCycle = Math.sin(now * 0.002 + d.phase);
        drawRadius = d.baseRadius * (1 + breathCycle * 0.05);
        drawOpacity = d.baseOpacity * (0.8 + breathCycle * 0.2) * fadeAlpha;
        break;
      }
      case 'pulsing': {
        const pulseCycle = Math.sin(now * 0.005 + d.phase);
        drawRadius = d.baseRadius * (1 + pulseCycle * 0.15);
        drawOpacity = d.baseOpacity * (0.7 + pulseCycle * 0.3) * fadeAlpha;
        break;
      }
      case 'drifting': {
        const t = now * 0.0003;
        d.x += noise2D(d.noiseOffX + t, d.noiseOffY) * 0.3 * d.speed;
        d.y += noise2D(d.noiseOffX, d.noiseOffY + t) * 0.3 * d.speed;
        // Wrap around
        if (d.x < -20) d.x = W + 20;
        if (d.x > W + 20) d.x = -20;
        if (d.y < -20) d.y = H + 20;
        if (d.y > H + 20) d.y = -20;
        const breathCycle2 = Math.sin(now * 0.0015 + d.phase);
        drawOpacity = d.baseOpacity * (0.6 + breathCycle2 * 0.2) * fadeAlpha;
        break;
      }
      case 'converging': {
        if (d.target) {
          const elapsed = now - d.convergeStart - d.convergeDelay;
          if (elapsed > 0) {
            const t = Math.min(elapsed / d.convergeDuration, 1);
            const e = easeOutCubic(t);
            d.x = d.startX + (d.target.x - d.startX) * e;
            d.y = d.startY + (d.target.y - d.startY) * e;
            if (t >= 1 && d.orbitRadius > 0) {
              d.behavior = 'orbiting';
            }
          }
        }
        break;
      }
      case 'orbiting': {
        if (d.target) {
          d.orbitAngle += 0.003 * d.speed;
          d.x = d.target.x + Math.cos(d.orbitAngle) * d.orbitRadius;
          d.y = d.target.y + Math.sin(d.orbitAngle) * d.orbitRadius;
          const breathCycle3 = Math.sin(now * 0.002 + d.phase);
          drawOpacity = d.baseOpacity * (0.85 + breathCycle3 * 0.15) * fadeAlpha;
        }
        break;
      }
      case 'scatter': {
        d.x += (Math.random() - 0.5) * 4 * d.speed;
        d.y += (Math.random() - 0.5) * 4 * d.speed;
        d.opacity *= 0.98;
        if (d.opacity < 0.01) d.alive = false;
        break;
      }
      default: break;
    }

    // Draw
    ctx.globalAlpha = Math.max(0, Math.min(1, drawOpacity));
    ctx.fillStyle = d.color;

    if (d.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(d.x, d.y, Math.max(0.5, drawRadius), 0, Math.PI * 2);
      ctx.fill();
    } else if (d.shape === 'diamond') {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(Math.PI / 4);
      const s = drawRadius * 1.4;
      ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.restore();
    } else if (d.shape === 'square') {
      const s = drawRadius * 1.6;
      ctx.fillRect(d.x - s / 2, d.y - s / 2, s, s);
    }
  }

  // Draw ripples
  for (let i = ripples.length - 1; i >= 0; i--) {
    const r = ripples[i];
    const age = now - r.birth;
    const t = age / 600; // 600ms duration
    if (t >= 1) { ripples.splice(i, 1); continue; }
    r.radius = r.maxRadius * easeOutCubic(t);
    const alpha = r.opacity * (1 - t);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2 * (1 - t);
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha = 1;
}
requestAnimationFrame(renderLoop);

// ===========================
// PHASE MANAGEMENT
// ===========================
function showPhase(id) {
  document.querySelectorAll('.phase').forEach(p => p.classList.remove('active'));
  const el = document.getElementById('phase-' + id);
  if (el) el.classList.add('active');
  state.phase = id;
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ===========================
// PHASE 1: LANDING
// ===========================
async function initLanding() {
  showPhase('landing');

  // Create the guide dot
  guideDot = addDot({
    x: W / 2,
    y: H / 2 - 20,
    radius: 12,
    color: TEAL,
    behavior: 'breathing',
    fadeIn: 1500
  });

  await sleep(1500);
  document.getElementById('landingTitle').classList.add('visible');
  document.getElementById('landingSubtitle').classList.add('visible');
  await sleep(500);
  document.getElementById('landingHint').classList.add('visible');
  document.getElementById('trustBadges').classList.add('visible');

  // Wait for tap on dot
  return new Promise(resolve => {
    function onTap(e) {
      const rect = canvas.getBoundingClientRect();
      const cx = (e.clientX || (e.touches && e.touches[0]?.clientX) || 0);
      const cy = (e.clientY || (e.touches && e.touches[0]?.clientY) || 0);
      const dx = cx - guideDot.x;
      const dy = cy - guideDot.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 60) {
        canvas.removeEventListener('click', onTap);
        canvas.removeEventListener('touchstart', onTap);
        addRipple(guideDot.x, guideDot.y, TEAL, 80);
        resolve();
      }
    }
    canvas.addEventListener('click', onTap);
    canvas.addEventListener('touchstart', onTap, { passive: true });
  });
}

// ===========================
// PHASE 2: QUIZ
// ===========================
async function runQuiz() {
  showPhase('quiz');
  guideDot.behavior = 'pulsing';

  for (let i = 0; i < QUESTIONS.length; i++) {
    state.quizIndex = i;
    const q = QUESTIONS[i];

    // Move guide dot near question
    const targetY = H * 0.32;
    animateDotTo(guideDot, W / 2 + 80, targetY, 600);

    await showQuestion(q, i);
  }
}

function animateDotTo(dot, tx, ty, duration) {
  const sx = dot.x, sy = dot.y;
  const start = performance.now();
  function step(now) {
    const t = Math.min((now - start) / duration, 1);
    const e = easeInOutQuad(t);
    dot.x = sx + (tx - sx) * e;
    dot.y = sy + (ty - sy) * e;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function showQuestion(q, index) {
  return new Promise(resolve => {
    const questionEl = document.getElementById('quizQuestion');
    const optionsEl = document.getElementById('quizOptions');
    const progressEl = document.getElementById('quizProgress');

    questionEl.style.opacity = '0';
    optionsEl.style.opacity = '0';

    setTimeout(() => {
      questionEl.textContent = q.text;
      questionEl.style.opacity = '1';
      questionEl.style.transition = 'opacity 0.4s ease';

      optionsEl.innerHTML = '';
      if (q.horizontal) optionsEl.classList.add('horizontal');
      else optionsEl.classList.remove('horizontal');

      q.options.forEach((opt, oi) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-option';
        btn.textContent = opt;
        btn.addEventListener('click', () => {
          state.answers[q.key] = { value: opt, index: oi, score: q.scores?.[oi] ?? null };
          addRipple(guideDot.x, guideDot.y, TEAL, 40);
          // Scatter dots from button
          const rect = btn.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const count = 2 + Math.floor(Math.random() * 3);
          for (let j = 0; j < count; j++) {
            addDot({
              x: cx, y: cy,
              radius: 1.5 + Math.random() * 1.5,
              color: DIM,
              opacity: 0.3 + Math.random() * 0.2,
              behavior: 'drifting',
              fadeIn: 300,
              speed: 0.5 + Math.random() * 0.5
            });
          }
          resolve();
        });
        optionsEl.appendChild(btn);
      });

      optionsEl.style.opacity = '1';
      optionsEl.style.transition = 'opacity 0.4s ease';

      progressEl.textContent = `${index + 1} / ${QUESTIONS.length}`;
    }, 200);
  });
}

// ===========================
// PHASE 3: THE WAIT (patience test)
// ===========================
async function runWait() {
  showPhase('wait');

  // Move guide dot above progress bar
  animateDotTo(guideDot, W / 2, H / 2 - 40, 600);
  guideDot.behavior = 'breathing';

  const progressBar = document.getElementById('progressBar');
  const duration = 12000;
  const startTime = performance.now();

  // Reset patience data
  state.patience = { taps: 0, scrolls: 0, mouseDistance: 0, leftPage: false, firstAction: null, tapTimestamps: [], lastMouse: null };

  // Track impatient actions
  function onTap() {
    state.patience.taps++;
    const elapsed = performance.now() - startTime;
    state.patience.tapTimestamps.push(elapsed);
    if (!state.patience.firstAction) state.patience.firstAction = elapsed;
  }
  function onScroll(e) {
    state.patience.scrolls++;
    if (!state.patience.firstAction) state.patience.firstAction = performance.now() - startTime;
    e.preventDefault();
  }
  function onMouseMove(e) {
    if (state.patience.lastMouse) {
      const dx = e.clientX - state.patience.lastMouse.x;
      const dy = e.clientY - state.patience.lastMouse.y;
      state.patience.mouseDistance += Math.sqrt(dx * dx + dy * dy);
    }
    state.patience.lastMouse = { x: e.clientX, y: e.clientY };
  }
  function onVisChange() {
    if (document.hidden) {
      state.patience.leftPage = true;
      if (!state.patience.firstAction) state.patience.firstAction = performance.now() - startTime;
    }
  }

  document.addEventListener('click', onTap);
  document.addEventListener('touchstart', onTap, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: false });
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('visibilitychange', onVisChange);

  // Animate progress bar with specified timing
  // 0-3s: smooth to ~25%, 3-4s: stutter/pause, 4-7s: steady to ~55%
  // 7-8s: slight regression, 8-11s: steady to ~88%, 11-12s: to 100%
  const keyframes = [
    { t: 0,    pct: 0 },
    { t: 3000, pct: 25 },
    { t: 3500, pct: 26 },    // stutter
    { t: 4000, pct: 27 },    // pause
    { t: 7000, pct: 55 },
    { t: 7500, pct: 52 },    // regression
    { t: 8000, pct: 55 },
    { t: 11000, pct: 88 },
    { t: 12000, pct: 100 }
  ];

  function getProgress(elapsed) {
    for (let i = 0; i < keyframes.length - 1; i++) {
      const a = keyframes[i], b = keyframes[i + 1];
      if (elapsed >= a.t && elapsed <= b.t) {
        const t = (elapsed - a.t) / (b.t - a.t);
        return a.pct + (b.pct - a.pct) * t;
      }
    }
    return 100;
  }

  await new Promise(resolve => {
    function tick() {
      const elapsed = performance.now() - startTime;
      if (elapsed >= duration) {
        progressBar.style.width = '100%';
        resolve();
        return;
      }
      progressBar.style.width = getProgress(elapsed) + '%';
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  // Cleanup listeners
  document.removeEventListener('click', onTap);
  document.removeEventListener('touchstart', onTap);
  window.removeEventListener('scroll', onScroll);
  document.removeEventListener('mousemove', onMouseMove);
  document.removeEventListener('visibilitychange', onVisChange);

  // Transition
  const waitText = document.getElementById('waitText');
  document.getElementById('progressBarContainer').style.opacity = '0';
  await sleep(400);

  addRipple(guideDot.x, guideDot.y, TEAL, 50);
  waitText.textContent = 'One last thing. 15 seconds.';
  await sleep(1500);
}

// ===========================
// PHASE 4: DOT CHALLENGE
// ===========================
async function runChallenge() {
  showPhase('challenge');

  // Move guide dot to center
  animateDotTo(guideDot, W / 2, H / 2, 400);
  guideDot.behavior = 'breathing';
  guideDot.radius = 16;
  guideDot.baseRadius = 16;

  const instructionEl = document.getElementById('challengeInstruction');
  const statusEl = document.getElementById('challengeStatus');

  // Fade instruction after 3s
  setTimeout(() => { instructionEl.style.opacity = '0'; }, 3000);

  // Define 5 changes with jitter
  const jitter = () => (Math.random() - 0.5) * 1000;
  const changes = [
    { time: 2000 + jitter(), type: 'colorFlash', color: AMBER, duration: 400 },
    { time: 5000 + jitter(), type: 'shapeMorph', shape: 'diamond', duration: 400 },
    { time: 8000 + jitter(), type: 'sizePulse', scale: 1.4, duration: 350 },
    { time: 11000 + jitter(), type: 'colorFlash', color: WHITE, duration: 350 },
    { time: 14000 + jitter(), type: 'shapeMorph', shape: 'square', duration: 400 }
  ];
  // Sort by time
  changes.sort((a, b) => a.time - b.time);

  const windowDuration = 1500;
  const challengeStart = performance.now();
  let currentChangeIndex = -1;
  let windowActive = false;
  let windowExpiry = 0;
  let changeTapped = false;

  state.challenge = { hits: 0, misses: 0, falsePositives: 0, reactionTimes: [], changeIndex: -1, inWindow: false, windowStart: 0 };

  function onChallengeTap(e) {
    if (windowActive && !changeTapped) {
      // Correct tap
      changeTapped = true;
      state.challenge.hits++;
      const rt = performance.now() - state.challenge.windowStart;
      state.challenge.reactionTimes.push(rt);
      addRipple(guideDot.x, guideDot.y, TEAL, 50);
    } else if (!windowActive) {
      // False positive
      state.challenge.falsePositives++;
      addRipple(guideDot.x, guideDot.y, AMBER, 30);
    }
  }

  canvas.addEventListener('click', onChallengeTap);
  canvas.addEventListener('touchstart', onChallengeTap, { passive: true });
  // Also capture taps on the overlay
  const phaseEl = document.getElementById('phase-challenge');
  phaseEl.addEventListener('click', onChallengeTap);

  await new Promise(resolve => {
    const originalColor = guideDot.color;
    const originalShape = guideDot.shape;
    const originalRadius = guideDot.baseRadius;

    function tick() {
      const elapsed = performance.now() - challengeStart;
      if (elapsed >= 15500) {
        resolve();
        return;
      }

      // Check for change triggers
      for (let i = 0; i < changes.length; i++) {
        const c = changes[i];
        if (i > currentChangeIndex && elapsed >= c.time) {
          currentChangeIndex = i;
          windowActive = true;
          windowExpiry = c.time + windowDuration;
          changeTapped = false;
          state.challenge.windowStart = performance.now();

          // Apply change
          if (c.type === 'colorFlash') {
            guideDot.color = c.color;
            setTimeout(() => { guideDot.color = originalColor; }, c.duration);
          } else if (c.type === 'shapeMorph') {
            guideDot.shape = c.shape;
            setTimeout(() => { guideDot.shape = originalShape; }, c.duration);
          } else if (c.type === 'sizePulse') {
            guideDot.radius = originalRadius * c.scale;
            guideDot.baseRadius = originalRadius * c.scale;
            setTimeout(() => {
              guideDot.radius = originalRadius;
              guideDot.baseRadius = originalRadius;
            }, c.duration);
          }
        }
      }

      // Check window expiry
      if (windowActive && elapsed >= windowExpiry) {
        if (!changeTapped) state.challenge.misses++;
        windowActive = false;
      }

      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  canvas.removeEventListener('click', onChallengeTap);
  canvas.removeEventListener('touchstart', onChallengeTap);
  phaseEl.removeEventListener('click', onChallengeTap);

  // End animation
  guideDot.behavior = 'breathing';
  guideDot.radius = 12;
  guideDot.baseRadius = 12;
  guideDot.shape = 'circle';
  guideDot.color = TEAL;

  statusEl.textContent = 'Done.';
  statusEl.style.opacity = '1';
  await sleep(1500);
}

// ===========================
// SCORE CALCULATION
// ===========================
function calculateScore() {
  // Layer 1: Challenge score (60%)
  // Patience (35% of layer 1)
  let patienceScore = 100;
  patienceScore -= state.patience.taps * 12;
  patienceScore -= state.patience.scrolls * 6;
  if (state.patience.leftPage) patienceScore = Math.max(patienceScore, 10);
  patienceScore = Math.max(0, Math.min(100, patienceScore));
  if (state.patience.leftPage) patienceScore = Math.min(patienceScore, 10);

  // Focus (65% of layer 1)
  const totalChanges = 5;
  let focusScore = (state.challenge.hits / totalChanges) * 80;
  if (state.challenge.falsePositives === 0) focusScore += 20;
  else focusScore -= state.challenge.falsePositives * 5;

  // Consistency bonus
  if (state.challenge.reactionTimes.length >= 2) {
    const mean = state.challenge.reactionTimes.reduce((a, b) => a + b, 0) / state.challenge.reactionTimes.length;
    const variance = state.challenge.reactionTimes.reduce((a, t) => a + Math.pow(t - mean, 2), 0) / state.challenge.reactionTimes.length;
    const stdDev = Math.sqrt(variance);
    if (stdDev < 150) focusScore += 10;

    // Decay penalty
    const first = state.challenge.reactionTimes[0];
    const last = state.challenge.reactionTimes[state.challenge.reactionTimes.length - 1];
    if (last > first * 2) focusScore -= 15;
  }
  focusScore = Math.max(0, Math.min(100, focusScore));

  const challengeScore = patienceScore * 0.35 + focusScore * 0.65;

  // Layer 2: Self-report (30%)
  const q2 = state.answers.bookFocus?.score ?? 50;
  const q3 = state.answers.tabs?.score ?? 50;
  const q4 = state.answers.article?.score ?? 50;
  const selfReportScore = (q2 + q3 + q4) / 3;

  // Layer 3: Passive signals (10%)
  let passiveScore = 75; // default neutral
  // (We only tracked during wait phase; additional tab switches could be tracked globally)
  passiveScore = Math.max(0, Math.min(100, passiveScore));

  // Composite
  const raw = challengeScore * 0.60 + selfReportScore * 0.30 + passiveScore * 0.10;

  // Map to seconds (15-75 range)
  let attentionSeconds = 15 + (raw / 100) * 60;
  // Add jitter (seeded-ish)
  const jitter = ((raw * 7.31) % 6) - 3;
  attentionSeconds = Math.round(attentionSeconds + jitter);
  attentionSeconds = Math.max(15, Math.min(75, attentionSeconds));

  // Era mapping
  let era, eraYear;
  if (attentionSeconds >= 60) { era = 'The Before Times'; eraYear = 2004; }
  else if (attentionSeconds >= 50) { era = 'The Facebook Era'; eraYear = 2008; }
  else if (attentionSeconds >= 40) { era = 'The Smartphone Shift'; eraYear = 2012; }
  else if (attentionSeconds >= 30) { era = 'The Scroll Age'; eraYear = 2020; }
  else { era = 'The Age of Agents'; eraYear = 2024; }

  const tealRatio = raw / 100;

  state.score = raw;
  state.attentionSeconds = attentionSeconds;
  state.era = era;
  state.eraYear = eraYear;
  state.tealRatio = tealRatio;

  return { raw, attentionSeconds, era, eraYear, tealRatio, patienceScore, focusScore, challengeScore, selfReportScore };
}

// ===========================
// PHASE 5a: PATIENCE REVEAL
// ===========================
async function showPatienceReveal() {
  showPhase('reveal-patience');

  const container = document.getElementById('revealProgressContainer');
  const textEl = document.getElementById('revealPatienceText');
  const subEl = document.getElementById('revealPatienceSubtext');

  // Add tap markers
  state.patience.tapTimestamps.forEach(ts => {
    const marker = document.createElement('div');
    marker.className = 'tap-marker';
    marker.style.left = (ts / 12000 * 100) + '%';
    container.appendChild(marker);
  });

  await sleep(600);

  const taps = state.patience.taps;
  if (taps <= 1 && !state.patience.leftPage) {
    textEl.innerHTML = 'While your results were "calculating"...';
    await sleep(1200);
    textEl.innerHTML = 'You waited 12 seconds without flinching.';
    subEl.textContent = "Most people can't.";
    // Shift bg dots more teal
    dots.forEach(d => { if (d !== guideDot && Math.random() < 0.3) d.color = TEAL; });
  } else if (taps <= 4) {
    textEl.innerHTML = `You tapped ${taps} time${taps > 1 ? 's' : ''} in 12 seconds.`;
    await sleep(1200);
    subEl.textContent = 'That loading screen was the test.';
    dots.forEach(d => { if (d !== guideDot && Math.random() < 0.2) d.color = AMBER; });
  } else {
    const action = state.patience.leftPage ? 'left the page entirely' : `tapped ${taps} times`;
    textEl.innerHTML = `12 seconds. You ${action}.`;
    await sleep(1200);
    subEl.textContent = "That restlessness? That's what we're measuring.";
    dots.forEach(d => { if (d !== guideDot && Math.random() < 0.4) d.color = AMBER; });
  }

  return new Promise(resolve => {
    document.getElementById('nextFocus').addEventListener('click', resolve, { once: true });
  });
}

// ===========================
// PHASE 5b: FOCUS REVEAL
// ===========================
async function showFocusReveal() {
  showPhase('reveal-focus');

  const row = document.getElementById('focusDotsRow');
  row.innerHTML = '';

  const totalChanges = 5;
  let hitIndex = 0;

  for (let i = 0; i < totalChanges; i++) {
    const item = document.createElement('div');
    item.className = 'focus-dot-item';

    const dot = document.createElement('div');
    dot.className = 'focus-dot';

    // Was this change a hit or miss?
    const wasHit = hitIndex < state.challenge.hits && i < (state.challenge.hits + state.challenge.misses);
    // Simplified: first N hits, then misses
    const isHit = i < state.challenge.hits;

    if (isHit) {
      dot.classList.add('hit');
      dot.textContent = '✓';
      const time = document.createElement('div');
      time.className = 'focus-dot-time';
      time.textContent = Math.round(state.challenge.reactionTimes[i] || 0) + 'ms';
      item.appendChild(dot);
      item.appendChild(time);
    } else {
      dot.classList.add('miss');
      dot.textContent = '✕';
      item.appendChild(dot);
    }

    row.appendChild(item);
  }

  const textEl = document.getElementById('revealFocusText');
  const subEl = document.getElementById('revealFocusSubtext');

  textEl.textContent = `${state.challenge.hits}/5 changes caught`;

  if (state.challenge.reactionTimes.length >= 2) {
    const avg = Math.round(state.challenge.reactionTimes.reduce((a, b) => a + b, 0) / state.challenge.reactionTimes.length);
    subEl.textContent = `Average reaction: ${avg}ms`;

    // Check for decay
    const first = state.challenge.reactionTimes[0];
    const last = state.challenge.reactionTimes[state.challenge.reactionTimes.length - 1];
    if (last > first * 1.3) {
      const decay = Math.round(((last - first) / first) * 100);
      subEl.textContent += `\nYour focus faded ${decay}% over just 15 seconds.`;
    } else {
      subEl.textContent += "\nYour focus held steady — that's rarer than you think.";
    }
  } else if (state.challenge.hits === 0) {
    subEl.textContent = 'The dot changed 5 times. The changes were subtle.';
  }

  // False positives note
  if (state.challenge.falsePositives > 0) {
    subEl.textContent += `\n${state.challenge.falsePositives} tap${state.challenge.falsePositives > 1 ? 's' : ''} with no change.`;
  }

  return new Promise(resolve => {
    document.getElementById('nextNumber').addEventListener('click', resolve, { once: true });
  });
}

// ===========================
// PHASE 5c: THE NUMBER (particle convergence)
// ===========================
async function showNumberReveal() {
  showPhase('reveal-number');

  // Hide guide dot temporarily
  if (guideDot) guideDot.opacity = 0;

  // Generate particles (80-130 dots) colored by score
  const particleCount = 80 + Math.floor(Math.random() * 50);
  const particles = [];

  for (let i = 0; i < particleCount; i++) {
    const isTeal = Math.random() < state.tealRatio;
    const d = addDot({
      x: Math.random() * W,
      y: Math.random() * H,
      radius: 2 + Math.random() * 2,
      color: isTeal ? TEAL : AMBER,
      opacity: 0.7 + Math.random() * 0.3,
      behavior: 'drifting',
      fadeIn: 500,
      speed: 0.5
    });
    particles.push(d);
  }

  // Let them drift for 2 seconds
  await sleep(2000);

  // Get target positions from number
  const numberStr = String(state.attentionSeconds);
  const targets = getNumberTargets(numberStr, particleCount);

  // Start convergence
  const now = performance.now();
  particles.forEach((d, i) => {
    if (i < targets.length) {
      d.target = targets[i];
      d.startX = d.x;
      d.startY = d.y;
      d.convergeStart = now;
      d.convergeDelay = Math.random() * 400; // stagger
      d.convergeDuration = 2500;
      d.behavior = 'converging';
      d.orbitRadius = 2 + Math.random() * 3;
    }
  });

  await sleep(3200);

  // Show label
  const numberContent = document.querySelector('.number-content');
  document.getElementById('numberLabel').textContent = 'seconds';
  document.getElementById('numberSublabel').textContent = 'your estimated attention window';
  numberContent.classList.add('visible');

  const nextBtn = document.getElementById('nextEra');
  nextBtn.style.position = 'fixed';
  nextBtn.style.bottom = '8%';
  nextBtn.style.left = '50%';
  nextBtn.style.transform = 'translateX(-50%)';

  return new Promise(resolve => {
    nextBtn.addEventListener('click', () => {
      // Clean up particles
      particles.forEach(p => { p.alive = false; });
      numberContent.classList.remove('visible');
      if (guideDot) guideDot.opacity = 1;
      resolve();
    }, { once: true });
  });
}

function getNumberTargets(numStr, count) {
  // Render number to offscreen canvas and sample filled pixels
  const offCanvas = document.createElement('canvas');
  const fontSize = Math.min(250, W * 0.5);
  offCanvas.width = W;
  offCanvas.height = H;
  const offCtx = offCanvas.getContext('2d');

  offCtx.fillStyle = '#fff';
  offCtx.font = `700 ${fontSize}px ${getComputedStyle(document.body).fontFamily}`;
  offCtx.textAlign = 'center';
  offCtx.textBaseline = 'middle';
  offCtx.fillText(numStr, W / 2, H * 0.4);

  // Sample pixels
  const imageData = offCtx.getImageData(0, 0, W, H);
  const filled = [];
  const step = Math.max(3, Math.floor(Math.sqrt((W * H) / (count * 10))));

  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      const idx = (y * W + x) * 4;
      if (imageData.data[idx + 3] > 128) {
        filled.push({ x, y });
      }
    }
  }

  // Shuffle and take what we need
  for (let i = filled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [filled[i], filled[j]] = [filled[j], filled[i]];
  }

  return filled.slice(0, count);
}

// ===========================
// PHASE 5d: ERA TIMELINE
// ===========================
async function showEraReveal() {
  showPhase('reveal-era');

  const container = document.getElementById('timelineContainer');
  container.innerHTML = '';

  // Draw line
  const line = document.createElement('div');
  line.className = 'timeline-line';
  container.appendChild(line);

  // Add era points
  ERA_POINTS.forEach(ep => {
    const point = document.createElement('div');
    point.className = 'timeline-point';
    point.style.left = (ep.pct * 100) + '%';

    const marker = document.createElement('div');
    marker.className = 'timeline-marker';
    // Color by era
    const eraScore = ep.year <= 2008 ? TEAL : ep.year >= 2020 ? AMBER : DIM;
    marker.style.background = eraScore;

    const year = document.createElement('div');
    year.className = 'timeline-year';
    year.textContent = ep.year;

    const score = document.createElement('div');
    score.className = 'timeline-score';
    score.textContent = ep.label;

    point.appendChild(score);
    point.appendChild(marker);
    point.appendChild(year);
    container.appendChild(point);
  });

  // User dot
  const userDot = document.createElement('div');
  userDot.className = 'timeline-user-dot';
  userDot.style.background = state.attentionSeconds >= 40 ? TEAL : AMBER;
  userDot.style.color = state.attentionSeconds >= 40 ? TEAL : AMBER;
  userDot.style.left = '0%';
  container.appendChild(userDot);

  await sleep(500);

  // Animate user dot to position
  const targetPct = getEraPct(state.eraYear);
  userDot.style.left = (targetPct * 100) + '%';

  await sleep(2200);

  // Ripple effect at landing
  const rect = container.getBoundingClientRect();
  const dotX = rect.left + rect.width * targetPct;
  const dotY = rect.top + rect.height / 2;
  addRipple(dotX, dotY, userDot.style.background === TEAL ? TEAL : AMBER, 40);

  // Show text
  const titleEl = document.getElementById('eraTitle');
  const subEl = document.getElementById('eraSubtext');
  titleEl.textContent = `Your attention span is from ${state.eraYear}`;

  if (state.attentionSeconds >= 50) {
    subEl.textContent = `Your attention lives in ${state.eraYear}. You're an anomaly.`;
  } else {
    subEl.textContent = `Your attention has drifted to ${state.eraYear}. You're not alone.`;
  }

  return new Promise(resolve => {
    document.getElementById('nextPeers').addEventListener('click', resolve, { once: true });
  });
}

function getEraPct(year) {
  for (const ep of ERA_POINTS) {
    if (ep.year === year) return ep.pct;
  }
  // Interpolate
  for (let i = 0; i < ERA_POINTS.length - 1; i++) {
    const a = ERA_POINTS[i], b = ERA_POINTS[i + 1];
    if (year >= a.year && year <= b.year) {
      const t = (year - a.year) / (b.year - a.year);
      return a.pct + (b.pct - a.pct) * t;
    }
  }
  return 0.5;
}

// ===========================
// PHASE 5e: PEERS
// ===========================
async function showPeersReveal() {
  showPhase('reveal-peers');

  const chart = document.getElementById('peersChart');
  chart.innerHTML = '';

  const userRole = state.answers.role?.value || 'Other';
  const sortedCohorts = Object.entries(COHORT_DATA).sort((a, b) => b[1].median - a[1].median);

  sortedCohorts.forEach(([role, data]) => {
    const row = document.createElement('div');
    row.className = 'peer-row' + (role === userRole ? ' highlight' : '');

    const label = document.createElement('div');
    label.className = 'peer-label';
    label.textContent = data.label;

    const bar = document.createElement('div');
    bar.className = 'peer-bar';

    const dotCount = Math.round(data.median / 2);
    for (let i = 0; i < dotCount; i++) {
      const dot = document.createElement('div');
      dot.className = 'peer-dot';
      dot.style.background = i / dotCount < 0.6 ? TEAL : AMBER;
      bar.appendChild(dot);
    }

    const score = document.createElement('div');
    score.className = 'peer-score';
    score.textContent = data.median + 's';

    // User marker on their cohort
    if (role === userRole) {
      const markerPct = Math.min(1, state.attentionSeconds / (data.median * 2));
      const marker = document.createElement('div');
      marker.className = 'peer-user-marker';
      marker.style.left = (markerPct * 100) + '%';
      marker.textContent = `↑ YOU (${state.attentionSeconds}s)`;
      bar.appendChild(marker);
    }

    row.appendChild(label);
    row.appendChild(bar);
    row.appendChild(score);
    chart.appendChild(row);
  });

  // Percentile text
  const userCohort = COHORT_DATA[userRole] || COHORT_DATA.Other;
  const percentile = Math.min(99, Math.max(1, Math.round((state.attentionSeconds / userCohort.median) * 50)));
  document.getElementById('peersText').textContent = `Better than ${percentile}% of ${userCohort.label}`;

  return new Promise(resolve => {
    document.getElementById('nextCapture').addEventListener('click', resolve, { once: true });
  });
}

// ===========================
// PHASE 6: CAPTURE
// ===========================
async function showCapture() {
  showPhase('capture');

  const shareText = `My attention span is from ${state.eraYear}. I scored ${state.attentionSeconds}s. What era is yours?`;
  document.getElementById('challengeShareText').textContent = `I scored ${state.attentionSeconds} seconds. Think you can beat me?`;

  // Share button
  document.getElementById('shareBtn').addEventListener('click', async () => {
    const shareData = {
      title: 'What Era Is Your Attention Span From?',
      text: shareText,
      url: window.location.href
    };
    if (navigator.share) {
      try { await navigator.share(shareData); } catch (e) { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(shareText + ' ' + window.location.href);
      showToast('Copied to clipboard!');
    }
  });

  // Email report
  document.getElementById('reportBtn').addEventListener('click', () => {
    const email = document.getElementById('emailInput').value;
    if (email && email.includes('@')) {
      localStorage.setItem('onedot_email', email);
      localStorage.setItem('onedot_score', JSON.stringify({
        seconds: state.attentionSeconds,
        era: state.era,
        eraYear: state.eraYear,
        role: state.answers.role?.value
      }));
      document.getElementById('emailForm').classList.add('hidden');
      document.getElementById('emailConfirm').classList.remove('hidden');
    }
  });

  return new Promise(resolve => {
    document.getElementById('nextConstellation').addEventListener('click', resolve, { once: true });
  });
}

function showToast(msg) {
  let toast = document.querySelector('.toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('visible');
  setTimeout(() => toast.classList.remove('visible'), 2000);
}

// ===========================
// PHASE 7: CONSTELLATION
// ===========================
async function showConstellation() {
  // Make body scrollable
  document.body.classList.add('scrollable');
  showPhase('constellation');

  const totalParticipants = 500 + Math.floor(Math.random() * 500);
  document.getElementById('constellationCount').textContent = `${totalParticipants.toLocaleString()} people have measured their attention span`;
  document.getElementById('userDotLabel').textContent = `You are dot #${totalParticipants}`;

  // Generate synthetic constellation data on canvas
  generateConstellation(totalParticipants);

  // Tab switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.constellation-view').forEach(v => v.classList.remove('active'));
      document.getElementById('view-' + btn.dataset.view).classList.add('active');
    });
  });
}

function generateConstellation(count) {
  // Clear existing background dots
  for (let i = dots.length - 1; i >= 0; i--) {
    if (dots[i] !== guideDot) dots[i].alive = false;
  }

  // Generate dots clustered by cohort
  const cohortList = Object.entries(COHORT_DATA);
  const clusterCenters = {};
  const cols = Math.ceil(Math.sqrt(cohortList.length));

  cohortList.forEach(([role, data], i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    clusterCenters[role] = {
      x: W * 0.2 + (col / (cols - 1 || 1)) * W * 0.6,
      y: H * 0.25 + (row / (Math.ceil(cohortList.length / cols) - 1 || 1)) * H * 0.4
    };
  });

  const cohortKeys = Object.keys(COHORT_DATA);
  for (let i = 0; i < count; i++) {
    const cohort = cohortKeys[Math.floor(Math.random() * cohortKeys.length)];
    const center = clusterCenters[cohort];
    const median = COHORT_DATA[cohort].median;
    const score = median + (Math.random() - 0.5) * 30;
    const teal = score / 75;

    addDot({
      x: center.x + (Math.random() - 0.5) * 120,
      y: center.y + (Math.random() - 0.5) * 80,
      radius: 2,
      color: Math.random() < teal ? TEAL : AMBER,
      opacity: 0.3 + Math.random() * 0.4,
      behavior: 'drifting',
      speed: 0.2 + Math.random() * 0.3,
      fadeIn: 500 + Math.random() * 1500
    });
  }

  // Add user dot (distinctive)
  const userRole = state.answers.role?.value || 'Other';
  const center = clusterCenters[userRole] || { x: W / 2, y: H / 2 };
  const userConstellationDot = addDot({
    x: W / 2,
    y: -20,
    radius: 5,
    color: state.attentionSeconds >= 40 ? TEAL : AMBER,
    opacity: 1,
    behavior: 'drifting',
    speed: 0.1,
    fadeIn: 0
  });

  // Animate user dot to position
  setTimeout(() => {
    animateDotTo(userConstellationDot, center.x + (Math.random() - 0.5) * 40, center.y + (Math.random() - 0.5) * 30, 3000);
  }, 500);

  // Occasional new dots appearing
  let added = 0;
  const interval = setInterval(() => {
    if (added > 20 || state.phase !== 'constellation') {
      clearInterval(interval);
      return;
    }
    const cohort = cohortKeys[Math.floor(Math.random() * cohortKeys.length)];
    const c = clusterCenters[cohort];
    addDot({
      x: c.x + (Math.random() - 0.5) * 120,
      y: c.y + (Math.random() - 0.5) * 80,
      radius: 2,
      color: Math.random() < 0.5 ? TEAL : AMBER,
      opacity: 0.3 + Math.random() * 0.3,
      behavior: 'drifting',
      speed: 0.2,
      fadeIn: 1000
    });
    added++;
  }, 3000);
}

// ===========================
// MAIN FLOW
// ===========================
async function main() {
  // Add a few ambient background dots
  for (let i = 0; i < 5; i++) {
    addDot({
      x: Math.random() * W,
      y: Math.random() * H,
      radius: 1,
      color: DIM,
      opacity: 0.15,
      behavior: 'drifting',
      speed: 0.3
    });
  }

  await initLanding();
  await runQuiz();
  await runWait();
  await runChallenge();

  const scores = calculateScore();

  await showPatienceReveal();
  await showFocusReveal();
  await showNumberReveal();
  await showEraReveal();
  await showPeersReveal();
  await showCapture();
  await showConstellation();
}

main();

})();
