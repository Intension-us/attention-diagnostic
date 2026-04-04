// === Pinterest App Renderer — js/apps/pinterest.js ===
// Simulated Pinterest for the Attention Diagnostic.
// Supports action types: find_pin | browse_board
// Contract: window.Apps.pinterest.{ render, onAction, getMetrics, destroy }

'use strict';

(function() {
  window.Apps = window.Apps || {};

  // ============================
  // INTERNAL STATE
  // ============================
  let _container = null;
  let _actionCallback = null;

  let _clicks = 0;
  let _errors = 0;
  let _startTime = 0;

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

  // ============================
  // PIN CONTENT LIBRARY
  // ============================
  const PIN_LIBRARY = [
    { title: 'Minimal workspace inspo',     board: 'Home Office Goals',   saves: '2.4k', height: 160, gradient: 'linear-gradient(135deg, #f5f0e8 0%, #d4c5a9 100%)' },
    { title: 'Golden hour palette',         board: 'Color Inspo',         saves: '8.1k', height: 200, gradient: 'linear-gradient(160deg, #f5a623 0%, #f76b1c 60%, #c0392b 100%)' },
    { title: 'Terracotta clay textures',    board: 'Earthy Tones',        saves: '3.3k', height: 140, gradient: 'linear-gradient(135deg, #c97b52 0%, #a05c38 100%)' },
    { title: 'Sage green room vibes',       board: 'Interior Design',     saves: '5.7k', height: 180, gradient: 'linear-gradient(135deg, #8fae8b 0%, #5a7d57 100%)' },
    { title: 'Abstract ink wash',           board: 'Art & Illustration',  saves: '1.9k', height: 220, gradient: 'linear-gradient(135deg, #2c3e50 0%, #3498db 50%, #bdc3c7 100%)' },
    { title: 'Linen texture closeup',       board: 'Textures',            saves: '900',  height: 150, gradient: 'linear-gradient(135deg, #f0e6d3 0%, #d4b896 100%)' },
    { title: 'Midnight studio mood',        board: 'Dark Aesthetic',      saves: '4.5k', height: 190, gradient: 'linear-gradient(160deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%)' },
    { title: 'Soft pastel grid',            board: 'Pastel Palette',      saves: '6.2k', height: 160, gradient: 'linear-gradient(135deg, #ffd6e7 0%, #c8f0e0 50%, #d6e8ff 100%)' },
    { title: 'Raw concrete wall study',     board: 'Industrial Design',   saves: '1.1k', height: 170, gradient: 'linear-gradient(135deg, #7f8c8d 0%, #95a5a6 100%)' },
    { title: 'Warm spice tones',            board: 'Fall Mood Board',     saves: '7.4k', height: 200, gradient: 'linear-gradient(135deg, #d35400 0%, #c0392b 50%, #922b21 100%)' },
    { title: 'Blue hour cityscape',         board: 'Photography',         saves: '3.8k', height: 155, gradient: 'linear-gradient(160deg, #1a1a2e 0%, #16213e 40%, #1976a3 100%)' },
    { title: 'Frosted glass UI concept',    board: 'UI Design Inspo',     saves: '9.0k', height: 175, gradient: 'linear-gradient(135deg, rgba(173,216,230,0.8) 0%, rgba(135,206,235,0.6) 100%)' },
    { title: 'Desert sand dunes',           board: 'Travel Mood Board',   saves: '5.2k', height: 195, gradient: 'linear-gradient(160deg, #f5deb3 0%, #daa520 60%, #c8a165 100%)' },
    { title: 'Neon accent on dark canvas',  board: 'Neon Aesthetic',      saves: '11k',  height: 165, gradient: 'linear-gradient(135deg, #0d0d0d 0%, #1a001a 60%, #800080 100%)' },
    { title: 'Forest canopy looking up',    board: 'Nature & Outdoors',   saves: '4.1k', height: 185, gradient: 'linear-gradient(160deg, #1a3a1a 0%, #2d6a2d 40%, #5a9f5a 100%)' },
    { title: 'Cream linen flatlay',         board: 'Lifestyle',           saves: '2.8k', height: 155, gradient: 'linear-gradient(135deg, #fdf6ec 0%, #f0e0c0 100%)' },
  ];

  // ============================
  // BUILD PIN LIST
  // ============================
  function buildPins(stepConfig, isTarget) {
    // Pick a target pin based on stepConfig or default to first
    const targetIdx = (stepConfig.target && stepConfig.target.pinIndex != null)
      ? stepConfig.target.pinIndex
      : 0;

    return PIN_LIBRARY.map((p, i) => Object.assign({}, p, { _isTarget: i === targetIdx }));
  }

  // ============================
  // RENDER GRID (shared by both actions)
  // ============================
  function renderGrid(container, stepConfig, onPinClick) {
    container.innerHTML = '';

    const pins = buildPins(stepConfig);
    const targetPin = pins.find(p => p._isTarget);

    // Root
    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#fff;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;';

    // Header
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 16px;background:#fff;border-bottom:1px solid #ebebeb;flex-shrink:0;';

    const pLogo = el('span');
    pLogo.style.cssText = 'font-size:20px;color:#e60023;font-weight:900;letter-spacing:-0.03em;margin-right:4px;';
    pLogo.textContent = 'P';
    header.appendChild(pLogo);

    const searchBar = el('div');
    searchBar.style.cssText = 'flex:1;background:#efefef;border-radius:24px;padding:8px 16px;font-size:12px;color:#767676;';
    searchBar.textContent = 'Search for ideas';
    header.appendChild(searchBar);

    root.appendChild(header);

    // Board name + hint
    const boardRow = el('div');
    boardRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 16px 6px;flex-shrink:0;';

    const boardTitle = el('div');
    boardTitle.style.cssText = 'font-size:14px;font-weight:700;color:#111;';
    boardTitle.textContent = (stepConfig.board && stepConfig.board.name) || 'Design Inspiration';
    boardRow.appendChild(boardTitle);

    if (targetPin) {
      const hint = el('div');
      hint.style.cssText = 'font-size:10px;color:#767676;';
      hint.textContent = `Find: "${targetPin.title}"`;
      boardRow.appendChild(hint);
    }

    root.appendChild(boardRow);

    // Masonry grid
    const grid = el('div');
    grid.style.cssText = 'flex:1;overflow-y:auto;padding:4px 12px 16px;column-count:2;column-gap:8px;';

    pins.forEach((pin, idx) => {
      const card = el('div');
      card.style.cssText = [
        'break-inside:avoid;margin-bottom:8px;border-radius:16px;overflow:hidden;',
        'cursor:pointer;position:relative;',
        'box-shadow:0 1px 4px rgba(0,0,0,0.12);',
        'transition:transform 0.15s, box-shadow 0.15s;',
        pin._isTarget ? 'outline:2px solid transparent;' : '',
      ].join('');

      // Image placeholder
      const imgArea = el('div');
      imgArea.style.cssText = `height:${pin.height}px;background:${pin.gradient};position:relative;`;

      // Save button
      const saveBtn = el('button');
      saveBtn.style.cssText = 'position:absolute;top:8px;right:8px;background:#e60023;color:#fff;border:none;border-radius:20px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;opacity:0;transition:opacity 0.15s;font-family:inherit;';
      saveBtn.textContent = 'Save';
      imgArea.appendChild(saveBtn);

      on(card, 'mouseenter', () => {
        saveBtn.style.opacity = '1';
        card.style.transform = 'scale(1.02)';
        card.style.boxShadow = '0 4px 16px rgba(0,0,0,0.22)';
      });
      on(card, 'mouseleave', () => {
        saveBtn.style.opacity = '0';
        card.style.transform = '';
        card.style.boxShadow = '0 1px 4px rgba(0,0,0,0.12)';
      });

      card.appendChild(imgArea);

      // Card body
      const body = el('div');
      body.style.cssText = 'padding:8px 10px 10px;background:#fff;';

      const titleEl = el('div');
      titleEl.style.cssText = 'font-size:12px;font-weight:600;color:#111;margin-bottom:3px;line-height:1.3;';
      titleEl.textContent = pin.title;
      body.appendChild(titleEl);

      const boardNameEl = el('div');
      boardNameEl.style.cssText = 'font-size:10px;color:#767676;margin-bottom:4px;';
      boardNameEl.textContent = pin.board;
      body.appendChild(boardNameEl);

      const engRow = el('div');
      engRow.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:10px;color:#767676;';

      const heartIcon = el('span');
      heartIcon.style.cssText = 'color:#e60023;';
      heartIcon.textContent = '♥';
      engRow.appendChild(heartIcon);

      const savesEl = el('span');
      savesEl.textContent = pin.saves;
      engRow.appendChild(savesEl);

      body.appendChild(engRow);
      card.appendChild(body);

      on(card, 'click', () => {
        _clicks++;
        onPinClick(pin, card);
      });

      grid.appendChild(card);
    });

    root.appendChild(grid);
    container.appendChild(root);

    return { pins };
  }

  // ============================
  // RENDER: FIND_PIN
  // ============================
  function renderFindPin(container, stepConfig) {
    renderGrid(container, stepConfig, (pin, card) => {
      if (pin._isTarget) {
        card.style.outline = '2.5px solid #e60023';
        card.style.outlineOffset = '2px';
        fireAction({ selected: true, title: pin.title, board: pin.board });
      } else {
        _errors++;
        card.style.outline = '2px solid rgba(255,71,87,0.5)';
        card.style.outlineOffset = '2px';
        setTimeout(() => { card.style.outline = ''; }, 600);
      }
    });
  }

  // ============================
  // RENDER: BROWSE_BOARD
  // ============================
  function renderBrowseBoard(container, stepConfig) {
    renderGrid(container, stepConfig, (pin, card) => {
      if (pin._isTarget) {
        card.style.outline = '2.5px solid #e60023';
        fireAction({ selected: true, title: pin.title, board: pin.board, mood: pin.board });
      } else {
        _errors++;
        card.style.outline = '2px solid rgba(255,71,87,0.5)';
        setTimeout(() => { card.style.outline = ''; }, 600);
      }
    });
  }

  // ============================
  // PUBLIC CONTRACT
  // ============================
  function render(container, stepConfig) {
    _container = container;
    _clicks = 0;
    _errors = 0;
    _startTime = performance.now();
    _removeListeners();

    const action = (stepConfig && stepConfig.action) || 'find_pin';

    switch (action) {
      case 'find_pin':
        renderFindPin(container, stepConfig);
        break;
      case 'browse_board':
        renderBrowseBoard(container, stepConfig);
        break;
      default:
        renderFindPin(container, stepConfig);
    }
  }

  function onAction(callback) {
    _actionCallback = callback;
  }

  function getMetrics() {
    return {
      clicks: _clicks,
      errors: _errors,
      duration: _startTime ? Math.round(performance.now() - _startTime) : 0
    };
  }

  function destroy() {
    _removeListeners();
    _container = null;
    _actionCallback = null;
    _clicks = 0;
    _errors = 0;
    _startTime = 0;
  }

  function _removeListeners() {
    _listeners.forEach(({ el, type, fn }) => el.removeEventListener(type, fn));
    _listeners = [];
  }

  window.Apps.pinterest = { render, onAction, getMetrics, destroy };
})();
