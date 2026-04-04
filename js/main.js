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
  persona: null,
  age: null,
  device: null,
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
    streakBreaks: [],
    tapTimes: [],
    notificationTaps: [],
    decoyTaps: 0,
    ignoredNotifications: []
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
    this.persona = null;
    this.age = null;
    this.device = null;
    this.currentPhase = null;
    this.sessionSeed = Date.now();
    this.rng = createPRNG(this.sessionSeed);
    this.game = {
      currentNumber: 1, highestReached: 0, streak: 0, maxStreak: 0,
      streakBreaks: [], tapTimes: [], notificationTaps: [], decoyTaps: 0, ignoredNotifications: []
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
