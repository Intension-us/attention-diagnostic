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
    const match = delayStr.match(/(\d+)-(\d+)s?/);
    if (!match) return parseInt(delayStr) * 1000 || 5000;
    const min = parseInt(match[1]) * 1000;
    const max = parseInt(match[2]) * 1000;
    const rng = State.rng || Math.random;
    return min + rng() * (max - min);
  }

  async function start(phase) {
    const data = await loadDistractions();
    const persona = State.persona || 'other';
    const device = State.device || 'phone';
    const notifications = data[persona]?.[device]?.[phase];
    if (!notifications || notifications.length === 0) return;

    running = true;

    notifications.forEach(notif => {
      const delayMs = parseDelay(notif.delay);
      const timer = setTimeout(() => {
        if (!running) return;
        if (notif.type === 'badge') {
          window.DeviceShell.renderBadge(notif);
        } else {
          window.DeviceShell.renderNotification(notif, (clicked) => {
            window.Measurement.logNotificationClick(clicked);
          });
        }
      }, delayMs);
      activeTimers.push(timer);
    });
  }

  function stop() {
    running = false;
    activeTimers.forEach(t => clearTimeout(t));
    activeTimers = [];
  }

  window.DistractionEngine = { start, stop, loadDistractions, parseDelay };
})();
