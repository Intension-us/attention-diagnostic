# Panel Review Fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the 7 ship-blocking and quality fixes from the expert panel review before launch.

**Architecture:** Changes are surgical — no new files, no new dependencies. Share card uses existing Canvas API. Reveal absorbs capture logic. Scoring weights adjusted. Privacy copy tightened. Phase 1 steps reduced in data. Diegetic cues added to experience orchestrator.

**Tech Stack:** Vanilla JS, Canvas API (toBlob/toDataURL), existing DOM/CSS

**Source:** `docs/v02-expert-panel-review.md` (panel synthesis)

---

## File Map

| File | Change | Responsibility |
|------|--------|---------------|
| `js/reveal.js` | **Major modify** | Absorb capture.js share/CTA, add Canvas-to-PNG share card generator, update reveal copy |
| `js/capture.js` | **Delete** | Functionality merged into reveal.js |
| `js/main.js:133` | **Modify** | Remove `'capture'` from PHASE_ORDER |
| `js/experience.js` | **Modify** | Add diegetic ambient transitions between phases |
| `js/scoring.js:39` | **Modify** | Adjust weights from 0.55/0.30/0.15 → 0.60/0.25/0.15 |
| `data/personas.json` | **Modify** | Reduce clean phase to 1 step per persona (compress Phase 1) |
| `index.html` | **Modify** | Remove capture.js script tag, update footer privacy copy |
| `css/reveal.css` | **Modify** | Add share card styles |

---

### Task 1: Build Canvas-to-PNG Share Card

The highest-leverage feature for virality. Generates a visual card from the chronotype reveal data, downloadable as PNG.

**Files:**
- Modify: `js/reveal.js` (add `generateShareCard` function, call it from `showChronotype`)
- Modify: `css/reveal.css` (add `.share-card-canvas` styles)

- [ ] **Step 1: Add the share card generator function to reveal.js**

Add this function before the `showChronotype` function (after the `loadChronotypes` function around line 22):

```javascript
// ========================================
// SHARE CARD — Canvas-to-PNG
// ========================================
function generateShareCard(chronotype, score, callback) {
  const W = 540, H = 720;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const color = chronotype.color || '#a855f7';

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#0a0a0f');
  grad.addColorStop(0.5, hexToCanvasColor(color, 0.08));
  grad.addColorStop(1, '#0a0a0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Border glow
  ctx.strokeStyle = hexToCanvasColor(color, 0.3);
  ctx.lineWidth = 2;
  roundRect(ctx, 1, 1, W - 2, H - 2, 24);
  ctx.stroke();

  // Icon
  ctx.font = '64px serif';
  ctx.textAlign = 'center';
  ctx.fillText(chronotype.icon, W / 2, 100);

  // Type name
  ctx.font = '800 36px Inter, system-ui, sans-serif';
  ctx.fillStyle = color;
  ctx.fillText(chronotype.label.toUpperCase(), W / 2, 160);

  // Subtitle
  ctx.font = '12px Inter, system-ui, sans-serif';
  ctx.fillStyle = hexToCanvasColor(color, 0.6);
  ctx.letterSpacing = '3px';
  ctx.fillText(chronotype.subtitle.toUpperCase(), W / 2, 185);
  ctx.letterSpacing = '0px';

  // Identity quote
  ctx.font = 'italic 15px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#888';
  wrapText(ctx, `"${chronotype.identity}"`, W / 2, 230, W - 80, 22);

  // Stats grid (2x2)
  const gridY = 340;
  const gridW = 200, gridH = 80, gap = 16;
  const gridLeft = (W - gridW * 2 - gap) / 2;

  const stats = [
    { value: `${score.attentionSeconds}s`, label: 'FOCUS WINDOW', color: '#00d4aa' },
    { value: `${score.eraYear}`, label: 'YOUR ERA', color: '#ff9f43' },
    { value: `${score.percentile}%`, label: 'PERCENTILE', color: color },
    { value: score.era, label: 'ERA NAME', color: '#888', fontSize: 18 }
  ];

  stats.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = gridLeft + col * (gridW + gap);
    const y = gridY + row * (gridH + gap);

    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    roundRect(ctx, x, y, gridW, gridH, 10);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x, y, gridW, gridH, 10);
    ctx.stroke();

    ctx.font = `800 ${s.fontSize || 28}px Inter, system-ui, sans-serif`;
    ctx.fillStyle = s.color;
    ctx.textAlign = 'center';
    ctx.fillText(s.value, x + gridW / 2, y + 42);

    ctx.font = '9px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#555';
    ctx.fillText(s.label, x + gridW / 2, y + 62);
  });

  // Footer branding
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#00d4aa';
  ctx.textAlign = 'center';
  ctx.fillText('INTENSION ATTENTION DIAGNOSTIC', W / 2, H - 50);

  ctx.font = '11px Inter, system-ui, sans-serif';
  ctx.fillStyle = '#444';
  ctx.fillText('intension.us', W / 2, H - 30);

  canvas.toBlob(blob => callback(blob, canvas), 'image/png');
}

function hexToCanvasColor(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (const word of words) {
    const testLine = line + word + ' ';
    if (ctx.measureText(testLine).width > maxWidth && line !== '') {
      ctx.fillText(line.trim(), x, currentY);
      line = word + ' ';
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currentY);
}
```

- [ ] **Step 2: Test share card renders in browser console**

Open `http://localhost:8847`, complete the experience, then run in console:

```javascript
// Quick sanity check — generates card for current state
const ct = { icon: '🧲', label: 'The Magnet', subtitle: 'Social Puller Chronotype', color: '#a855f7', identity: 'If a human is on the other end, you can\'t not look.' };
const sc = { attentionSeconds: 34, eraYear: 2020, percentile: 55, era: 'The Scroll Age' };
// Should open a PNG in new tab
generateShareCard(ct, sc, (blob) => { window.open(URL.createObjectURL(blob)); });
```

Expected: A 540x720 dark card with the Magnet icon, type name, stats grid, and Intension branding opens in a new tab.

- [ ] **Step 3: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/reveal.js
git commit -m "feat: add Canvas-to-PNG share card generator"
```

---

### Task 2: Merge Capture Into Reveal + Inline Share Card

The panel's convergence point: share button at the chronotype emotional peak, not in a separate phase. CTA as cooldown after.

**Files:**
- Modify: `js/reveal.js` (replace `showChallenge` with share card + CTA)
- Delete: `js/capture.js`
- Modify: `js/main.js:133` (remove `'capture'` from PHASE_ORDER)
- Modify: `index.html` (remove `<script src="js/capture.js">`)

- [ ] **Step 1: Replace showChallenge in reveal.js with share card + download + CTA**

Replace the entire `showChallenge` function (lines 296-342) with:

```javascript
async function showChallenge(wrapper) {
  const chronotypes = await loadChronotypes();
  const primary = chronotypes.types[State.score.profileType] || chronotypes.types.drifter;

  const section = createSection(wrapper);
  section.innerHTML = `
    <div style="text-align:center;display:flex;flex-direction:column;gap:16px;align-items:center;">
      <div style="font-size:14px;color:#ccc;line-height:1.6;max-width:400px;">
        We compressed the pattern. Not the volume.<br>
        You get <strong style="color:#ff5f57;">~240 interruptions</strong> in a workday.<br>
        <span style="color:#666;">That was a fraction of what your brain processes daily.</span>
      </div>

      <div id="share-card-preview" style="
        margin:8px auto;border-radius:12px;overflow:hidden;
        box-shadow:0 4px 24px rgba(0,0,0,0.4);max-width:270px;
      "></div>

      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
        <button id="download-card-btn" class="app-action-btn" style="font-size:14px;padding:12px 24px;">
          Save Card
        </button>
        <button id="share-challenge-btn" class="app-action-btn" style="font-size:14px;padding:12px 24px;">
          Challenge a Friend
        </button>
      </div>

      <div style="margin-top:16px;padding:16px 20px;background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.15);border-radius:12px;max-width:400px;">
        <div style="font-size:13px;color:#00d4aa;font-weight:600;">This was 2 minutes. The Mac app tracks 170+ signals, 24/7.</div>
        <div style="font-size:12px;color:#666;margin-top:4px;">Everyone who completes this gets early access.</div>
        <a href="https://intension.us" target="_blank" style="
          display:inline-block;margin-top:10px;
          background:rgba(0,212,170,0.15);border:1px solid rgba(0,212,170,0.3);
          padding:10px 24px;border-radius:99px;
          color:#00d4aa;font-size:13px;font-weight:600;text-decoration:none;
        ">Get Intension →</a>
      </div>

      <div style="margin-top:8px;font-size:11px;color:#444;text-align:center;">
        This is an awareness tool, not a clinical test.
        If you have concerns about attention or focus, please consult a healthcare professional.
      </div>
    </div>
  `;

  await delay(300);
  section.classList.add('visible');

  // Generate and display the share card
  generateShareCard(primary, State.score, (blob, canvas) => {
    const preview = document.getElementById('share-card-preview');
    if (preview) {
      const img = document.createElement('img');
      img.src = URL.createObjectURL(blob);
      img.style.cssText = 'width:100%;display:block;';
      img.alt = `${primary.label} — ${State.score.attentionSeconds}s attention`;
      preview.appendChild(img);
    }

    // Download button
    document.getElementById('download-card-btn')?.addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `attention-${State.score.profileType}-${State.score.attentionSeconds}s.png`;
      a.click();
    });

    // Share button
    document.getElementById('share-challenge-btn')?.addEventListener('click', async () => {
      const shareText = `I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. I'm a "${primary.label}." What's your type?`;
      const shareUrl = buildShareUrl();

      if (navigator.share && navigator.canShare?.({ files: [new File([blob], 'card.png', { type: 'image/png' })] })) {
        try {
          await navigator.share({
            text: shareText,
            url: shareUrl,
            files: [new File([blob], 'attention-diagnostic.png', { type: 'image/png' })]
          });
        } catch (e) { /* user cancelled */ }
      } else if (navigator.share) {
        try { await navigator.share({ text: shareText, url: shareUrl }); }
        catch (e) { /* user cancelled */ }
      } else {
        await navigator.clipboard.writeText(shareText + ' ' + shareUrl);
        const btn = document.getElementById('share-challenge-btn');
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = 'Challenge a Friend'; }, 2000);
      }
    });
  });
}

function buildShareUrl() {
  const params = new URLSearchParams({
    s: State.score.attentionSeconds,
    p: State.score.profileType,
    e: State.score.eraYear
  });
  return window.location.origin + window.location.pathname + '?' + params.toString();
}
```

- [ ] **Step 2: Remove 'capture' from PHASE_ORDER in main.js**

In `js/main.js` line 133, change:

```javascript
const PHASE_ORDER = ['onboarding', 'experience', 'debrief', 'reveal', 'capture'];
```

to:

```javascript
const PHASE_ORDER = ['onboarding', 'experience', 'debrief', 'reveal'];
```

- [ ] **Step 3: Remove capture.js script tag from index.html**

In `index.html`, remove:

```html
<script src="js/capture.js"></script>
```

- [ ] **Step 4: Delete capture.js**

```bash
cd ~/development/attention-diagnostic
rm js/capture.js
```

- [ ] **Step 5: Test the full flow end-to-end**

```bash
cd ~/development/attention-diagnostic && python3 -m http.server 8847
```

Complete the diagnostic. Verify:
- Share card preview image renders at the chronotype beat
- "Save Card" downloads a PNG
- "Challenge a Friend" triggers Web Share API (or clipboard fallback)
- CTA links to intension.us
- No console errors about missing capture phase

- [ ] **Step 6: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/reveal.js js/main.js index.html
git rm js/capture.js
git commit -m "feat: merge capture into reveal, add visual share card at chronotype peak"
```

---

### Task 3: Tighten Privacy Language

Replace "nothing leaves the browser" framing with adversarially accurate copy.

**Files:**
- Modify: `index.html` (footer disclaimer)
- Modify: `js/reveal.js` (disclaimer in showChallenge — already updated in Task 2, verify)
- Modify: `js/onboarding.js` (if there's privacy framing during onboarding)

- [ ] **Step 1: Check onboarding.js for privacy copy**

Read `js/onboarding.js` and search for any privacy claims like "nothing leaves", "no data", "privacy", "client-side".

- [ ] **Step 2: Update index.html footer**

In `index.html` lines 26-34, change the footer text to:

```html
<footer class="disclaimer" aria-label="Disclaimer" style="
  position: fixed; bottom: 0; left: 0; right: 0;
  padding: 8px 16px; text-align: center;
  font-size: 11px; color: #444; z-index: 200;
  background: rgba(10, 10, 15, 0.9);
">
  Awareness tool, not a clinical test. No data transmitted without your action.
  <a href="https://intension.us" style="color: #555; text-decoration: underline;">intension.us</a>
</footer>
```

- [ ] **Step 3: Update any privacy copy in onboarding.js**

If onboarding has claims like "fully private" or "nothing leaves your browser", change to: "All processing happens on your device. Nothing is transmitted without your action."

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add index.html js/onboarding.js
git commit -m "fix: tighten privacy language to be adversarially accurate"
```

---

### Task 4: Adjust Scoring Weights

Panel recommends aligning with spec: performance delta at 60%, distraction at 25%.

**Files:**
- Modify: `js/scoring.js:39`

- [ ] **Step 1: Update weights in calculateScore**

In `js/scoring.js` line 39, change:

```javascript
const raw = perfScore * 0.55 + distractScore * 0.30 + passiveScore * 0.15;
```

to:

```javascript
const raw = perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15;
```

- [ ] **Step 2: Run scoring tests**

```bash
cd ~/development/attention-diagnostic
node --experimental-vm-modules tests/scoring.test.js
```

Expected: Tests pass (some expected values may shift — update assertions if the test values are hardcoded to old weights).

- [ ] **Step 3: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/scoring.js tests/scoring.test.js
git commit -m "fix: adjust scoring weights to 60/25/15 per spec"
```

---

### Task 5: Compress Phase 1 (Clean Baseline)

Reduce clean phase from 2 steps to 1 step per persona. Keeps baseline measurement but eliminates cold-start dropout.

**Files:**
- Modify: `data/personas.json` (trim `clean.steps` to first step only for each persona/device combo)

- [ ] **Step 1: Identify all clean phase step arrays**

In `data/personas.json`, find every `clean.steps` array. For each persona + device combo, keep only the **first step** (the email/message finding step — faster, more intuitive). Remove the second step (calendar move / multi-step task).

The knowledge_worker mac clean phase currently has 2 steps:
1. `gmail` — find Sarah's email (fast, ~8-12s)
2. `calendar` — move event (slower, ~10-15s)

Keep step 1 only. Do this for all 4 personas × 2 devices = up to 8 entries.

- [ ] **Step 2: Verify JSON validity**

```bash
cd ~/development/attention-diagnostic
python3 -c "import json; json.load(open('data/personas.json')); print('Valid JSON')"
```

- [ ] **Step 3: Test Phase 1 completes in ~12-15 seconds**

Run the diagnostic and time Phase 1. Should be noticeably faster — one task, one click/action, done.

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add data/personas.json
git commit -m "fix: compress Phase 1 to single step for faster baseline"
```

---

### Task 6: Add Diegetic Progress Cues

Subtle ambient shifts between phases so users feel forward motion without breaking the device illusion. No explicit "Level 2" UI.

**Files:**
- Modify: `js/experience.js` (add ambient transitions)
- Modify: `js/desktop.js` (if Desktop module needs a method to shift ambiance)

- [ ] **Step 1: Add ambient shift method to Desktop**

Check if `js/desktop.js` has a method to change the wallpaper tint or menubar time. If not, add one. The goal: between phases, subtly shift the simulated time-of-day (menubar clock) and screen warmth (slight CSS filter change on the desktop container).

In `js/experience.js`, after each `Desktop.showTransition(...)` call, add an ambient shift:

After Phase 1 transition (line 45):

```javascript
await Desktop.showTransition('That was your baseline.', 3000);
Desktop.setAmbience?.('morning'); // warm, clean
```

After Phase 2 transitions (line 67-68):

```javascript
await Desktop.showTransition('That was just a few.', 2500);
await Desktop.showTransition('Now it gets real.', 2500);
Desktop.setAmbience?.('afternoon'); // slightly cooler, denser
```

After Phase 3 (no transition — silence hits, line 89):

```javascript
EventBus.emit('phase:end', { phase: 'cascade' });
Desktop.setAmbience?.('evening'); // dark, quiet — matches silence
```

- [ ] **Step 2: Implement setAmbience in desktop.js**

Add to the Desktop module's public API:

```javascript
function setAmbience(timeOfDay) {
  const container = document.querySelector('#phase-experience');
  if (!container) return;
  
  const filters = {
    morning: 'brightness(1) saturate(1)',
    afternoon: 'brightness(0.95) saturate(0.9) hue-rotate(5deg)',
    evening: 'brightness(0.85) saturate(0.8) hue-rotate(10deg)'
  };
  
  container.style.transition = 'filter 2s ease';
  container.style.filter = filters[timeOfDay] || filters.morning;
}
```

Expose via `window.Desktop.setAmbience = setAmbience;`

- [ ] **Step 3: Test visual transitions**

Run the diagnostic. Between phases, the screen should subtly warm → cool → darken. Changes should be barely noticeable consciously but create a feeling of time passing.

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/experience.js js/desktop.js
git commit -m "feat: add diegetic ambient shifts between phases"
```

---

### Task 7: Update Reveal Copy Framing

The panel flagged: reveal should say "in this simulation" not "your attention pattern." Small but important for credibility.

**Files:**
- Modify: `js/reveal.js` (showNumberStatic, showMeta copy)

- [ ] **Step 1: Update showNumberStatic copy**

In `js/reveal.js`, in `showNumberStatic` (around line 115-116), change:

```javascript
<div class="explanation">your estimated attention window</div>
```

to:

```javascript
<div class="explanation">your focus window in this simulation</div>
```

Also update the explainer text:

```javascript
That means you can focus on one thing for ${num} seconds before your brain naturally wants to switch.
```

to:

```javascript
In this simulation, you maintained focus for ${num} seconds before switching.
```

- [ ] **Step 2: Update the particle convergence label (line 55)**

Change:

```javascript
<div style="font-size:14px;color:#555;margin-top:6px;">your estimated attention window</div>
```

to:

```javascript
<div style="font-size:14px;color:#555;margin-top:6px;">your focus window in this simulation</div>
```

- [ ] **Step 3: Verify reveal reads naturally**

Run through the full experience and read the reveal. The copy should feel grounded and honest without being clinical or hedging.

- [ ] **Step 4: Commit**

```bash
cd ~/development/attention-diagnostic
git add js/reveal.js
git commit -m "fix: frame reveal copy as simulation results, not clinical claims"
```

---

## Parked (not in this plan)

Per panel recommendation, these are explicitly deferred:

- **Eye tracking / WebGazer.js** — not implemented in code, don't build it for scoring. If added later, use for reveal visualization only (gaze heatmap), never scoring.
- **Real peer comparison data** — synthetic baselines stay for v0.2. Real data in v0.3+ once there's traffic.
- **Test-retest reliability** — lock one-score-per-device or add confidence intervals. Deferred until retake flow is built.
- **Retake / challenge loop** — needs design work. Deferred.
- **Desktop path removal** — Maya suggested phone-only, but desktop is already built and working. Ship both.

## Execution Order

Tasks 1-2 are sequential (2 depends on 1). Tasks 3-7 are independent of each other but should follow 1-2. Recommended:

```
Task 1 (share card generator) → Task 2 (merge capture + wire up card)
Then in parallel: Tasks 3, 4, 5, 6, 7
```
