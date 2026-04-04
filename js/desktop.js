// === DESKTOP ENVIRONMENT — desktop.js ===
// Mac desktop emulator. Exposes window.Desktop.
// Renders: menubar, task instruction bar, wallpaper, main window,
// background window, dock, notification layer, transition overlay.

'use strict';

(function() {
  // ============================
  // STATE
  // ============================
  let _container = null;
  let _clockInterval = null;

  // DOM refs
  let _menubarAppName = null;
  let _menubarClock = null;
  let _taskbarText = null;
  let _mainWindow = null;
  let _mainWindowTitle = null;
  let _mainWindowBody = null;
  let _bgWindow = null;
  let _bgWindowTitle = null;
  let _bgWindowBody = null;
  let _dock = null;
  let _dockIcons = {}; // appName -> { wrap, badge, dot }
  let _notifContainer = null;
  let _transitionEl = null;

  // ============================
  // HELPERS
  // ============================
  function el(tag, cls, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.assign(e, attrs);
    return e;
  }

  function svgIconEl(appName, size) {
    const div = el('div');
    div.style.cssText = `width:${size}px;height:${size}px;border-radius:${Math.round(size * 0.25)}px;overflow:hidden;`;
    div.innerHTML = window.AppIcons ? window.AppIcons.get(appName) : '';
    return div;
  }

  function clockString() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function batteryString() {
    // Static placeholder; Battery API async and optional
    return '85%';
  }

  // ============================
  // RENDER
  // ============================
  function render(container, personaApps) {
    _container = container;
    _container.innerHTML = '';
    _container.style.position = 'relative';

    const root = el('div', 'desktop-root');
    _container.appendChild(root);

    // --- Menu Bar ---
    const menubar = el('div', 'desktop-menubar');
    root.appendChild(menubar);

    const left = el('div', 'menubar-left');
    menubar.appendChild(left);

    const apple = el('span', 'menubar-apple');
    apple.textContent = '\uF8FF'; // Apple logo approximation (or use  in some fonts)
    apple.innerHTML = '&#xF8FF;';
    left.appendChild(apple);

    _menubarAppName = el('span', 'menubar-app-name');
    _menubarAppName.textContent = 'Finder';
    left.appendChild(_menubarAppName);

    const menuItems = el('div', 'menubar-items');
    ['File', 'Edit', 'View'].forEach(item => {
      const s = el('span', 'menubar-item');
      s.textContent = item;
      menuItems.appendChild(s);
    });
    left.appendChild(menuItems);

    const right = el('div', 'menubar-right');
    menubar.appendChild(right);

    const wifi = el('span', 'menubar-wifi');
    wifi.innerHTML = '&#x1F4F6;'; // Wi-Fi symbol fallback
    wifi.textContent = ''; // Use CSS/unicode wifi symbol
    // Simple SVG wifi icon inline
    wifi.innerHTML = `<svg width="14" height="12" viewBox="0 0 14 12" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M7 9.5C7.55 9.5 8 9.95 8 10.5C8 11.05 7.55 11.5 7 11.5C6.45 11.5 6 11.05 6 10.5C6 9.95 6.45 9.5 7 9.5Z" fill="rgba(255,255,255,0.8)"/>
      <path d="M4.17 7.67C4.98 6.87 6.02 6.5 7 6.5C7.98 6.5 9.02 6.87 9.83 7.67" stroke="rgba(255,255,255,0.8)" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M2.05 5.55C3.41 4.19 5.17 3.5 7 3.5C8.83 3.5 10.59 4.19 11.95 5.55" stroke="rgba(255,255,255,0.8)" stroke-width="1.2" stroke-linecap="round"/>
    </svg>`;
    right.appendChild(wifi);

    const battery = el('span', 'menubar-battery');
    battery.textContent = batteryString();
    right.appendChild(battery);

    _menubarClock = el('span', 'menubar-clock');
    _menubarClock.textContent = clockString();
    right.appendChild(_menubarClock);

    // Start clock tick
    _clockInterval = setInterval(() => {
      if (_menubarClock) _menubarClock.textContent = clockString();
    }, 10000);

    // --- Task Instruction Bar ---
    const taskbar = el('div', 'desktop-taskbar');
    root.appendChild(taskbar);

    _taskbarText = el('span', 'taskbar-text');
    _taskbarText.textContent = 'Welcome';
    taskbar.appendChild(_taskbarText);

    // --- Background Window (hidden by default) ---
    _bgWindow = _buildWindow('bg-window', 'Slack — #general', null);
    _bgWindow.classList.add('bg-window');
    _bgWindowTitle = _bgWindow.querySelector('.window-title');
    _bgWindowBody = _bgWindow.querySelector('.window-body');
    root.appendChild(_bgWindow);

    // --- Main Window ---
    _mainWindow = _buildWindow('main-window', 'Finder', null);
    _mainWindowTitle = _mainWindow.querySelector('.window-title');
    _mainWindowBody = _mainWindow.querySelector('.window-body');
    root.appendChild(_mainWindow);

    // --- Notification container ---
    _notifContainer = el('div', 'desktop-notifications');
    root.appendChild(_notifContainer);

    // --- Dock ---
    _dock = el('div', 'desktop-dock');
    root.appendChild(_dock);
    _buildDock(personaApps || []);

    return root;
  }

  function _buildWindow(extraClass, title, content) {
    const win = el('div', `desktop-window ${extraClass || ''}`);

    const titlebar = el('div', 'window-titlebar');
    win.appendChild(titlebar);

    const dots = el('div', 'window-dots');
    ['close', 'min', 'max'].forEach(d => {
      const dot = el('span', `window-dot ${d}`);
      dots.appendChild(dot);
    });
    titlebar.appendChild(dots);

    const titleEl = el('span', 'window-title');
    titleEl.textContent = title || '';
    titlebar.appendChild(titleEl);

    const body = el('div', 'window-body');
    if (content) body.innerHTML = content;
    win.appendChild(body);

    return win;
  }

  function _buildDock(personaApps) {
    _dock.innerHTML = '';
    _dockIcons = {};

    const apps = personaApps.length > 0 ? personaApps.slice(0, 8) : [
      'mail', 'slack', 'calendar', 'docs', 'messages', 'browser', 'notes', 'portal'
    ];

    apps.forEach(appName => {
      const wrap = el('div', 'dock-icon-wrap');
      wrap.dataset.label = _capitalize(appName);
      wrap.dataset.app = appName;

      const iconWrap = el('div', 'dock-icon');
      if (window.AppIcons) {
        iconWrap.innerHTML = window.AppIcons.get(appName);
      } else {
        iconWrap.style.cssText = 'width:44px;height:44px;background:#333;border-radius:11px;';
      }
      wrap.appendChild(iconWrap);

      const dot = el('span', 'dock-dot');
      wrap.appendChild(dot);

      _dockIcons[appName] = { wrap, dot, badge: null };
      _dock.appendChild(wrap);
    });
  }

  // ============================
  // PUBLIC API
  // ============================

  /**
   * openApp(appName, windowTitle)
   * Updates menubar app name, main window title, bounces dock icon.
   * Returns the window body element for apps to render into.
   */
  function openApp(appName, windowTitle) {
    if (_menubarAppName) {
      _menubarAppName.textContent = _capitalize(appName);
    }
    if (_mainWindowTitle) {
      _mainWindowTitle.textContent = windowTitle || _capitalize(appName);
    }
    // Bounce the dock icon
    const entry = _dockIcons[appName];
    if (entry) {
      entry.wrap.classList.remove('bouncing');
      // Force reflow to restart animation
      void entry.wrap.offsetWidth;
      entry.wrap.classList.add('bouncing');
      entry.wrap.addEventListener('animationend', () => {
        entry.wrap.classList.remove('bouncing');
      }, { once: true });
      entry.dot.style.display = 'block';
    }
    return _mainWindowBody;
  }

  /**
   * showBgWindow(title, contentHTML)
   * Reveals the background (dimmed) window with given title and HTML.
   */
  function showBgWindow(title, contentHTML) {
    if (!_bgWindow) return;
    if (_bgWindowTitle) _bgWindowTitle.textContent = title;
    if (_bgWindowBody && contentHTML) _bgWindowBody.innerHTML = contentHTML;
    _bgWindow.classList.add('visible');
  }

  /**
   * hideBgWindow()
   */
  function hideBgWindow() {
    if (_bgWindow) _bgWindow.classList.remove('visible');
  }

  /**
   * setTaskInstruction(text)
   */
  function setTaskInstruction(text) {
    if (_taskbarText) _taskbarText.textContent = text;
  }

  /**
   * updateBadge(appName, count)
   * Shows/updates badge count on dock icon, bounces icon.
   */
  function updateBadge(appName, count) {
    const entry = _dockIcons[appName];
    if (!entry) return;

    if (count <= 0) {
      if (entry.badge) {
        entry.badge.remove();
        entry.badge = null;
      }
      return;
    }

    if (!entry.badge) {
      entry.badge = el('span', 'dock-badge');
      entry.wrap.appendChild(entry.badge);
    }
    entry.badge.textContent = count > 99 ? '99+' : String(count);

    // Bounce
    entry.wrap.classList.remove('bouncing');
    void entry.wrap.offsetWidth;
    entry.wrap.classList.add('bouncing');
    entry.wrap.addEventListener('animationend', () => {
      entry.wrap.classList.remove('bouncing');
    }, { once: true });
  }

  /**
   * showNotification(config, onClickCallback)
   * config: { app, from, preview, overlay, persistent, category }
   * Auto-dismisses after 7s (30s if persistent).
   */
  function showNotification(config, onClickCallback) {
    if (!_notifContainer) return;

    const card = el('div', 'notification-card');

    // Icon
    const iconWrap = el('div', 'notif-icon');
    if (window.AppIcons) {
      iconWrap.innerHTML = window.AppIcons.get(config.app || 'mail');
    }
    card.appendChild(iconWrap);

    // Content
    const content = el('div', 'notif-content');

    const header = el('div', 'notif-header');
    const appName = el('span', 'notif-app-name');
    appName.textContent = _capitalize(config.app || 'Notification');
    const timeEl = el('span', 'notif-time');
    timeEl.textContent = 'now';
    header.appendChild(appName);
    header.appendChild(timeEl);
    content.appendChild(header);

    if (config.from) {
      const from = el('div', 'notif-from');
      from.textContent = config.from;
      content.appendChild(from);
    }

    if (config.preview) {
      const preview = el('div', 'notif-preview');
      preview.textContent = config.preview;
      content.appendChild(preview);
    }

    card.appendChild(content);

    // Click handler
    card.addEventListener('click', () => {
      _dismissNotification(card);
      if (typeof onClickCallback === 'function') onClickCallback(config);
    });

    _notifContainer.appendChild(card);

    // Auto-dismiss
    const delay = config.persistent ? 30000 : 7000;
    const timer = setTimeout(() => _dismissNotification(card), delay);
    card._dismissTimer = timer;

    // Update dock badge
    if (config.app) {
      const entry = _dockIcons[config.app];
      if (entry) {
        const current = entry.badge ? parseInt(entry.badge.textContent) || 0 : 0;
        updateBadge(config.app, current + 1);
      }
    }

    return card;
  }

  function _dismissNotification(card) {
    if (!card || !card.parentNode) return;
    clearTimeout(card._dismissTimer);
    card.classList.add('dismissing');
    card.addEventListener('animationend', () => card.remove(), { once: true });
    // Fallback
    setTimeout(() => { if (card.parentNode) card.remove(); }, 400);
  }

  /**
   * showCallOverlay(config, onClickCallback)
   * config: { caller, app }
   * Auto-dismisses after 12s.
   */
  function showCallOverlay(config, onClickCallback) {
    if (!_notifContainer) return;

    const overlay = el('div', 'desktop-call-overlay');

    // App icon
    const iconWrap = el('div', 'call-icon');
    if (window.AppIcons) {
      iconWrap.innerHTML = window.AppIcons.get(config.app || 'facetime');
    }
    overlay.appendChild(iconWrap);

    const labelEl = el('div', 'call-label');
    labelEl.textContent = 'Incoming Call';
    overlay.appendChild(labelEl);

    const callerEl = el('div', 'call-caller');
    callerEl.textContent = config.caller || 'Unknown';
    overlay.appendChild(callerEl);

    const actions = el('div', 'call-actions');

    const declineWrap = el('div', 'call-btn-wrap');
    const declineBtn = el('button', 'call-btn decline');
    declineBtn.innerHTML = '&#x260E;'; // phone icon
    declineBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="white">
      <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
    </svg>`;
    declineBtn.addEventListener('click', () => {
      overlay.remove();
      clearTimeout(overlay._timer);
    });
    const declineLabel = el('span', 'call-btn-label');
    declineLabel.textContent = 'Decline';
    declineWrap.appendChild(declineBtn);
    declineWrap.appendChild(declineLabel);

    const acceptWrap = el('div', 'call-btn-wrap');
    const acceptBtn = el('button', 'call-btn accept');
    acceptBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="white">
      <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1L6.6 10.8z"/>
    </svg>`;
    acceptBtn.addEventListener('click', () => {
      overlay.remove();
      clearTimeout(overlay._timer);
      if (typeof onClickCallback === 'function') onClickCallback(config);
    });
    const acceptLabel = el('span', 'call-btn-label');
    acceptLabel.textContent = 'Accept';
    acceptWrap.appendChild(acceptBtn);
    acceptWrap.appendChild(acceptLabel);

    actions.appendChild(declineWrap);
    actions.appendChild(acceptWrap);
    overlay.appendChild(actions);

    // Append to root (sibling of notification container)
    const root = _container ? _container.querySelector('.desktop-root') : document.body;
    root.appendChild(overlay);

    overlay._timer = setTimeout(() => {
      if (overlay.parentNode) overlay.remove();
    }, 12000);

    return overlay;
  }

  /**
   * clearNotifications()
   * Remove all notification cards and call overlays.
   */
  function clearNotifications() {
    if (_notifContainer) {
      Array.from(_notifContainer.children).forEach(c => {
        clearTimeout(c._dismissTimer);
        c.remove();
      });
    }
    const root = _container ? _container.querySelector('.desktop-root') : null;
    if (root) {
      root.querySelectorAll('.desktop-call-overlay').forEach(el => {
        clearTimeout(el._timer);
        el.remove();
      });
    }
  }

  /**
   * showTransition(text, durationMs)
   * Full-screen overlay with text, waits durationMs, then fades out.
   * Returns a Promise that resolves when done.
   */
  function showTransition(text, durationMs) {
    return new Promise(resolve => {
      const root = _container ? _container.querySelector('.desktop-root') : document.body;

      // Remove any existing transition
      if (_transitionEl && _transitionEl.parentNode) {
        _transitionEl.remove();
      }

      _transitionEl = el('div', 'desktop-transition');
      const textEl = el('div', 'transition-text');
      textEl.textContent = text;
      _transitionEl.appendChild(textEl);
      root.appendChild(_transitionEl);

      const holdMs = typeof durationMs === 'number' ? durationMs : 2000;

      setTimeout(() => {
        if (!_transitionEl) { resolve(); return; }
        _transitionEl.classList.add('fading-out');
        _transitionEl.addEventListener('animationend', () => {
          if (_transitionEl && _transitionEl.parentNode) _transitionEl.remove();
          _transitionEl = null;
          resolve();
        }, { once: true });
        // Fallback resolve
        setTimeout(resolve, 500);
      }, holdMs);
    });
  }

  /**
   * getWindowBody()
   * Get the main window body element.
   */
  function getWindowBody() {
    return _mainWindowBody;
  }

  /**
   * setAmbience(timeOfDay)
   * Applies a subtle CSS filter to the phase container to simulate
   * warm morning → cool evening ambient shift across experience phases.
   * timeOfDay: 'morning' | 'afternoon' | 'evening'
   */
  function setAmbience(timeOfDay) {
    const container = document.querySelector('#phase-experience');
    if (!container) return;

    const filters = {
      morning: 'brightness(1) saturate(1)',
      afternoon: 'brightness(0.95) saturate(0.9) hue-rotate(5deg)',
      evening: 'brightness(0.85) saturate(0.8) hue-rotate(10deg)'
    };

    container.style.transition = 'filter 2s ease';
    container.style.filter = filters[timeOfDay] || filters.morning;
  }

  /**
   * destroy()
   * Cleanup: stop clock, clear refs.
   */
  function destroy() {
    if (_clockInterval) {
      clearInterval(_clockInterval);
      _clockInterval = null;
    }
    clearNotifications();
    _container = null;
    _menubarAppName = null;
    _menubarClock = null;
    _taskbarText = null;
    _mainWindow = null;
    _mainWindowTitle = null;
    _mainWindowBody = null;
    _bgWindow = null;
    _bgWindowTitle = null;
    _bgWindowBody = null;
    _dock = null;
    _dockIcons = {};
    _notifContainer = null;
    _transitionEl = null;
  }

  // ============================
  // UTILITY
  // ============================
  function _capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // ============================
  // EXPOSE
  // ============================
  window.Desktop = {
    render,
    openApp,
    showBgWindow,
    hideBgWindow,
    setTaskInstruction,
    updateBadge,
    showNotification,
    showCallOverlay,
    clearNotifications,
    showTransition,
    getWindowBody,
    setAmbience,
    destroy
  };
})();
