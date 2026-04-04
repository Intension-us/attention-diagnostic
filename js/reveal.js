// === reveal.js — Reveal sub-phases ===
'use strict';

(function() {
  const { State, PhaseRegistry } = window.App;

  let cohortsData = null;

  async function loadCohorts() {
    if (cohortsData) return cohortsData;
    const resp = await fetch('data/cohorts.json');
    cohortsData = await resp.json();
    return cohortsData;
  }

  PhaseRegistry.register('reveal', runReveal);

  async function runReveal() {
    const scoreResult = window.Scoring.calculateScore(State.phases, State.passive);
    Object.assign(State.score, scoreResult);

    const cohorts = await loadCohorts();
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

    await showNumber(wrapper);
    await delay(2000);
    await showMeta(wrapper);
    await delay(2500);
    await showProfile(wrapper, cohorts);
    await delay(2000);
    await showPeers(wrapper, cohorts);
    await delay(1500);
    await showEra(wrapper, cohorts);
    await delay(2000);
  }

  async function showNumber(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="reveal-number">
        <div class="big-number">${State.score.attentionSeconds}</div>
        <div class="unit">seconds</div>
        <div class="explanation">your estimated attention window</div>
      </div>
    `;
    if (!State.flags.reducedMotion) {
      const tealRatio = State.score.attentionSeconds / 75;
      window.Canvas.convergeToNumber(String(State.score.attentionSeconds), tealRatio);
    }
    await delay(500);
    section.classList.add('visible');
  }

  async function showMeta(wrapper) {
    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="reveal-meta">
        <p>This entire experience was <strong>2.5 minutes</strong>.</p>
        <p>In 2004, most people could focus on one task for that long.</p>
        <p>How many tasks did you just do in that time?<br>How distracted did you feel?</p>
        <p><em>Isn't it weird how normal it felt?</em></p>
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showProfile(wrapper, cohorts) {
    const profile = cohorts.profileTypes[State.score.profileType] || cohorts.profileTypes.slow_drifter;
    const isFortress = State.score.profileType === 'focus_fortress';

    const section = createSection(wrapper);
    let breakdownHTML = '';
    const bd = State.score.distractionBreakdown;
    if (Object.keys(bd).length > 0) {
      breakdownHTML = '<div class="breakdown">' +
        Object.entries(bd).map(([cat, data]) =>
          `<div class="breakdown-item">${cat}: <span class="impact">${data.impact}</span></div>`
        ).join('') + '</div>';
    }

    section.innerHTML = `
      <div class="profile-card ${isFortress ? 'fortress' : ''}">
        <div class="profile-type">${profile.label}</div>
        <div class="profile-desc">${profile.description}</div>
        ${breakdownHTML}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showPeers(wrapper, cohorts) {
    const roleCohort = cohorts.byRole[State.persona] || cohorts.byRole.other;
    const pct = State.score.percentile;

    let ageLine = '';
    if (State.age && cohorts.byAge[State.age]) {
      const ageCohort = cohorts.byAge[State.age];
      const agePct = window.Scoring.calculatePercentile(State.score.attentionSeconds, ageCohort.median);
      ageLine = `<div class="percentile-label">${agePct}th percentile among ${ageCohort.label}</div>`;
    }

    const section = createSection(wrapper);
    section.innerHTML = `
      <div class="peer-comparison">
        <h3>How you compare</h3>
        <div class="percentile-bar">
          <div class="percentile-marker" style="left: ${pct}%"></div>
        </div>
        <div class="percentile-label">${pct}th percentile among ${roleCohort.label}</div>
        ${ageLine}
      </div>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  async function showEra(wrapper, cohorts) {
    const eras = cohorts.eras;
    const userEra = State.score.eraYear;

    const section = createSection(wrapper);
    const pointsHTML = eras.map((era, i) => {
      const pct = (i / (eras.length - 1)) * 100;
      const isActive = era.year === userEra;
      return `
        <div class="era-point ${isActive ? 'active' : ''}" style="left: ${pct}%">
          <div class="era-year">${era.year}</div>
          <div class="era-label">${era.label}</div>
        </div>
      `;
    }).join('');

    section.innerHTML = `
      <div class="era-timeline">
        <div class="era-line">${pointsHTML}</div>
      </div>
      <p style="color: #888; font-size: 14px; margin-top: 40px;">
        Your attention is from <strong style="color: var(--teal)">${userEra}</strong> — ${State.score.era}
      </p>
    `;
    await delay(300);
    section.classList.add('visible');
  }

  function createSection(wrapper) {
    const section = document.createElement('div');
    section.className = 'reveal-section';
    wrapper.appendChild(section);
    return section;
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }
})();
