// === device-shell.js — Phone/Mac mock shell renderer ===
'use strict';

(function() {
  const { State } = window.App;

  function getCurrentTime() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    h = h % 12 || 12;
    return `${h}:${m}`;
  }

  function renderPhoneShell(container) {
    container.innerHTML = `
      <div class="phone-shell device-shell">
        <div class="phone-status-bar">
          <span class="time">${getCurrentTime()}</span>
          <span class="icons">
            <span>●●●●</span>
            <span>WiFi</span>
            <span>100%</span>
          </span>
        </div>
        <div class="task-bar" id="task-instruction"></div>
        <div class="phone-content" id="device-content"></div>
        <div class="phone-home-bar"></div>
        <div id="notification-layer"></div>
      </div>
    `;
  }

  function renderMacShell(container) {
    container.innerHTML = `
      <div class="mac-shell device-shell">
        <div class="mac-title-bar">
          <div class="mac-dot red"></div>
          <div class="mac-dot yellow"></div>
          <div class="mac-dot green"></div>
          <div class="mac-title-text">Mail</div>
        </div>
        <div class="task-bar" id="task-instruction"></div>
        <div class="mac-content" id="device-content"></div>
        <div id="notification-layer"></div>
      </div>
    `;
  }

  function renderShell(container) {
    _activeContainer = container;
    if (State.device === 'phone') {
      renderPhoneShell(container);
    } else {
      renderMacShell(container);
    }
  }

  // Track the active phase container for scoped DOM queries
  let _activeContainer = null;

  function renderNotification(notif, onClickCallback) {
    const layer = _activeContainer
      ? _activeContainer.querySelector('#notification-layer')
      : document.getElementById('notification-layer');
    if (!layer) return null;
    const isPhone = State.device === 'phone';

    if (notif.overlay) {
      return renderCallOverlay(notif, onClickCallback);
    }

    const el = document.createElement('div');
    el.className = isPhone ? 'phone-notification' : 'mac-notification';
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="notif-icon">${getAppEmoji(notif.app || notif.type)}</div>
      <div class="notif-body">
        <div class="notif-app">${notif.app || notif.type}</div>
        <div class="notif-title">${notif.from || notif.app || ''}</div>
        <div class="notif-preview">${notif.preview || ''}</div>
      </div>
      <div class="notif-time">now</div>
    `;

    notif._appearedAt = performance.now();
    el.addEventListener('click', () => {
      if (onClickCallback) onClickCallback(notif);
      el.remove();
    });

    const existing = layer.querySelectorAll(`.${isPhone ? 'phone' : 'mac'}-notification`);
    if (isPhone) {
      el.style.top = (existing.length * 70) + 'px';
    } else {
      el.style.top = (8 + existing.length * 70) + 'px';
    }

    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 8000);
    return el;
  }

  function renderCallOverlay(notif, onClickCallback) {
    const layer = _activeContainer
      ? _activeContainer.querySelector('#notification-layer')
      : document.getElementById('notification-layer');
    const isPhone = State.device === 'phone';

    const el = document.createElement('div');
    el.className = isPhone ? 'phone-call-overlay' : 'mac-call-overlay';
    el.innerHTML = isPhone ? `
      <div class="caller-name">${notif.from}</div>
      <div class="caller-label">Incoming Call</div>
      <div class="call-actions">
        <button class="call-btn decline" aria-label="Decline">✕</button>
        <button class="call-btn accept" aria-label="Accept">✓</button>
      </div>
    ` : `
      <div style="font-size: 14px; color: #888; margin-bottom: 4px;">Incoming Call</div>
      <div style="font-size: 20px; font-weight: 500; color: #fff; margin-bottom: 16px;">${notif.from}</div>
      <div class="call-actions" style="display:flex;gap:12px;justify-content:center;">
        <button class="call-btn decline" style="width:40px;height:40px;font-size:16px;" aria-label="Decline">✕</button>
        <button class="call-btn accept" style="width:40px;height:40px;font-size:16px;" aria-label="Accept">✓</button>
      </div>
    `;

    notif._appearedAt = performance.now();
    el.querySelector('.decline').addEventListener('click', () => { el.remove(); });
    el.querySelector('.accept').addEventListener('click', () => {
      if (onClickCallback) onClickCallback(notif);
      el.remove();
    });

    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 10000);
    return el;
  }

  function renderBadge(notif) {
    return renderNotification({
      ...notif,
      preview: `${notif.count} new`,
      from: notif.app
    });
  }

  function clearNotifications() {
    const layer = _activeContainer
      ? _activeContainer.querySelector('#notification-layer')
      : document.getElementById('notification-layer');
    if (layer) layer.innerHTML = '';
  }

  function getAppEmoji(app) {
    const map = {
      'Messages': '💬', 'Mail': '✉️', 'Gmail': '✉️', 'email': '✉️',
      'Slack': '💼', 'Calendar': '📅', 'Instagram': '📸',
      'TikTok': '🎵', 'Twitter': '🐦', 'LinkedIn': '💼',
      'DoorDash': '🍔', 'Uber Eats': '🍔', 'Lyft': '🚗',
      'Spotify': '🎧', 'YouTube': '▶️', 'Chrome': '🌐',
      'FaceTime': '📱', 'Pinterest': '📌', 'Figma': '🎨',
      'Behance': '🎨', 'Discord': '💬', 'Snapchat': '👻',
      'News': '📰', 'text': '💬', 'call': '📱', 'badge': '🔴',
      'notification': '🔔', 'typing': '💬'
    };
    return map[app] || '🔔';
  }

  window.DeviceShell = {
    renderShell, renderNotification, renderBadge, renderCallOverlay,
    clearNotifications, getAppEmoji
  };
})();
