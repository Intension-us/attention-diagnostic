// === Docs App Renderer — js/apps/docs.js ===
// Simulated Google Docs for the Attention Diagnostic.
// Supports action types: find_section_comment
// Contract: window.Apps.docs.{ render, onAction, getMetrics, destroy }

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
  // RENDER: FIND_SECTION_COMMENT
  // ============================
  function renderFindSectionComment(container, stepConfig) {
    container.innerHTML = '';

    const sections = stepConfig.sections || [];
    const commentPlaceholder = stepConfig.commentPlaceholder || 'Add your comment...';

    // Header
    const header = el('div', 'app-header');
    header.style.cssText = 'display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #e0e0e0;background:#fff;';

    const docsLogo = el('div');
    docsLogo.style.cssText = 'width:24px;height:24px;background:#4285f4;border-radius:3px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;flex-shrink:0;';
    docsLogo.textContent = 'D';

    const titleEl = el('span', 'app-header-title');
    titleEl.style.cssText = 'font-size:16px;font-weight:500;color:#202124;';
    titleEl.textContent = stepConfig.window_title || 'Google Docs';

    header.appendChild(docsLogo);
    header.appendChild(titleEl);
    container.appendChild(header);

    // Toolbar (visual)
    const toolbar = el('div', 'docs-toolbar');
    toolbar.style.cssText = 'padding:6px 16px;border-bottom:1px solid #e0e0e0;background:#f8f9fa;display:flex;gap:16px;font-size:12px;color:#5f6368;';
    ['File', 'Edit', 'View', 'Insert', 'Format'].forEach(item => {
      const t = el('span');
      t.style.cssText = 'cursor:pointer;padding:2px 4px;border-radius:3px;';
      t.textContent = item;
      toolbar.appendChild(t);
    });
    container.appendChild(toolbar);

    // Document body
    const docBody = el('div', 'docs-body');
    docBody.style.cssText = 'flex:1;overflow-y:auto;padding:24px 40px;background:#f0f0f0;display:flex;flex-direction:column;align-items:center;';

    const page = el('div', 'docs-page');
    page.style.cssText = 'background:#fff;width:100%;max-width:680px;padding:40px 48px;box-shadow:0 1px 4px rgba(0,0,0,0.15);border-radius:2px;box-sizing:border-box;';

    // Doc title
    const docTitle = el('h2');
    docTitle.style.cssText = 'font-size:20px;font-weight:700;color:#202124;margin:0 0 24px;padding-bottom:12px;border-bottom:1px solid #e0e0e0;';
    docTitle.textContent = 'Q2 Planning Document';
    page.appendChild(docTitle);

    // Sections
    sections.forEach((section, idx) => {
      const sectionEl = el('div', 'docs-section');
      sectionEl.style.cssText = `margin-bottom:20px;padding:12px 14px;border-radius:4px;${section.isTarget ? 'border-left:3px solid #00d4aa;background:rgba(0,212,170,0.04);' : 'border-left:3px solid transparent;'}`;

      const sectionTitle = el('h3');
      sectionTitle.style.cssText = `font-size:15px;font-weight:600;color:${section.isTarget ? '#00897b' : '#202124'};margin:0 0 8px;`;
      sectionTitle.textContent = section.title || '';

      const sectionContent = el('p');
      sectionContent.style.cssText = 'font-size:14px;color:#3c4043;line-height:1.6;margin:0;';
      sectionContent.textContent = section.content || '';

      sectionEl.appendChild(sectionTitle);
      sectionEl.appendChild(sectionContent);

      // Comment area below target section
      if (section.isTarget) {
        const commentArea = el('div', 'docs-comment-area');
        commentArea.style.cssText = 'margin-top:14px;border-top:1px solid rgba(0,212,170,0.2);padding-top:12px;';

        const commentLabel = el('div');
        commentLabel.style.cssText = 'font-size:12px;font-weight:600;color:#00897b;margin-bottom:6px;';
        commentLabel.textContent = 'Add a comment';

        const textarea = el('textarea', 'app-text-input');
        textarea.style.cssText = 'width:100%;box-sizing:border-box;border:1px solid #dadce0;border-radius:4px;padding:8px 10px;font-size:13px;resize:vertical;min-height:64px;outline:none;font-family:inherit;line-height:1.5;color:#3c4043;';
        textarea.placeholder = commentPlaceholder;
        textarea.setAttribute('aria-label', 'Comment on Section 3');

        on(textarea, 'focus', () => {
          textarea.style.borderColor = '#1a73e8';
          textarea.style.boxShadow = '0 0 0 2px rgba(26,115,232,0.15)';
        });
        on(textarea, 'blur', () => {
          textarea.style.borderColor = '#dadce0';
          textarea.style.boxShadow = 'none';
        });

        const btnRow = el('div');
        btnRow.style.cssText = 'display:flex;justify-content:flex-end;margin-top:8px;gap:8px;';

        const cancelBtn = el('button');
        cancelBtn.style.cssText = 'padding:6px 14px;border:1px solid #dadce0;border-radius:4px;background:#fff;font-size:13px;cursor:pointer;color:#3c4043;';
        cancelBtn.textContent = 'Cancel';

        const commentBtn = el('button', 'app-action-btn');
        commentBtn.style.cssText = 'padding:6px 16px;border:none;border-radius:4px;background:#1a73e8;color:#fff;font-size:13px;font-weight:500;cursor:pointer;';
        commentBtn.textContent = 'Comment';

        on(commentBtn, 'click', () => {
          _clicks++;
          const text = textarea.value.trim();
          commentBtn.style.background = '#00d4aa';
          fireAction({ commented: true, section: section.title, text });
        });

        on(cancelBtn, 'click', () => {
          _clicks++;
          textarea.value = '';
        });

        commentArea.appendChild(commentLabel);
        commentArea.appendChild(textarea);
        commentArea.appendChild(btnRow);
        btnRow.appendChild(cancelBtn);
        btnRow.appendChild(commentBtn);
        sectionEl.appendChild(commentArea);

        // Focus the textarea after render
        setTimeout(() => textarea.focus(), 100);
      } else {
        // Wrong section click → error flash
        on(sectionEl, 'click', () => {
          _clicks++;
          _errors++;
          const origBorder = sectionEl.style.borderLeft;
          sectionEl.style.borderLeft = '3px solid rgba(224,30,90,0.6)';
          sectionEl.style.background = 'rgba(224,30,90,0.05)';
          setTimeout(() => {
            sectionEl.style.borderLeft = origBorder;
            sectionEl.style.background = '';
          }, 500);
        });
      }

      page.appendChild(sectionEl);
    });

    docBody.appendChild(page);
    container.appendChild(docBody);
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

    const action = (stepConfig && stepConfig.action) || 'find_section_comment';

    switch (action) {
      case 'find_section_comment':
        renderFindSectionComment(container, stepConfig);
        break;
      default:
        renderFindSectionComment(container, stepConfig);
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
  window.Apps.docs = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
