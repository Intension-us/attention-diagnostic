// === tasks.js — Task renderer + phase orchestration for Phases 1-4 ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  let personasData = null;

  async function loadPersonas() {
    if (personasData) return personasData;
    const resp = await fetch('data/personas.json');
    personasData = await resp.json();
    return personasData;
  }

  function renderInbox(container, taskDef, onCorrectClick, onWrongClick) {
    // Scope to current phase container to avoid duplicate ID conflicts
    const contentEl = container.querySelector('#device-content');
    const instructionEl = container.querySelector('#task-instruction');
    if (!contentEl || !instructionEl) return;

    instructionEl.textContent = taskDef.instruction;

    const inbox = document.createElement('div');
    inbox.className = 'app-inbox';

    const items = [
      { ...taskDef.target, _isTarget: true },
      ...taskDef.decoys.map(d => ({ ...d, _isTarget: false }))
    ];
    // Shuffle with seeded PRNG
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor((State.rng ? State.rng() : Math.random()) * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'inbox-item' + (item._isTarget ? ' target' : '');
      row.setAttribute('tabindex', '0');
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', `${item.from}: ${item.subject || item.preview || ''}`);
      row.innerHTML = `
        <div class="avatar">${(item.from || '?')[0]}</div>
        <div class="item-body">
          <div class="item-from">${item.from || ''}</div>
          <div class="item-subject">${item.subject || item.preview || ''}</div>
          ${item.snippet ? `<div class="item-snippet">${item.snippet}</div>` : ''}
        </div>
      `;

      row.addEventListener('click', () => {
        if (item._isTarget) {
          row.style.background = 'rgba(0, 212, 170, 0.15)';
          onCorrectClick();
        } else {
          row.style.background = 'rgba(255, 71, 87, 0.1)';
          setTimeout(() => { row.style.background = ''; }, 500);
          onWrongClick();
        }
      });

      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          row.click();
        }
      });

      inbox.appendChild(row);
    });

    contentEl.innerHTML = '';
    contentEl.appendChild(inbox);
  }

  // ---- Phase: Clean (no distractions) ----
  PhaseRegistry.register('clean', async () => {
    const container = document.getElementById('phase-clean');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.clean;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          State.phases.clean.time = window.Measurement.getPhaseTime();
          State.phases.clean.errors = errors;
          State.phases.clean.mouseComplexity = window.Measurement.calcMouseComplexity();
          resolve();
        },
        () => { errors++; }
      );
    });

    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  // ---- Phase: Light (2-3 notifications) ----
  PhaseRegistry.register('light', async () => {
    const container = document.getElementById('phase-light');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.light;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    await window.DistractionEngine?.start('light');

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          State.phases.light.time = window.Measurement.getPhaseTime();
          State.phases.light.errors = errors;
          resolve();
        },
        () => { errors++; }
      );
    });

    window.DistractionEngine?.stop();
    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  // ---- Phase: Cascade (full barrage) ----
  PhaseRegistry.register('cascade', async () => {
    const container = document.getElementById('phase-cascade');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.cascade;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    await window.DistractionEngine?.start('cascade');

    let errors = 0;

    await new Promise(resolve => {
      renderInbox(container, taskDef,
        () => {
          State.phases.cascade.time = window.Measurement.getPhaseTime();
          State.phases.cascade.errors = errors;
          resolve();
        },
        () => { errors++; }
      );
    });

    window.DistractionEngine?.stop();
    window.DeviceShell.clearNotifications();
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  // ---- Phase: Recovery (silence) ----
  PhaseRegistry.register('recovery', async () => {
    const container = document.getElementById('phase-recovery');
    container.classList.add('active');

    const personas = await loadPersonas();
    const persona = personas[State.persona] || personas.other;
    const taskDef = persona.tasks[State.device]?.recovery;
    if (!taskDef) { container.classList.remove('active'); return; }

    window.DeviceShell.renderShell(container);
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    let errors = 0;
    let firstActionLogged = false;

    const layer = container.querySelector('#notification-layer');
    const seekHandler = () => { State.phases.recovery.soughtDistractions = true; };
    if (layer) layer.addEventListener('click', seekHandler);

    await new Promise(resolve => {
      const firstActionHandler = () => {
        if (!firstActionLogged) {
          State.phases.recovery.timeToFirstAction = window.Measurement.getPhaseTime();
          firstActionLogged = true;
          document.removeEventListener('click', firstActionHandler);
        }
      };
      document.addEventListener('click', firstActionHandler);

      renderInbox(container, taskDef,
        () => {
          const time = window.Measurement.getPhaseTime();
          State.phases.recovery.time = time;
          State.phases.recovery.errors = errors;
          State.phases.recovery.refocusDelta = Math.abs(time - State.phases.clean.time);
          document.removeEventListener('click', firstActionHandler);
          resolve();
        },
        () => { errors++; }
      );
    });

    if (layer) layer.removeEventListener('click', seekHandler);
    window.Measurement.stopTracking();
    container.classList.remove('active');
  });

  window.Tasks = { loadPersonas, renderInbox };
})();
