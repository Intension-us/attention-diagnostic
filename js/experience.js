// === ATTENTION DIAGNOSTIC v0.2 — experience.js ===
// Experience phase orchestrator: runs clean → light → cascade → recovery
// through the desktop environment.

'use strict';

(function () {
  const DOCK_APPS = {
    knowledge_worker: ['mail', 'slack', 'calendar', 'docs', 'spreadsheet', 'spotify', 'browser'],
    student:          ['portal', 'mail', 'docs', 'browser', 'notes', 'discord', 'spotify'],
    creative:         ['mail', 'figma', 'pinterest', 'slack', 'browser', 'spotify', 'instagram'],
    other:            ['messages', 'mail', 'calendar', 'maps', 'notes', 'browser', 'instagram'],
  };

  async function runExperience() {
    const { State, EventBus } = window.App;
    const { Desktop, TaskRunner, DistractionEngine, Measurement } = window;

    // --- Setup ---
    const container = document.querySelector('#phase-experience');
    container.classList.add('active');

    const dockApps = DOCK_APPS[State.persona] || DOCK_APPS.other;
    Desktop.render(container, dockApps);
    Desktop.hideBgWindow();
    const windowBody = Desktop.getWindowBody();

    // =========================================================
    // Phase 1 — Clean
    // =========================================================
    State.currentPhase = 'clean';
    EventBus.emit('phase:start', { phase: 'clean' });

    Measurement.startPhaseTimer();
    Measurement.startTracking();

    await TaskRunner.runPhaseTask('clean', windowBody);

    State.phases.clean.time          = Measurement.getPhaseTime();
    State.phases.clean.mouseComplexity = Measurement.calcMouseComplexity();
    Measurement.stopTracking();

    EventBus.emit('phase:end', { phase: 'clean' });

    await Desktop.showTransition('That was your baseline.', 3000);
    Desktop.setAmbience?.('morning');

    // =========================================================
    // Phase 2 — Light
    // =========================================================
    State.currentPhase = 'light';
    EventBus.emit('phase:start', { phase: 'light' });

    Measurement.startPhaseTimer();
    Measurement.startTracking();

    DistractionEngine?.start('light');

    await TaskRunner.runPhaseTask('light', windowBody);

    State.phases.light.time = Measurement.getPhaseTime();
    DistractionEngine?.stop();
    Desktop.clearNotifications();
    Measurement.stopTracking();

    EventBus.emit('phase:end', { phase: 'light' });

    await Desktop.showTransition('That was just a few.', 2500);
    await Desktop.showTransition('Now it gets real.', 2500);
    Desktop.setAmbience?.('afternoon');

    // =========================================================
    // Phase 3 — Cascade
    // =========================================================
    State.currentPhase = 'cascade';
    EventBus.emit('phase:start', { phase: 'cascade' });

    Measurement.startPhaseTimer();
    Measurement.startTracking();

    DistractionEngine?.start('cascade');

    await TaskRunner.runPhaseTask('cascade', windowBody);

    State.phases.cascade.time = Measurement.getPhaseTime();
    DistractionEngine?.stop();
    Desktop.clearNotifications();
    Measurement.stopTracking();

    EventBus.emit('phase:end', { phase: 'cascade' });
    Desktop.setAmbience?.('evening');
    // NO transition — silence hits immediately

    // =========================================================
    // Phase 4 — Recovery
    // =========================================================
    State.currentPhase = 'recovery';
    EventBus.emit('phase:start', { phase: 'recovery' });

    Measurement.startPhaseTimer();
    Measurement.startTracking();

    await TaskRunner.runPhaseTask('recovery', windowBody);

    State.phases.recovery.time = Measurement.getPhaseTime();
    State.phases.recovery.refocusDelta =
      Math.abs(State.phases.recovery.time - State.phases.clean.time);

    Measurement.stopTracking();

    EventBus.emit('phase:end', { phase: 'recovery' });

    // --- Teardown ---
    Desktop.destroy();
    container.classList.remove('active');
  }

  window.App.PhaseRegistry.register('experience', runExperience);
})();
