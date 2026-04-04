// === distractions.js — Chaos effects + notification overlays ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let config = null;
  let activeNotifications = [];
  let notifTimers = [];
  let hapticLoop = null;

  async function loadConfig() {
    if (config) return config;
    const resp = await fetch('data/game-config.json');
    config = await resp.json();
    return config;
  }

  // Phase listener
  EventBus.on('phase:change', async ({ phase }) => {
    await loadConfig();
    const phaseConfig = config.phases[phase];
    if (!phaseConfig) return;

    // Clear previous
    stopChaos();
    clearNotifications();

    if (phase === 'silence') return;

    // Notifications
    if (phaseConfig.notifications > 0) {
      scheduleNotifications(phase, phaseConfig.notifications);
    }

    // Chaos effects
    if (phaseConfig.screenShake) startShake();
    if (phaseConfig.colorPulse) startColorPulse();
    if (phaseConfig.haptics && !State.flags.reducedMotion) startHapticLoop();
  });

  // NOTIFICATIONS
  function scheduleNotifications(phase, count) {
    const duration = config.phases[phase].duration * 1000;
    const templates = [...config.notifications];

    // Shuffle with seeded PRNG
    for (let i = templates.length - 1; i > 0; i--) {
      const j = Math.floor(State.rng() * (i + 1));
      [templates[i], templates[j]] = [templates[j], templates[i]];
    }

    const selected = templates.slice(0, count);
    selected.forEach((notif, i) => {
      const delay = (duration / (count + 1)) * (i + 1) + (State.rng() - 0.5) * 2000;
      const timer = setTimeout(() => {
        if (!window.Game?.isRunning()) return;
        showNotification(notif);
      }, Math.max(500, delay));
      notifTimers.push(timer);
    });
  }

  function showNotification(notif) {
    const el = document.createElement('div');
    const isCall = notif.overlay;
    el.className = 'game-notification' + (isCall ? ' call-overlay' : '');
    const timeStr = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    el.innerHTML = '<div class="notif-icon" style="background:' + (notif.iconBg || 'rgba(255,255,255,0.06)') + ';">' + notif.icon + '</div>' +
      '<div class="notif-body">' +
        '<div class="notif-from">' + notif.from + '</div>' +
        '<div class="notif-preview">' + notif.preview + '</div>' +
      '</div>' +
      '<div class="notif-time">now</div>';

    const appearedAt = performance.now();

    el.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      el.dataset.tapped = 'true';
      State.game.notificationTaps.push({
        type: notif.type,
        category: notif.category,
        timestamp: performance.now(),
        timeSinceAppearance: performance.now() - appearedAt
      });
      const phase = window.Game?.getCurrentPhase() || State.currentPhase;
      if (State.phases[phase]) {
        State.phases[phase].notificationTaps = (State.phases[phase].notificationTaps || 0) + 1;
      }
      window.Game?.breakStreak('notification');
      EventBus.emit('game:notification-tap', { notif, phase });
      dismissNotification(el);
    });

    document.body.appendChild(el);
    window.Sound?.notifDing();
    activeNotifications.push(el);

    const dismissTimer = setTimeout(() => {
      // Notification was IGNORED (auto-dismissed, not tapped)
      if (el.parentNode && !el.dataset.tapped) {
        State.game.ignoredNotifications = State.game.ignoredNotifications || [];
        State.game.ignoredNotifications.push({
          type: notif.type,
          category: notif.category,
          durationOnScreen: 4000
        });
      }
      dismissNotification(el);
    }, 4000);
    notifTimers.push(dismissTimer);
  }

  function dismissNotification(el) {
    if (!el || !el.parentNode) return;
    el.classList.add('dismiss');
    setTimeout(() => {
      el.remove();
      activeNotifications = activeNotifications.filter(n => n !== el);
    }, 300);
  }

  function clearNotifications() {
    notifTimers.forEach(t => clearTimeout(t));
    notifTimers = [];
    activeNotifications.forEach(el => el.remove());
    activeNotifications = [];
  }

  // CHAOS EFFECTS
  function startShake() {
    const gameArea = window.Game?.getGameArea();
    if (gameArea && !State.flags.reducedMotion) gameArea.classList.add('shaking');
  }

  function startColorPulse() {
    if (!State.flags.reducedMotion) document.body.classList.add('color-pulse');
  }

  function startHapticLoop() {
    hapticLoop = setInterval(() => {
      if (!window.Game?.isRunning()) { clearInterval(hapticLoop); return; }
      navigator.vibrate?.([10, 200, 10]);
    }, 3000);
  }

  function stopChaos() {
    const gameArea = window.Game?.getGameArea();
    if (gameArea) gameArea.classList.remove('shaking');
    document.body.classList.remove('color-pulse');
    if (hapticLoop) { clearInterval(hapticLoop); hapticLoop = null; }
  }

  window.Distractions = { clearNotifications, stopChaos };
})();
