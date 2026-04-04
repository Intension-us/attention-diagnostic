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
  persona: null,
  age: null,
  device: null,
  currentPhase: null,
  sessionSeed: Date.now(),
  rng: null,
  phases: {
    clean:    { time: 0, errors: 0, mouseComplexity: 0, tapPrecision: 0, clicks: [] },
    light:    { time: 0, errors: 0, notificationsClicked: [], hesitationMs: 0, clicks: [] },
    cascade:  { time: 0, errors: 0, notificationsClicked: [], abandonedTask: false, clicks: [] },
    recovery: { time: 0, errors: 0, refocusDelta: 0, soughtDistractions: false, clicks: [], timeToFirstAction: 0 }
  },
  passive: {
    tabSwitches: 0,
    keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 },
    mouseTrajectory: [],
    gazeData: null,
    externalInterrupts: 0
  },
  flags: {
    disengaged: false, spamClicker: false, leftMidTask: false,
    cameraEnabled: false, liteMode: false, reducedMotion: false
  },
  score: {
    raw: 0, attentionSeconds: 0, era: '', eraYear: 0,
    profileType: '', percentile: 0, distractionBreakdown: {}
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
      recovery: { time: 0, errors: 0, refocusDelta: 0, soughtDistractions: false, clicks: [], timeToFirstAction: 0 }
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
  console.log('[DIAG] startApp called');
  console.log('[DIAG] Registered phases:', Object.keys(PhaseRegistry._phases));
  State.reset();
  State.device = detectDevice();
  console.log('[DIAG] Device:', State.device);
  State.flags.liteMode = detectLiteMode();
  State.flags.reducedMotion = detectReducedMotion();
  for (const phase of PHASE_ORDER) {
    console.log(`[DIAG] Starting phase: ${phase}`);
    try {
      await PhaseRegistry.run(phase);
      console.log(`[DIAG] Phase ${phase} completed. Persona: ${State.persona}`);
    } catch (e) {
      console.error(`[DIAG] Phase ${phase} FAILED:`, e);
      break;
    }
  }
}

// Wait for all scripts to load before starting
window.addEventListener('load', startApp);

window.App = { EventBus, State, PhaseRegistry, createPRNG, detectDevice };
