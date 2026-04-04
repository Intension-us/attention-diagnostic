// === TASK RUNNER — task-runner.js ===
// Multi-step task sequencer. Reads step sequences from data/personas.json
// and runs them by opening apps in the desktop window.
// Exposes window.TaskRunner.

'use strict';

(function () {
  const State = window.App.State;

  let _personasData = null;

  // ============================
  // HELPERS
  // ============================

  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function showLoadingState(windowBody, ms) {
    windowBody.innerHTML = '';
    const wrap = document.createElement('div');
    wrap.className = 'task-runner-loading';
    wrap.style.cssText = [
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'width:100%',
      'height:100%',
      'color:rgba(255,255,255,0.5)',
      'font-size:13px',
      'letter-spacing:0.04em',
    ].join(';');
    wrap.textContent = 'Opening\u2026';
    windowBody.appendChild(wrap);
    return delay(ms);
  }

  // ============================
  // PUBLIC API
  // ============================

  /**
   * loadTasks()
   * Fetch and cache data/personas.json. Returns the full data object.
   */
  async function loadTasks() {
    if (_personasData) return _personasData;
    const resp = await fetch('data/personas.json');
    if (!resp.ok) throw new Error(`[TaskRunner] Failed to load personas.json: ${resp.status}`);
    _personasData = await resp.json();
    return _personasData;
  }

  /**
   * runPhaseTask(phase, windowBody)
   * Run a multi-step task sequence for the current persona/device/phase.
   * Returns aggregated metrics: { time, errors, clicks, steps: [...] }
   */
  async function runPhaseTask(phase, windowBody) {
    const data = await loadTasks();

    // Look up steps for current persona + device + phase
    const persona = State.persona;
    const device = State.device;

    const phaseData = data[persona]?.[device]?.[phase];
    if (!phaseData || !Array.isArray(phaseData.steps) || phaseData.steps.length === 0) {
      console.warn(
        `[TaskRunner] No steps found for persona="${persona}" device="${device}" phase="${phase}"`
      );
      return {};
    }

    const steps = phaseData.steps;
    const stepMetrics = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const appName = step.app;
      const app = window.Apps?.[appName];

      if (!app) {
        console.warn(`[TaskRunner] App module not found: "${appName}" — skipping step ${i}`);
        continue;
      }

      // Update desktop chrome
      window.Desktop.openApp(appName, step.window_title);

      // Show task instruction if provided
      if (step.instruction) {
        window.Desktop.setTaskInstruction(step.instruction);
      }

      // Render the app UI into the window body
      app.render(windowBody, step);

      // Wait for user to complete the step
      await new Promise(resolve => app.onAction(resolve));

      // Collect per-step metrics
      const metrics = app.getMetrics();
      stepMetrics.push(metrics);

      // Cleanup app
      app.destroy();

      // Brief "Opening..." loading state between steps (not after the last one)
      if (i < steps.length - 1) {
        await showLoadingState(windowBody, 250);
      }
    }

    // Aggregate across all steps
    const aggregated = stepMetrics.reduce(
      (acc, m) => {
        acc.time += (m.time || 0);
        acc.errors += (m.errors || 0);
        acc.clicks += (m.clicks || 0);
        return acc;
      },
      { time: 0, errors: 0, clicks: 0 }
    );

    aggregated.steps = stepMetrics;

    return aggregated;
  }

  // ============================
  // EXPOSE
  // ============================
  window.TaskRunner = {
    loadTasks,
    runPhaseTask,
  };
})();
