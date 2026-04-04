# One Dot — Viral Attention Span Quiz

Codename: ONE DOT
Title: "What Era Is Your Attention Span From?"

## What This Is

A viral, open-source, privacy-first web experience that measures attention through embedded challenges disguised as the experience itself. The entire visual language is dots. One dot guides you, many dots form your score, thousands form a global constellation.

Reference: Eyes on AI (eyesonai.org) — 4 files, static site, quiz → reveal → report, fully client-side, open source.

## Architecture

```
index.html   — Single-page app, canvas + HTML overlay
script.js    — Everything: dot engine, quiz, challenges, measurement,
               particles, score calc, share cards, constellation
style.css    — Dark theme, responsive, minimal (most visuals are canvas)
assets/      — OG image, favicon (to be added)
```

No frameworks. No build step. No dependencies. Vanilla JS. Mobile-first. Deployable to any static host.

## The 7 Phases

1. **Landing** — Single breathing teal dot. Tap to begin.
2. **Quiz** — 5 questions (role, book focus, tabs, articles, age). Dot guides you.
3. **The Wait** — Fake 12s loading bar. Silently measures taps, scrolls, mouse movement, tab-away.
4. **Dot Challenge** — 15s sustained attention test. 5 changes (color flash, shape morph, size pulse). 1500ms detection windows.
5. **The Reveal** — 5 sub-phases:
   - 5a: Patience reveal (annotated progress bar)
   - 5b: Focus reveal (hit/miss dots with reaction times)
   - 5c: THE NUMBER (particle convergence — offscreen canvas text sampling → dot formation)
   - 5d: Era timeline (2004–2024)
   - 5e: Peer comparison (cohort dot-bar chart)
6. **Capture** — Share challenge (Web Share API), email capture (localStorage), Intension CTA
7. **Constellation** — 500-1000 synthetic dots clustered by cohort, user's dot animates in

## Score Calculation

- Layer 1 (60%): Challenge = patience_score (35%) + focus_score (65%)
- Layer 2 (30%): Self-report from Q2-Q4
- Layer 3 (10%): Passive signals (tab switches, blurs)
- Composite → 15-75 second range with ±3s jitter
- Era mapping: 60+→2004, 50-59→2008, 40-49→2012, 30-39→2020, <30→2024

## Design System

| Token | Value | Usage |
|-------|-------|-------|
| TEAL | #00d4aa | Focused, present, caught it |
| AMBER | #ff9f43 | Distracted, missed, drifted |
| WHITE | #ffffff | Neutral, transitional |
| DIM | #333 | Background dots, atmosphere |
| BG | #000 → #0a0a0f | Background |
| TEXT | #f0f0f0 | Primary text |
| TEXT MUTED | #666680 | Secondary text |
| FONT | Inter 300–700 | Typography |

## Dot Behaviors

- **Breathing**: scale 1.0↔1.05, opacity 0.8↔1.0 (idle, alive)
- **Pulsing**: calling attention, something about to happen
- **Drifting**: perlin noise organic movement (background, passive)
- **Converging**: lerp to target with ease-out-cubic (number formation)
- **Orbiting**: hold formation with 3-5px radius (post-convergence)
- **Scatter**: explosion/transformation, fading out

## Current Status (V1)

- All 7 phases implemented end-to-end
- Constellation uses synthetic data (500-1000 simulated participants)
- Email capture stores to localStorage only (no backend)
- No OG image or favicon yet
- No analytics or real data aggregation

## Next Steps

- Visual polish: test on real devices, verify 60fps with 1000+ dots
- OG image and favicon
- Share URL with encoded score for personalized OG cards
- Accessibility: reduced-motion path, keyboard nav
- V2: Real aggregation endpoint, replace synthetic constellation data
- Deploy to static host (Vercel, Netlify, or similar)

## Dev

Open `index.html` directly or:
```bash
python3 -m http.server 8847
open http://localhost:8847
```
