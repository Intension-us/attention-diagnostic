// === Gmail App Renderer — js/apps/gmail.js ===
// Simulated Gmail for the Attention Diagnostic.
// Supports action types: find_email | read_extract | compose_reply
// Contract: window.Apps.gmail.{ render, onAction, getMetrics, destroy }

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

  function getRng() {
    // Use the seeded PRNG from App.State if available
    return (window.App && window.App.State && window.App.State.rng)
      ? window.App.State.rng
      : Math.random.bind(Math);
  }

  function shuffle(arr) {
    const rng = getRng();
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function avatarInitial(name) {
    return (name || '?').trim()[0].toUpperCase();
  }

  function fireAction(data) {
    if (typeof _actionCallback === 'function') {
      _actionCallback(data);
    }
  }

  // ============================
  // RENDER: INBOX (find_email)
  // ============================
  function renderInbox(container, stepConfig) {
    container.innerHTML = '';

    // Header
    const header = el('div', 'app-header');
    const title = el('span', 'app-header-title');
    title.textContent = 'Gmail';
    header.appendChild(title);

    const search = el('input', 'app-search-bar');
    search.type = 'text';
    search.placeholder = 'Search mail';
    search.setAttribute('aria-label', 'Search mail');
    header.appendChild(search);
    container.appendChild(header);

    // Build items: target + decoys
    const targetItem = Object.assign({}, stepConfig.target || {}, { _isTarget: true });
    const decoys = (stepConfig.decoys || []).map(d => Object.assign({}, d, { _isTarget: false }));
    const items = shuffle([targetItem, ...decoys]);

    const list = el('div', 'app-list');
    list.setAttribute('role', 'list');

    items.forEach((item, idx) => {
      const row = el('div', 'app-list-item app-item-unread');
      row.setAttribute('role', 'listitem');
      row.setAttribute('tabindex', '0');
      row.setAttribute('aria-label', `${item.from || 'Unknown'}: ${item.subject || ''}`);

      const avatar = el('div', 'app-avatar');
      avatar.textContent = avatarInitial(item.from);
      row.appendChild(avatar);

      const body = el('div', 'app-item-body');

      const fromEl = el('div', 'app-item-from');
      fromEl.textContent = item.from || '';
      body.appendChild(fromEl);

      const subjectEl = el('div', 'app-item-subject');
      subjectEl.textContent = item.subject || '';
      body.appendChild(subjectEl);

      if (item.snippet) {
        const snippetEl = el('div', 'app-item-snippet');
        snippetEl.textContent = item.snippet;
        body.appendChild(snippetEl);
      }

      row.appendChild(body);

      const timeEl = el('div', 'app-item-time');
      timeEl.textContent = item.time || '';
      row.appendChild(timeEl);

      // Click handler
      function handleClick() {
        _clicks++;
        if (item._isTarget) {
          row.classList.add('selected');
          if (stepConfig.extractValue) {
            // Transition to detail view
            renderDetail(container, stepConfig);
          } else {
            fireAction({ selected: true, from: item.from, subject: item.subject });
          }
        } else {
          _errors++;
          row.classList.remove('wrong');
          // Force reflow for re-trigger
          void row.offsetWidth;
          row.classList.add('wrong');
        }
      }

      on(row, 'click', handleClick);
      on(row, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      });

      list.appendChild(row);
    });

    container.appendChild(list);
  }

  // ============================
  // RENDER: DETAIL (read_extract)
  // ============================
  function renderDetail(container, stepConfig) {
    container.innerHTML = '';

    // Header with back button
    const header = el('div', 'app-header');
    const backBtn = el('button', 'app-action-btn secondary');
    backBtn.textContent = '← Back';
    backBtn.setAttribute('aria-label', 'Back to inbox');
    header.appendChild(backBtn);

    const title = el('span', 'app-header-title');
    title.textContent = 'Gmail';
    title.style.marginLeft = '8px';
    header.appendChild(title);
    container.appendChild(header);

    on(backBtn, 'click', () => {
      _clicks++;
      renderInbox(container, stepConfig);
    });

    // Detail area
    const detail = el('div', 'app-detail');

    const emailData = stepConfig.email || stepConfig.target || {};

    const subjectEl = el('div', 'app-detail-subject');
    subjectEl.textContent = emailData.subject || '';
    detail.appendChild(subjectEl);

    const metaEl = el('div', 'app-detail-meta');
    metaEl.textContent = `From: ${emailData.from || ''} · ${emailData.time || ''}`;
    detail.appendChild(metaEl);

    const bodyEl = el('div', 'app-detail-body');
    // Body can contain <strong> tags for extractable values
    bodyEl.innerHTML = emailData.body || '';
    detail.appendChild(bodyEl);

    // Make <strong> elements interactive for extraction
    const strongs = bodyEl.querySelectorAll('strong');
    strongs.forEach(strongEl => {
      strongEl.style.cursor = 'pointer';
      strongEl.style.textDecoration = 'underline';
      strongEl.setAttribute('tabindex', '0');
      strongEl.setAttribute('role', 'button');
      strongEl.setAttribute('aria-label', `Extract value: ${strongEl.textContent}`);

      function handleExtract() {
        _clicks++;
        // Highlight briefly
        strongEl.style.background = 'rgba(0, 212, 170, 0.2)';
        strongEl.style.borderRadius = '3px';
        fireAction({ extracted: strongEl.textContent.trim() });
      }

      on(strongEl, 'click', (e) => {
        e.stopPropagation();
        handleExtract();
      });
      on(strongEl, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleExtract();
        }
      });
    });

    container.appendChild(detail);
  }

  // ============================
  // RENDER: COMPOSE (compose_reply)
  // ============================
  function renderCompose(container, stepConfig) {
    container.innerHTML = '';

    // Header
    const header = el('div', 'app-header');
    const title = el('span', 'app-header-title');
    title.textContent = 'New Message';
    header.appendChild(title);
    container.appendChild(header);

    // Compose area
    const compose = el('div', 'app-compose');
    compose.style.flex = '1';
    compose.style.display = 'flex';
    compose.style.flexDirection = 'column';
    compose.style.gap = '10px';
    compose.style.padding = '16px';
    compose.style.overflowY = 'auto';

    // To field
    const toField = el('div', 'app-compose-field');
    const toLabel = el('span', 'app-compose-label');
    toLabel.textContent = 'To:';
    const toValue = el('span', 'app-compose-value');
    toValue.textContent = stepConfig.to || '';
    toField.appendChild(toLabel);
    toField.appendChild(toValue);
    compose.appendChild(toField);

    // Subject field
    const subjectField = el('div', 'app-compose-field');
    const subjectLabel = el('span', 'app-compose-label');
    subjectLabel.textContent = 'Subject:';
    const subjectValue = el('span', 'app-compose-value');
    subjectValue.textContent = stepConfig.subject || '';
    subjectField.appendChild(subjectLabel);
    subjectField.appendChild(subjectValue);
    compose.appendChild(subjectField);

    // Body textarea
    const textarea = el('textarea', 'app-text-input');
    textarea.rows = 6;
    textarea.placeholder = stepConfig.placeholder || 'Write your reply…';
    textarea.setAttribute('aria-label', 'Message body');
    if (stepConfig.prefill) {
      textarea.value = stepConfig.prefill;
    }
    compose.appendChild(textarea);

    // Actions
    const actions = el('div', 'app-compose-actions');

    const sendBtn = el('button', 'app-action-btn');
    sendBtn.textContent = 'Send';
    sendBtn.setAttribute('aria-label', 'Send email');

    on(sendBtn, 'click', () => {
      _clicks++;
      const text = textarea.value.trim();
      fireAction({ text });
    });

    actions.appendChild(sendBtn);
    compose.appendChild(actions);

    container.appendChild(compose);

    // Focus textarea
    setTimeout(() => textarea.focus(), 50);
  }

  // ============================
  // PUBLIC CONTRACT
  // ============================

  /**
   * render(container, stepConfig)
   * stepConfig.action: 'find_email' | 'read_extract' | 'compose_reply'
   */
  function render(container, stepConfig) {
    _container = container;
    _clicks = 0;
    _errors = 0;
    _startTime = performance.now();

    // Clear previous listeners
    _removeListeners();

    const action = (stepConfig && stepConfig.action) || 'find_email';

    switch (action) {
      case 'find_email':
        renderInbox(container, stepConfig);
        break;
      case 'read_extract':
        renderDetail(container, stepConfig);
        break;
      case 'compose_reply':
        renderCompose(container, stepConfig);
        break;
      default:
        renderInbox(container, stepConfig);
    }
  }

  /**
   * onAction(callback)
   * Registers callback fired when user completes the step.
   * callback receives action-specific data object.
   */
  function onAction(callback) {
    _actionCallback = callback;
  }

  /**
   * getMetrics()
   * Returns { clicks, errors, duration, ...action-specific }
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
  window.Apps.gmail = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
