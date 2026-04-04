// === Spreadsheet App Renderer — js/apps/spreadsheet.js ===
// Simulated Google Sheets for the Attention Diagnostic.
// Supports action types: find_cell
// Contract: window.Apps.spreadsheet.{ render, onAction, getMetrics, destroy }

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

  function fireAction(data) {
    if (typeof _actionCallback === 'function') {
      _actionCallback(data);
    }
  }

  // ============================
  // RENDER: FIND_CELL
  // ============================
  function renderFindCell(container, stepConfig) {
    container.innerHTML = '';

    const headers = stepConfig.headers || [];
    const rows = stepConfig.rows || [];
    const targetCell = stepConfig.targetCell || { row: 0, col: 0 };

    // Header bar
    const header = el('div', 'app-header');
    header.style.cssText = 'display:flex;align-items:center;gap:12px;padding:8px 14px;border-bottom:1px solid #e0e0e0;background:#fff;';

    const sheetsLogo = el('div');
    sheetsLogo.style.cssText = 'width:24px;height:24px;background:#0f9d58;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;flex-shrink:0;';
    sheetsLogo.textContent = 'S';

    const titleEl = el('span', 'app-header-title');
    titleEl.style.cssText = 'font-size:16px;font-weight:500;color:#202124;';
    titleEl.textContent = stepConfig.window_title || 'Google Sheets';

    header.appendChild(sheetsLogo);
    header.appendChild(titleEl);
    container.appendChild(header);

    // Menu bar (visual)
    const menuBar = el('div');
    menuBar.style.cssText = 'padding:4px 14px;border-bottom:1px solid #e0e0e0;background:#f8f9fa;display:flex;gap:14px;font-size:12px;color:#5f6368;';
    ['File', 'Edit', 'View', 'Insert', 'Format', 'Data'].forEach(item => {
      const m = el('span');
      m.style.cssText = 'cursor:pointer;padding:2px 4px;';
      m.textContent = item;
      menuBar.appendChild(m);
    });
    container.appendChild(menuBar);

    // Formula bar (visual)
    const formulaBar = el('div');
    formulaBar.style.cssText = 'padding:4px 14px;border-bottom:1px solid #e0e0e0;background:#fff;display:flex;align-items:center;gap:8px;font-size:13px;color:#3c4043;';
    const cellRef = el('div');
    cellRef.style.cssText = 'width:60px;border:1px solid #dadce0;border-radius:2px;padding:2px 6px;font-size:12px;font-family:monospace;color:#3c4043;background:#f8f9fa;';
    cellRef.textContent = 'A1';
    const fx = el('span');
    fx.style.cssText = 'color:#888;font-style:italic;font-size:12px;';
    fx.textContent = 'fx';
    const formulaInput = el('div');
    formulaInput.style.cssText = 'flex:1;border:1px solid #dadce0;border-radius:2px;padding:2px 8px;font-size:13px;color:#3c4043;min-height:20px;background:#fff;';
    formulaBar.appendChild(cellRef);
    formulaBar.appendChild(fx);
    formulaBar.appendChild(formulaInput);
    container.appendChild(formulaBar);

    // Sheet area
    const sheetArea = el('div', 'sheets-area');
    sheetArea.style.cssText = 'flex:1;overflow:auto;background:#fff;';

    const table = el('table', 'sheets-table');
    table.style.cssText = 'border-collapse:collapse;font-size:13px;color:#3c4043;';

    // Column widths
    const colCount = headers.length;
    const colWidth = Math.max(90, Math.floor(480 / Math.max(colCount, 1)));

    // Header row (row letters / column letters)
    const thead = el('thead');
    const headerRow = el('tr');

    // Corner cell
    const cornerCell = el('th');
    cornerCell.style.cssText = 'width:40px;background:#f8f9fa;border:1px solid #d3d3d3;padding:4px;';
    headerRow.appendChild(cornerCell);

    headers.forEach((h, ci) => {
      const th = el('th');
      th.style.cssText = `width:${colWidth}px;background:#f8f9fa;border:1px solid #d3d3d3;padding:5px 8px;font-weight:600;text-align:center;font-size:12px;color:#5f6368;white-space:nowrap;`;
      th.textContent = h || String.fromCharCode(65 + ci);
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    // Data rows
    const tbody = el('tbody');
    rows.forEach((row, ri) => {
      const tr = el('tr');

      // Row number
      const rowNumCell = el('td');
      rowNumCell.style.cssText = 'background:#f8f9fa;border:1px solid #d3d3d3;padding:4px 6px;text-align:center;font-size:12px;color:#5f6368;font-weight:500;';
      rowNumCell.textContent = ri + 1;
      tr.appendChild(rowNumCell);

      row.forEach((cellVal, ci) => {
        const td = el('td');
        const isTarget = (ri === targetCell.row && ci === targetCell.col);

        // ci === 0 is the row label column — style differently
        const isRowLabel = ci === 0;
        td.style.cssText = `border:1px solid #d3d3d3;padding:5px 10px;white-space:nowrap;${isRowLabel ? 'font-weight:600;background:#f8f9fa;' : 'text-align:right;'}${isTarget ? 'cursor:pointer;outline:2px solid #0f9d58;outline-offset:-2px;background:rgba(15,157,88,0.05);' : ''}`;
        td.textContent = cellVal || '';

        if (isTarget) {
          td.setAttribute('tabindex', '0');
          td.setAttribute('role', 'button');
          td.setAttribute('aria-label', `Target cell: ${cellVal}`);

          // Add subtle pulse hint
          td.style.animation = 'none';

          function handleTargetClick() {
            _clicks++;
            td.style.background = 'rgba(15,157,88,0.2)';
            td.style.outline = '2px solid #0f9d58';
            cellRef.textContent = String.fromCharCode(65 + ci) + (ri + 1);
            formulaInput.textContent = cellVal;
            fireAction({ value: cellVal, row: ri, col: ci });
          }

          on(td, 'click', handleTargetClick);
          on(td, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleTargetClick();
            }
          });
        } else if (!isRowLabel) {
          // Wrong data cell click → brief red flash
          on(td, 'click', () => {
            _clicks++;
            _errors++;
            td.style.background = 'rgba(224,30,90,0.12)';
            td.style.outline = '2px solid rgba(224,30,90,0.5)';
            setTimeout(() => {
              td.style.background = '';
              td.style.outline = '';
            }, 450);
          });
        }

        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    sheetArea.appendChild(table);
    container.appendChild(sheetArea);

    // Sheet tabs (visual)
    const tabBar = el('div');
    tabBar.style.cssText = 'padding:4px 10px;border-top:1px solid #d3d3d3;background:#f8f9fa;display:flex;gap:2px;font-size:12px;';
    ['Q2 Metrics', 'Q1 Metrics', 'Annual'].forEach((tab, i) => {
      const tabEl = el('div');
      tabEl.style.cssText = `padding:4px 14px;border-radius:3px 3px 0 0;cursor:pointer;${i === 0 ? 'background:#fff;border:1px solid #d3d3d3;border-bottom:none;color:#0f9d58;font-weight:600;' : 'color:#5f6368;'}`;
      tabEl.textContent = tab;
      tabBar.appendChild(tabEl);
    });
    container.appendChild(tabBar);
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

    const action = (stepConfig && stepConfig.action) || 'find_cell';

    switch (action) {
      case 'find_cell':
        renderFindCell(container, stepConfig);
        break;
      default:
        renderFindCell(container, stepConfig);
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
    _listeners.forEach(({ el, type, fn }) => {
      el.removeEventListener(type, fn);
    });
    _listeners = [];
  }

  // ============================
  // EXPOSE
  // ============================
  window.Apps.spreadsheet = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
