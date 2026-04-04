// === measurement.js — Passive signal collection ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let mousePositions = [];
  let lastMouseTime = 0;
  let clickTimestamps = [];
  let phaseStartTime = 0;
  let activeListeners = [];
  let timerPaused = false;
  let pauseStart = 0;
  let totalPausedMs = 0;

  function onMouseMove(e) {
    const now = performance.now();
    if (now - lastMouseTime < 50) return;
    lastMouseTime = now;
    mousePositions.push({ x: e.clientX, y: e.clientY, t: now });
    State.passive.mouseTrajectory.push({ x: e.clientX, y: e.clientY, t: now });
  }

  function calcMouseComplexity() {
    if (mousePositions.length < 3) return 0;
    let totalAngleChange = 0;
    for (let i = 2; i < mousePositions.length; i++) {
      const p0 = mousePositions[i - 2];
      const p1 = mousePositions[i - 1];
      const p2 = mousePositions[i];
      const a1 = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      const a2 = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      let diff = Math.abs(a2 - a1);
      if (diff > Math.PI) diff = 2 * Math.PI - diff;
      totalAngleChange += diff;
    }
    return Math.round(totalAngleChange * 100) / 100;
  }

  function onClick(e) {
    const now = performance.now();
    clickTimestamps.push(now);
    const recent = clickTimestamps.filter(t => now - t < 1000);
    if (recent.length > 3) {
      State.flags.spamClicker = true;
    }
  }

  let lastKeystrokeTime = 0;
  function onKeyDown(e) {
    const now = performance.now();
    if (e.key === 'Backspace') {
      State.passive.keystrokeDynamics.backspaces++;
    }
    if (lastKeystrokeTime > 0) {
      const gap = now - lastKeystrokeTime;
      State.passive.keystrokeDynamics.speeds.push(gap);
      if (gap > 2000) {
        State.passive.keystrokeDynamics.hesitations++;
      }
    }
    lastKeystrokeTime = now;
  }

  function onVisibility() {
    if (document.hidden) {
      State.passive.tabSwitches++;
      timerPaused = true;
      pauseStart = performance.now();
      window.Canvas?.pause();
    } else {
      if (timerPaused) {
        totalPausedMs += performance.now() - pauseStart;
        timerPaused = false;
        window.Canvas?.resume();
      }
    }
  }

  function onBlur() {
    State.passive.externalInterrupts++;
  }

  let lastInteractionTime = 0;
  let disengagementTimer = null;

  function resetDisengagementTimer() {
    lastInteractionTime = performance.now();
    if (disengagementTimer) clearTimeout(disengagementTimer);
    disengagementTimer = setTimeout(() => {
      State.flags.disengaged = true;
    }, 10000);
  }

  function onAnyInteraction() {
    resetDisengagementTimer();
  }

  function startPhaseTimer() {
    phaseStartTime = performance.now();
    totalPausedMs = 0;
    timerPaused = false;
    pauseStart = 0;
    mousePositions = [];
    clickTimestamps = [];
    resetDisengagementTimer();
  }

  function getPhaseTime() {
    const elapsed = performance.now() - phaseStartTime - totalPausedMs;
    return Math.round(elapsed);
  }

  function startTracking() {
    const handlers = [
      ['mousemove', onMouseMove],
      ['touchmove', (e) => onMouseMove(e.touches[0])],
      ['click', onClick],
      ['keydown', onKeyDown],
      ['click', onAnyInteraction],
      ['keydown', onAnyInteraction],
      ['mousemove', onAnyInteraction],
      ['touchstart', onAnyInteraction]
    ];
    handlers.forEach(([evt, fn]) => {
      document.addEventListener(evt, fn, { passive: true });
      activeListeners.push([evt, fn]);
    });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    activeListeners.push(['visibilitychange', onVisibility]);
  }

  function stopTracking() {
    activeListeners.forEach(([evt, fn]) => {
      document.removeEventListener(evt, fn);
    });
    window.removeEventListener('blur', onBlur);
    activeListeners = [];
    if (disengagementTimer) clearTimeout(disengagementTimer);
  }

  function logNotificationClick(notification) {
    const phase = State.currentPhase;
    if (State.phases[phase] && State.phases[phase].notificationsClicked) {
      State.phases[phase].notificationsClicked.push({
        type: notification.type,
        category: notification.category,
        timestamp: performance.now(),
        timeSinceAppearance: performance.now() - (notification._appearedAt || 0)
      });
    }
  }

  window.Measurement = {
    startTracking, stopTracking, startPhaseTimer, getPhaseTime,
    calcMouseComplexity, logNotificationClick,
    isPaused: () => timerPaused
  };
})();
