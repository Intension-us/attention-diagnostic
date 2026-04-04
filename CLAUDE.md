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
