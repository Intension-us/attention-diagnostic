# Attention Diagnostic v0.3 — Number Chase Game Redesign

**Date:** 2026-04-04
**Authors:** Ian Sanchez-O'Shea
**Status:** Draft
**Repo:** ~/development/attention-diagnostic
**Branch:** feat/v03-game-redesign
**Base:** feat/v03-experience-rebuild (panel review fixes — reveal, share card, scoring)

---

## Overview

Replace the desktop simulation experience with a 60-second gamified attention challenge. Users tap numbers in ascending order while distractions escalate from calm to theatrical chaos. The game measures the same underlying attention patterns (sustained focus, distraction susceptibility, recovery) through gameplay signals rather than fake work tasks.

**Core insight:** The experience should be theatrical, not realistic. Viral things are spectacle, not simulation.

### Design Principles

- **2-second comprehension** — anyone understands "tap 1, 2, 3..." instantly
- **60 seconds, not 2.5 minutes** — completable in one attention span
- **The escalation IS the content** — calm → chaos is filmable, shareable, entertaining to watch
- **Game juice everywhere** — haptics, sound, particles, streaks, combos
- **Universal audience** — works for your mom and a streamer, not just tech workers
- **Measurement through gameplay** — streak length, tap accuracy, distraction taps, recovery time

### What This Replaces

v0.2 used a simulated macOS/phone desktop where users did fake work tasks (find emails, move calendar events) while fake notifications appeared. It was boring, not interactive, not viral, and felt like actual work. The measurement model, scoring, profile types, and reveal flow from v0.2 carry forward. Only the experience layer changes.

---

## Game Mechanic: Number Chase

### Core Loop

Numbers (1, 2, 3, 4...) appear on screen in scattered positions. The player taps them in ascending order. The next target number is highlighted. Each correct tap advances the sequence. Wrong taps (decoys, distractions) are penalized.

### What Makes It Fun

- **Streak counter** — consecutive correct taps without error. Visible, satisfying, competitive. "I got a 23 streak!"
- **Haptic feedback** — vibration on every tap (Vibration API). Correct = short pulse. Wrong = double buzz. Streak milestone = long pulse.
- **Sound design** — satisfying pop on correct tap. Pitch rises with streak. Warning buzz on wrong tap. Ambient tension builds with phases.
- **Particle effects** — burst of teal particles on correct tap. Streak milestones get bigger bursts. Wrong tap gets red flash.
- **Combo multiplier** — visual flair at streak milestones (5, 10, 15, 20). "5x FOCUS" appears briefly.
- **Visible timer** — 60-second countdown bar at top. Creates natural urgency.

### Number Grid

- **Grid size:** 12 numbers visible at any time on a 4×3-ish scattered layout
- **Target number:** highlighted with accent color (teal) + subtle pulse animation
- **Other numbers:** dimmed, static
- **Decoy numbers:** appear in later phases — wrong numbers that look similar (e.g., reversed digits, numbers close to target)
- **Number repositioning:** numbers shuffle positions after each tap in calm phase. In chaos phase, numbers drift continuously.
- **New numbers:** as player taps correct numbers, new ones appear to maintain density

---

## Phase Structure

### Intro (3 seconds)

Dark screen. Text types out:

> "Tap the numbers in order."
> "Don't get distracted."
> [START button]

No persona selection. No chat UI. Just go.

Optional: after the game, before the reveal, ask "What do you do?" for peer comparison. Don't gate the experience on it.

### Phase 1: Calm (10 seconds)

- Clean dark background
- 12 numbers scattered on screen
- Target number highlighted in teal
- No distractions
- Streak counter visible (top-right)
- Timer bar starts counting down (top)
- **Measurement:** baseline tap speed, accuracy, mouse/touch precision

### Phase 2: Creep (15 seconds)

- Numbers start drifting slightly (subtle position animation)
- 2-3 decoy numbers appear (wrong numbers in similar style)
- First notification slides in from edge (e.g., iMessage bubble)
- Background color starts shifting very subtly
- Faint audio layer enters (ambient tension)
- **Measurement:** speed change vs baseline, decoy taps, notification engagement

### Phase 3: Chaos (25 seconds)

Full barrage — theatrical + real notifications combined:

**Game chaos (theatrical):**
- Screen shake (CSS transform jitter on game container)
- Color pulse (background shifts between warm/cool)
- Numbers move faster, positions less predictable
- More decoy numbers appear
- Haptic bursts (if device supports)
- Audio escalates (faster tempo, more layers)
- Particle density increases in background

**Real notifications (for profiling):**
- iMessage/text notification slides in from top
- "Incoming call" overlay (partial screen takeover, 3s)
- Social notification ("Alex liked your photo")
- Badge counter appears on screen edge
- Group chat burst (3 messages rapid fire)
- Calendar reminder popup

Each notification is tappable. Tapping a notification is logged with its category (social, work, content, promo) for distraction profile classification.

**Measurement:** performance degradation, which notification types get tapped, streak breaks, tap accuracy drop

### Phase 4: Silence (10 seconds)

- ALL distractions stop instantly
- Screen goes still and quiet
- Numbers stop drifting, return to static positions
- One target number remains highlighted
- Background returns to clean dark
- No sound
- **Measurement:** time to first tap (refocus speed), whether player taps where notifications were (distraction seeking), recovery tap accuracy vs baseline

### Reveal (~20 seconds)

Existing reveal flow from v0.2, triggered after silence:

1. **Particle convergence** — dots converge to form the attention seconds number
2. **Chronotype card** — profile type with identity, stats grid
3. **Meta moment** — "Isn't it weird how normal that felt?"
4. **Share card** — Canvas-to-PNG, Save + Challenge buttons
5. **Intension CTA** — waitlist conversion

---

## Scoring Model

Same 3-layer architecture, adapted for game signals:

### Layer 1 — Performance Delta (60% weight)

- **Tap speed ratio:** Phase 3 avg tap interval / Phase 1 avg tap interval
- **Error rate delta:** Phase 3 wrong taps - Phase 1 wrong taps
- **Recovery speed:** Phase 4 time-to-first-tap + Phase 4 accuracy vs Phase 1

### Layer 2 — Distraction Susceptibility (25% weight)

- **Notification taps:** number and type of notification distractions tapped
- **Decoy taps:** wrong number taps (decoys designed to look like targets)
- **Streak break pattern:** what caused each streak to break (notification? decoy? slow?)

### Layer 3 — Passive Signals (15% weight)

- **Tab switches** (visibilitychange API)
- **Touch/cursor hesitation** near notification areas
- **Streak consistency** — variance in inter-tap timing (steady = focused, erratic = distracted)

### Composite → Attention Seconds → Profile → Era

Same mapping as v0.2:
- Raw score (0-100) → attention seconds (15-75s range)
- Notification tap categories → profile classification (Magnet, Rabbit, Checker, Fortress, Drifter)
- Attention seconds → era mapping (2004-2024 timeline)

### Streak as Primary Signal

The streak counter is both gamification AND measurement:
- **Max streak** = peak sustained attention
- **Average streak** = typical focus window
- **Streak break causes** = what gets you (notifications, decoys, speed)
- **Post-silence streak** = recovery quality

---

## Distraction Engine (Simplified)

Config-driven from `data/game-config.json`. No persona routing — everyone gets the same escalation curve with notification types randomly sampled.

```json
{
  "phases": {
    "calm": { "duration": 10, "numberDrift": 0, "decoys": 0, "notifications": 0 },
    "creep": { "duration": 15, "numberDrift": 0.3, "decoys": 2, "notifications": 2 },
    "chaos": { "duration": 25, "numberDrift": 1.0, "decoys": 5, "notifications": 8, "screenShake": true, "colorPulse": true, "haptics": true },
    "silence": { "duration": 10, "numberDrift": 0, "decoys": 0, "notifications": 0 }
  },
  "notifications": [
    { "type": "text", "category": "social", "from": "Mom", "preview": "Are you free for dinner t...", "position": "top" },
    { "type": "social", "category": "social", "from": "Instagram", "preview": "Alex liked your photo", "position": "top" },
    { "type": "call", "category": "social", "from": "Mom", "overlay": true },
    { "type": "email", "category": "work", "from": "Sarah Chen", "preview": "Re: Project deadline moved", "position": "top" },
    { "type": "badge", "category": "work", "app": "Slack", "count": 5, "position": "edge" },
    { "type": "group", "category": "social", "from": "Group Chat", "count": 3, "position": "top" },
    { "type": "calendar", "category": "work", "preview": "Team standup in 5 min", "position": "top" },
    { "type": "promo", "category": "promo", "from": "DoorDash", "preview": "Your order is nearby!", "position": "top" }
  ]
}
```

Notifications are randomly sampled per session (seeded PRNG for repeatability). Timing is jittered within phase windows.

---

## Technical Architecture

### File Structure (after cleanup)

```
attention-diagnostic/
  index.html              — Entry point, game container, canvas layer
  css/
    base.css              — Reset, typography, dark theme (keep)
    game.css              — NEW: game UI, number grid, streak counter, timer bar
    reveal.css            — Results, profile cards, share UI (keep)
  js/
    main.js               — Event bus, state, phase registry, app init (simplify)
    canvas.js             — Particle engine (keep — used in reveal + game juice)
    game.js               — NEW: number chase core mechanic, number grid, tap handling
    distractions.js       — NEW: escalation scheduler, chaos effects, notification overlays
    measurement.js        — Adapted: game-signal collection (streaks, tap timing, notification taps)
    scoring.js            — Profile classification, era mapping (keep, adapt inputs)
    reveal.js             — Reveal sequence, share card, chronotype (keep)
  data/
    game-config.json      — NEW: phase timing, distraction config, notification templates
    chronotypes.json      — Profile type definitions (keep)
    cohorts.json          — Synthetic baselines (keep)
  assets/
    sounds/               — NEW: tap.mp3, wrong.mp3, streak.mp3, chaos-ambient.mp3
```

### Deleted Files (desktop simulation)

- `js/desktop.js`, `js/device-shell.js`, `js/task-runner.js`, `js/debrief.js`, `js/app-icons.js`
- `js/apps/*` (all 13 app modules)
- `css/desktop.css`, `css/devices.css`, `css/chat.css`, `css/apps.css`, `css/notifications.css`, `css/polish.css`
- `data/personas.json`, `data/distractions.json`

### State Shape

```javascript
State = {
  currentPhase: 'calm' | 'creep' | 'chaos' | 'silence',
  game: {
    currentNumber: 1,        // next number to tap
    highestReached: 0,       // max number tapped
    streak: 0,               // current consecutive correct
    maxStreak: 0,            // best streak this session
    streakBreaks: [],        // { at: number, cause: 'decoy'|'notification'|'timeout', phase: string }
    tapTimes: [],            // { number, timestamp, phase, correct: bool }
    notificationTaps: [],    // { type, category, timestamp, timeSinceAppearance }
    decoyTaps: 0,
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
  score: { ... }  // same as v0.2
}
```

### Rendering

- **Game area:** Full-screen dark background. Numbers are absolutely positioned divs with CSS transitions.
- **Streak counter:** Fixed top-right. Big number + "STREAK" label. Pulses on increment.
- **Timer bar:** Fixed top. Thin colored bar that depletes left-to-right over 60 seconds.
- **Notifications:** Slide in from top with CSS animation. Auto-dismiss after 4 seconds. Tappable.
- **Chaos effects:** CSS transforms on game container (shake), CSS filter on body (color pulse), Vibration API for haptics.
- **Canvas overlay:** Same as v0.2 — particles for ambient effect during game, convergence for reveal.

### Sound

- Keep it simple: 4 audio files, all short (<1s except ambient loop)
- Loaded lazily after first user interaction (autoplay policy)
- Muted by default on desktop, unmuted on mobile (where haptics pair with sound)
- `prefers-reduced-motion` also mutes sound and disables screen shake

### Haptics (Vibration API)

```javascript
// Correct tap — short pulse
navigator.vibrate?.(15);

// Wrong tap — double buzz
navigator.vibrate?.([30, 50, 30]);

// Streak milestone (5, 10, 15...) — satisfying long pulse
navigator.vibrate?.(50);

// Chaos phase ambient — periodic micro-pulses
navigator.vibrate?.([10, 100, 10, 100, 10]);
```

Works on Android Chrome. iOS Safari doesn't support Vibration API — graceful degradation (visual feedback only).

---

## Accessibility

- **`prefers-reduced-motion`:** Disables screen shake, color pulse, haptics, sound. Numbers don't drift. Distractions appear/disappear without animation. Game is still playable, just calmer.
- **Keyboard:** Numbers focusable via tab. Enter/Space to tap. Not the primary input but accessible.
- **Screen readers:** `aria-live="assertive"` on target number change. Notification overlays have `role="alert"`.
- **Contrast:** Teal (#00d4aa) on dark (#0a0a0f) = WCAG AA. Number borders visible at 4.5:1.

---

## What v0.3 Does NOT Include

- Persona-specific content (everyone gets the same game)
- Desktop simulation (deleted)
- Eye tracking (explicitly parked)
- Real peer comparison data (synthetic baselines)
- Backend / analytics / telemetry
- Retake / score history
- Difficulty modes

---

## Success Criteria

1. **Completion rate:** >75% (up from 60% target — shorter + more fun)
2. **Share rate:** >20% (up from 15% — better share card + competitive mechanic)
3. **Time-on-site:** ~2 minutes (game + reveal + share)
4. **Waitlist conversion:** >5%
5. **Virality coefficient:** >0.5 (up from 0.3 — more competitive, more shareable)
6. **Content creation:** people screen-record themselves playing it

---

## Migration from v0.2

1. Delete desktop simulation files (js/apps/*, desktop.js, device-shell.js, etc.)
2. Delete desktop CSS files
3. Delete persona/distraction data files
4. Create game.js, distractions.js, game.css, game-config.json
5. Adapt measurement.js for game signals
6. Adapt scoring.js inputs (tap data → same composite)
7. Simplify main.js phase order: ['game', 'reveal']
8. Simplify onboarding to single "Start" screen
9. Keep reveal.js, canvas.js, scoring.js, chronotypes.json, cohorts.json
10. Update index.html structure
