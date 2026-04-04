// === Notes App Renderer — js/apps/notes.js ===
// Simulated Apple Notes for the Attention Diagnostic.
// Supports action types: write_note | find_note
// Contract: window.Apps.notes.{ render, onAction, getMetrics, destroy }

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

  let _listeners = [];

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

  function getRng() {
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

  // ============================
  // RENDER: WRITE_NOTE
  // ============================
  function renderWriteNote(container, stepConfig) {
    container.innerHTML = '';

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#1c1c1e;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    // Header
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 16px;background:#1c1c1e;border-bottom:1px solid #2c2c2e;flex-shrink:0;';

    const backBtn = el('button', 'app-action-btn secondary');
    backBtn.textContent = '\u2039 Notes';
    backBtn.style.cssText += 'font-size:15px;padding:6px 10px;';
    header.appendChild(backBtn);

    const headerCenter = el('div');
    headerCenter.style.cssText = 'font-size:14px;color:#8e8e93;';
    headerCenter.textContent = 'New Note';
    header.appendChild(headerCenter);

    const doneBtn = el('button', 'app-action-btn');
    doneBtn.textContent = 'Done';
    doneBtn.setAttribute('aria-label', 'Save note');
    header.appendChild(doneBtn);

    root.appendChild(header);

    // Note editing area
    const noteArea = el('div');
    noteArea.style.cssText = 'flex:1;display:flex;flex-direction:column;padding:16px 20px;gap:10px;overflow-y:auto;';

    // Date line
    const dateLine = el('div');
    dateLine.style.cssText = 'font-size:11px;color:#636366;text-align:center;margin-bottom:4px;';
    const now = new Date();
    dateLine.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' at ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    noteArea.appendChild(dateLine);

    const titleInput = el('input');
    titleInput.type = 'text';
    titleInput.placeholder = 'Title';
    titleInput.setAttribute('aria-label', 'Note title');
    titleInput.style.cssText = 'width:100%;font-size:22px;font-weight:700;border:none;background:transparent;color:#fff;padding:0 0 10px 0;border-bottom:1px solid #2c2c2e;margin-bottom:4px;font-family:inherit;outline:none;box-sizing:border-box;';
    if (stepConfig.prefillTitle) titleInput.value = stepConfig.prefillTitle;
    noteArea.appendChild(titleInput);

    const bodyInput = el('textarea');
    bodyInput.placeholder = stepConfig.placeholder || 'Note';
    bodyInput.setAttribute('aria-label', 'Note body');
    bodyInput.style.cssText = 'flex:1;min-height:160px;font-size:16px;border:none;background:transparent;color:#e5e5ea;padding:0;resize:none;line-height:1.6;font-family:inherit;outline:none;width:100%;box-sizing:border-box;';
    if (stepConfig.prefillBody) bodyInput.value = stepConfig.prefillBody;
    noteArea.appendChild(bodyInput);

    root.appendChild(noteArea);

    on(doneBtn, 'click', () => {
      _clicks++;
      const title = titleInput.value.trim();
      const body = bodyInput.value.trim();
      doneBtn.style.opacity = '0.6';
      setTimeout(() => { doneBtn.style.opacity = '1'; }, 200);
      fireAction({ title, body });
    });

    container.appendChild(root);
    setTimeout(() => titleInput.focus(), 50);
  }

  // ============================
  // RENDER: FIND_NOTE
  // ============================
  function renderFindNote(container, stepConfig) {
    container.innerHTML = '';

    const target = stepConfig.target || {};
    const decoys = stepConfig.decoys || [];
    const allNotes = shuffle([
      { ...target, _isTarget: true },
      ...decoys.map(d => ({ ...d, _isTarget: false }))
    ]);

    const root = el('div');
    root.style.cssText = 'display:flex;height:100%;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    // Sidebar
    const sidebar = el('div');
    sidebar.style.cssText = 'width:220px;min-width:180px;background:rgba(255,253,231,0.04);border-right:1px solid #2c2c2e;display:flex;flex-direction:column;flex-shrink:0;';

    const sidebarHeader = el('div');
    sidebarHeader.style.cssText = 'padding:14px 14px 10px;border-bottom:1px solid #2c2c2e;flex-shrink:0;';

    const sidebarTitle = el('div');
    sidebarTitle.style.cssText = 'font-size:20px;font-weight:700;color:#fff;margin-bottom:8px;';
    sidebarTitle.textContent = 'Notes';

    const searchBar = el('input', 'app-search-bar');
    searchBar.type = 'text';
    searchBar.placeholder = 'Search';
    searchBar.setAttribute('aria-label', 'Search notes');
    sidebarHeader.appendChild(sidebarTitle);
    sidebarHeader.appendChild(searchBar);
    sidebar.appendChild(sidebarHeader);

    // Folder row
    const folderSection = el('div');
    folderSection.style.cssText = 'padding:6px 0;border-bottom:1px solid #2c2c2e;flex-shrink:0;';
    ['Notes', 'Recently Deleted'].forEach((f, i) => {
      const fRow = el('div');
      fRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:5px 14px;cursor:pointer;' + (i === 0 ? 'background:rgba(255,204,0,0.08);' : '');
      const fName = el('span');
      fName.style.cssText = 'font-size:14px;color:' + (i === 0 ? '#ffcc00' : '#888') + ';';
      fName.textContent = f;
      const fCount = el('span');
      fCount.style.cssText = 'font-size:12px;color:#636366;';
      fCount.textContent = i === 0 ? String(allNotes.length) : '3';
      fRow.appendChild(fName);
      fRow.appendChild(fCount);
      folderSection.appendChild(fRow);
    });
    sidebar.appendChild(folderSection);

    // Note list
    const noteList = el('div');
    noteList.style.cssText = 'flex:1;overflow-y:auto;';

    const contentPanel = el('div');
    contentPanel.style.cssText = 'flex:1;display:flex;flex-direction:column;background:#1c1c1e;overflow:hidden;';
    const emptyState = el('div');
    emptyState.style.cssText = 'flex:1;display:flex;align-items:center;justify-content:center;color:#3a3a3c;font-size:14px;';
    emptyState.textContent = 'Select a note to view';
    contentPanel.appendChild(emptyState);

    let activeRow = null;

    allNotes.forEach(note => {
      const noteRow = el('div');
      noteRow.style.cssText = 'padding:10px 14px;border-bottom:1px solid #2c2c2e;cursor:pointer;transition:background 0.1s;';
      noteRow.setAttribute('tabindex', '0');
      noteRow.setAttribute('role', 'button');
      noteRow.setAttribute('aria-label', note.title || 'Untitled');

      const noteTitle = el('div');
      noteTitle.style.cssText = 'font-size:14px;font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      noteTitle.textContent = note.title || 'Untitled';

      const noteSnippet = el('div');
      noteSnippet.style.cssText = 'font-size:12px;color:#636366;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      noteSnippet.textContent = note.snippet || note.body || '';

      const noteDate = el('div');
      noteDate.style.cssText = 'font-size:11px;color:#48484a;margin-top:2px;';
      noteDate.textContent = note.date || 'Today';

      noteRow.appendChild(noteTitle);
      noteRow.appendChild(noteSnippet);
      noteRow.appendChild(noteDate);

      on(noteRow, 'mouseenter', () => {
        if (noteRow !== activeRow) noteRow.style.background = 'rgba(255,255,255,0.04)';
      });
      on(noteRow, 'mouseleave', () => {
        if (noteRow !== activeRow) noteRow.style.background = 'transparent';
      });

      function handleNoteClick() {
        _clicks++;
        if (activeRow) activeRow.style.background = 'transparent';
        activeRow = noteRow;
        noteRow.style.background = 'rgba(255,204,0,0.1)';
        renderNoteContent(contentPanel, note);

        if (note._isTarget) {
          setTimeout(() => {
            fireAction({ found: true, title: note.title });
          }, 200);
        } else {
          _errors++;
          noteRow.style.background = 'rgba(255,71,87,0.12)';
          setTimeout(() => {
            if (activeRow === noteRow) noteRow.style.background = 'transparent';
          }, 500);
        }
      }

      on(noteRow, 'click', handleNoteClick);
      on(noteRow, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleNoteClick(); }
      });

      noteList.appendChild(noteRow);
    });

    sidebar.appendChild(noteList);
    root.appendChild(sidebar);
    root.appendChild(contentPanel);
    container.appendChild(root);
  }

  function renderNoteContent(panel, note) {
    panel.innerHTML = '';

    const noteHeader = el('div');
    noteHeader.style.cssText = 'display:flex;align-items:center;justify-content:flex-end;padding:10px 16px;border-bottom:1px solid #2c2c2e;flex-shrink:0;';

    const shareBtn = el('button', 'app-action-btn secondary');
    shareBtn.style.cssText += 'font-size:12px;padding:5px 10px;';
    shareBtn.textContent = 'Share';
    noteHeader.appendChild(shareBtn);
    panel.appendChild(noteHeader);

    const noteBody = el('div');
    noteBody.style.cssText = 'flex:1;padding:20px 24px;overflow-y:auto;';

    const titleEl = el('div');
    titleEl.style.cssText = 'font-size:22px;font-weight:700;color:#fff;margin-bottom:6px;';
    titleEl.textContent = note.title || 'Untitled';

    const dateEl = el('div');
    dateEl.style.cssText = 'font-size:12px;color:#636366;margin-bottom:16px;';
    dateEl.textContent = note.date || 'Today';

    const bodyEl = el('div');
    bodyEl.style.cssText = 'font-size:15px;color:#e5e5ea;line-height:1.6;white-space:pre-wrap;';
    bodyEl.textContent = note.body || '';

    noteBody.appendChild(titleEl);
    noteBody.appendChild(dateEl);
    noteBody.appendChild(bodyEl);
    panel.appendChild(noteBody);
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

    const action = (stepConfig && stepConfig.action) || 'find_note';

    switch (action) {
      case 'write_note':
        renderWriteNote(container, stepConfig);
        break;
      case 'find_note':
        renderFindNote(container, stepConfig);
        break;
      default:
        renderFindNote(container, stepConfig);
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

  window.Apps.notes = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
