// === reveal.js — Indie game chronotype reveal sequence ===
'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  let cohortsData = null;
  let chronotypesData = null;

  async function loadCohorts() {
    if (cohortsData) return cohortsData;
    const resp = await fetch('data/cohorts.json');
    cohortsData = await resp.json();
    return cohortsData;
  }

  async function loadChronotypes() {
    if (chronotypesData) return chronotypesData;
    const resp = await fetch('data/chronotypes.json');
    chronotypesData = await resp.json();
    return chronotypesData;
  }

  PhaseRegistry.register('reveal', runReveal);

  async function runReveal() {
    const scoreResult = window.Scoring.calculateScore(State.phases, State.passive);
    Object.assign(State.score, scoreResult);

    const cohorts = await loadCohorts();
    const chronotypes = await loadChronotypes();

    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    State.score.percentile = window.Scoring.calculatePercentile(
      State.score.attentionSeconds, roleCohort.median
    );

    const container = document.getElementById('phase-reveal');
    container.classList.add('active');
    container.innerHTML = '';

    const wrapper = document.createElement('div');
    wrapper.className = 'reveal-container';
    container.appendChild(wrapper);

    // Beat 1: The Number (particles converge — no text, just particles)
    await showNumber(wrapper);
    await delay(3500);

    // Beat 2: The Meta Moment
    await showMeta(wrapper);
    await delay(3000);

    // Beat 3: Chronotype Card
    await showChronotype(wrapper, chronotypes);
    await delay(3000);

    // Beat 4: Timeline + Peers
    await showTimeline(wrapper, cohorts);
    await delay(2500);

    // Beat 5: Challenge + CTA
    await showChallenge(wrapper);
  }

  // ========================================
  // BEAT 1: The Number
  // Particles converge to form the number.
  // The number text fades in AFTER particles settle.
  // ========================================
  async function showNumber(wrapper) {
    const section = createSection(wrapper);
    const num = State.score.attentionSeconds;

    section.innerHTML = `
      <div class="reveal-number">
        <div class="big-number" style="opacity:0;transition:opacity 0.8s ease;">${num}</div>
        <div class="unit" style="opacity:0;transition:opacity 0.8s ease 0.4s;">seconds</div>
        <div class="explanation" style="opacity:0;transition:opacity 0.8s ease 0.6s;">your estimated attention window</div>
        <div class="number-meaning" style="opacity:0;transition:opacity 0.8s ease 0.8s;font-size:13px;color:#888;margin-top:8px;max-width:400px;text-align:center;line-height:1.5;">
          That means you can focus on one thing for ${num} seconds before your brain naturally wants to switch.
        </div>
      </div>
    `;

    // Start particle convergence
    if (!State.flags.reducedMotion && window.Canvas) {
      const tealRatio = num / 75;
      window.Canvas.convergeToNumber(String(num), tealRatio);
    }

    section.classList.add('visible');

    // Fade in the text after particles converge (2.5s)
    await delay(2500);
    const bigNum = section.querySelector('.big-number');
    const unit = section.querySelector('.unit');
    const explanation = section.querySelector('.explanation');
    const meaning = section.querySelector('.number-meaning');
    if (bigNum) bigNum.style.opacity = '1';
    if (unit) unit.style.opacity = '1';
    if (explanation) explanation.style.opacity = '1';
    if (meaning) meaning.style.opacity = '1';
  }

  // ========================================
  // BEAT 2: The Meta Moment
  // ========================================
  async function showMeta(wrapper) {
    const section = createSection(wrapper);
    const totalMs = (State.phases.clean.time || 0) + (State.phases.light.time || 0) +
      (State.phases.cascade.time || 0) + (State.phases.recovery.time || 0);
    const totalSec = Math.round(totalMs / 1000);
    const timeStr = totalSec > 60
      ? `${Math.floor(totalSec / 60)} minutes and ${totalSec % 60} seconds`
      : `${totalSec} seconds`;

    section.innerHTML = `
      <div class="reveal-meta">
        <p>This entire experience was <strong>${timeStr}</strong>.</p>
        <p>In 2004, most people could focus on one task for that long.</p>
        <p>How many tasks did you just do in that time?<br>How distracted did you feel?</p>
        <p><em>Isn't it weird how normal it felt?</em></p>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 3: Chronotype Card (Indie Game)
  // ========================================
  async function showChronotype(wrapper, chronotypes) {
    const primary = chronotypes.types[State.score.profileType] || chronotypes.types.drifter;
    const secondary = State.score.secondaryType
      ? chronotypes.types[State.score.secondaryType] : null;
    const color = primary.color || '#a855f7';

    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="chronotype-card" style="
        background: linear-gradient(180deg, ${hexToRgba(color, 0.12)} 0%, rgba(10,10,15,0.95) 100%);
        border: 1px solid ${hexToRgba(color, 0.3)};
        border-radius: 20px;
        padding: 32px 28px;
        text-align: center;
        box-shadow: 0 0 60px ${hexToRgba(color, 0.1)};
        position: relative;
        overflow: hidden;
      ">
        <div style="font-size:48px;margin-bottom:12px;">${primary.icon}</div>
        <div style="font-size:28px;font-weight:800;color:${color};letter-spacing:-1px;">${primary.label.toUpperCase()}</div>
        <div style="font-size:12px;color:${hexToRgba(color, 0.6)};letter-spacing:3px;text-transform:uppercase;margin-top:4px;">${primary.subtitle}</div>

        ${secondary ? `<div style="font-size:12px;color:#666;margin-top:8px;">with ${secondary.label} tendencies</div>` : ''}

        <div style="margin:20px 0;font-size:14px;color:#888;font-style:italic;line-height:1.5;max-width:360px;margin-left:auto;margin-right:auto;">
          "${primary.identity}"
        </div>

        <div style="font-size:13px;color:#999;line-height:1.6;max-width:380px;margin:0 auto;">
          ${primary.description}
        </div>

        ${primary.mechanism ? `
          <div style="margin-top:16px;padding:12px 16px;background:rgba(255,255,255,0.03);border-radius:8px;border:1px solid rgba(255,255,255,0.06);font-size:12px;color:#777;line-height:1.5;">
            ${primary.mechanism}
          </div>
        ` : ''}

        <div style="margin-top:20px;display:grid;grid-template-columns:1fr 1fr;gap:8px;">
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#00d4aa;">${State.score.attentionSeconds}s</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Focus Window</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#ff5f57;">${State.phases.clean.time > 0 ? (State.phases.cascade.time / State.phases.clean.time).toFixed(1) : '—'}x</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Slowdown</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:${color};">${State.score.percentile}%</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Percentile</div>
          </div>
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:10px;padding:14px;">
            <div style="font-size:28px;font-weight:800;color:#ff9f43;">${State.score.eraYear}</div>
            <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-top:4px;">Your Era</div>
          </div>
        </div>

        ${buildBreakdownBar(State.score.distractionBreakdown, color)}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  function buildBreakdownBar(breakdown, accentColor) {
    const entries = Object.entries(breakdown);
    if (entries.length === 0) return '';

    const total = entries.reduce((s, [, d]) => s + d.count, 0) || 1;
    const colors = { social: '#a855f7', content: '#ff6b35', work: '#1e90ff', promo: '#ff9f43' };

    const bars = entries.map(([cat, d]) => {
      const pct = Math.round((d.count / total) * 100);
      const c = colors[cat] || '#666';
      return `<div style="flex:${d.count};background:linear-gradient(90deg,${c},${hexToRgba(c, 0.7)});border-radius:4px;height:8px;"></div>`;
    }).join('');

    const labels = entries.map(([cat, d]) => {
      const pct = Math.round((d.count / total) * 100);
      const c = colors[cat] || '#666';
      return `<span style="color:${c};font-size:10px;">${cat} ${pct}%</span>`;
    }).join('<span style="color:#333;margin:0 4px;">·</span>');

    return `
      <div style="margin-top:16px;">
        <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:6px;">What Got You</div>
        <div style="display:flex;gap:3px;">${bars}</div>
        <div style="margin-top:6px;text-align:center;">${labels}</div>
      </div>
    `;
  }

  // ========================================
  // BEAT 4: Timeline + Peers
  // ========================================
  async function showTimeline(wrapper, cohorts) {
    const eras = cohorts.eras;
    const userEra = State.score.eraYear;
    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    const pct = State.score.percentile;

    let ageLine = '';
    if (State.age && cohorts.byAge[State.age]) {
      const ageCohort = cohorts.byAge[State.age];
      const agePct = window.Scoring.calculatePercentile(State.score.attentionSeconds, ageCohort.median);
      ageLine = `<div style="font-size:13px;color:#666;margin-top:4px;">${agePct}th percentile among ${ageCohort.label}</div>`;
    }

    // Era position as percentage
    const eraIndex = eras.findIndex(e => e.year === userEra);
    const eraPct = eraIndex >= 0 ? (eraIndex / (eras.length - 1)) * 100 : 50;

    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:20px;">
        <div>
          <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px;">Your Era</div>
          <div style="position:relative;height:24px;background:rgba(255,255,255,0.03);border-radius:12px;overflow:visible;">
            <div style="position:absolute;left:0;top:0;bottom:0;width:${eraPct}%;background:linear-gradient(90deg,rgba(0,212,170,0.3),rgba(168,85,247,0.3));border-radius:12px;"></div>
            <div style="position:absolute;left:${eraPct}%;top:50%;transform:translate(-50%,-50%);width:14px;height:14px;background:var(--teal);border-radius:50%;border:2px solid #fff;box-shadow:0 0 12px rgba(0,212,170,0.5);z-index:1;"></div>
            <div style="position:absolute;left:4px;top:50%;transform:translateY(-50%);font-size:9px;color:#00d4aa;font-weight:600;">2004</div>
            <div style="position:absolute;right:4px;top:50%;transform:translateY(-50%);font-size:9px;color:#ff5f57;font-weight:600;">2024</div>
          </div>
          <div style="text-align:center;margin-top:8px;font-size:13px;color:#888;">
            You're in <strong style="color:var(--teal);">${userEra}</strong> — ${State.score.era}
          </div>
        </div>

        <div>
          <div style="font-size:9px;color:#555;text-transform:uppercase;letter-spacing:1.5px;margin-bottom:8px;">How You Compare</div>
          <div class="percentile-bar">
            <div class="percentile-marker" style="left:${pct}%;"></div>
          </div>
          <div style="font-size:13px;color:#888;margin-top:8px;">${pct}th percentile among ${roleCohort.label}</div>
          ${ageLine}
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // BEAT 5: Challenge + CTA
  // ========================================
  async function showChallenge(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div style="text-align:center;display:flex;flex-direction:column;gap:16px;align-items:center;">
        <div style="font-size:14px;color:#ccc;line-height:1.6;max-width:400px;">
          We compressed the pattern. Not the volume.<br>
          You get <strong style="color:#ff5f57;">~240 interruptions</strong> in a workday.<br>
          <span style="color:#666;">That was a fraction of what your brain processes daily.</span>
        </div>

        <div style="display:flex;gap:10px;margin-top:8px;">
          <button class="app-action-btn" onclick="
            if (navigator.share) {
              navigator.share({ title: 'Attention Diagnostic', text: 'I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. I\\'m a ${State.score.profileType}. What\\'s your distraction type?', url: window.location.href });
            } else {
              navigator.clipboard.writeText('I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. What\\'s your distraction type? ' + window.location.href);
              this.textContent = 'Copied!';
              setTimeout(() => this.textContent = 'Challenge a friend', 2000);
            }
          " style="font-size:14px;padding:12px 24px;">Challenge a friend</button>
          <button class="app-action-btn secondary" onclick="
            navigator.clipboard.writeText('I scored ${State.score.attentionSeconds}s on the Intension Attention Diagnostic. What\\'s your distraction type? ' + window.location.href);
            this.textContent = 'Copied!';
            setTimeout(() => this.textContent = 'Share card', 2000);
          " style="font-size:14px;padding:12px 24px;">Share card</button>
        </div>

        <div style="margin-top:16px;padding:16px 20px;background:rgba(0,212,170,0.06);border:1px solid rgba(0,212,170,0.15);border-radius:12px;max-width:400px;">
          <div style="font-size:13px;color:#00d4aa;font-weight:600;">This was 2 minutes. The Mac app tracks 170+ signals, 24/7.</div>
          <div style="font-size:12px;color:#666;margin-top:4px;">Everyone who completes this gets early access.</div>
          <a href="https://intension.us" target="_blank" style="
            display:inline-block;margin-top:10px;
            background:rgba(0,212,170,0.15);border:1px solid rgba(0,212,170,0.3);
            padding:10px 24px;border-radius:99px;
            color:#00d4aa;font-size:13px;font-weight:600;text-decoration:none;
            transition:background 0.15s;
          ">Get Intension →</a>
        </div>

        <div style="margin-top:12px;font-size:12px;color:#555;">
          Your type may change. Score updates as more people take it.
        </div>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  // ========================================
  // HELPERS
  // ========================================
  function createSection(wrapper) {
    const section = document.createElement('div');
    section.className = 'reveal-section';
    wrapper.appendChild(section);
    return section;
  }

  function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
