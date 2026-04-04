# Expert Panel Review: Attention Diagnostic v0.2

**Date:** 2026-04-04
**Spec reviewed:** Attention Diagnostic v0.2 — Experience Design & Technical Architecture (Primitive)
**Method:** 5-person simulated expert panel, 2 parallel panels

## Panel

| Reviewer | Background | Lens |
|----------|-----------|------|
| Maya | UX Designer (BuzzFeed, Headspace) | Flow, immersion, pacing, device fidelity |
| Derek | PM (Duolingo, Calm) | Viral loops, completion, conversion |
| Dr. Rina | Behavioral scientist (Stanford, Microsoft Research) | Measurement validity, scoring methodology |
| Kai | Privacy/security engineer (Signal, DuckDuckGo) | Adversarial privacy, data leakage, WebGazer risks |
| Tess | Growth engineer (NYT Games/Wordle, Spotify Wrapped) | Share mechanics, virality, screenshot moments |

---

## Convergence (all 5 agree)

- **Core conceit is strong** — "the experience IS the measurement" is genuinely differentiated and psychometrically sound
- **Kill eye tracking from scoring** — use WebGazer.js for reveal visualization only (gaze heatmap), not as a Layer 3 scoring input. Fixes comparability, privacy surface, and gives a better screenshot moment
- **Phase 1 is a cold start risk** — compress to 12-15 seconds to preserve baseline measurement without killing momentum
- **Share mechanic needs to live inside the reveal, not after it** — emotional peak is at the Distraction Profile moment, not in a separate Phase 6

## Disagreements (design decisions to make)

| Topic | Position A | Position B | Recommendation |
|-------|-----------|-----------|----------------|
| "Diagnostic" framing | Tess/Derek: the word doesn't matter, it's a consumer product | Dr. Rina: "diagnostic" implies clinical validity you don't have | Split — "Attention Diagnostic" as brand name is fine, but reveal language should say "in this simulation" not "your attention pattern is" |
| Brand value vs conversion | Maya: a completed experience that makes someone think is a win | Derek: no share/signup = failed session | Both right at different timescales. Optimize for share first (viral), waitlist second (funnel) |
| 2.5-minute runtime | Maya: completable if craft is good | Derek: active cognitive load drops completion ~20% per 30s past 90s without reward | Add diegetic progress cues rather than cutting runtime |

## Blind Spots

| Finding | Who caught it | Impact |
|---------|--------------|--------|
| Privacy language is adversarially wrong — share URLs encode behavioral data in query params | Kai | High |
| No visual share card — spec only describes text sharing, missing Canvas-to-PNG screenshot moment | Tess | Critical |
| Synthetic baselines for peer comparison are ungrounded | Dr. Rina | Medium |
| Shared computer leaks previous results via localStorage | Kai | Low |
| Layer 3 passive signals mostly meaningless on mobile | Derek + Dr. Rina | Medium |
| Test-retest reliability unaddressed | Dr. Rina | Medium |
| Two device paths is massive scope for vanilla JS | Maya | High |

## Ship Decision

**Fix-then-ship.** All 5 reviewers said yes with conditions.

**Must be true to ship:**
1. Eye tracking decoupled from scoring (reveal-only)
2. Visual share card exists (Canvas-to-PNG)
3. Privacy language is adversarially accurate
4. Phase 1 compressed to ~15s

## Action Plan (prioritized)

1. Build the visual share card (Canvas-to-PNG at Distraction Profile reveal)
2. Decouple eye tracking from scoring — Layer 3 = tab visibility + touch/click hesitation only
3. Merge share into Phase 5 — inline at profile reveal, waitlist CTA as cooldown
4. Rewrite privacy claims — "No data transmitted without explicit user action"
5. Compress Phase 1 to 12-15 seconds
6. Consider phone-only for v0.2 launch (desktop in v0.2.1)
7. Simplify Layer 3 scoring to cross-platform reliable signals
8. Frame reveal language carefully — "in this simulation"
9. Add diegetic progress cues between phases
10. Park: test-retest reliability, real peer data, retake loop, desktop path
