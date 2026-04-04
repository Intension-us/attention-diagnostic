// === game.js — Number Chase core mechanic ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  let config = null;

  async function loadConfig() {
    if (config) return config;
    const resp = await fetch('data/game-config.json');
    config = await resp.json();
    return config;
  }

  // ===========================
  // INTRO PHASE
  // ===========================
  PhaseRegistry.register('intro', runIntro);

  async function runIntro() {
    const container = document.getElementById('phase-intro');
    container.classList.add('active');
    container.innerHTML = `
      <div class="intro-content">
        <div class="intro-title">
          Tap the numbers in order.<br>
          Don't get distracted.
        </div>
        <div class="intro-subtitle">60 seconds. How focused are you?</div>
        <button class="intro-start-btn">START</button>
      </div>
    `;

    await new Promise(resolve => {
      container.querySelector('.intro-start-btn').addEventListener('click', resolve, { once: true });
    });

    container.classList.remove('active');
  }

  // ===========================
  // GAME PHASE (placeholder — replaced in Task 5)
  // ===========================
  PhaseRegistry.register('game', async function() {
    console.log('[GAME] placeholder — will be replaced with full game');
    // Simulate some game data so reveal doesn't crash
    State.phases.calm.avgTapInterval = 800;
    State.phases.chaos.avgTapInterval = 1200;
    State.game.highestReached = 15;
    State.game.maxStreak = 8;
  });
})();
