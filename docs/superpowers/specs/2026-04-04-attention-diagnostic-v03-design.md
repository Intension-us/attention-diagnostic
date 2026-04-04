# Attention Diagnostic v0.3 — Experience Design & Technical Architecture

**Date:** 2026-04-04
**Authors:** Ian Sanchez-O'Shea, Conor (CEO)
**Status:** Approved — ready for implementation planning
**Repo:** ~/development/attention-diagnostic
**Prior spec:** docs/superpowers/specs/2026-04-03-attention-diagnostic-v02-design.md

---

## What Changed from v0.2

v0.2 proved the architecture (event bus, phase registry, data-driven distractions, composite scoring, particle reveal). First playtest revealed the experience was ~25 seconds instead of 2.5 minutes, tasks had no cognitive load, the environment felt empty, and notifications weren't realistic.

v0.3 is the experience rebuild. Core architecture carries forward. Everything about how it looks, feels, and plays changes.

---

## Core Principles

1. **This is not a speed test.** Measurement is behavioral — mouse trajectory, notification engagement, performance delta between phases, cognitive residue. Tasks should feel realistically paced, not frantic.
2. **Name the mechanism, don't lecture.** The Intension touch: when revealing what happened, briefly name why the app was designed to trigger that response. One sentence. Subtle but felt.
3. **Realistic upper bound, not absurd.** Notification volume during cascade = someone who has a lot of apps with notifications on. "Wow this is a lot" not "this is fake."
4. **2.5 minutes = the length attention spans used to be.** The meta framing. The whole experience is the duration of a 2004 focus window.
5. **Chronotypes, not scores.** The output is a behavioral identity (The Magnet, The Rabbit, etc.) backed by specific telemetry, not an abstract number.

---

## Experience Flow

### Phase 0: Onboarding (~20s)

Conversational chat UI. Typing animation, chat bubbles. Answers are structured selections.

**Flow:**
1. "Hey. Quick question — what do you do?" → [Knowledge Worker / Student / Creative / None of these]
2. Persona-specific hook (2-3 lines):
   - **Knowledge Worker:** "So you know what it's like — Slack says you're Active, your calendar owns your day, and everyone needs something from you right now. Let's see how your brain handles that."
   - **Student:** "The assignment's due soon. The group chat won't stop. Your friend just sent you something you know is going to be funny. Sound familiar? Let's see what actually happens to your focus."
   - **Creative:** "You opened the browser to find one reference image. Twenty minutes later you've scrolled through 200 posts and can't remember what you were looking for. We're about to recreate that — on purpose."
   - **General:** "You pick up your phone to do one thing. Ten minutes later you don't remember what it was. That's not a you problem — it's by design. Let's show you exactly how it works."
3. Optional: age range for peer comparison
4. Framing: "This will take about 2.5 minutes. It's going to feel mentally taxing. We're compressing a full day's worth of digital disruptions into two minutes. Don't rush — this isn't about speed. It's about what happens to your focus when everything wants your attention at once."
5. "Ready?" → "Let's go" → desktop/phone environment fades in

**Device detection:** Auto via `navigator.userAgent` + `window.innerWidth` + `navigator.maxTouchPoints`. Mobile (≤768px + touch) = phone. Desktop = Mac. No question asked.

### Phase Transitions

Brief breath between phases. Screen dims, subtle particle drift, then the next phase begins.

- After Phase 1: "That was your baseline."
- After Phase 2: "That was just a few."
- Before Phase 3: "Now it gets real."
- After Phase 3: silence. Phase 4 starts in quiet.

3-5 seconds each. No narration beyond the one line.

### Phase 1: Clean — Baseline (~25s)

Zero distractions. Multi-step task across 2 apps. Establishes performance baseline.

**Knowledge Worker (Mac):** Gmail → Calendar
- Read Sarah's email about moved deadline → Open Calendar → Find the original deadline → Move it to Thursday

**Student (Mac):** Student Portal → Email
- Check assignment due date on portal → Find professor's email about extension → Note the new deadline

**Creative (Mac):** Email → Pinterest
- Read client brief email → Open their Pinterest board → Find the reference matching "warm, earthy tones"

**General (Phone):** Messages → Calendar
- Friend texted a time to meet → Find it in Messages → Add it to Calendar with the right location

**Measured:** Task completion time, click accuracy, mouse trajectory complexity (desktop) / tap precision (mobile), error rate. This is the baseline everything else is compared against.

### Phase 2: Light Noise — The Creep (~25s)

Same difficulty, different task. 2-3 persona-specific notifications start arriving. Spaced 8-12s apart.

**Knowledge Worker:** Slack → Google Docs
- Find Jordan's message with doc link → Open doc → Scroll to section 3 → Leave a comment
- *Distractions:* Slack DM ("hey quick question"), calendar reminder ("Standup in 15 min"), email badge count ticking 3 → 5 → 7

**Student:** Google Docs → Browser (research)
- Open essay draft → Find where you left off → Switch to browser for citation → Copy URL into footnote
- *Distractions:* Group chat (3 messages), Instagram DM, Spotify notification

**Creative:** Figma → Slack
- Find component PM flagged in Figma → Copy link → Paste into Slack thread with a note
- *Distractions:* Instagram DM, YouTube "new from creator you follow"

**General:** Email → Reply
- Find package delivery email → Check delivery window → Reply "I'll be home"
- *Distractions:* Read receipts appearing in Messages, group chat lighting up, news push notification

**Measured:** Performance delta from Phase 1, notification engagement (did you click? which type?), mouse hesitation near notification areas, hover time on distractions vs task area.

### Phase 3: Cascade — The Break (~30s)

Harder task + full distraction barrage. This is where the persona-specific felt moments live.

**Knowledge Worker — "The Breaking Point":** Spreadsheet → Email draft
- Find Q2 number in spreadsheet → Copy it → Switch to email draft → Paste and send to boss
- *The cascade:* Slack exploding (#general has 23 new messages, 3 DMs waiting), Mom calling (full call overlay), LinkedIn "Someone viewed your profile", DoorDash "Lunch deals near you" (it's 12:15, you haven't eaten), Calendar "Standup starting NOW", another @-mention, email badge at 14. Your boss is waiting for this number.

**Student — "The Rabbit Hole":** Research article → Notes
- Find a specific stat in a research article → Copy with source → Switch to Notes → Paste
- *The cascade:* Group chat blowing up (12 messages, someone panicking about deadline), best friend calling, TikTok "Based on your likes", Snapchat (3 unopened, streaks dying), YouTube autoplaying in a forgotten tab, Discord gaming server planning tonight. The stat is right there on the page.

**Creative — "The Trap":** Doomscroll feed with task buried inside
- Find a specific reference image in an Instagram/Pinterest-style infinite scroll feed
- The feed is real: embedded Instagram posts, YouTube cooking/aesthetic videos, styled cards with real engagement metrics. Content is genuinely engaging. Target is buried 15-20 items deep.
- *The cascade:* The feed itself IS the primary distraction + friend calling + DMs from 3 people + Spotify
- Measured uniquely: scroll depth past target, linger time on non-task content, whether they kept scrolling after finding what they needed

**General — "The Pickup Spiral":** Maps → Messages
- Look up directions to dinner → Copy address → Text it to friend
- *The cascade:* Read bubbles sitting unanswered, group chat (12 new messages), Instagram DM, Uber "rides are cheap right now", Mom calling, news alert, DoorDash knowing you're hungry. Simple task. Everything wants your attention.

**Distraction volume:** 6-9 notifications in 30s, including one call overlay and one group chat burst. Upper bound of realistic — not absurd.

**Measured:** Performance degradation (primary signal), which notification types engaged with, task abandonment, click sequence (did you spiral into notifications?), doomscroll metrics (creative only).

### Phase 4: Recovery — The Silence (~20s)

All distractions stop. Clean task. Two steps maximum.

**Knowledge Worker:** Calendar → Email — Find tomorrow's first meeting → Email organizer to confirm. Slack still says "Active." Nobody's messaging. It's almost worse.

**Student:** Email → Portal — Find study group email → Check room and time → Confirm. The group chat is still there. The streaks are still dying. But right now — nothing.

**Creative:** Slack → Email — Find PM's feedback → Draft a reply to client. Coming down from the scroll.

**General:** Notes → Done — Write tomorrow's to-do: "Dinner at 7, [restaurant]." One thing. How long does it take now?

**Measured:** Refocus time (Phase 4 vs Phase 1 delta = cognitive residue), whether user sought distractions in silence (clicking where notifications were), time to first action, performance recovery.

### Phase 5: Debrief (~20s)

Desktop/phone environment fades out. Chatbot returns.

**Flow:**
1. "Okay. Let's talk about what just happened."
2. Total experience time. "In 2004, most people could stay focused on a single task for that long."
3. Task count, notification count, click count — pulled from real session data.
4. "Here's what we were actually measuring:"

**4 behavioral reveals with mechanism explanations:**

**Mouse trajectory:** "In Phase 1, your cursor moved in clean straight lines. By Phase 3, it was scattered — darting between the task and notification areas before settling. That's your focus fragmenting in real time."

**Notification engagement:** "You checked [N] notifications in 30 seconds. [N] were social. Each one cost you ~[X] seconds of refocus time. [App] shows you the preview because partial information creates an open loop your brain wants to close." ← mechanism naming, subtle

**Baseline erosion:** "Phase 1: [X] seconds. Phase 3: [Y] seconds. Same difficulty. That's a [ratio]x slowdown — and you probably didn't feel it."

**Cognitive residue:** "Phase 4 had zero distractions — but it took you [X] seconds longer than Phase 1. The notifications stopped. Their effect didn't."

5. "None of that is about willpower. Those apps are engineered to pull you. Ready to see your full profile?"
6. "Show me →" transitions to reveal

### Phase 6: Reveal — Indie Game Persona Card

The Spotify Wrapped / Hades character select moment. 5 animated beats:

**Beat 1 — The Number:** Particles converge into the focus window number. "Your estimated focus window is [X] seconds. That means you can focus on one thing for [X] seconds before your brain naturally wants to switch."

**Beat 2 — The Meta Moment:** "This whole experience was [time]. In 2004, most people could do this for that long. How many tasks did you just do? How distracted did you feel? Isn't it weird how normal it felt?"

**Beat 3 — Your Chronotype:** The card. Dominant type + secondary tendency ("Primarily a Magnet. Rabbit tendencies."). Character name, icon, flavor text, behavioral data, one-line mechanism explanation. Indie game aesthetic: dark gradient, particles, glow accents.

**Beat 4 — The Timeline:** Era placement (2004-2024). Peer percentile by persona and age group.

**Beat 5 — The Challenge:** "We compressed the pattern. Not the volume. You get ~240 interruptions daily." Share card + challenge a friend + Intension early access CTA. Everyone gets early access, framed as earned: "Everyone who completes this gets early access."

### Phase 7: Capture

- Share card (canvas-generated, encoded: score + type + era, no PII)
- Challenge mechanic: "What's your distraction type?" — Web Share API with clipboard fallback
- Intension CTA: "This was 2 minutes. The Mac app tracks 170+ signals, 24/7."
- Email optional, localStorage only
- Retake encouraged: "Your type may change. Score updates as more people take it."

---

## Attention Chronotype System

5 behavioral signatures classified from telemetry. Users get a primary + secondary.

### The Magnet (Social Puller)
- **Signal:** 40%+ notification clicks were social (texts, DMs, calls)
- **Telemetry:** Mouse drifted toward message previews. Fastest click-response to DM notifications. Recovery phase: checked where messages were.
- **Identity:** "If a human is on the other end, you can't not look."
- **Mechanism:** "Partial message previews create open loops your brain wants to close."

### The Rabbit (Curiosity Holer)
- **Signal:** Clicked content/link notifications over social. Scrolled past target in feed.
- **Telemetry:** Lingered on non-task content 3s+. Longest single distraction engagement. High scroll depth in feed (creative path).
- **Identity:** "Information pulls you sideways. You don't get distracted by noise — you get distracted by interesting."
- **Mechanism:** "Infinite feeds are designed to make the next item slightly more interesting than the last."

### The Checker (Badge Watcher)
- **Signal:** Highest total notification clicks. Shortest time-per-notification (<2s each). No single type dominated.
- **Telemetry:** Mouse oscillated between task and notification areas. Dismissed quickly but frequently.
- **Identity:** "The red dot is an itch. You check, dismiss, return. Death by a thousand glances."
- **Mechanism:** "Badge counts exploit completionism — your brain registers uncleared notifications as unfinished tasks."

### The Fortress (Focus Lock)
- **Signal:** 0-1 notification clicks total. Mouse stayed in task area >90%.
- **Telemetry:** Minimal performance delta clean → cascade. Fast recovery (Phase 4 ≈ Phase 1).
- **Identity:** "Nothing got through. Either you've trained this, or you've learned to shut it all out."
- **Mechanism:** N/A — this type resisted the mechanisms.

### The Drifter (Internal Fade)
- **Signal:** Low notification clicks but high performance delta. Focus leaked internally.
- **Telemetry:** Mouse trajectory grew increasingly complex. Keystroke hesitation increased across phases. Slowest recovery despite ignoring distractions.
- **Identity:** "You didn't click anything. But you still slowed down. Focus dissolved from the weight of having too many things to track."
- **Mechanism:** "Cognitive load accumulates even from notifications you ignore — your brain still processes them."

---

## Technical Architecture

### Approach: App Renderer Architecture

Keep the validated core (event bus, phase registry, scoring, measurement, canvas). Introduce an app renderer system where each simulated app is its own module. Desktop/phone environments are independent modules.

### File Structure

```
attention-diagnostic/
  index.html
  
  js/
    main.js              — Event bus, phase registry, state, PRNG (KEEP)
    canvas.js            — Particle engine, convergence, easing (KEEP)
    measurement.js       — Passive signal collection (KEEP, expand)
    scoring.js           — Composite scoring (KEEP, refine)
    
    desktop.js           — NEW: Mac desktop environment
    phone.js             — NEW: iOS phone environment
    task-runner.js       — NEW: Multi-step task sequencer
    onboarding.js        — REFACTOR: Add persona-specific hooks
    reveal.js            — REFACTOR: Chatbot debrief → chronotype card
    capture.js           — KEEP, minor updates
    distraction-engine.js — REFACTOR: Realistic notifications
    
    apps/                — NEW: One module per simulated app
      gmail.js
      slack.js
      calendar.js
      docs.js
      portal.js
      figma.js
      pinterest.js
      feed.js            — Infinite scroll with real embeds
      messages.js
      notes.js
      browser.js
      maps.js
      spreadsheet.js
  
  data/
    personas.json        — EXPAND: Multi-step task sequences
    distractions.json    — EXPAND: More types, SVG icons, audio
    cohorts.json         — KEEP
    chronotypes.json     — NEW: Profile definitions + telemetry thresholds
  
  css/
    base.css             — KEEP
    desktop.css          — NEW: Mac environment
    phone.css            — NEW: iOS environment
    apps.css             — NEW: Shared app chrome
    notifications.css    — NEW: Realistic notification styles
    reveal.css           — REFACTOR: Indie game aesthetic
    chat.css             — KEEP
  
  assets/
    icons/               — NEW: SVG app icons
    wallpapers/          — NEW: Desktop wallpaper gradients
```

### App Renderer Contract

Each app in `js/apps/` exports:

```js
{
  render(container, stepConfig) → void    // Render the app UI into the window
  onAction(callback) → void               // Fire callback when user completes step
  getMetrics() → object                   // Return step-level measurements
  destroy() → void                        // Clean up listeners and DOM
}
```

### Task Sequence Data Format

```json
{
  "knowledge_worker": {
    "mac": {
      "clean": {
        "steps": [
          { "app": "gmail", "action": "find_email", "target": "sarah_deadline", "window_title": "Mail — Inbox" },
          { "app": "calendar", "action": "move_event", "target": "thursday", "window_title": "Calendar" }
        ]
      }
    }
  }
}
```

### Desktop Environment (`desktop.js`)

**Components:**
- Menu bar: Apple logo, active app name, File/Edit/View, WiFi/battery/clock (real time)
- Wallpaper: CSS gradient (dark, macOS Sequoia-style, lightweight)
- Dock: Bottom center, frosted glass, 6-8 SVG app icons matching persona journey. Live badge counts. Subtle bounce on notification.
- Window manager: One active foreground window. During cascade, secondary window peeks behind. Traffic light buttons, title bar, rounded corners. App transitions: current slides/fades, new opens from dock position.
- Notification center: Top-right, macOS-style frosted glass, SVG app icon, title + preview. Stacks downward. Auto-dismiss 6-8s. Click = logged distraction engagement.

### Phone Environment (`phone.js`)

- iOS status bar (time, signal, battery), notch/dynamic island, home indicator
- Banner notifications from top, iOS native styling
- Single app view, iOS-style app transitions
- Lock screen notification stack during cascade

### Distraction Engine (Upgraded)

**Notification types:** Banner, badge, call overlay, typing indicator, read receipt, group chat burst, app-specific push (DoorDash/Uber/Lyft/Spotify branded), calendar popup, social proof (LinkedIn/Instagram).

**Realism:** SVG app icons, realistic copy with real names and preview text, jittered timing (organic), optional audio ping (user consent), proper macOS/iOS stacking behavior.

**Volume:** Phase 2: 2-3 notifications, 8-12s spacing. Phase 3: 6-9 notifications in 30s including call overlay and group chat burst.

**Per-notification measurement:** Click (y/n), time from appearance to click, mouse drift toward without clicking, task pause on appearance, type classification for chronotype scoring.

### Doomscroll Feed (`js/apps/feed.js`)

Creative persona Phase 3 only. Instagram/Pinterest-style infinite scroll.

**Content mix:**
- Real Instagram embeds (oEmbed API, no auth)
- YouTube embeds (cooking, aesthetic, viral clips)
- Styled fallback cards (engagement metrics, captions, profile pics)
- ~30 items total, target buried 15-20 deep
- Content curated to be genuinely engaging

**Unique measurements:** Scroll depth past target, linger time on non-task content (2s+ threshold), time to find target vs time browsing, whether user scrolled back.

### Scoring Architecture

3-layer composite (carried from v0.2, weights refined):

**Layer 1 — Performance Delta (55% weight):**
- Task completion time ratio: Phase 3 / Phase 1
- Error rate delta: Phase 3 - Phase 1
- Refocus time: Phase 4 time-to-baseline
- NOTE: raw speed is NOT penalized — only the delta matters

**Layer 2 — Distraction Susceptibility (30% weight):**
- Notification clicks by type (social, content, work, badges)
- Time spent on distractions vs task per phase
- Task abandonment events
- Doomscroll metrics (creative path): scroll depth, linger time

**Layer 3 — Passive Signals (15% weight):**
- Mouse trajectory complexity delta (clean → cascade)
- Cursor drift toward notification areas without clicking
- Tab visibility changes
- Keystroke hesitation increase across phases

**Composite → attention seconds (15-75s) → era mapping → chronotype classification.**

**Chronotype classification:**
- Primary type: highest signal match from the 5 types
- Secondary type: second highest if above threshold
- Output: "Primarily a Magnet. Rabbit tendencies."

### Measurement Integrity

All constraints from v0.2 carry forward:
- Tab visibility changes tracked separately from distraction clicks
- OS-level interrupts flagged as external, not counted
- Timer pauses on leave/return
- Disengagement detection (>10s no interaction, spam clicking)
- Seedable PRNG for reproducible notification sequences
- Flags surfaced in reveal with caveats, not hidden

---

## Constraints

- **Fully client-side** — no backend, no API calls during experience
- **Zero framework dependencies** — vanilla JS (embeds are iframe-based, not library deps)
- **Privacy-first** — no PII stored, no data sent to servers, camera explicitly not used
- **2.5 minute target** — onboarding (~20s) + transitions (~15s) + phases (~100s) + debrief/reveal (~30s)
- **Mobile-responsive** — phone path is first-class, not degraded

---

## What Carries Forward from v0.2

- Event bus + phase registry architecture
- Seeded PRNG system
- Canvas particle engine (convergence, ambient, easing)
- Teal (#00d4aa) / amber (#ff9f43) color system + dark theme
- Composite scoring formula (weights adjusted)
- Era timeline mapping (2004-2024)
- Privacy-first, zero-dependency approach
- Accessibility (reduced motion, keyboard nav, ARIA)

---

## Success Criteria

1. **Experience duration:** 2-2.5 minutes (phases only), ~3 minutes total with onboarding/reveal
2. **Completion rate:** >60% start → reveal
3. **Share rate:** >15% of reveals trigger share/challenge
4. **Felt authenticity:** Users recognize their own behavior in the chronotype description
5. **Replayability:** Different content on retake, type may change
6. **Conversion:** >5% click Intension CTA

---

## Sources

- Conor's "Attention Diagnostic — Experience Options" spec
- "Ian | Conor Attention Diagnostic Part II" transcript (2026-04-03)
- "Conor x Ian" meeting (2026-04-03) — Izon AI reference, persona journeys
- Gloria Mark attention span research (47s current average, 2.5min 2004 baseline)
- v0.2 first playtest feedback (Ian, 2026-04-04)
- v0.2 spec: docs/superpowers/specs/2026-04-03-attention-diagnostic-v02-design.md
