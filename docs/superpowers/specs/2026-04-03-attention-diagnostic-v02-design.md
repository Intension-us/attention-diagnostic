# Attention Diagnostic v0.2 — Experience Design & Technical Architecture

**Date:** 2026-04-03
**Authors:** Ian Sanchez-O'Shea, Conor (CEO)
**Status:** Draft — pending review
**Collaborative tool:** Primitive (app.getprimitive.ai)
**Repo:** ~/development/attention-diagnostic

---

## Overview

A viral, privacy-first web experience that measures attention through a persona-specific digital obstacle course. Users complete realistic micro-tasks on a simulated device (phone or Mac) while distractions escalate across four phases. The experience IS the measurement — users don't know they're being tested until the reveal reframes everything.

**Hybrid approach:** Obstacle Course structure (competitive, measurable) × Simulated Morning personalization (persona-specific, emotionally resonant) × Distraction Reveal framing (provocative, educational).

### Core Constraints

- **Total runtime: ~2.5 minutes** — deliberately the length attention spans used to be (2004 baseline)
- **Fully client-side** — no backend, no API calls, no data leaves the browser
- **Zero dependencies** — vanilla JS, no framework, no build step
- **Privacy-first** — camera optional, no PII stored, nothing sent to servers
- **Two device paths** — phone (mobile visitors) and Mac (desktop visitors), auto-detected

### What This Replaces

v0.1 ("One Dot") was a 7-phase Stroop-test-based quiz with particle effects. v0.2 replaces the test-feeling with a realistic distraction simulation. The particle system, easing functions, number convergence algorithm, era mapping, and teal/amber color system carry forward. Everything else is new.

---

## Experience Flow

### Phase 0: Onboarding (15-20s)

**Conversational chat UI.** Typing animation, chat bubbles, natural language prompts — but answers are structured selections underneath. No AI backend required.

**Questions:**
1. "Hey — what do you do?" → [Student / Knowledge Worker / Creative / Other]
   - Sets persona bucket → determines task content and distraction templates
2. Optional: age range for normative peer comparison

**Device path:** Auto-detected via `navigator.userAgent` + `window.innerWidth` + `navigator.maxTouchPoints`. No question asked.
- Mobile (≤768px + touch): phone shell (iOS-style bezel, banner notifications from top)
- Desktop (>768px): Mac shell (window chrome, menubar, notification center top-right)
- Tablet: treated as mobile

**Passive signals captured:** Keystroke dynamics during any free-text input (typing speed, backspace frequency, hesitation patterns).

**Output:** persona bucket, device path, distraction template selection.

**Framing (shown to user):**
- "This will take about 2.5 minutes."
- "It will be mentally taxing."
- "We're simulating a work day's worth of distractions in 2 minutes."

---

### Phase 1: Clean Task — Baseline (20-30s)

User sees their device mock (phone or Mac). Given a simple, realistic task with **zero distractions**. This establishes baseline performance.

**Persona-specific tasks:**
- **Knowledge Worker:** "Find the email from Sarah about the project deadline and tap it"
- **Student:** "Find your assignment due date in the student portal"
- **Creative:** "Find the reference image your client sent"
- **Other:** "Find the confirmation email for your upcoming appointment" (universal, no role assumption)

**Measured:**
- Task completion time
- Click/tap accuracy
- Mouse trajectory complexity (desktop) / tap precision (mobile)
- Error rate

---

### Phase 2: Light Noise — The Creep (25s)

Same difficulty task, but 2-3 persona-specific notifications start arriving organically. Spaced out, not overwhelming.

**Example distractions:**
- A text from a friend
- A badge count ticking up
- A typing indicator appears in a messaging app
- A news push notification

**Measured:**
- Did you click any notification? Which type?
- How much slower vs baseline?
- Mouse hesitation near notification area (desktop)
- Time hovering on distractions vs task area

---

### Phase 3: The Cascade — Full Barrage (30s)

Harder task + full distraction barrage. This is where most people crack.

**Distraction types (persona-curated from template library):**
- Incoming call overlay (takes over screen)
- 5+ notifications stacking rapidly
- "Someone viewed your profile" social proof nudge
- DoorDash / Uber Eats delivery alert
- Group chat blowing up (multiple messages in quick succession)
- Audio ping (if device is unmuted)
- Calendar reminder popup
- Typing indicators in multiple apps

**Measured:**
- Performance degradation (primary signal) — completion time inflation, error rate spike
- Which notifications engaged with (distraction susceptibility by type)
- Task abandonment (did you stop the task entirely?)
- Click sequence (did you spiral into notifications?)

---

### Phase 4: Recovery — The Silence (15-20s)

All distractions stop. Clean task again. Screen goes quiet.

**Purpose:** Measure refocus time — how long until you return to baseline performance. This is one of the strongest attention signals (Task 4 vs Task 1 delta = cognitive residue from distractions).

**Also measured:**
- Do you seek out distractions when they stop? (clicking where notifications were)
- Do you check where the notifications went?
- Time-to-first-action after silence begins
- Performance delta from Phase 1 baseline

---

### Phase 5: The Reveal (15-20s)

Clean screen. Plain English. No jargon. No abstract scores.

**Sub-sections:**

**5a: The Number**
- "Your estimated attention window is **24 seconds**"
- Particle convergence effect (carried from v0.1) — dots form the number
- "That means you can focus on one thing for 24 seconds before your brain naturally wants to switch"

**5b: The Meta Moment**
- "This entire experience was 2.5 minutes"
- "In 2004, most people could focus on one task for that long"
- "How many tasks did you just do in that time? How distracted did you feel?"
- "Isn't it weird how normal it felt?"

**5c: Distraction Profile**
- Classification into one of 5 types based on which distractions got the user:
  - **The Social Puller** — messages/DMs get you
  - **The Curiosity Rabbit** — you click every link
  - **The Notification Checker** — badges own you
  - **The Focus Fortress** — nothing gets through
  - **The Slow Drifter** — you lose focus gradually, not from notifications

**5d: Peer Comparison**
- Percentile rank (synthetic baseline data for v0.2, real aggregated data in future)
- By profession: "72nd percentile among engineers"
- By age: "55th percentile among 25-34"
- Distraction breakdown: "Messages: 4x impact, Visual notifications: 2x, Audio: 1.5x"

**5e: Era Timeline**
- Where your attention lands on the 2004–2024 timeline (carried from v0.1)

**Eye tracking reveal (if camera was enabled):**
- Gaze heatmap overlay showing where eyes went during the experience
- "Your eyes moved to notifications 12 times without clicking them"
- This is the viral screenshot moment

---

### Phase 6: Capture — Share + Convert (open-ended)

**Share mechanics (viral loop):**
- "Challenge someone" — Web Share API with clipboard fallback
- Share text: "I scored Xs on the Intension Attention Diagnostic. Messages got me 4x more than anything else. I'm a 'Social Puller.' What's your distraction type?"
- Network effect hook: "The more people take this, the better your score gets. Send it to 3 friends."

**Conversion (Intension funnel):**
- "This was 2.5 minutes. The Mac app tracks 170+ signals, 24/7."
- Early access CTA → Intension waitlist
- Framed as reward: "Everyone who completes this gets early access"

**Data handling:**
- Score + profile type stored in localStorage only
- Share card encodes: score (seconds) + profile type + era year — no PII, no timestamps
- Email capture optional, localStorage only (no backend in v0.2)

---

## Technical Architecture

### Rendering Model: HTML/CSS Shells + Canvas Overlay

**DOM Layer (bottom):** Real HTML/CSS elements — clickable, scrollable, accessible.
- Device shell (phone bezel / Mac window chrome)
- Simulated app UIs (inbox, messages, feeds)
- Notification banners + badges
- Chat bubbles (onboarding)
- Task prompts + interactive elements
- Reveal cards + share buttons

**Canvas Layer (top):** Fullscreen canvas with `pointer-events: none` (passes clicks through to DOM).
- Ambient particle drift (atmosphere)
- Transition effects between phases
- Number convergence reveal
- Mouse trajectory visualization (reveal phase)
- Gaze heatmap overlay (if eye tracking)

**Performance guards:**
- Pause canvas render loop on `visibilitychange` (tab backgrounded)
- Cap particles at device-appropriate limits
- Lite mode for low-end devices: reduced particles, fewer concurrent distractions, simpler CSS animations
- Device class detection via `navigator.hardwareConcurrency` + `navigator.deviceMemory`

### File Structure

```
attention-diagnostic/
  index.html              — Entry point, phase container, canvas layer
  css/
    base.css              — Reset, typography, dark theme, transitions
    devices.css           — Phone frame, Mac window chrome, notification styles
    chat.css              — Onboarding chat UI (bubbles, typing indicator)
    reveal.css            — Results, profile cards, share UI
  js/
    main.js               — Phase registry + event bus (NOT a god orchestrator)
    onboarding.js          — Chat UI, persona routing, device detection
    device-shell.js        — Phone/Mac mock renderer
    distraction-engine.js  — Pure declarative scheduler, config-driven per phase/persona
    tasks.js               — Task renderer (reads from data, not hardcoded)
    measurement.js         — Passive signal collection (mouse, keys, clicks, timing)
    scoring.js             — Composite score calculation, profile classification
    reveal.js              — Results rendering, share cards
    canvas.js              — Particle system, ambient effects, number convergence
  data/
    personas.json          — Persona definitions + task/distraction mappings (single source of truth)
    distractions.json      — Templated notification library (per device, per type)
    cohorts.json           — Synthetic baseline data for peer comparison
  assets/
    og-image.png, favicon.ico, app-icons/
```

### State Machine

Each phase is an async function that returns collected measurement data. Phases are registered with an event bus, not hardcoded in a chain.

```
State = {
  persona: string,
  device: 'phone' | 'mac',
  phases: {
    clean:    { time, errors, mouseComplexity, tapPrecision },
    light:    { time, errors, notificationsClicked: [], hesitationMs },
    cascade:  { time, errors, notificationsClicked: [], abandonedTask: bool },
    recovery: { time, errors, refocusDelta, soughtDistractions: bool }
  },
  passive: {
    tabSwitches, keystrokeDynamics, mouseTrajectory, gazeData?
  },
  score: { raw, attentionSeconds, era, eraYear, profileType, percentile }
}
```

### Distraction Engine

Pure declarative scheduler. Configuration lives in `data/distractions.json`, not in code.

```json
{
  "knowledge_worker": {
    "phone": {
      "light": [
        { "type": "text", "from": "Alex", "preview": "hey are you free?", "delay": "5-8s", "device_position": "top" },
        { "type": "badge", "app": "slack", "count": 3, "delay": "12-15s" }
      ],
      "cascade": [
        { "type": "call", "from": "Mom", "delay": "2-4s", "overlay": true },
        { "type": "notification_stack", "count": 5, "interval": "1-2s", "delay": "6s" },
        ...
      ]
    },
    "mac": { ... }
  }
}
```

- Delays are ranges (jittered) to feel organic
- Each notification is a DOM element injected into the device shell with CSS animation
- Click events logged with: timestamp, notification type, time-since-appearance, was-task-abandoned

### Scoring Architecture

**Layer 1 — Performance Delta (primary, ~60% weight):**
- Task completion time: Phase 3 vs Phase 1 ratio
- Error rate: Phase 3 vs Phase 1 delta
- Refocus time: Phase 4 time-to-baseline

**Layer 2 — Distraction Susceptibility (~25% weight):**
- Number and type of notifications clicked
- Time spent on distractions vs task
- Task abandonment events

**Layer 3 — Passive Signals (~15% weight):**
- Mouse trajectory complexity / cursor drift toward notifications
- Tab visibility changes
- Keystroke dynamics degradation
- Eye tracking data (if available, weighted higher)

**Composite → attention seconds (15-75s range) → era mapping → profile classification.**

Profile classification uses which distraction *types* got the highest engagement:
- Messages/DMs dominant → Social Puller
- Links/content dominant → Curiosity Rabbit
- Badges/counts dominant → Notification Checker
- Nothing dominant, low engagement → Focus Fortress
- Gradual drift, no single trigger → Slow Drifter

### Eye Tracking (Optional Enhancement)

- **Library:** WebGazer.js
- **Calibration:** Invisible — every click during the experience = calibration point. By Phase 2 (~45s in), 10-15 points accumulated = usable gaze tracking.
- **Camera permission:** Framed as "Enable camera for deeper attention insights. Processing happens on your device. Never stored, never sent."
- **Lazy loading:** ~3MB MediaPipe model loaded after initial page render, doesn't block experience start.
- **Fallback:** Without camera, mouse position serves as gaze proxy (88% correlation on desktop in task-focused scenarios). The "no camera" experience is **first-class, not degraded** — reveal simply omits the gaze heatmap section and uses mouse trajectory instead.
- **Quality messaging:** If calibration quality is poor (insufficient click data, face not detected), explicitly tell the user: "Gaze tracking wasn't accurate enough this time — showing mouse trajectory instead." No silent degradation.

### Measurement Integrity

**Confound handling:**
- Tab visibility changes (`visibilitychange`) are tracked separately from distraction clicks — spec distinguishes "left the experience entirely" from "clicked a simulated notification"
- OS-level interrupts (real notifications, focus changes) flagged via blur/focus events on window — marked in data as external, not counted as distraction engagement
- If user leaves and returns mid-task, timer pauses and resumes — task time reflects only active time

**Disengagement detection:**
- No interactions for >10s during active phase → flag as disengaged
- Spam clicking (>3 clicks/s) → flag, exclude from precision metrics
- Leaving mid-task and returning → flag, present reveal with caveat: "We noticed you stepped away — your results may not reflect a complete picture"
- These flags are surfaced in the reveal, not silently hidden

**Repeatability:**
- Seedable PRNG for notification timing jitter (seed from session timestamp)
- Phase durations are fixed (not adaptive in v0.2)
- Same persona + same device = same distraction sequence (modulo jitter)

### Accessibility

- **Reduced motion:** `prefers-reduced-motion` media query disables canvas particles, uses opacity transitions instead of animation
- **Keyboard navigation:** All interactive elements (task items, notification dismissals, quiz answers) are focusable and operable via keyboard
- **Screen readers:** Notifications use `role="alert"` with `aria-live="polite"`. Task instructions are semantic HTML, not canvas text.
- **Contrast:** All text meets WCAG AA (4.5:1) against dark background. Teal (#00d4aa) and amber (#ff9f43) both pass on #000.

### Ethics & Disclaimers

- **Not a medical diagnostic.** The experience measures behavioral responses to simulated digital distractions. It is not a clinical assessment of attention disorders (ADHD, etc.) and should not be interpreted as one.
- Disclaimer shown in footer and in the reveal: "This is an awareness tool, not a clinical test. If you have concerns about attention or focus, please consult a healthcare professional."
- No clinical language in scoring or profiles (no "disorder," "deficit," "diagnosis").

---

## What v0.2 Does NOT Include

- Real backend / data aggregation (all synthetic baselines)
- AI-powered onboarding (structured chat that feels conversational)
- Real peer comparison data (synthetic cohorts only)
- Analytics or telemetry
- Backend email processing (localStorage only)
- Multiple runs with score tracking over time
- "Try it on your other device" re-engagement flow

---

## Deployment

- Static host (Vercel, Netlify, or similar)
- Open `index.html` directly for local dev, or `python3 -m http.server 8847`
- OG image + favicon required before launch
- Share URL encodes: score + profile type + era (query params, no PII)

---

## Success Criteria

1. **Completion rate:** >60% of users who start reach the reveal
2. **Share rate:** >15% of users who see the reveal use the share/challenge mechanic
3. **Time-on-site:** Average ~3 minutes (2.5 min experience + capture browsing)
4. **Conversion:** >5% click-through to Intension waitlist CTA
5. **Virality coefficient:** >0.3 (each user brings 0.3 new users via shares)

---

## Relationship to Primitive

This spec is the foundation document. On Primitive:
- Conor layers in refined metrics, scoring weights, and measurement validation
- Both iterate on the PRD collaboratively — Primitive stays in sync with the git repo
- Agent-driven builds from Primitive use this spec as context
- Changes in Primitive flow back to the codebase; changes in code are reflected in Primitive

---

## Sources

- Conor's "Attention Diagnostic — Experience Options" spec (3 approaches + eye tracking + social comparison)
- "Ian | Conor Attention Diagnostic Part II" meeting transcript (2026-04-03)
- Gloria Mark attention span research
- v0.1 "One Dot" codebase (particle system, scoring, era mapping)
- Eyes on AI (eyesonai.org) reference implementation
