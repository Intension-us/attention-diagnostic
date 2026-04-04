// === Portal App Renderer — js/apps/portal.js ===
// Simulated university student portal for the Attention Diagnostic.
// Supports action types: find_assignment | check_grade | confirm_event
// Contract: window.Apps.portal.{ render, onAction, getMetrics, destroy }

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
  // SHARED: PORTAL HEADER
  // ============================
  function buildPortalHeader(subtitle) {
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:12px 20px;background:#6C5CE7;flex-shrink:0;';

    const left = el('div');
    const logoText = el('div');
    logoText.style.cssText = 'font-size:16px;font-weight:700;color:#fff;letter-spacing:0.02em;';
    logoText.textContent = 'MyUniversity Portal';
    const subText = el('div');
    subText.style.cssText = 'font-size:12px;color:rgba(255,255,255,0.7);margin-top:1px;';
    subText.textContent = subtitle || 'Student Dashboard';
    left.appendChild(logoText);
    left.appendChild(subText);

    const right = el('div');
    right.style.cssText = 'display:flex;align-items:center;gap:10px;';
    const userAvatar = el('div');
    userAvatar.style.cssText = 'width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,0.25);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;color:#fff;';
    userAvatar.textContent = 'J';
    const userName = el('div');
    userName.style.cssText = 'font-size:13px;color:rgba(255,255,255,0.9);';
    userName.textContent = 'Jamie Ross';
    right.appendChild(userName);
    right.appendChild(userAvatar);

    header.appendChild(left);
    header.appendChild(right);
    return header;
  }

  // ============================
  // SHARED: PORTAL NAV TABS
  // ============================
  function buildNavTabs(active) {
    const tabs = ['Dashboard', 'Courses', 'Grades', 'Calendar', 'Messages'];
    const nav = el('div');
    nav.style.cssText = 'display:flex;background:#fff;border-bottom:2px solid #e0deff;flex-shrink:0;padding:0 16px;overflow-x:auto;';
    tabs.forEach(tab => {
      const t = el('div');
      const isActive = tab === active;
      t.style.cssText = 'padding:10px 14px;font-size:13px;font-weight:' + (isActive ? '600' : '400') + ';color:' + (isActive ? '#6C5CE7' : '#636e72') + ';cursor:pointer;border-bottom:2px solid ' + (isActive ? '#6C5CE7' : 'transparent') + ';margin-bottom:-2px;white-space:nowrap;transition:color 0.1s;';
      t.textContent = tab;
      nav.appendChild(t);
    });
    return nav;
  }

  // ============================
  // STATUS BADGE
  // ============================
  function buildBadge(status) {
    const badge = el('span');
    const s = (status || '').toLowerCase();
    const colors = {
      submitted: { bg: 'rgba(0,184,148,0.12)', text: '#00b894', border: 'rgba(0,184,148,0.3)' },
      pending:   { bg: 'rgba(253,203,110,0.15)', text: '#e17055', border: 'rgba(253,203,110,0.4)' },
      late:      { bg: 'rgba(255,71,87,0.1)', text: '#ff4757', border: 'rgba(255,71,87,0.3)' },
      graded:    { bg: 'rgba(108,92,231,0.1)', text: '#6C5CE7', border: 'rgba(108,92,231,0.3)' }
    };
    const c = colors[s] || { bg: '#f2f2f7', text: '#636e72', border: '#dfe6e9' };
    badge.style.cssText = `display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;background:${c.bg};color:${c.text};border:1px solid ${c.border};white-space:nowrap;`;
    badge.textContent = status.charAt(0).toUpperCase() + status.slice(1);
    return badge;
  }

  // ============================
  // RENDER: FIND_ASSIGNMENT
  // ============================
  function renderFindAssignment(container, stepConfig) {
    container.innerHTML = '';

    const target = stepConfig.target || {};
    const decoys = stepConfig.decoys || [];
    const courses = stepConfig.courses || [];

    // Build flat assignment list: decoys + target, then shuffle
    const allAssignments = shuffle([
      { ...target, _isTarget: true },
      ...decoys.map(d => ({ ...d, _isTarget: false }))
    ]);

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#f8f7ff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    root.appendChild(buildPortalHeader('Assignments'));
    root.appendChild(buildNavTabs('Courses'));

    const content = el('div');
    content.style.cssText = 'flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:12px;';

    const pageTitle = el('div');
    pageTitle.style.cssText = 'font-size:18px;font-weight:700;color:#2d3436;margin-bottom:4px;';
    pageTitle.textContent = 'Upcoming Assignments';
    content.appendChild(pageTitle);

    const subtitle = el('div');
    subtitle.style.cssText = 'font-size:13px;color:#636e72;margin-bottom:8px;';
    subtitle.textContent = 'Spring 2026 · Click the target assignment to continue';
    content.appendChild(subtitle);

    allAssignments.forEach(assign => {
      const card = el('div');
      card.style.cssText = 'background:#fff;border-radius:10px;border:1px solid #e0deff;padding:14px 16px;cursor:pointer;transition:box-shadow 0.15s,transform 0.1s;display:flex;align-items:center;gap:14px;';
      card.setAttribute('tabindex', '0');
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', (assign.course || '') + ': ' + (assign.name || ''));

      on(card, 'mouseenter', () => { card.style.boxShadow = '0 4px 12px rgba(108,92,231,0.12)'; card.style.transform = 'translateY(-1px)'; });
      on(card, 'mouseleave', () => { card.style.boxShadow = 'none'; card.style.transform = 'none'; });

      // Course color strip
      const strip = el('div');
      strip.style.cssText = 'width:4px;border-radius:2px;align-self:stretch;flex-shrink:0;background:' + (assign.color || '#6C5CE7') + ';';
      card.appendChild(strip);

      const cardBody = el('div');
      cardBody.style.cssText = 'flex:1;min-width:0;';

      const courseLabel = el('div');
      courseLabel.style.cssText = 'font-size:11px;font-weight:600;color:#6C5CE7;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:3px;';
      courseLabel.textContent = assign.course || '';

      const assignName = el('div');
      assignName.style.cssText = 'font-size:15px;font-weight:600;color:#2d3436;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      assignName.textContent = assign.name || '';

      const assignMeta = el('div');
      assignMeta.style.cssText = 'font-size:12px;color:#636e72;margin-top:3px;display:flex;align-items:center;gap:10px;';
      const dueSpan = el('span');
      dueSpan.textContent = 'Due: ' + (assign.due || 'TBD');
      const ptSpan = el('span');
      ptSpan.textContent = (assign.points || '100') + ' pts';
      assignMeta.appendChild(dueSpan);
      assignMeta.appendChild(ptSpan);

      cardBody.appendChild(courseLabel);
      cardBody.appendChild(assignName);
      cardBody.appendChild(assignMeta);
      card.appendChild(cardBody);

      const badge = buildBadge(assign.status || 'pending');
      card.appendChild(badge);

      function handleClick() {
        _clicks++;
        if (assign._isTarget) {
          card.style.border = '2px solid #6C5CE7';
          card.style.background = '#f8f7ff';
          setTimeout(() => {
            fireAction({ found: true, name: assign.name, course: assign.course });
          }, 200);
        } else {
          _errors++;
          card.style.background = 'rgba(255,71,87,0.06)';
          card.style.border = '1px solid rgba(255,71,87,0.3)';
          setTimeout(() => {
            card.style.background = '#fff';
            card.style.border = '1px solid #e0deff';
          }, 500);
        }
      }

      on(card, 'click', handleClick);
      on(card, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); }
      });

      content.appendChild(card);
    });

    root.appendChild(content);
    container.appendChild(root);
  }

  // ============================
  // RENDER: CHECK_GRADE
  // ============================
  function renderCheckGrade(container, stepConfig) {
    container.innerHTML = '';

    const target = stepConfig.target || {};
    const rows = stepConfig.rows || [];

    // Build rows, inserting target at a semi-random position
    const allRows = shuffle([
      { ...target, _isTarget: true },
      ...rows.map(r => ({ ...r, _isTarget: false }))
    ]);

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#f8f7ff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    root.appendChild(buildPortalHeader('Grades'));
    root.appendChild(buildNavTabs('Grades'));

    const content = el('div');
    content.style.cssText = 'flex:1;overflow-y:auto;padding:16px 20px;';

    const pageTitle = el('div');
    pageTitle.style.cssText = 'font-size:18px;font-weight:700;color:#2d3436;margin-bottom:4px;';
    pageTitle.textContent = 'Grade Report';
    content.appendChild(pageTitle);
    const pageSub = el('div');
    pageSub.style.cssText = 'font-size:13px;color:#636e72;margin-bottom:14px;';
    pageSub.textContent = 'Spring 2026 · Click the target grade cell';
    content.appendChild(pageSub);

    // Table
    const tableWrap = el('div');
    tableWrap.style.cssText = 'background:#fff;border-radius:10px;border:1px solid #e0deff;overflow:hidden;';

    const table = el('table', 'spreadsheet-grid');
    table.style.cssText = 'width:100%;border-collapse:collapse;font-size:13px;';

    const thead = el('thead');
    const headerRow = el('tr');
    ['Course', 'Assignment', 'Score', 'Grade', 'Status'].forEach(h => {
      const th = el('th');
      th.style.cssText = 'background:#f8f7ff;color:#6C5CE7;font-weight:600;padding:10px 14px;border-bottom:2px solid #e0deff;text-align:left;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;';
      th.textContent = h;
      headerRow.appendChild(th);
    });
    thead.appendChild(headerRow);
    table.appendChild(thead);

    const tbody = el('tbody');

    allRows.forEach(row => {
      const tr = el('tr');
      tr.style.cssText = 'border-bottom:1px solid #f0eeff;transition:background 0.1s;cursor:' + (row._isTarget ? 'pointer' : 'default') + ';';

      if (row._isTarget) {
        on(tr, 'mouseenter', () => { tr.style.background = 'rgba(108,92,231,0.06)'; });
        on(tr, 'mouseleave', () => { tr.style.background = 'transparent'; });
      }

      const cells = [
        { value: row.course || '', bold: true },
        { value: row.name || '' },
        { value: row.score || '' },
        { value: row.grade || '', color: gradeColor(row.grade) },
        { value: row.status || '' }
      ];

      cells.forEach((cellData, ci) => {
        const td = el('td');
        td.style.cssText = 'padding:10px 14px;color:' + (cellData.color || (cellData.bold ? '#2d3436' : '#636e72')) + ';font-weight:' + (cellData.bold ? '600' : '400') + ';';

        if (ci === 3 && row._isTarget) {
          // Grade cell is the target
          td.style.cssText += 'cursor:pointer;outline:2px dashed rgba(108,92,231,0.4);border-radius:4px;font-weight:700;font-size:15px;';
          td.setAttribute('tabindex', '0');
          td.setAttribute('role', 'button');
          td.setAttribute('aria-label', 'Grade: ' + cellData.value);

          function handleGradeClick(e) {
            e.stopPropagation();
            _clicks++;
            td.style.background = 'rgba(108,92,231,0.12)';
            td.style.outline = '2px solid #6C5CE7';
            fireAction({ found: true, grade: row.grade, course: row.course, name: row.name });
          }

          on(td, 'click', handleGradeClick);
          on(td, 'keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleGradeClick(e); }
          });
        } else if (row._isTarget) {
          // Other cells in target row — fire error
          on(td, 'click', () => {
            _clicks++;
            _errors++;
            tr.style.background = 'rgba(255,71,87,0.06)';
            setTimeout(() => { tr.style.background = 'transparent'; }, 500);
          });
        }

        td.textContent = cellData.value;
        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    tableWrap.appendChild(table);
    content.appendChild(tableWrap);

    root.appendChild(content);
    container.appendChild(root);
  }

  function gradeColor(grade) {
    if (!grade) return '#636e72';
    const g = grade.toUpperCase();
    if (g.startsWith('A')) return '#00b894';
    if (g.startsWith('B')) return '#0984e3';
    if (g.startsWith('C')) return '#fdcb6e';
    if (g.startsWith('D') || g.startsWith('F')) return '#ff7675';
    return '#636e72';
  }

  // ============================
  // RENDER: CONFIRM_EVENT
  // ============================
  function renderConfirmEvent(container, stepConfig) {
    container.innerHTML = '';

    const event = stepConfig.event || {};

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#f8f7ff;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    root.appendChild(buildPortalHeader('Calendar'));
    root.appendChild(buildNavTabs('Calendar'));

    const content = el('div');
    content.style.cssText = 'flex:1;overflow-y:auto;padding:16px 20px;display:flex;flex-direction:column;gap:14px;';

    // Back link
    const backLink = el('div');
    backLink.style.cssText = 'font-size:13px;color:#6C5CE7;cursor:pointer;display:flex;align-items:center;gap:4px;';
    backLink.innerHTML = '\u2039 <span>Back to Calendar</span>';
    content.appendChild(backLink);

    // Event card
    const card = el('div');
    card.style.cssText = 'background:#fff;border-radius:12px;border:1px solid #e0deff;overflow:hidden;';

    // Color header strip
    const colorBar = el('div');
    colorBar.style.cssText = 'height:6px;background:' + (event.color || '#6C5CE7') + ';';
    card.appendChild(colorBar);

    const cardContent = el('div');
    cardContent.style.cssText = 'padding:20px;';

    const eventTitle = el('div');
    eventTitle.style.cssText = 'font-size:22px;font-weight:700;color:#2d3436;margin-bottom:6px;';
    eventTitle.textContent = event.title || 'Event';

    const eventOrganizer = el('div');
    eventOrganizer.style.cssText = 'font-size:13px;color:#636e72;margin-bottom:16px;';
    eventOrganizer.textContent = 'Organized by ' + (event.organizer || 'Academic Affairs');

    cardContent.appendChild(eventTitle);
    cardContent.appendChild(eventOrganizer);

    // Info rows
    const infoItems = [
      { icon: '\uD83D\uDCC5', label: 'Date', value: event.date || 'April 10, 2026' },
      { icon: '\u23F0', label: 'Time', value: event.time || '2:00 PM – 4:00 PM' },
      { icon: '\uD83D\uDCCD', label: 'Location', value: event.location || 'Auditorium B, Main Campus' },
      { icon: '\uD83D\uDC65', label: 'Capacity', value: event.capacity || '120 seats · 47 remaining' }
    ];

    infoItems.forEach(item => {
      const row = el('div');
      row.style.cssText = 'display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid #f0eeff;';

      const iconWrap = el('div');
      iconWrap.style.cssText = 'width:32px;height:32px;border-radius:8px;background:#f0eeff;display:flex;align-items:center;justify-content:center;font-size:16px;flex-shrink:0;';
      iconWrap.textContent = item.icon;

      const infoText = el('div');
      infoText.style.cssText = 'flex:1;';
      const infoLabel = el('div');
      infoLabel.style.cssText = 'font-size:11px;font-weight:600;color:#b2bec3;text-transform:uppercase;letter-spacing:0.06em;';
      infoLabel.textContent = item.label;
      const infoValue = el('div');
      infoValue.style.cssText = 'font-size:14px;color:#2d3436;margin-top:2px;';
      infoValue.textContent = item.value;
      infoText.appendChild(infoLabel);
      infoText.appendChild(infoValue);

      row.appendChild(iconWrap);
      row.appendChild(infoText);
      cardContent.appendChild(row);
    });

    // Description
    if (event.description) {
      const descSection = el('div');
      descSection.style.cssText = 'margin-top:14px;';
      const descLabel = el('div');
      descLabel.style.cssText = 'font-size:12px;font-weight:600;color:#b2bec3;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;';
      descLabel.textContent = 'Description';
      const descText = el('div');
      descText.style.cssText = 'font-size:14px;color:#636e72;line-height:1.6;';
      descText.textContent = event.description;
      descSection.appendChild(descLabel);
      descSection.appendChild(descText);
      cardContent.appendChild(descSection);
    }

    card.appendChild(cardContent);
    content.appendChild(card);

    // Action buttons
    const actionsCard = el('div');
    actionsCard.style.cssText = 'background:#fff;border-radius:12px;border:1px solid #e0deff;padding:16px 20px;display:flex;gap:10px;';

    const confirmBtn = el('button', 'app-action-btn');
    confirmBtn.textContent = 'Confirm Attendance';
    confirmBtn.setAttribute('aria-label', 'Confirm attendance');
    confirmBtn.style.cssText += 'flex:1;background:#6C5CE7;font-size:14px;padding:12px;border-radius:8px;';

    const maybeBtn = el('button', 'app-action-btn secondary');
    maybeBtn.textContent = 'Maybe';
    maybeBtn.style.cssText += 'padding:12px 16px;border-radius:8px;border-color:rgba(108,92,231,0.4);color:#6C5CE7;';

    on(confirmBtn, 'click', () => {
      _clicks++;
      confirmBtn.textContent = '\u2713 Confirmed!';
      confirmBtn.style.background = '#00b894';
      setTimeout(() => {
        fireAction({ confirmed: true, title: event.title, date: event.date });
      }, 400);
    });

    on(confirmBtn, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); _clicks++; fireAction({ confirmed: true, title: event.title }); }
    });

    actionsCard.appendChild(confirmBtn);
    actionsCard.appendChild(maybeBtn);
    content.appendChild(actionsCard);

    root.appendChild(content);
    container.appendChild(root);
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

    const action = (stepConfig && stepConfig.action) || 'find_assignment';

    switch (action) {
      case 'find_assignment':
        renderFindAssignment(container, stepConfig);
        break;
      case 'check_grade':
        renderCheckGrade(container, stepConfig);
        break;
      case 'confirm_event':
        renderConfirmEvent(container, stepConfig);
        break;
      default:
        renderFindAssignment(container, stepConfig);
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

  window.Apps.portal = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
