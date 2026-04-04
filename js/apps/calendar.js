// === Calendar App Renderer — js/apps/calendar.js ===
// Simulated Google Calendar for the Attention Diagnostic.
// Supports action types: move_event | find_event | create_event
// Contract: window.Apps.calendar.{ render, onAction, getMetrics, destroy }

'use strict';

(function() {
  window.Apps = window.Apps || {};

  // ============================
  // INTERNAL STATE
  // ============================
  let _container = null;
  let _actionCallback = null;

  // Metrics
  let _clicks = 0;
  let _errors = 0;
  let _startTime = 0;

  // move_event state
  let _selectedEventId = null;
  let _selectedEventEl = null;

  // DOM listeners tracked for cleanup
  let _listeners = []; // [{ el, type, fn }]

  // ============================
  // HELPERS
  // ============================
  function el(tag, cls) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    return e;
  }

  function on(element, type, fn) {
    element.addEventListener(type, fn);
    _listeners.push({ el: element, type, fn });
  }

  function fireAction(data) {
    if (typeof _actionCallback === 'function') {
      _actionCallback(data);
    }
  }

  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  // ============================
  // WEEK VIEW BUILDER
  // Returns { weekEl, columnEls[] } for further manipulation
  // ============================
  function buildWeekView(events, targetEventId) {
    const wrapper = el('div', 'cal-week-wrapper');

    // Day header row
    const header = el('div', 'cal-week-header');
    DAY_NAMES.forEach(name => {
      const dayHead = el('div', 'cal-day-head');
      dayHead.textContent = name;
      header.appendChild(dayHead);
    });
    wrapper.appendChild(header);

    // Columns row
    const grid = el('div', 'cal-week-grid');
    const columnEls = [];

    for (let d = 0; d < 5; d++) {
      const col = el('div', 'cal-day-col');
      col.dataset.day = d;

      // Render events for this day
      const dayEvents = (events || []).filter(ev => ev.day === d);
      dayEvents.forEach(ev => {
        const evEl = buildEventBlock(ev, ev.id === targetEventId);
        col.appendChild(evEl);
      });

      grid.appendChild(col);
      columnEls.push(col);
    }

    wrapper.appendChild(grid);
    return { weekEl: wrapper, columnEls };
  }

  function buildEventBlock(ev, isTarget) {
    const block = el('div', 'cal-event' + (isTarget ? ' cal-event-target' : ''));
    block.dataset.eventId = ev.id;
    block.style.backgroundColor = ev.color || '#4285f4';

    const timeEl = el('span', 'cal-event-time');
    timeEl.textContent = ev.time || '';
    block.appendChild(timeEl);

    const titleEl = el('span', 'cal-event-title');
    titleEl.textContent = ev.title || '';
    block.appendChild(titleEl);

    return block;
  }

  // Flash red on an element briefly
  function flashWrong(element) {
    element.classList.remove('wrong');
    void element.offsetWidth; // force reflow
    element.classList.add('wrong');
  }

  // ============================
  // RENDER: MOVE_EVENT
  // ============================
  function renderMoveEvent(container, stepConfig) {
    container.innerHTML = '';
    _selectedEventId = null;
    _selectedEventEl = null;

    const events = stepConfig.events || [];
    const targetEventId = stepConfig.targetEvent;
    const targetDay = stepConfig.targetDay; // 0-4

    // Header
    const header = el('div', 'app-header');
    const title = el('span', 'app-header-title');
    title.textContent = 'Calendar';
    header.appendChild(title);

    // Instruction
    const instruction = el('div', 'cal-instruction');
    instruction.textContent = 'Click the event to move, then click the destination day.';
    header.appendChild(instruction);
    container.appendChild(header);

    const { weekEl, columnEls } = buildWeekView(events, targetEventId);
    container.appendChild(weekEl);

    // Phase tracking: 'select' → 'place'
    let phase = 'select';

    // Wire up event block clicks (select phase)
    const allEventEls = weekEl.querySelectorAll('.cal-event');
    allEventEls.forEach(evEl => {
      on(evEl, 'click', (e) => {
        e.stopPropagation();
        _clicks++;

        if (phase === 'select') {
          const clickedId = evEl.dataset.eventId;
          if (clickedId === String(targetEventId)) {
            // Correct — highlight and move to place phase
            evEl.classList.add('selected');
            _selectedEventId = clickedId;
            _selectedEventEl = evEl;
            phase = 'place';
            instruction.textContent = 'Now click the destination day column.';
          } else {
            // Wrong event
            _errors++;
            flashWrong(evEl);
          }
        } else if (phase === 'place') {
          // Clicking an event in place phase — deselect and restart
          if (_selectedEventEl) _selectedEventEl.classList.remove('selected');
          _selectedEventId = null;
          _selectedEventEl = null;
          phase = 'select';
          instruction.textContent = 'Click the event to move, then click the destination day.';
        }
      });
    });

    // Wire up column clicks (place phase)
    columnEls.forEach((col, d) => {
      on(col, 'click', () => {
        _clicks++;

        if (phase !== 'place') return;

        if (d === targetDay) {
          // Correct day — move event visually and fire
          if (_selectedEventEl && _selectedEventEl.parentNode) {
            _selectedEventEl.parentNode.removeChild(_selectedEventEl);
          }
          _selectedEventEl.classList.remove('selected');
          _selectedEventEl.classList.add('moved');
          col.appendChild(_selectedEventEl);
          phase = 'done';
          instruction.textContent = 'Event moved.';
          fireAction({ moved: true, eventId: _selectedEventId, day: d });
        } else {
          // Wrong day
          _errors++;
          flashWrong(col);
        }
      });
    });
  }

  // ============================
  // RENDER: FIND_EVENT
  // ============================
  function renderFindEvent(container, stepConfig) {
    container.innerHTML = '';

    const events = stepConfig.events || [];
    const targetId = stepConfig.target;

    // Header
    const header = el('div', 'app-header');
    const title = el('span', 'app-header-title');
    title.textContent = 'Calendar';
    header.appendChild(title);

    const instruction = el('div', 'cal-instruction');
    instruction.textContent = 'Find and click the target event.';
    header.appendChild(instruction);
    container.appendChild(header);

    const { weekEl } = buildWeekView(events, targetId);
    container.appendChild(weekEl);

    const allEventEls = weekEl.querySelectorAll('.cal-event');
    allEventEls.forEach(evEl => {
      on(evEl, 'click', (e) => {
        e.stopPropagation();
        _clicks++;

        const clickedId = evEl.dataset.eventId;
        if (clickedId === String(targetId)) {
          evEl.classList.add('selected');
          instruction.textContent = 'Found it.';
          fireAction({ found: true, eventId: clickedId });
        } else {
          _errors++;
          flashWrong(evEl);
        }
      });
    });
  }

  // ============================
  // RENDER: CREATE_EVENT
  // ============================
  function renderCreateEvent(container, stepConfig) {
    container.innerHTML = '';

    // Header
    const header = el('div', 'app-header');
    const title = el('span', 'app-header-title');
    title.textContent = 'New Event';
    header.appendChild(title);
    container.appendChild(header);

    // Form
    const form = el('div', 'cal-form');

    // Title field
    const titleLabel = el('label', 'cal-form-label');
    titleLabel.textContent = 'Title';
    const titleInput = el('input', 'app-text-input');
    titleInput.type = 'text';
    titleInput.placeholder = 'Event title';
    titleInput.setAttribute('aria-label', 'Event title');
    if (stepConfig.prefillTitle) titleInput.value = stepConfig.prefillTitle;

    // Time field
    const timeLabel = el('label', 'cal-form-label');
    timeLabel.textContent = 'Time';
    const timeInput = el('input', 'app-text-input');
    timeInput.type = 'text';
    timeInput.placeholder = 'e.g. 2:00 PM';
    timeInput.setAttribute('aria-label', 'Event time');
    if (stepConfig.prefillTime) timeInput.value = stepConfig.prefillTime;

    // Location field
    const locationLabel = el('label', 'cal-form-label');
    locationLabel.textContent = 'Location';
    const locationInput = el('input', 'app-text-input');
    locationInput.type = 'text';
    locationInput.placeholder = 'Add location';
    locationInput.setAttribute('aria-label', 'Event location');
    if (stepConfig.prefillLocation) locationInput.value = stepConfig.prefillLocation;

    form.appendChild(titleLabel);
    form.appendChild(titleInput);
    form.appendChild(timeLabel);
    form.appendChild(timeInput);
    form.appendChild(locationLabel);
    form.appendChild(locationInput);

    // Save button
    const saveBtn = el('button', 'app-action-btn');
    saveBtn.textContent = 'Save';
    saveBtn.setAttribute('aria-label', 'Save event');

    on(saveBtn, 'click', () => {
      _clicks++;
      fireAction({
        title: titleInput.value.trim(),
        time: timeInput.value.trim(),
        location: locationInput.value.trim()
      });
    });

    form.appendChild(saveBtn);
    container.appendChild(form);

    // Focus title input
    setTimeout(() => titleInput.focus(), 50);
  }

  // ============================
  // PUBLIC CONTRACT
  // ============================

  /**
   * render(container, stepConfig)
   * stepConfig.action: 'move_event' | 'find_event' | 'create_event'
   */
  function render(container, stepConfig) {
    _container = container;
    _clicks = 0;
    _errors = 0;
    _startTime = performance.now();
    _selectedEventId = null;
    _selectedEventEl = null;

    _removeListeners();

    const action = (stepConfig && stepConfig.action) || 'find_event';

    switch (action) {
      case 'move_event':
        renderMoveEvent(container, stepConfig);
        break;
      case 'find_event':
        renderFindEvent(container, stepConfig);
        break;
      case 'create_event':
        renderCreateEvent(container, stepConfig);
        break;
      default:
        renderFindEvent(container, stepConfig);
    }
  }

  /**
   * onAction(callback)
   * Registers callback fired when user completes the step.
   */
  function onAction(callback) {
    _actionCallback = callback;
  }

  /**
   * getMetrics()
   * Returns { clicks, errors, duration }
   */
  function getMetrics() {
    return {
      clicks: _clicks,
      errors: _errors,
      duration: _startTime ? Math.round(performance.now() - _startTime) : 0
    };
  }

  /**
   * destroy()
   * Clean up listeners and DOM refs.
   */
  function destroy() {
    _removeListeners();
    _container = null;
    _actionCallback = null;
    _clicks = 0;
    _errors = 0;
    _startTime = 0;
    _selectedEventId = null;
    _selectedEventEl = null;
  }

  function _removeListeners() {
    _listeners.forEach(({ el, type, fn }) => {
      el.removeEventListener(type, fn);
    });
    _listeners = [];
  }

  // ============================
  // EXPOSE
  // ============================
  window.Apps.calendar = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
