// === Slack App Renderer — js/apps/slack.js ===
// Simulated Slack for the Attention Diagnostic.
// Supports action types: find_message
// Contract: window.Apps.slack.{ render, onAction, getMetrics, destroy }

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

  function avatarInitial(name) {
    return (name || '?').trim()[0].toUpperCase();
  }

  function fireAction(data) {
    if (typeof _actionCallback === 'function') {
      _actionCallback(data);
    }
  }

  // ============================
  // RENDER: FIND_MESSAGE
  // ============================
  function renderFindMessage(container, stepConfig) {
    container.innerHTML = '';

    // Root layout: sidebar + main
    const root = el('div', 'slack-root');
    root.style.cssText = 'display:flex;height:100%;overflow:hidden;';

    // --- Sidebar ---
    const sidebar = el('div', 'slack-sidebar');
    sidebar.style.cssText = 'width:200px;min-width:160px;background:#3f0e40;color:#d1c4e9;display:flex;flex-direction:column;flex-shrink:0;overflow:hidden;';

    const workspaceName = el('div', 'slack-workspace-name');
    workspaceName.style.cssText = 'padding:14px 12px 10px;font-weight:700;font-size:14px;color:#fff;border-bottom:1px solid rgba(255,255,255,0.1);';
    workspaceName.textContent = 'Acme Corp';
    sidebar.appendChild(workspaceName);

    const channels = [
      { name: '#general', active: false },
      { name: '#product', active: true },
      { name: '#engineering', active: false },
      { name: '#random', active: false }
    ];

    const channelSection = el('div', 'slack-channel-section');
    channelSection.style.cssText = 'padding:8px 0;';

    const sectionLabel = el('div', 'slack-section-label');
    sectionLabel.style.cssText = 'padding:4px 12px;font-size:11px;font-weight:600;color:rgba(209,196,233,0.6);text-transform:uppercase;letter-spacing:0.04em;';
    sectionLabel.textContent = 'Channels';
    channelSection.appendChild(sectionLabel);

    channels.forEach(ch => {
      const chEl = el('div', 'slack-channel-item');
      chEl.style.cssText = `padding:4px 12px;font-size:13px;cursor:pointer;border-radius:4px;margin:1px 4px;${ch.active ? 'background:rgba(255,255,255,0.15);color:#fff;font-weight:600;' : 'color:rgba(209,196,233,0.8);'}`;
      chEl.textContent = ch.name;
      channelSection.appendChild(chEl);
    });
    sidebar.appendChild(channelSection);

    const dmSection = el('div', 'slack-dm-section');
    dmSection.style.cssText = 'padding:8px 0;border-top:1px solid rgba(255,255,255,0.1);margin-top:auto;';
    const dmLabel = el('div');
    dmLabel.style.cssText = 'padding:4px 12px;font-size:11px;font-weight:600;color:rgba(209,196,233,0.6);text-transform:uppercase;letter-spacing:0.04em;';
    dmLabel.textContent = 'Direct Messages';
    dmSection.appendChild(dmLabel);
    ['Alex Rivera', 'Sarah Chen'].forEach(name => {
      const dm = el('div');
      dm.style.cssText = 'padding:4px 12px;font-size:13px;color:rgba(209,196,233,0.7);cursor:pointer;';
      dm.textContent = name;
      dmSection.appendChild(dm);
    });
    sidebar.appendChild(dmSection);

    root.appendChild(sidebar);

    // --- Main channel view ---
    const main = el('div', 'slack-main');
    main.style.cssText = 'flex:1;display:flex;flex-direction:column;background:#fff;overflow:hidden;';

    // Channel header
    const channelHeader = el('div', 'slack-channel-header');
    channelHeader.style.cssText = 'padding:12px 16px;border-bottom:1px solid #e8e8e8;display:flex;align-items:center;gap:8px;';
    const channelTitle = el('span');
    channelTitle.style.cssText = 'font-weight:700;font-size:15px;color:#1d1c1d;';
    channelTitle.textContent = '#product';
    const channelDesc = el('span');
    channelDesc.style.cssText = 'font-size:13px;color:#616061;';
    channelDesc.textContent = '· Product team updates';
    channelHeader.appendChild(channelTitle);
    channelHeader.appendChild(channelDesc);
    main.appendChild(channelHeader);

    // Messages list
    const messageList = el('div', 'slack-messages');
    messageList.style.cssText = 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:4px;';

    // Build all messages: target + others, target is most recent (top)
    const target = stepConfig.target || {};
    const others = stepConfig.messages || [];

    // Render others first (older), then target (newest)
    const allMessages = [
      ...others.map(m => ({ ...m, _isTarget: false })),
      { ...target, _isTarget: true, time: target.time || 'just now' }
    ];

    allMessages.forEach(msg => {
      const msgEl = buildMessage(msg, stepConfig);
      messageList.appendChild(msgEl);
    });

    main.appendChild(messageList);

    // Typing indicator
    const typingBar = el('div', 'slack-typing');
    typingBar.style.cssText = 'padding:4px 16px;font-size:12px;color:#616061;font-style:italic;border-top:1px solid #f0f0f0;';
    typingBar.textContent = 'Someone is typing...';
    main.appendChild(typingBar);

    // Input bar (visual only)
    const inputBar = el('div', 'slack-input-bar');
    inputBar.style.cssText = 'padding:10px 16px;border-top:1px solid #e8e8e8;';
    const inputField = el('div');
    inputField.style.cssText = 'border:1px solid #ddd;border-radius:8px;padding:8px 12px;font-size:13px;color:#aaa;background:#f9f9f9;';
    inputField.textContent = 'Message #product';
    inputBar.appendChild(inputField);
    main.appendChild(inputBar);

    root.appendChild(main);
    container.appendChild(root);

    // Wire target message clicks
    function buildMessage(msg, stepConfig) {
      const row = el('div', 'slack-message-row');
      row.style.cssText = 'display:flex;gap:10px;padding:6px 4px;border-radius:6px;cursor:default;';

      const avatar = el('div', 'slack-avatar');
      avatar.style.cssText = 'width:32px;height:32px;border-radius:6px;background:#4a154b;color:#fff;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;flex-shrink:0;';
      avatar.textContent = avatarInitial(msg.from);

      if (msg.from === 'Bot') {
        avatar.style.background = '#2eb67d';
        avatar.textContent = '⚡';
      }

      const body = el('div');
      body.style.cssText = 'flex:1;';

      const meta = el('div');
      meta.style.cssText = 'display:flex;align-items:baseline;gap:8px;margin-bottom:2px;';

      const fromEl = el('span');
      fromEl.style.cssText = 'font-weight:700;font-size:14px;color:#1d1c1d;';
      fromEl.textContent = msg.from || '';

      const timeEl = el('span');
      timeEl.style.cssText = 'font-size:11px;color:#616061;';
      timeEl.textContent = msg.time || '';

      meta.appendChild(fromEl);
      meta.appendChild(timeEl);
      body.appendChild(meta);

      const textEl = el('div');
      textEl.style.cssText = 'font-size:14px;color:#1d1c1d;line-height:1.5;';

      if (msg._isTarget && msg.hasLink && msg.linkText) {
        textEl.textContent = msg.text || '';
        const link = el('span', 'slack-link');
        link.style.cssText = 'color:#1264a3;text-decoration:underline;cursor:pointer;margin-left:4px;font-weight:500;';
        link.textContent = msg.linkText;

        on(link, 'click', (e) => {
          e.stopPropagation();
          _clicks++;
          link.style.background = 'rgba(18,100,163,0.1)';
          link.style.borderRadius = '3px';
          fireAction({ found: true, from: msg.from, linkText: msg.linkText });
        });

        textEl.appendChild(document.createTextNode(' '));
        textEl.appendChild(link);
      } else {
        textEl.textContent = msg.text || '';
      }

      body.appendChild(textEl);
      row.appendChild(avatar);
      row.appendChild(body);

      if (msg._isTarget) {
        row.style.cursor = 'pointer';
        row.style.background = 'rgba(18,100,163,0.04)';
        row.style.borderLeft = '3px solid #1264a3';
        row.style.paddingLeft = '8px';

        on(row, 'click', () => {
          _clicks++;
          row.style.background = 'rgba(18,100,163,0.12)';
          fireAction({ found: true, from: msg.from, text: msg.text });
        });
      } else {
        on(row, 'click', () => {
          _clicks++;
          _errors++;
          row.classList.remove('wrong');
          void row.offsetWidth;
          row.classList.add('wrong');
          // Brief red flash inline
          const origBg = row.style.background;
          row.style.background = 'rgba(224,30,90,0.1)';
          setTimeout(() => { row.style.background = origBg; }, 500);
        });
      }

      return row;
    }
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

    const action = (stepConfig && stepConfig.action) || 'find_message';

    switch (action) {
      case 'find_message':
        renderFindMessage(container, stepConfig);
        break;
      default:
        renderFindMessage(container, stepConfig);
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
  window.Apps.slack = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
