// === distraction-engine.js — Declarative notification scheduler ===
'use strict';

(function() {
  const { State } = window.App;

  let distractionsData = null;
  let activeTimers = [];
  let running = false;

  async function loadDistractions() {
    if (distractionsData) return distractionsData;
    const resp = await fetch('data/distractions.json');
    distractionsData = await resp.json();
    return distractionsData;
  }

  function parseDelay(delayStr) {
    if (!delayStr) return 5000;
    const match = String(delayStr).match(/(\d+)-(\d+)/);
    if (!match) return parseInt(delayStr) * 1000 || 5000;
    const min = parseInt(match[1]) * 1000;
    const max = parseInt(match[2]) * 1000;
    const rng = State.rng || Math.random;
    return min + rng() * (max - min);
  }

  function scheduleTimer(fn, delayMs) {
    const id = setTimeout(fn, delayMs);
    activeTimers.push(id);
    return id;
  }

  function fireBadgeIncrement(notif) {
    const { app, startCount = 0, incrementTo = startCount, incrementInterval = 3000 } = notif;
    const steps = incrementTo - startCount;
    if (steps <= 0) {
      // Just set the badge at startCount
      window.Desktop?.updateBadge(app, startCount);
      return;
    }
    window.Desktop?.updateBadge(app, startCount);
    for (let i = 1; i <= steps; i++) {
      scheduleTimer(() => {
        if (!running) return;
        window.Desktop?.updateBadge(app, startCount + i);
      }, i * incrementInterval);
    }
  }

  function fireGroupBurst(notif) {
    const messages = notif.messages || [];
    messages.forEach((msg, i) => {
      const burstDelay = 1000 + i * (1000 + (State.rng ? State.rng() * 1500 : Math.random() * 1500));
      scheduleTimer(() => {
        if (!running) return;
        window.Desktop?.showNotification(
          { app: notif.app, from: msg.from, preview: msg.text, category: notif.category },
          (clicked) => window.Measurement?.logNotificationClick({ ...clicked, category: notif.category })
        );
        // Also increment badge on each burst message
        if (notif.app) {
          const entry = window.Desktop?._dockIcons?.[notif.app];
          const current = entry?.badge ? parseInt(entry.badge.textContent) || 0 : 0;
          window.Desktop?.updateBadge(notif.app, current + 1);
        }
      }, burstDelay);
    });
  }

  async function start(phase) {
    stop();
    const data = await loadDistractions();
    const persona = State.persona || 'other';
    const device = State.device || 'mac';
    const notifications = data[persona]?.[device]?.[phase];
    if (!notifications || notifications.length === 0) return;

    running = true;

    notifications.forEach(notif => {
      const delayMs = parseDelay(notif.delay);

      scheduleTimer(() => {
        if (!running) return;

        if (notif.type === 'badge') {
          window.Desktop?.updateBadge(notif.app, notif.count || 1);

        } else if (notif.type === 'badge_increment') {
          fireBadgeIncrement(notif);

        } else if (notif.type === 'group_burst') {
          fireGroupBurst(notif);

        } else if (notif.overlay || notif.type === 'call') {
          window.Desktop?.showCallOverlay(
            { app: notif.app || 'facetime', caller: notif.from, category: notif.category },
            (clicked) => window.Measurement?.logNotificationClick({ ...notif, ...clicked, category: notif.category })
          );

        } else {
          window.Desktop?.showNotification(
            { app: notif.app, from: notif.from, preview: notif.preview, persistent: notif.persistent, category: notif.category },
            (clicked) => window.Measurement?.logNotificationClick({ ...notif, ...clicked, category: notif.category })
          );
        }
      }, delayMs);
    });
  }

  function stop() {
    running = false;
    activeTimers.forEach(t => clearTimeout(t));
    activeTimers = [];
  }

  window.DistractionEngine = { start, stop, loadDistractions, parseDelay };
})();
