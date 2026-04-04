// === Messages App Renderer — js/apps/messages.js ===
// Simulated iMessage for the Attention Diagnostic.
// Supports action types: find_message | compose_reply
// Contract: window.Apps.messages.{ render, onAction, getMetrics, destroy }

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
  // RENDER: FIND_MESSAGE
  // ============================
  function renderFindMessage(container, stepConfig) {
    container.innerHTML = '';

    const contact = stepConfig.contact || 'Alex Chen';
    const messages = stepConfig.messages || [];
    const target = stepConfig.target || {};

    // Root layout
    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    // Header bar
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 16px;background:#f5f5f7;border-bottom:1px solid #ddd;flex-shrink:0;';

    const backChevron = el('span');
    backChevron.style.cssText = 'font-size:18px;color:#007AFF;cursor:pointer;line-height:1;';
    backChevron.textContent = '‹';

    const avatarCircle = el('div');
    avatarCircle.style.cssText = 'width:36px;height:36px;border-radius:50%;background:#007AFF;display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px;font-weight:600;flex-shrink:0;';
    avatarCircle.textContent = (contact || '?').trim()[0].toUpperCase();

    const contactName = el('div');
    contactName.style.cssText = 'font-size:16px;font-weight:600;color:#1c1c1e;flex:1;';
    contactName.textContent = contact;

    const detailBtn = el('span');
    detailBtn.style.cssText = 'font-size:13px;color:#007AFF;cursor:pointer;';
    detailBtn.textContent = 'Details';

    header.appendChild(backChevron);
    header.appendChild(avatarCircle);
    header.appendChild(contactName);
    header.appendChild(detailBtn);
    root.appendChild(header);

    // Messages scroll area
    const msgArea = el('div');
    msgArea.style.cssText = 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:6px;';

    // Date grouping header
    const dateLabel = el('div');
    dateLabel.style.cssText = 'text-align:center;font-size:11px;color:#8e8e93;font-weight:500;margin:4px 0 10px;';
    dateLabel.textContent = 'Today 10:15 AM';
    msgArea.appendChild(dateLabel);

    // Build message list: non-targets first, then target
    const allMessages = [
      ...(messages || []).map(m => ({ ...m, _isTarget: false })),
      { ...target, _isTarget: true }
    ];

    allMessages.forEach((msg, i) => {
      const isMe = msg.side === 'me';
      const isTgt = msg._isTarget;

      const row = el('div');
      row.style.cssText = `display:flex;flex-direction:column;align-items:${isMe ? 'flex-end' : 'flex-start'};margin-bottom:2px;`;

      const bubble = el('div');
      bubble.style.cssText = [
        'display:inline-block;max-width:72%;padding:9px 13px;',
        `border-radius:${isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px'};`,
        `background:${isMe ? '#007AFF' : '#e5e5ea'};`,
        `color:${isMe ? '#fff' : '#1c1c1e'};`,
        'font-size:15px;line-height:1.4;cursor:',
        isTgt ? 'pointer' : 'default',
        ';',
        isTgt && !isMe ? 'box-shadow:0 0 0 2px rgba(0,122,255,0.25);' : ''
      ].join('');
      bubble.textContent = msg.text || '';

      if (isTgt) {
        bubble.setAttribute('tabindex', '0');
        bubble.setAttribute('role', 'button');
        bubble.setAttribute('aria-label', `Target message: ${msg.text}`);

        function handleTarget() {
          _clicks++;
          bubble.style.boxShadow = '0 0 0 3px rgba(0,212,170,0.6)';
          fireAction({ found: true, text: msg.text });
        }

        on(bubble, 'click', handleTarget);
        on(bubble, 'keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleTarget(); }
        });
      }

      row.appendChild(bubble);

      // Timestamp
      if (msg.time) {
        const ts = el('div');
        ts.style.cssText = 'font-size:11px;color:#8e8e93;margin-top:2px;padding:0 4px;';
        ts.textContent = msg.time;
        row.appendChild(ts);
      }

      msgArea.appendChild(row);
    });

    // Read receipt
    const readReceipt = el('div');
    readReceipt.style.cssText = 'text-align:right;font-size:11px;color:#8e8e93;padding-right:4px;margin-top:2px;';
    readReceipt.textContent = 'Read 10:23 AM';
    msgArea.appendChild(readReceipt);

    // Typing indicator
    const typing = el('div');
    typing.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:6px;';
    const typingBubble = el('div');
    typingBubble.style.cssText = 'background:#e5e5ea;border-radius:18px 18px 18px 4px;padding:9px 14px;display:flex;gap:4px;align-items:center;';
    for (let d = 0; d < 3; d++) {
      const dot = el('span');
      dot.style.cssText = `width:6px;height:6px;border-radius:50%;background:#8e8e93;display:inline-block;animation:typing-dot 1.2s ${d * 0.2}s infinite ease-in-out;`;
      typingBubble.appendChild(dot);
    }
    typing.appendChild(typingBubble);
    msgArea.appendChild(typing);

    root.appendChild(msgArea);

    // Typing animation style
    if (!document.getElementById('msg-typing-style')) {
      const style = document.createElement('style');
      style.id = 'msg-typing-style';
      style.textContent = '@keyframes typing-dot{0%,80%,100%{transform:scale(0.7);opacity:0.5}40%{transform:scale(1);opacity:1}}';
      document.head.appendChild(style);
    }

    // Input bar (visual)
    const inputBar = el('div');
    inputBar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:10px 12px;background:#f5f5f7;border-top:1px solid #ddd;flex-shrink:0;';

    const cameraBtn = el('span');
    cameraBtn.style.cssText = 'font-size:22px;color:#007AFF;cursor:pointer;';
    cameraBtn.textContent = '⊕';

    const inputField = el('div');
    inputField.style.cssText = 'flex:1;border:1px solid #c7c7cc;border-radius:18px;padding:7px 14px;font-size:15px;color:#8e8e93;background:#fff;';
    inputField.textContent = 'iMessage';

    inputBar.appendChild(cameraBtn);
    inputBar.appendChild(inputField);
    root.appendChild(inputBar);

    container.appendChild(root);
  }

  // ============================
  // RENDER: COMPOSE_REPLY
  // ============================
  function renderCompose(container, stepConfig) {
    container.innerHTML = '';

    const contact = stepConfig.contact || 'Alex Chen';
    const messages = stepConfig.messages || [];

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    // Header
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 16px;background:#f5f5f7;border-bottom:1px solid #ddd;flex-shrink:0;';

    const avatarCircle = el('div');
    avatarCircle.style.cssText = 'width:36px;height:36px;border-radius:50%;background:#007AFF;display:flex;align-items:center;justify-content:center;color:#fff;font-size:15px;font-weight:600;';
    avatarCircle.textContent = (contact || '?').trim()[0].toUpperCase();

    const contactName = el('div');
    contactName.style.cssText = 'font-size:16px;font-weight:600;color:#1c1c1e;flex:1;';
    contactName.textContent = contact;

    header.appendChild(avatarCircle);
    header.appendChild(contactName);
    root.appendChild(header);

    // Message context
    const msgArea = el('div');
    msgArea.style.cssText = 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:6px;';

    const dateLabel = el('div');
    dateLabel.style.cssText = 'text-align:center;font-size:11px;color:#8e8e93;font-weight:500;margin:4px 0 10px;';
    dateLabel.textContent = 'Today 10:15 AM';
    msgArea.appendChild(dateLabel);

    messages.forEach(msg => {
      const isMe = msg.side === 'me';
      const row = el('div');
      row.style.cssText = `display:flex;flex-direction:column;align-items:${isMe ? 'flex-end' : 'flex-start'};margin-bottom:2px;`;
      const bubble = el('div');
      bubble.style.cssText = [
        'display:inline-block;max-width:72%;padding:9px 13px;',
        `border-radius:${isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px'};`,
        `background:${isMe ? '#007AFF' : '#e5e5ea'};`,
        `color:${isMe ? '#fff' : '#1c1c1e'};`,
        'font-size:15px;line-height:1.4;'
      ].join('');
      bubble.textContent = msg.text || '';
      row.appendChild(bubble);
      if (msg.time) {
        const ts = el('div');
        ts.style.cssText = 'font-size:11px;color:#8e8e93;margin-top:2px;padding:0 4px;';
        ts.textContent = msg.time;
        row.appendChild(ts);
      }
      msgArea.appendChild(row);
    });

    root.appendChild(msgArea);

    // Compose input bar
    const composeBar = el('div');
    composeBar.style.cssText = 'display:flex;align-items:flex-end;gap:8px;padding:8px 12px;background:#f5f5f7;border-top:1px solid #ddd;flex-shrink:0;';

    const textarea = el('textarea', 'app-text-input');
    textarea.rows = 2;
    textarea.placeholder = stepConfig.placeholder || 'iMessage';
    textarea.setAttribute('aria-label', 'Reply message');
    textarea.style.cssText += 'flex:1;border-radius:18px;padding:8px 14px;font-size:15px;resize:none;background:#fff;border:1px solid #c7c7cc;color:#1c1c1e;';
    if (stepConfig.prefill) textarea.value = stepConfig.prefill;

    const sendBtn = el('button');
    sendBtn.style.cssText = 'width:32px;height:32px;border-radius:50%;background:#007AFF;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;color:#fff;font-size:14px;font-weight:700;';
    sendBtn.textContent = '↑';
    sendBtn.setAttribute('aria-label', 'Send message');

    on(sendBtn, 'click', () => {
      _clicks++;
      const text = textarea.value.trim();
      sendBtn.style.background = '#34c759';
      setTimeout(() => { sendBtn.style.background = '#007AFF'; }, 300);
      fireAction({ text });
    });

    on(textarea, 'keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        _clicks++;
        const text = textarea.value.trim();
        fireAction({ text });
      }
    });

    composeBar.appendChild(textarea);
    composeBar.appendChild(sendBtn);
    root.appendChild(composeBar);

    container.appendChild(root);
    setTimeout(() => textarea.focus(), 50);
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
      case 'compose_reply':
        renderCompose(container, stepConfig);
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

  window.Apps.messages = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
