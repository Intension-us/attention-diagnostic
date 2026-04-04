# Attention Diagnostic v0.3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the attention diagnostic from a 25-second single-click quiz into a 2.5-minute multi-step emulator experience with 4 persona journeys, realistic notifications, doomscroll feed, chatbot debrief, and indie-game chronotype reveal cards.

**Architecture:** App renderer pattern — each simulated app (Gmail, Slack, Calendar, etc.) is a standalone module with a shared interface. Desktop/phone environments are independent container modules. Task runner sequences app steps from JSON config. Core systems (event bus, phase registry, scoring, canvas particles) carry forward from v0.2.

**Tech Stack:** Vanilla JS (zero dependencies), HTML/CSS, canvas for particles, iframes for real content embeds (Instagram oEmbed, YouTube)

**Spec:** `docs/superpowers/specs/2026-04-04-attention-diagnostic-v03-design.md`

---

## Build Order

5 phases, each produces testable working software:

1. **Foundation** (Tasks 1-4): Desktop environment, app contract, first app, task runner
2. **First Path** (Tasks 5-8): Knowledge Worker clean→light→cascade→recovery working end-to-end
3. **All Apps** (Tasks 9-12): Remaining 12 app renderers
4. **All Personas** (Tasks 13-16): Student, Creative (with doomscroll), General paths + distraction upgrade
5. **Reveal** (Tasks 17-20): Onboarding refactor, debrief chatbot, chronotype reveal, capture

---

### Task 1: Desktop Environment Module

**Files:**
- Create: `js/desktop.js`
- Create: `css/desktop.css`
- Create: `assets/icons/` (SVG app icons)
- Modify: `index.html`

This is the Mac emulator shell. Everything else renders inside it.

- [ ] **Step 1: Create SVG app icon set**

Create `assets/icons/` with inline SVG strings. We'll use a JS module to keep them together rather than separate files.

Create `js/app-icons.js`:

```js
// === app-icons.js — SVG app icon registry ===
'use strict';

(function() {
  // Simplified but recognizable app icons as inline SVG
  const ICONS = {
    mail: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#1E90FF"/><path d="M7 11l9 6 9-6" stroke="#fff" stroke-width="2" stroke-linecap="round"/><rect x="7" y="10" width="18" height="12" rx="2" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`,
    slack: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#4A154B"/><circle cx="12" cy="12" r="3" fill="#E01E5A"/><circle cx="20" cy="12" r="3" fill="#36C5F0"/><circle cx="12" cy="20" r="3" fill="#2EB67D"/><circle cx="20" cy="20" r="3" fill="#ECB22E"/></svg>`,
    calendar: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#fff"/><rect x="6" y="8" width="20" height="18" rx="2" fill="#EA4335"/><rect x="6" y="14" width="20" height="12" rx="0" fill="#fff"/><text x="16" y="24" text-anchor="middle" fill="#333" font-size="10" font-weight="700">${new Date().getDate()}</text></svg>`,
    docs: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#4285F4"/><rect x="9" y="6" width="14" height="20" rx="2" fill="#fff"/><line x1="12" y1="12" x2="20" y2="12" stroke="#4285F4" stroke-width="1.5"/><line x1="12" y1="16" x2="20" y2="16" stroke="#4285F4" stroke-width="1.5"/><line x1="12" y1="20" x2="17" y2="20" stroke="#4285F4" stroke-width="1.5"/></svg>`,
    messages: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#34C759"/><path d="M8 22V12a4 4 0 014-4h8a4 4 0 014 4v4a4 4 0 01-4 4h-6l-4 3v-3H8z" fill="#fff"/></svg>`,
    instagram: `<svg viewBox="0 0 32 32" fill="none"><defs><linearGradient id="ig" x1="0" y1="32" x2="32" y2="0"><stop stop-color="#FD5"/><stop offset=".5" stop-color="#FF543E"/><stop offset="1" stop-color="#C837AB"/></linearGradient></defs><rect width="32" height="32" rx="7" fill="url(#ig)"/><rect x="8" y="8" width="16" height="16" rx="5" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="16" cy="16" r="4" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="22" cy="10" r="1.5" fill="#fff"/></svg>`,
    tiktok: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#010101"/><path d="M20 8c0 2.2 1.8 4 4 4v3c-1.4 0-2.7-.4-3.8-1v6.5a6.5 6.5 0 11-5.7-6.4v3.1a3.4 3.4 0 102.5 3.3V8h3z" fill="#fff"/></svg>`,
    youtube: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#FF0000"/><path d="M13 11l8 5-8 5V11z" fill="#fff"/></svg>`,
    spotify: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#1DB954"/><circle cx="16" cy="16" r="10" fill="#1DB954"/><path d="M11 14c3.5-1 8-.5 10 .5" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/><path d="M12 17.5c2.8-.7 6-.3 8 .5" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/><path d="M13 21c2-.5 4.5-.2 6 .3" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></svg>`,
    snapchat: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#FFFC00"/><path d="M16 8c-3 0-5 2.5-5 5.5 0 1-.3 1.5-1.5 2 1 .5 1.5 1 1.5 2 0 .5-.2 1-.5 1.5 1-.3 2 0 2.5.5.5.5.5 1 .5 1.5h5c0-.5 0-1 .5-1.5s1.5-.8 2.5-.5c-.3-.5-.5-1-.5-1.5s.5-1.5 1.5-2c-1.2-.5-1.5-1-1.5-2 0-3-2-5.5-5-5.5z" fill="#fff" stroke="#333" stroke-width=".5"/></svg>`,
    linkedin: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#0A66C2"/><path d="M10 14v8M10 10v.01M14 22v-5c0-2 1-3 3-3s2 1 2 3v5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    doordash: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#FF3008"/><circle cx="16" cy="16" r="6" stroke="#fff" stroke-width="2" fill="none"/><circle cx="16" cy="16" r="2" fill="#fff"/></svg>`,
    uber: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#000"/><text x="16" y="20" text-anchor="middle" fill="#fff" font-size="10" font-weight="700">U</text></svg>`,
    figma: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#1E1E1E"/><circle cx="16" cy="16" r="3" fill="#1ABCFE"/><rect x="10" y="7" width="6" height="9" rx="3" fill="#FF7262"/><rect x="16" y="7" width="6" height="9" rx="3" fill="#F24E1E"/><rect x="10" y="16" width="6" height="9" rx="3" fill="#0ACF83"/><rect x="16" y="16" width="6" height="9" rx="3" fill="#A259FF"/></svg>`,
    pinterest: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#E60023"/><circle cx="16" cy="16" r="8" fill="#E60023"/><path d="M16 10c-3.3 0-5 2.5-5 4.5 0 1.2.7 2.2 1.5 2.5.2.1.3 0 .4-.2l.2-.6c0-.2 0-.3-.1-.4-.4-.4-.6-1-.6-1.5 0-2 1.5-3.8 4-3.8 2 0 3.5 1.3 3.5 3.2 0 2.3-1 4-2.5 4-.8 0-1.3-.6-1.1-1.4.2-.8.7-1.8.7-2.4 0-.6-.3-1-1-1-1 0-1.5.8-1.5 1.8 0 .7.2 1.1.2 1.1l-1 4c-.2.8 0 2.2 0 2.3h.2c.3-.5 1-1.8 1.2-2.7l.5-1.8c.3.5.9.8 1.6.8 2.2 0 3.8-2 3.8-5C20.5 12 18.6 10 16 10z" fill="#fff"/></svg>`,
    discord: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#5865F2"/><path d="M12 20s-1-1.2-1-2.7c0-1.5 1-2.7 1-2.7s1-.7 2.5-.7 2.5.7 2.5.7 1 1.2 1 2.7-1 2.7-1 2.7" stroke="#fff" stroke-width="1.5" fill="none"/><circle cx="13.5" cy="17" r="1" fill="#fff"/><circle cx="18.5" cy="17" r="1" fill="#fff"/></svg>`,
    news: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#FF2D55"/><rect x="8" y="8" width="16" height="16" rx="2" fill="#fff"/><line x1="11" y1="12" x2="21" y2="12" stroke="#FF2D55" stroke-width="1.5"/><line x1="11" y1="16" x2="21" y2="16" stroke="#ccc" stroke-width="1"/><line x1="11" y1="19" x2="18" y2="19" stroke="#ccc" stroke-width="1"/></svg>`,
    notes: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#FFD60A"/><rect x="8" y="6" width="16" height="20" rx="2" fill="#fff"/><line x1="11" y1="12" x2="21" y2="12" stroke="#ddd" stroke-width="1"/><line x1="11" y1="16" x2="21" y2="16" stroke="#ddd" stroke-width="1"/><line x1="11" y1="20" x2="17" y2="20" stroke="#ddd" stroke-width="1"/></svg>`,
    maps: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#34C759"/><path d="M16 8c-3 0-6 2.7-6 6 0 4.5 6 10 6 10s6-5.5 6-10c0-3.3-3-6-6-6z" fill="#fff"/><circle cx="16" cy="14" r="2.5" fill="#34C759"/></svg>`,
    spreadsheet: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#0F9D58"/><rect x="8" y="8" width="16" height="16" rx="1" fill="#fff"/><line x1="14" y1="8" x2="14" y2="24" stroke="#0F9D58" stroke-width="1"/><line x1="20" y1="8" x2="20" y2="24" stroke="#0F9D58" stroke-width="1"/><line x1="8" y1="14" x2="24" y2="14" stroke="#0F9D58" stroke-width="1"/><line x1="8" y1="20" x2="24" y2="20" stroke="#0F9D58" stroke-width="1"/></svg>`,
    browser: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#4285F4"/><circle cx="16" cy="16" r="8" fill="none" stroke="#fff" stroke-width="1.5"/><line x1="8" y1="16" x2="24" y2="16" stroke="#fff" stroke-width="1"/><ellipse cx="16" cy="16" rx="4" ry="8" fill="none" stroke="#fff" stroke-width="1"/></svg>`,
    portal: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#6C5CE7"/><rect x="9" y="8" width="14" height="10" rx="2" fill="#fff"/><path d="M12 22h8M14 18v4M18 18v4" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/></svg>`,
    facetime: `<svg viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#34C759"/><rect x="7" y="10" width="13" height="12" rx="2" fill="#fff"/><path d="M20 13l5-2v10l-5-2" fill="#fff"/></svg>`,
  };

  window.AppIcons = {
    get(name) { return ICONS[name] || ICONS.browser; },
    getAsDataURL(name) {
      const svg = ICONS[name] || ICONS.browser;
      return 'data:image/svg+xml,' + encodeURIComponent(svg);
    }
  };
})();
```

- [ ] **Step 2: Create desktop.css**

```css
/* === desktop.css — Mac desktop environment === */

.desktop-env {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%);
  overflow: hidden; user-select: none;
}

/* Menu Bar */
.desktop-menubar {
  position: absolute; top: 0; left: 0; right: 0; height: 28px;
  background: rgba(0,0,0,0.65); backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 12px; font-size: 13px; color: #ccc; z-index: 50;
}
.menubar-left { display: flex; gap: 16px; align-items: center; }
.menubar-left .apple-logo { font-size: 15px; }
.menubar-left .app-name { font-weight: 600; }
.menubar-left .menu-item { color: #aaa; }
.menubar-right { display: flex; gap: 14px; align-items: center; font-size: 12px; color: #aaa; }

/* Dock */
.desktop-dock {
  position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
  background: rgba(255,255,255,0.08); backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,0.12);
  border-radius: 16px; padding: 6px 14px;
  display: flex; gap: 8px; align-items: center; z-index: 50;
}
.dock-icon {
  width: 44px; height: 44px; border-radius: 10px;
  position: relative; cursor: default;
  transition: transform 0.15s ease;
}
.dock-icon:hover { transform: scale(1.15) translateY(-4px); }
.dock-icon svg { width: 100%; height: 100%; }
.dock-icon .dock-badge {
  position: absolute; top: -4px; right: -4px;
  background: #ff3b30; color: #fff;
  font-size: 10px; font-weight: 700;
  min-width: 16px; height: 16px; line-height: 16px;
  text-align: center; border-radius: 8px;
  padding: 0 4px; display: none;
}
.dock-icon .dock-badge.visible { display: block; }
.dock-icon.bounce {
  animation: dock-bounce 0.4s ease;
}
@keyframes dock-bounce {
  0%, 100% { transform: translateY(0); }
  40% { transform: translateY(-12px); }
  60% { transform: translateY(-4px); }
}

/* Window */
.desktop-window {
  position: absolute;
  top: 40px; left: 5%; right: 5%; bottom: 66px;
  background: #1a1a1a;
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.1);
  box-shadow: 0 8px 40px rgba(0,0,0,0.5);
  overflow: hidden; z-index: 10;
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.desktop-window.bg-window {
  z-index: 5; opacity: 0.4;
  top: 36px; left: 3%; right: 8%; bottom: 70px;
  pointer-events: none;
}
.window-titlebar {
  height: 36px; background: #2a2a2a;
  display: flex; align-items: center; padding: 0 14px;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.window-dots { display: flex; gap: 6px; margin-right: 12px; }
.window-dot {
  width: 12px; height: 12px; border-radius: 50%;
}
.window-dot.red { background: #ff5f57; }
.window-dot.yellow { background: #febc2e; }
.window-dot.green { background: #28c840; }
.window-title {
  font-size: 13px; color: #888; font-weight: 500;
}
.window-body {
  height: calc(100% - 36px); overflow-y: auto;
  padding: 0;
}

/* Notification Center */
.desktop-notifications {
  position: absolute; top: 36px; right: 12px;
  width: 340px; z-index: 60;
  display: flex; flex-direction: column; gap: 8px;
}
.desktop-notif {
  background: rgba(30,30,30,0.92); backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 12px; padding: 12px 14px;
  display: flex; gap: 10px; align-items: center;
  cursor: pointer; transition: opacity 0.3s ease, transform 0.3s ease;
  animation: notif-slide-in 0.3s ease;
  box-shadow: 0 4px 16px rgba(0,0,0,0.3);
}
.desktop-notif:hover { background: rgba(40,40,40,0.95); }
@keyframes notif-slide-in {
  from { opacity: 0; transform: translateX(40px); }
  to { opacity: 1; transform: translateX(0); }
}
.notif-icon-wrap {
  width: 36px; height: 36px; border-radius: 8px;
  flex-shrink: 0; overflow: hidden;
}
.notif-icon-wrap svg { width: 100%; height: 100%; }
.notif-content { flex: 1; min-width: 0; }
.notif-app-name { font-size: 12px; color: #888; font-weight: 500; }
.notif-title { font-size: 13px; color: #fff; font-weight: 500; margin-top: 1px; }
.notif-preview { font-size: 12px; color: #999; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.notif-time { font-size: 11px; color: #555; flex-shrink: 0; }

/* Call overlay */
.desktop-call-overlay {
  position: absolute; top: 50%; left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(20,20,20,0.95); backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 16px; padding: 28px 40px;
  text-align: center; z-index: 80;
  box-shadow: 0 8px 40px rgba(0,0,0,0.6);
  animation: notif-slide-in 0.3s ease;
}
.call-from { font-size: 24px; color: #fff; font-weight: 600; }
.call-label { font-size: 13px; color: #888; margin-top: 4px; }
.call-buttons { display: flex; gap: 20px; justify-content: center; margin-top: 20px; }
.call-btn {
  width: 48px; height: 48px; border-radius: 50%; border: none;
  font-size: 18px; cursor: pointer; transition: transform 0.15s;
}
.call-btn:hover { transform: scale(1.1); }
.call-btn.decline { background: #ff3b30; color: #fff; }
.call-btn.accept { background: #34c759; color: #fff; }

/* Task instruction bar */
.desktop-task-bar {
  position: absolute; top: 28px; left: 0; right: 0; height: 32px;
  background: rgba(0,212,170,0.08); border-bottom: 1px solid rgba(0,212,170,0.15);
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; color: var(--teal); z-index: 40;
  padding: 0 20px;
}

/* Phase transition overlay */
.phase-transition {
  position: absolute; top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(10,10,15,0.9);
  display: flex; align-items: center; justify-content: center;
  z-index: 90; opacity: 0; pointer-events: none;
  transition: opacity 0.5s ease;
}
.phase-transition.active { opacity: 1; pointer-events: auto; }
.phase-transition-text {
  color: #888; font-size: 16px; font-weight: 400; text-align: center;
}
```

- [ ] **Step 3: Create desktop.js**

```js
// === desktop.js — Mac desktop environment ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let _container = null;
  let _windowBody = null;
  let _bgWindow = null;
  let _notifLayer = null;
  let _taskBar = null;
  let _dockIcons = {};
  let _menuAppName = null;
  let _clockEl = null;
  let _clockInterval = null;

  function getCurrentTime() {
    const now = new Date();
    let h = now.getHours(); const m = String(now.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m} ${ampm}`;
  }

  function render(container, personaApps) {
    _container = container;
    const dockApps = personaApps || ['mail', 'slack', 'calendar', 'docs', 'spotify', 'browser'];

    container.innerHTML = `
      <div class="desktop-env">
        <div class="desktop-menubar">
          <div class="menubar-left">
            <span class="apple-logo"></span>
            <span class="app-name" id="menubar-app-name">Finder</span>
            <span class="menu-item">File</span>
            <span class="menu-item">Edit</span>
            <span class="menu-item">View</span>
          </div>
          <div class="menubar-right">
            <span>Wi-Fi</span>
            <span>100%</span>
            <span id="menubar-clock">${getCurrentTime()}</span>
          </div>
        </div>

        <div class="desktop-task-bar" id="desktop-task-bar"></div>

        <div class="desktop-window bg-window" id="desktop-bg-window">
          <div class="window-titlebar">
            <div class="window-dots">
              <div class="window-dot red"></div>
              <div class="window-dot yellow"></div>
              <div class="window-dot green"></div>
            </div>
            <div class="window-title" id="bg-window-title"></div>
          </div>
          <div class="window-body" id="bg-window-body"></div>
        </div>

        <div class="desktop-window" id="desktop-main-window">
          <div class="window-titlebar">
            <div class="window-dots">
              <div class="window-dot red"></div>
              <div class="window-dot yellow"></div>
              <div class="window-dot green"></div>
            </div>
            <div class="window-title" id="main-window-title"></div>
          </div>
          <div class="window-body" id="main-window-body"></div>
        </div>

        <div class="desktop-notifications" id="desktop-notif-layer"></div>

        <div class="desktop-dock" id="desktop-dock">
          ${dockApps.map(app => `
            <div class="dock-icon" data-app="${app}" id="dock-${app}">
              ${window.AppIcons.get(app)}
              <div class="dock-badge" id="badge-${app}">0</div>
            </div>
          `).join('')}
        </div>

        <div class="phase-transition" id="phase-transition">
          <div class="phase-transition-text" id="phase-transition-text"></div>
        </div>
      </div>
    `;

    _windowBody = container.querySelector('#main-window-body');
    _bgWindow = container.querySelector('#desktop-bg-window');
    _notifLayer = container.querySelector('#desktop-notif-layer');
    _taskBar = container.querySelector('#desktop-task-bar');
    _menuAppName = container.querySelector('#menubar-app-name');
    _clockEl = container.querySelector('#menubar-clock');

    // Store dock icon refs
    _dockIcons = {};
    dockApps.forEach(app => {
      _dockIcons[app] = container.querySelector(`#dock-${app}`);
    });

    // Update clock every 30s
    _clockInterval = setInterval(() => {
      if (_clockEl) _clockEl.textContent = getCurrentTime();
    }, 30000);
  }

  function openApp(appName, windowTitle) {
    if (_menuAppName) _menuAppName.textContent = appName;
    const titleEl = _container?.querySelector('#main-window-title');
    if (titleEl) titleEl.textContent = windowTitle || appName;

    // Bounce the dock icon
    const icon = _dockIcons[appName.toLowerCase()];
    if (icon) {
      icon.classList.add('bounce');
      setTimeout(() => icon.classList.remove('bounce'), 400);
    }

    return _windowBody;
  }

  function showBgWindow(title, contentHTML) {
    if (!_bgWindow) return;
    _bgWindow.style.display = '';
    const titleEl = _bgWindow.querySelector('#bg-window-title');
    const bodyEl = _bgWindow.querySelector('#bg-window-body');
    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.innerHTML = contentHTML || '';
  }

  function hideBgWindow() {
    if (_bgWindow) _bgWindow.style.display = 'none';
  }

  function setTaskInstruction(text) {
    if (_taskBar) _taskBar.textContent = text;
  }

  function updateBadge(appName, count) {
    const badge = _container?.querySelector(`#badge-${appName}`);
    if (!badge) return;
    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : count;
      badge.classList.add('visible');
    } else {
      badge.classList.remove('visible');
    }
    // Bounce icon
    const icon = _dockIcons[appName];
    if (icon && count > 0) {
      icon.classList.add('bounce');
      setTimeout(() => icon.classList.remove('bounce'), 400);
    }
  }

  function showNotification(config, onClickCallback) {
    if (!_notifLayer) return null;

    if (config.overlay) {
      return showCallOverlay(config, onClickCallback);
    }

    const el = document.createElement('div');
    el.className = 'desktop-notif';
    el.setAttribute('role', 'alert');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = `
      <div class="notif-icon-wrap">${window.AppIcons.get(config.app || config.type)}</div>
      <div class="notif-content">
        <div class="notif-app-name">${config.app || config.type || ''}</div>
        <div class="notif-title">${config.from || config.app || ''}</div>
        <div class="notif-preview">${config.preview || ''}</div>
      </div>
      <div class="notif-time">now</div>
    `;

    config._appearedAt = performance.now();
    el.addEventListener('click', () => {
      if (onClickCallback) onClickCallback(config);
      el.remove();
    });

    _notifLayer.appendChild(el);
    const autoRemoveMs = config.persistent ? 30000 : 7000;
    setTimeout(() => { if (el.parentNode) el.remove(); }, autoRemoveMs);
    return el;
  }

  function showCallOverlay(config, onClickCallback) {
    const overlay = document.createElement('div');
    overlay.className = 'desktop-call-overlay';
    overlay.innerHTML = `
      <div style="margin-bottom: 8px;">${window.AppIcons.get('facetime')}</div>
      <div class="call-label">Incoming Call</div>
      <div class="call-from">${config.from}</div>
      <div class="call-buttons">
        <button class="call-btn decline" aria-label="Decline">✕</button>
        <button class="call-btn accept" aria-label="Accept">✓</button>
      </div>
    `;

    config._appearedAt = performance.now();
    overlay.querySelector('.decline').addEventListener('click', () => overlay.remove());
    overlay.querySelector('.accept').addEventListener('click', () => {
      if (onClickCallback) onClickCallback(config);
      overlay.remove();
    });

    const env = _container?.querySelector('.desktop-env');
    if (env) env.appendChild(overlay);
    setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 12000);
    return overlay;
  }

  function clearNotifications() {
    if (_notifLayer) _notifLayer.innerHTML = '';
    // Clear call overlays too
    _container?.querySelectorAll('.desktop-call-overlay').forEach(el => el.remove());
  }

  async function showTransition(text, durationMs) {
    const el = _container?.querySelector('#phase-transition');
    const textEl = _container?.querySelector('#phase-transition-text');
    if (!el || !textEl) return;
    textEl.textContent = text;
    el.classList.add('active');
    await new Promise(r => setTimeout(r, durationMs || 3000));
    el.classList.remove('active');
    await new Promise(r => setTimeout(r, 500)); // fade out
  }

  function getWindowBody() { return _windowBody; }

  function destroy() {
    if (_clockInterval) clearInterval(_clockInterval);
    _container = null;
    _windowBody = null;
    _notifLayer = null;
    _dockIcons = {};
  }

  window.Desktop = {
    render, openApp, showBgWindow, hideBgWindow,
    setTaskInstruction, updateBadge,
    showNotification, showCallOverlay, clearNotifications,
    showTransition, getWindowBody, destroy
  };
})();
```

- [ ] **Step 4: Update index.html**

Replace the old phase containers and script tags with the new structure:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=no">
  <title>Attention Diagnostic — Intension</title>
  <meta name="description" content="Measure your attention span in 2.5 minutes. A viral diagnostic by Intension.">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/base.css">
  <link rel="stylesheet" href="css/desktop.css">
  <link rel="stylesheet" href="css/notifications.css">
  <link rel="stylesheet" href="css/apps.css">
  <link rel="stylesheet" href="css/chat.css">
  <link rel="stylesheet" href="css/reveal.css">
</head>
<body>
  <canvas id="canvas-overlay"></canvas>
  <div id="phase-onboarding" class="phase"></div>
  <div id="phase-experience" class="phase"></div>
  <div id="phase-debrief" class="phase"></div>
  <div id="phase-reveal" class="phase"></div>
  <div id="phase-capture" class="phase"></div>
  <footer class="disclaimer" aria-label="Disclaimer" style="
    position: fixed; bottom: 0; left: 0; right: 0;
    padding: 8px 16px; text-align: center;
    font-size: 11px; color: #444; z-index: 200;
    background: rgba(10, 10, 15, 0.9);
  ">
    This is an awareness tool, not a clinical test.
    <a href="https://intension.us" style="color: #555; text-decoration: underline;">intension.us</a>
  </footer>
  <!-- Core -->
  <script src="js/main.js"></script>
  <script src="js/canvas.js"></script>
  <script src="js/measurement.js"></script>
  <script src="js/app-icons.js"></script>
  <!-- Environments -->
  <script src="js/desktop.js"></script>
  <!-- Apps -->
  <script src="js/apps/gmail.js"></script>
  <script src="js/apps/slack.js"></script>
  <script src="js/apps/calendar.js"></script>
  <script src="js/apps/docs.js"></script>
  <script src="js/apps/portal.js"></script>
  <script src="js/apps/figma.js"></script>
  <script src="js/apps/pinterest.js"></script>
  <script src="js/apps/feed.js"></script>
  <script src="js/apps/messages.js"></script>
  <script src="js/apps/notes.js"></script>
  <script src="js/apps/browser.js"></script>
  <script src="js/apps/maps.js"></script>
  <script src="js/apps/spreadsheet.js"></script>
  <!-- Systems -->
  <script src="js/task-runner.js"></script>
  <script src="js/distraction-engine.js"></script>
  <script src="js/scoring.js"></script>
  <!-- Flow -->
  <script src="js/onboarding.js"></script>
  <script src="js/experience.js"></script>
  <script src="js/debrief.js"></script>
  <script src="js/reveal.js"></script>
  <script src="js/capture.js"></script>
</body>
</html>
```

- [ ] **Step 5: Test desktop environment renders**

Start local server and verify the desktop shell appears:

Run: `cd ~/development/attention-diagnostic && python3 -m http.server 8847`

Open http://localhost:8847, check browser console for errors. The desktop environment won't show yet (needs to be wired in via the experience phase), but verify no JS errors from the new files.

- [ ] **Step 6: Commit**

```bash
git add js/app-icons.js js/desktop.js css/desktop.css index.html
git commit -m "feat: add Mac desktop environment module with dock, menubar, window manager, notifications"
```

---

### Task 2: App Renderer Contract + Gmail App

**Files:**
- Create: `js/apps/gmail.js`
- Create: `css/apps.css`

Gmail is the first app — it establishes the pattern all other apps follow.

- [ ] **Step 1: Create apps.css with shared app styles**

```css
/* === apps.css — Shared styles for simulated apps === */

/* App toolbar / header */
.app-header {
  padding: 10px 16px; background: #222;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  display: flex; align-items: center; gap: 10px;
}
.app-header-title {
  font-size: 14px; color: #ccc; font-weight: 500;
}
.app-search-bar {
  flex: 1; background: #333; border: 1px solid #444;
  border-radius: 6px; padding: 6px 12px; color: #aaa;
  font-size: 12px; font-family: var(--font);
}

/* List items (inbox, channels, assignments, etc.) */
.app-list { padding: 0; }
.app-list-item {
  display: flex; gap: 10px; padding: 12px 16px;
  border-bottom: 1px solid rgba(255,255,255,0.04);
  cursor: pointer; transition: background 0.15s;
  align-items: center;
}
.app-list-item:hover { background: rgba(255,255,255,0.03); }
.app-list-item.target:hover { background: rgba(0,212,170,0.06); }
.app-list-item.selected { background: rgba(0,212,170,0.1); }
.app-list-item.wrong { background: rgba(255,71,87,0.08); }

.app-avatar {
  width: 36px; height: 36px; border-radius: 50%;
  background: #333; display: flex; align-items: center;
  justify-content: center; font-size: 14px; color: #aaa;
  flex-shrink: 0; font-weight: 600;
}
.app-item-body { flex: 1; min-width: 0; }
.app-item-from { font-size: 13px; color: #eee; font-weight: 500; }
.app-item-subject { font-size: 12px; color: #aaa; margin-top: 1px; }
.app-item-snippet { font-size: 11px; color: #666; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.app-item-time { font-size: 11px; color: #555; flex-shrink: 0; }
.app-item-unread .app-item-from { color: #fff; }
.app-item-unread .app-item-subject { color: #ccc; }

/* Email detail view */
.app-detail { padding: 20px; }
.app-detail-header { margin-bottom: 16px; }
.app-detail-subject { font-size: 18px; color: #fff; font-weight: 600; }
.app-detail-meta { font-size: 12px; color: #666; margin-top: 4px; }
.app-detail-body { font-size: 14px; color: #bbb; line-height: 1.6; }
.app-detail-body strong { color: var(--teal); }

/* Action buttons in apps */
.app-action-btn {
  background: var(--teal); color: #000; border: none;
  border-radius: 6px; padding: 8px 16px; font-size: 13px;
  font-weight: 600; cursor: pointer; font-family: var(--font);
  transition: opacity 0.15s;
}
.app-action-btn:hover { opacity: 0.85; }
.app-action-btn.secondary {
  background: rgba(255,255,255,0.08); color: #ccc;
  border: 1px solid rgba(255,255,255,0.12);
}

/* Text input in apps */
.app-text-input {
  width: 100%; background: #222; border: 1px solid #444;
  border-radius: 6px; padding: 10px 14px; color: #eee;
  font-size: 13px; font-family: var(--font);
  resize: none; outline: none;
}
.app-text-input:focus { border-color: var(--teal); }
.app-text-input::placeholder { color: #555; }

/* Compose area */
.app-compose { padding: 16px; border-top: 1px solid rgba(255,255,255,0.06); }
.app-compose-to { font-size: 12px; color: #666; margin-bottom: 8px; }
```

- [ ] **Step 2: Create gmail.js**

```js
// === apps/gmail.js — Gmail inbox + detail + compose ===
'use strict';

(function() {
  let _container = null;
  let _actionCallback = null;
  let _metrics = { clicks: 0, errors: 0, startTime: 0 };

  function render(container, stepConfig) {
    _container = container;
    _metrics = { clicks: 0, errors: 0, startTime: performance.now() };

    const action = stepConfig.action;
    if (action === 'find_email') {
      renderInbox(container, stepConfig);
    } else if (action === 'compose_reply') {
      renderCompose(container, stepConfig);
    } else if (action === 'read_extract') {
      renderDetail(container, stepConfig);
    }
  }

  function renderInbox(container, config) {
    const items = [
      { ...config.target, _isTarget: true },
      ...(config.decoys || []).map(d => ({ ...d, _isTarget: false }))
    ];
    // Shuffle with seeded PRNG
    const rng = window.App.State.rng || Math.random;
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }

    container.innerHTML = `
      <div class="app-header">
        <div class="app-header-title">Inbox</div>
        <div class="app-search-bar">Search mail</div>
      </div>
      <div class="app-list" id="gmail-list"></div>
    `;

    const list = container.querySelector('#gmail-list');
    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'app-list-item' + (item.unread ? ' app-item-unread' : '') + (item._isTarget ? ' target' : '');
      row.setAttribute('tabindex', '0');
      row.setAttribute('role', 'button');
      row.setAttribute('aria-label', `${item.from}: ${item.subject}`);
      row.innerHTML = `
        <div class="app-avatar">${(item.from || '?')[0]}</div>
        <div class="app-item-body">
          <div class="app-item-from">${item.from}</div>
          <div class="app-item-subject">${item.subject}</div>
          ${item.snippet ? `<div class="app-item-snippet">${item.snippet}</div>` : ''}
        </div>
        <div class="app-item-time">${item.time || ''}</div>
      `;

      row.addEventListener('click', () => {
        _metrics.clicks++;
        if (item._isTarget) {
          row.classList.add('selected');
          // If config has extractValue, show detail view for extraction
          if (config.extractValue) {
            renderDetail(container, { ...config, emailData: item });
          } else if (_actionCallback) {
            _actionCallback();
          }
        } else {
          _metrics.errors++;
          row.classList.add('wrong');
          setTimeout(() => row.classList.remove('wrong'), 500);
        }
      });

      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); }
      });

      list.appendChild(row);
    });
  }

  function renderDetail(container, config) {
    const email = config.emailData || config.target;
    container.innerHTML = `
      <div class="app-header">
        <div class="app-header-title" style="cursor:pointer;color:var(--teal);">← Back</div>
      </div>
      <div class="app-detail">
        <div class="app-detail-header">
          <div class="app-detail-subject">${email.subject}</div>
          <div class="app-detail-meta">From: ${email.from} · ${email.time || 'Today'}</div>
        </div>
        <div class="app-detail-body">${email.body || email.snippet || ''}</div>
      </div>
    `;

    // If there's an extractable value highlighted in the body, user needs to click it
    const highlights = container.querySelectorAll('.app-detail-body strong');
    highlights.forEach(el => {
      el.style.cursor = 'pointer';
      el.style.textDecoration = 'underline';
      el.addEventListener('click', () => {
        el.style.background = 'rgba(0,212,170,0.2)';
        if (_actionCallback) _actionCallback({ extracted: el.textContent });
      });
    });
  }

  function renderCompose(container, config) {
    container.innerHTML = `
      <div class="app-header">
        <div class="app-header-title">New Message</div>
      </div>
      <div class="app-compose" style="padding:16px;">
        <div class="app-compose-to">To: ${config.to || ''}</div>
        <div style="font-size:13px;color:#888;margin-bottom:12px;">Subject: ${config.subject || ''}</div>
        <textarea class="app-text-input" id="gmail-compose" rows="3" placeholder="${config.placeholder || 'Type your reply...'}">${config.prefill || ''}</textarea>
        <div style="margin-top:12px;display:flex;gap:8px;">
          <button class="app-action-btn" id="gmail-send">Send</button>
        </div>
      </div>
    `;

    const sendBtn = container.querySelector('#gmail-send');
    const textarea = container.querySelector('#gmail-compose');
    sendBtn.addEventListener('click', () => {
      if (_actionCallback) _actionCallback({ text: textarea.value });
    });
  }

  function onAction(callback) {
    _actionCallback = callback;
  }

  function getMetrics() {
    return {
      ..._metrics,
      duration: performance.now() - _metrics.startTime
    };
  }

  function destroy() {
    _container = null;
    _actionCallback = null;
  }

  window.Apps = window.Apps || {};
  window.Apps.gmail = { render, onAction, getMetrics, destroy };
})();
```

- [ ] **Step 3: Test Gmail renders in isolation**

Temporarily add a test script to verify Gmail renders. Open console and run:

```js
const testContainer = document.createElement('div');
testContainer.style.cssText = 'width:600px;height:400px;background:#1a1a1a;position:fixed;top:50px;left:50px;z-index:999;overflow:auto;';
document.body.appendChild(testContainer);
window.Apps.gmail.render(testContainer, {
  action: 'find_email',
  target: { from: 'Sarah Chen', subject: 'Project deadline moved to Thursday', snippet: 'Hey, the client pushed the deadline...', time: '10:23 AM', unread: true, body: 'Hey, the client pushed the deadline to <strong>Thursday March 14th</strong>. Can you update the calendar?' },
  decoys: [
    { from: 'Team Slack', subject: 'Q2 planning notes shared', snippet: 'Jordan shared a document...', time: '9:45 AM' },
    { from: 'LinkedIn', subject: 'New connection request', snippet: 'Alex would like to connect', time: '8:30 AM' },
    { from: 'Newsletter', subject: 'Weekly digest', snippet: 'Top stories this week...', time: 'Yesterday' }
  ]
});
```

Expected: Gmail-style inbox renders with 4 items, clicking Sarah's email highlights it green, clicking others flashes red.

- [ ] **Step 4: Commit**

```bash
git add js/apps/gmail.js css/apps.css
git commit -m "feat: add Gmail app renderer with inbox, detail, and compose views"
```

---

### Task 3: Task Runner

**Files:**
- Create: `js/task-runner.js`

The task runner sequences multi-step workflows by opening apps in order inside the desktop window.

- [ ] **Step 1: Create task-runner.js**

```js
// === task-runner.js — Multi-step task sequencer ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let _taskData = null;

  async function loadTasks() {
    if (_taskData) return _taskData;
    const resp = await fetch('data/personas.json');
    _taskData = await resp.json();
    return _taskData;
  }

  /**
   * Run a multi-step task sequence for the current persona/device/phase.
   * @param {string} phase - clean, light, cascade, recovery
   * @param {HTMLElement} windowBody - the desktop window body to render apps into
   * @returns {object} - phase metrics
   */
  async function runPhaseTask(phase, windowBody) {
    const data = await loadTasks();
    const persona = State.persona || 'other';
    const device = State.device || 'mac';
    const phaseConfig = data[persona]?.[device]?.[phase];

    if (!phaseConfig || !phaseConfig.steps) {
      console.warn(`[TaskRunner] No steps for ${persona}/${device}/${phase}`);
      return {};
    }

    const steps = phaseConfig.steps;
    const stepMetrics = [];

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const app = window.Apps?.[step.app];
      if (!app) {
        console.warn(`[TaskRunner] App not found: ${step.app}`);
        continue;
      }

      // Update window title via desktop
      const windowContainer = window.Desktop.openApp(
        step.app, step.window_title || step.app
      );

      // Set task instruction
      if (step.instruction) {
        window.Desktop.setTaskInstruction(step.instruction);
      }

      // Render the app
      app.render(windowBody, step);

      // Wait for the user to complete this step
      const result = await new Promise(resolve => {
        app.onAction((data) => {
          resolve(data || {});
        });
      });

      // Collect metrics
      const metrics = app.getMetrics();
      stepMetrics.push({ step: i, app: step.app, action: step.action, ...metrics, result });

      // Clean up this app
      app.destroy();

      // Brief transition between steps (context switch moment)
      if (i < steps.length - 1) {
        windowBody.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100%;"><div style="color:#555;font-size:13px;">Opening...</div></div>';
        await delay(250);
      }
    }

    // Aggregate step metrics into phase metrics
    const totalTime = stepMetrics.reduce((sum, m) => sum + (m.duration || 0), 0);
    const totalErrors = stepMetrics.reduce((sum, m) => sum + (m.errors || 0), 0);
    const totalClicks = stepMetrics.reduce((sum, m) => sum + (m.clicks || 0), 0);

    return {
      time: Math.round(totalTime),
      errors: totalErrors,
      clicks: totalClicks,
      steps: stepMetrics
    };
  }

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  window.TaskRunner = { loadTasks, runPhaseTask };
})();
```

- [ ] **Step 2: Commit**

```bash
git add js/task-runner.js
git commit -m "feat: add multi-step task runner that sequences app renderers from JSON config"
```

---

### Task 4: Experience Phase Orchestrator

**Files:**
- Create: `js/experience.js`
- Modify: `js/main.js` (update PHASE_ORDER)

This replaces the old separate clean/light/cascade/recovery phases with a single experience phase that manages the desktop environment and runs tasks through it.

- [ ] **Step 1: Create experience.js**

```js
// === experience.js — Orchestrates the 4-phase desktop experience ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  const TRANSITION_MESSAGES = {
    afterClean: "That was your baseline.",
    afterLight: "That was just a few.",
    beforeCascade: "Now it gets real.",
  };

  PhaseRegistry.register('experience', runExperience);

  async function runExperience() {
    const container = document.getElementById('phase-experience');
    container.classList.add('active');

    // Determine dock apps based on persona
    const dockApps = getDockApps(State.persona);
    window.Desktop.render(container, dockApps);
    window.Desktop.hideBgWindow();

    const windowBody = window.Desktop.getWindowBody();

    // Phase 1: Clean
    State.currentPhase = 'clean';
    EventBus.emit('phase:start', { phase: 'clean' });
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    const cleanMetrics = await window.TaskRunner.runPhaseTask('clean', windowBody);
    Object.assign(State.phases.clean, cleanMetrics);
    State.phases.clean.mouseComplexity = window.Measurement.calcMouseComplexity();

    window.Measurement.stopTracking();
    EventBus.emit('phase:end', { phase: 'clean', result: cleanMetrics });

    // Transition
    await window.Desktop.showTransition(TRANSITION_MESSAGES.afterClean, 3000);

    // Phase 2: Light
    State.currentPhase = 'light';
    EventBus.emit('phase:start', { phase: 'light' });
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    window.DistractionEngine?.start('light');
    const lightMetrics = await window.TaskRunner.runPhaseTask('light', windowBody);
    Object.assign(State.phases.light, lightMetrics);
    window.DistractionEngine?.stop();

    window.Desktop.clearNotifications();
    window.Measurement.stopTracking();
    EventBus.emit('phase:end', { phase: 'light', result: lightMetrics });

    // Transition
    await window.Desktop.showTransition(TRANSITION_MESSAGES.afterLight, 2500);
    await window.Desktop.showTransition(TRANSITION_MESSAGES.beforeCascade, 2500);

    // Phase 3: Cascade
    State.currentPhase = 'cascade';
    EventBus.emit('phase:start', { phase: 'cascade' });
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    window.DistractionEngine?.start('cascade');
    const cascadeMetrics = await window.TaskRunner.runPhaseTask('cascade', windowBody);
    Object.assign(State.phases.cascade, cascadeMetrics);
    window.DistractionEngine?.stop();

    window.Desktop.clearNotifications();
    window.Measurement.stopTracking();
    EventBus.emit('phase:end', { phase: 'cascade', result: cascadeMetrics });

    // No transition — silence hits

    // Phase 4: Recovery
    State.currentPhase = 'recovery';
    EventBus.emit('phase:start', { phase: 'recovery' });
    window.Measurement.startPhaseTimer();
    window.Measurement.startTracking();

    const recoveryMetrics = await window.TaskRunner.runPhaseTask('recovery', windowBody);
    Object.assign(State.phases.recovery, recoveryMetrics);
    State.phases.recovery.refocusDelta = Math.abs(
      (recoveryMetrics.time || 0) - (State.phases.clean.time || 0)
    );

    window.Measurement.stopTracking();
    EventBus.emit('phase:end', { phase: 'recovery', result: recoveryMetrics });

    // Clean up
    window.Desktop.destroy();
    container.classList.remove('active');
  }

  function getDockApps(persona) {
    const map = {
      knowledge_worker: ['mail', 'slack', 'calendar', 'docs', 'spreadsheet', 'spotify', 'browser'],
      student: ['portal', 'mail', 'docs', 'browser', 'notes', 'discord', 'spotify'],
      creative: ['mail', 'figma', 'pinterest', 'slack', 'browser', 'spotify', 'instagram'],
      other: ['messages', 'mail', 'calendar', 'maps', 'notes', 'browser', 'instagram']
    };
    return map[persona] || map.other;
  }
})();
```

- [ ] **Step 2: Update main.js PHASE_ORDER**

Change the phase order in `js/main.js`:

```js
const PHASE_ORDER = ['onboarding', 'experience', 'debrief', 'reveal', 'capture'];
```

Note: `debrief` is new (split from reveal). We'll create `debrief.js` in a later task. For now, the experience phase will work — debrief and reveal will need stub registrations until they're rebuilt.

- [ ] **Step 3: Create stub debrief.js**

Create `js/debrief.js` as a pass-through for now:

```js
// === debrief.js — Chatbot debrief (stub, expanded in Task 18) ===
'use strict';
(function() {
  const { PhaseRegistry } = window.App;
  PhaseRegistry.register('debrief', async () => {
    console.log('[DIAG] Debrief phase (stub) — skipping to reveal');
  });
})();
```

- [ ] **Step 4: Commit**

```bash
git add js/experience.js js/debrief.js
git add -p js/main.js  # stage only the PHASE_ORDER change
git commit -m "feat: add experience orchestrator with 4-phase desktop flow and phase transitions"
```

---

### Task 5: Calendar App

**Files:**
- Create: `js/apps/calendar.js`

- [ ] **Step 1: Create calendar.js**

```js
// === apps/calendar.js — Calendar week view + event editing ===
'use strict';

(function() {
  let _actionCallback = null;
  let _metrics = { clicks: 0, errors: 0, startTime: 0 };

  function render(container, stepConfig) {
    _metrics = { clicks: 0, errors: 0, startTime: performance.now() };

    if (stepConfig.action === 'move_event') {
      renderWeekView(container, stepConfig);
    } else if (stepConfig.action === 'create_event') {
      renderCreateEvent(container, stepConfig);
    } else if (stepConfig.action === 'find_event') {
      renderWeekView(container, stepConfig);
    }
  }

  function renderWeekView(container, config) {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    const events = config.events || [];
    const targetEvent = config.targetEvent || config.target;

    container.innerHTML = `
      <div class="app-header">
        <div class="app-header-title">Calendar</div>
        <div style="font-size:12px;color:#666;">Week of ${config.weekLabel || 'This Week'}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:1px;background:#333;margin:0;">
        ${days.map((day, i) => `
          <div style="background:#1a1a1a;min-height:200px;">
            <div style="padding:8px;text-align:center;font-size:11px;color:#888;border-bottom:1px solid #333;">${day}</div>
            <div class="cal-day" data-day="${i}">
              ${events.filter(e => e.day === i).map(e => `
                <div class="cal-event ${e.id === (targetEvent?.id || targetEvent) ? 'target' : ''}"
                     data-id="${e.id}" tabindex="0" role="button"
                     style="margin:4px;padding:6px 8px;background:${e.color || 'rgba(0,212,170,0.15)'};border-radius:4px;font-size:11px;color:#ccc;cursor:pointer;">
                  <div style="font-weight:500;color:#eee;">${e.time || ''}</div>
                  <div>${e.title}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;

    if (config.action === 'move_event') {
      // User needs to drag/click the target event then click the new day
      const targetEl = container.querySelector(`.cal-event.target`);
      if (targetEl) {
        targetEl.addEventListener('click', () => {
          _metrics.clicks++;
          targetEl.style.outline = '2px solid var(--teal)';
          // Now they need to click the target day column
          const targetDay = config.targetDay;
          container.querySelectorAll('.cal-day').forEach(dayCol => {
            dayCol.style.cursor = 'pointer';
            dayCol.addEventListener('click', () => {
              _metrics.clicks++;
              const clickedDay = parseInt(dayCol.dataset.day);
              if (clickedDay === targetDay) {
                // Move the event visually
                dayCol.appendChild(targetEl);
                targetEl.style.outline = '2px solid var(--teal)';
                targetEl.style.background = 'rgba(0,212,170,0.25)';
                if (_actionCallback) _actionCallback({ moved: true, toDay: clickedDay });
              } else {
                _metrics.errors++;
                dayCol.style.background = 'rgba(255,71,87,0.05)';
                setTimeout(() => dayCol.style.background = '', 500);
              }
            });
          });
        });
      }
    } else if (config.action === 'find_event') {
      container.querySelectorAll('.cal-event').forEach(el => {
        el.addEventListener('click', () => {
          _metrics.clicks++;
          const id = el.dataset.id;
          if (id === String(targetEvent?.id || targetEvent)) {
            el.style.outline = '2px solid var(--teal)';
            if (_actionCallback) _actionCallback({ found: id });
          } else {
            _metrics.errors++;
            el.style.background = 'rgba(255,71,87,0.1)';
            setTimeout(() => el.style.background = '', 500);
          }
        });
      });
    }
  }

  function renderCreateEvent(container, config) {
    container.innerHTML = `
      <div class="app-header">
        <div class="app-header-title">New Event</div>
      </div>
      <div style="padding:16px;display:flex;flex-direction:column;gap:12px;">
        <input class="app-text-input" id="cal-title" placeholder="Event title" value="${config.prefillTitle || ''}">
        <input class="app-text-input" id="cal-time" placeholder="Time (e.g. 2:00 PM)" value="${config.prefillTime || ''}">
        <input class="app-text-input" id="cal-location" placeholder="Location" value="${config.prefillLocation || ''}">
        <button class="app-action-btn" id="cal-save">Save Event</button>
      </div>
    `;

    container.querySelector('#cal-save').addEventListener('click', () => {
      _metrics.clicks++;
      const title = container.querySelector('#cal-title').value;
      const time = container.querySelector('#cal-time').value;
      const location = container.querySelector('#cal-location').value;
      if (_actionCallback) _actionCallback({ title, time, location });
    });
  }

  function onAction(callback) { _actionCallback = callback; }
  function getMetrics() { return { ..._metrics, duration: performance.now() - _metrics.startTime }; }
  function destroy() { _actionCallback = null; }

  window.Apps = window.Apps || {};
  window.Apps.calendar = { render, onAction, getMetrics, destroy };
})();
```

- [ ] **Step 2: Commit**

```bash
git add js/apps/calendar.js
git commit -m "feat: add Calendar app renderer with week view, event moving, and event creation"
```

---

### Task 6: Knowledge Worker Data + End-to-End Wiring

**Files:**
- Modify: `data/personas.json` — replace with multi-step task sequences
- Create: `css/notifications.css`

This task gets the first complete persona path working end-to-end.

- [ ] **Step 1: Create notifications.css (placeholder for now)**

```css
/* === notifications.css — Placeholder, expanded in Task 10 === */
/* Notification styles are in desktop.css for now */
```

- [ ] **Step 2: Rewrite personas.json with Knowledge Worker multi-step data**

Replace `data/personas.json` with the new multi-step format. Start with Knowledge Worker only — other personas get stubs that will be filled in Tasks 13-16.

```json
{
  "knowledge_worker": {
    "mac": {
      "clean": {
        "steps": [
          {
            "app": "gmail",
            "action": "find_email",
            "instruction": "Find Sarah's email about the moved deadline",
            "window_title": "Mail — Inbox",
            "target": {
              "from": "Sarah Chen",
              "subject": "Project deadline moved",
              "snippet": "Hey, the client just confirmed — the deadline is now Thursday instead of...",
              "time": "10:23 AM",
              "unread": true,
              "body": "Hey, the client just confirmed — the deadline is now <strong>Thursday March 14th</strong> instead of Tuesday. Can you move the calendar event? Thanks!"
            },
            "extractValue": true,
            "decoys": [
              { "from": "Jordan Wu", "subject": "Q2 planning notes", "snippet": "Shared a doc with you — can you check section 3?", "time": "9:45 AM" },
              { "from": "LinkedIn", "subject": "Alex viewed your profile", "snippet": "See what Alex is up to", "time": "8:30 AM" },
              { "from": "Team Updates", "subject": "Sprint retro summary", "snippet": "Key takeaways from yesterday's retro...", "time": "Yesterday" },
              { "from": "HR Portal", "subject": "Benefits enrollment reminder", "snippet": "Open enrollment closes Friday", "time": "Yesterday" }
            ]
          },
          {
            "app": "calendar",
            "action": "move_event",
            "instruction": "Move the deadline event to Thursday",
            "window_title": "Calendar",
            "weekLabel": "Mar 11 – 15",
            "events": [
              { "id": "deadline", "title": "Project Deadline", "day": 1, "time": "EOD", "color": "rgba(255,95,87,0.2)" },
              { "id": "standup", "title": "Standup", "day": 0, "time": "9:30 AM", "color": "rgba(66,133,244,0.2)" },
              { "id": "standup2", "title": "Standup", "day": 2, "time": "9:30 AM", "color": "rgba(66,133,244,0.2)" },
              { "id": "lunch", "title": "Team Lunch", "day": 3, "time": "12:00 PM", "color": "rgba(52,199,89,0.2)" },
              { "id": "review", "title": "Sprint Review", "day": 4, "time": "2:00 PM", "color": "rgba(165,94,234,0.2)" }
            ],
            "targetEvent": "deadline",
            "targetDay": 3
          }
        ]
      },
      "light": {
        "steps": [
          {
            "app": "slack",
            "action": "find_message",
            "instruction": "Find Jordan's message with the doc link",
            "window_title": "Slack — #product"
          },
          {
            "app": "docs",
            "action": "find_section_comment",
            "instruction": "Find Section 3 and leave a comment",
            "window_title": "Google Docs — Q2 Planning"
          }
        ]
      },
      "cascade": {
        "steps": [
          {
            "app": "spreadsheet",
            "action": "find_cell",
            "instruction": "Find the Q2 revenue number",
            "window_title": "Sheets — Q2 Metrics"
          },
          {
            "app": "gmail",
            "action": "compose_reply",
            "instruction": "Paste the number and send to your boss",
            "window_title": "Mail — New Message",
            "to": "Director — Alex Park",
            "subject": "Re: Q2 number needed ASAP",
            "placeholder": "Paste the Q2 revenue number here..."
          }
        ]
      },
      "recovery": {
        "steps": [
          {
            "app": "calendar",
            "action": "find_event",
            "instruction": "Find tomorrow's first meeting",
            "window_title": "Calendar",
            "weekLabel": "Mar 11 – 15",
            "events": [
              { "id": "meeting1", "title": "Client Sync", "day": 2, "time": "9:00 AM", "color": "rgba(0,212,170,0.2)" },
              { "id": "standup", "title": "Standup", "day": 2, "time": "9:30 AM", "color": "rgba(66,133,244,0.2)" },
              { "id": "review", "title": "Design Review", "day": 2, "time": "2:00 PM", "color": "rgba(165,94,234,0.2)" }
            ],
            "target": "meeting1"
          },
          {
            "app": "gmail",
            "action": "compose_reply",
            "instruction": "Email the organizer to confirm attendance",
            "window_title": "Mail — New Message",
            "to": "Client — Jamie Torres",
            "subject": "Re: Client Sync tomorrow 9 AM",
            "placeholder": "Confirming I'll be there..."
          }
        ]
      }
    }
  },
  "student": {
    "mac": {
      "clean": { "steps": [] },
      "light": { "steps": [] },
      "cascade": { "steps": [] },
      "recovery": { "steps": [] }
    }
  },
  "creative": {
    "mac": {
      "clean": { "steps": [] },
      "light": { "steps": [] },
      "cascade": { "steps": [] },
      "recovery": { "steps": [] }
    }
  },
  "other": {
    "mac": {
      "clean": { "steps": [] },
      "light": { "steps": [] },
      "cascade": { "steps": [] },
      "recovery": { "steps": [] }
    }
  }
}
```

- [ ] **Step 3: Create stub app files for Slack, Docs, Spreadsheet**

These need to exist so the Knowledge Worker light/cascade phases don't crash. Minimal stubs:

Create `js/apps/slack.js`:
```js
'use strict';
(function() {
  let _cb = null, _m = { clicks: 0, errors: 0, startTime: 0 };
  window.Apps = window.Apps || {};
  window.Apps.slack = {
    render(c, cfg) {
      _m = { clicks: 0, errors: 0, startTime: performance.now() };
      c.innerHTML = '<div class="app-header"><div class="app-header-title">Slack — #product</div></div><div class="app-list"><div class="app-list-item target" tabindex="0" role="button"><div class="app-avatar">J</div><div class="app-item-body"><div class="app-item-from">Jordan Wu</div><div class="app-item-subject">Here\'s the doc link — can you check section 3?</div></div></div></div>';
      c.querySelector('.target').addEventListener('click', () => { _m.clicks++; if (_cb) _cb(); });
    },
    onAction(cb) { _cb = cb; },
    getMetrics() { return { ..._m, duration: performance.now() - _m.startTime }; },
    destroy() { _cb = null; }
  };
})();
```

Create `js/apps/docs.js`:
```js
'use strict';
(function() {
  let _cb = null, _m = { clicks: 0, errors: 0, startTime: 0 };
  window.Apps = window.Apps || {};
  window.Apps.docs = {
    render(c, cfg) {
      _m = { clicks: 0, errors: 0, startTime: performance.now() };
      c.innerHTML = '<div class="app-header"><div class="app-header-title">Q2 Planning</div></div><div style="padding:16px;"><h3 style="color:#ccc;font-size:15px;">Section 1: Goals</h3><p style="color:#888;font-size:13px;margin:8px 0;">Increase activation rate to 40%...</p><h3 style="color:#ccc;font-size:15px;">Section 2: Timeline</h3><p style="color:#888;font-size:13px;margin:8px 0;">Phase 1 completes by April 15...</p><h3 style="color:#fff;font-size:15px;border-left:3px solid var(--teal);padding-left:8px;" id="section3">Section 3: Risks</h3><p style="color:#aaa;font-size:13px;margin:8px 0;">Primary risk is timeline compression due to...</p><textarea class="app-text-input" rows="2" placeholder="Add comment on Section 3..." id="docs-comment" style="margin-top:12px;"></textarea><button class="app-action-btn" id="docs-submit" style="margin-top:8px;">Comment</button></div>';
      c.querySelector('#docs-submit').addEventListener('click', () => { _m.clicks++; if (_cb) _cb({ comment: c.querySelector('#docs-comment').value }); });
    },
    onAction(cb) { _cb = cb; },
    getMetrics() { return { ..._m, duration: performance.now() - _m.startTime }; },
    destroy() { _cb = null; }
  };
})();
```

Create `js/apps/spreadsheet.js`:
```js
'use strict';
(function() {
  let _cb = null, _m = { clicks: 0, errors: 0, startTime: 0 };
  window.Apps = window.Apps || {};
  window.Apps.spreadsheet = {
    render(c, cfg) {
      _m = { clicks: 0, errors: 0, startTime: performance.now() };
      const rows = [
        ['', 'Q1', 'Q2', 'Q3', 'Q4'],
        ['Revenue', '$2.1M', '$3.4M', '$2.8M', '$4.1M'],
        ['Users', '12,400', '18,200', '15,100', '22,800'],
        ['Churn', '4.2%', '3.1%', '3.8%', '2.9%'],
        ['NPS', '42', '51', '47', '55']
      ];
      const targetCell = cfg.targetCell || { row: 1, col: 2 }; // Q2 Revenue by default
      c.innerHTML = '<div class="app-header"><div class="app-header-title">Q2 Metrics</div></div><div style="padding:8px;overflow-x:auto;"><table style="width:100%;border-collapse:collapse;font-size:12px;">' +
        rows.map((row, ri) => '<tr>' + row.map((cell, ci) => {
          const isTarget = ri === targetCell.row && ci === targetCell.col;
          const isHeader = ri === 0 || ci === 0;
          const style = isHeader ? 'background:#222;color:#888;font-weight:600;' : 'color:#ccc;';
          return `<td style="padding:8px 12px;border:1px solid #333;${style}${isTarget ? 'cursor:pointer;' : ''}" ${isTarget ? 'class="target-cell" tabindex="0" role="button"' : ''}>${cell}</td>`;
        }).join('') + '</tr>').join('') + '</table></div>';
      const target = c.querySelector('.target-cell');
      if (target) target.addEventListener('click', () => { _m.clicks++; target.style.background = 'rgba(0,212,170,0.15)'; target.style.outline = '2px solid var(--teal)'; if (_cb) _cb({ value: target.textContent }); });
    },
    onAction(cb) { _cb = cb; },
    getMetrics() { return { ..._m, duration: performance.now() - _m.startTime }; },
    destroy() { _cb = null; }
  };
})();
```

Also create empty stubs for all remaining apps so `index.html` doesn't error:

```bash
for app in portal figma pinterest feed messages notes browser maps; do
  echo "'use strict'; (function() { window.Apps = window.Apps || {}; window.Apps.${app} = { render(){}, onAction(){}, getMetrics(){ return {}; }, destroy(){} }; })();" > js/apps/${app}.js
done
```

- [ ] **Step 4: Test Knowledge Worker clean phase end-to-end**

Run: `python3 -m http.server 8847`

Open http://localhost:8847. Select "Knowledge Worker" in onboarding. Verify:
1. Desktop environment appears with menu bar, dock, wallpaper gradient
2. Gmail inbox renders with Sarah's email + 4 decoys
3. Clicking Sarah's email shows detail view with highlighted date
4. Clicking the highlighted date transitions to Calendar
5. Calendar week view shows events, clicking deadline then Thursday column completes the phase

- [ ] **Step 5: Commit**

```bash
git add data/personas.json css/notifications.css js/apps/
git commit -m "feat: wire up Knowledge Worker path with multi-step tasks across Gmail, Calendar, Slack, Docs, Spreadsheet"
```

---

### Task 7: Distraction Engine Upgrade

**Files:**
- Modify: `js/distraction-engine.js`
- Modify: `data/distractions.json`

Upgrade to use Desktop notification system with SVG icons and realistic copy.

- [ ] **Step 1: Rewrite distraction-engine.js**

```js
// === distraction-engine.js — Realistic notification scheduler ===
'use strict';

(function() {
  const { State } = window.App;

  let distractionsData = null;
  let activeTimers = [];
  let running = false;

  async function loadDistractions() {
    if (distractionsData) return distractionsData;
    const resp = await fetch('data/distractions.json');
    distractionsData = await resp.json();
    return distractionsData;
  }

  function parseDelay(delayStr) {
    const match = String(delayStr).match(/(\d+)-(\d+)/);
    if (!match) return parseInt(delayStr) * 1000 || 5000;
    const min = parseInt(match[1]) * 1000;
    const max = parseInt(match[2]) * 1000;
    const rng = State.rng || Math.random;
    return min + rng() * (max - min);
  }

  async function start(phase) {
    const data = await loadDistractions();
    const persona = State.persona || 'other';
    const device = State.device || 'mac';
    const notifications = data[persona]?.[device]?.[phase];
    if (!notifications || notifications.length === 0) return;

    running = true;

    notifications.forEach(notif => {
      const delayMs = parseDelay(notif.delay);
      const timer = setTimeout(() => {
        if (!running) return;

        // Route to appropriate environment
        if (device === 'mac') {
          if (notif.type === 'badge') {
            window.Desktop?.updateBadge(notif.app, notif.count || 1);
          } else {
            window.Desktop?.showNotification(notif, (clicked) => {
              window.Measurement?.logNotificationClick({
                ...clicked,
                category: notif.category || 'other'
              });
            });
          }
        }
        // TODO: phone environment routing in later task
      }, delayMs);
      activeTimers.push(timer);

      // For group chat bursts — schedule multiple rapid messages
      if (notif.type === 'group_burst' && notif.messages) {
        notif.messages.forEach((msg, i) => {
          const burstTimer = setTimeout(() => {
            if (!running) return;
            window.Desktop?.showNotification({
              ...notif,
              from: msg.from,
              preview: msg.text,
              type: 'banner'
            }, (clicked) => {
              window.Measurement?.logNotificationClick({
                ...clicked, category: notif.category || 'social'
              });
            });
            // Increment badge
            window.Desktop?.updateBadge(notif.app, notif.badgeStart + i + 1);
          }, delayMs + (i * (1000 + Math.random() * 1500)));
          activeTimers.push(burstTimer);
        });
      }

      // For badge increments — tick up over time
      if (notif.type === 'badge_increment') {
        for (let i = 1; i <= (notif.incrementTo || 5); i++) {
          const badgeTimer = setTimeout(() => {
            if (!running) return;
            window.Desktop?.updateBadge(notif.app, (notif.startCount || 0) + i);
          }, delayMs + i * (notif.incrementInterval || 3000));
          activeTimers.push(badgeTimer);
        }
      }
    });
  }

  function stop() {
    running = false;
    activeTimers.forEach(t => clearTimeout(t));
    activeTimers = [];
  }

  window.DistractionEngine = { start, stop, loadDistractions, parseDelay };
})();
```

- [ ] **Step 2: Rewrite distractions.json with Knowledge Worker notifications**

Replace `data/distractions.json`:

```json
{
  "knowledge_worker": {
    "mac": {
      "light": [
        { "type": "banner", "app": "slack", "from": "Alex Rivera", "preview": "hey quick question — are you free?", "delay": "5-8", "category": "social" },
        { "type": "banner", "app": "calendar", "from": "Calendar", "preview": "Standup in 15 minutes", "delay": "12-15", "category": "work", "persistent": true },
        { "type": "badge_increment", "app": "mail", "startCount": 3, "incrementTo": 4, "incrementInterval": 3000, "delay": "8-10", "category": "work" }
      ],
      "cascade": [
        { "type": "banner", "app": "slack", "from": "Alex Rivera", "preview": "hey did you see my message?", "delay": "2-4", "category": "social" },
        { "type": "banner", "app": "slack", "from": "#general", "preview": "23 new messages", "delay": "5-6", "category": "work" },
        { "type": "banner", "app": "linkedin", "from": "LinkedIn", "preview": "Someone viewed your profile", "delay": "7-9", "category": "social" },
        { "type": "banner", "app": "doordash", "from": "DoorDash", "preview": "Lunch deals near you — $0 delivery 🍔", "delay": "10-12", "category": "promo" },
        { "type": "banner", "app": "calendar", "from": "Calendar", "preview": "Standup starting NOW", "delay": "13-15", "category": "work", "persistent": true },
        { "overlay": true, "type": "call", "app": "facetime", "from": "Mom", "delay": "16-18", "category": "social" },
        { "type": "banner", "app": "slack", "from": "@you in #product", "preview": "Can you confirm the Q2 number?", "delay": "20-22", "category": "work" },
        { "type": "badge_increment", "app": "mail", "startCount": 7, "incrementTo": 7, "incrementInterval": 2000, "delay": "4-5", "category": "work" }
      ]
    }
  },
  "student": { "mac": { "light": [], "cascade": [] } },
  "creative": { "mac": { "light": [], "cascade": [] } },
  "other": { "mac": { "light": [], "cascade": [] } }
}
```

- [ ] **Step 3: Commit**

```bash
git add js/distraction-engine.js data/distractions.json
git commit -m "feat: upgrade distraction engine with SVG icons, realistic copy, badge increments, group bursts"
```

---

### Tasks 8-12: Remaining App Renderers

These follow the same pattern as Gmail and Calendar. Each app needs:
- `render(container, stepConfig)` — renders the app UI
- `onAction(callback)` — fires when user completes the step
- `getMetrics()` — returns click/error/duration data
- `destroy()` — cleanup

**Task 8:** Expand Slack (channel list, DM thread, typing indicators)
**Task 9:** Expand Docs (document with sections, comment sidebar)
**Task 10:** Portal (student-specific: assignment list, grades), Notes (simple text editor), Browser (search results + article view), Maps (directions with address copy)
**Task 11:** Figma (artboard view with components), Pinterest (pin grid with boards)
**Task 12:** Feed (infinite scroll with real embeds — the doomscroll)
**Task 13:** Messages (iMessage-style with read receipts, compose)

Each task follows the exact same structure as Tasks 2 and 5: create the JS file, register on `window.Apps`, commit. The step configs in `personas.json` drive what each app renders — the app just needs to handle the action types defined in its persona data.

I will not repeat the full boilerplate for each — the contract is established. The implementing agent should use Gmail and Calendar as the reference pattern.

**For Task 12 (Feed) specifically — the doomscroll:**

```js
// Key structure for feed.js:
// - Renders a scrollable container with ~30 items
// - Items are a mix of: styled cards with fake engagement metrics,
//   YouTube iframe embeds (cooking/aesthetic videos),
//   Instagram oEmbed iframes
// - Target item has a subtle visual marker (the reference image the user needs)
// - Scroll position tracked via IntersectionObserver
// - Linger time tracked per item (>2s = engaged)
// - Scroll depth past target measured
// - onAction fires when user clicks the target item
```

---

### Tasks 13-16: All Persona Paths

**Task 13:** Student data in `personas.json` — Portal → Email, Docs → Browser, Browser → Notes, Email → Portal
**Task 14:** Creative data — Email → Pinterest, Figma → Slack, Feed (doomscroll), Slack → Email
**Task 15:** General/Other data — Messages → Calendar, Email → Reply, Maps → Messages, Notes
**Task 16:** Expand `distractions.json` with all persona notification sets (Student: TikTok/Snapchat/Discord/group chat; Creative: Instagram/YouTube/Pinterest/Behance; General: read receipts/news/DoorDash/Uber)

Each task: add the step sequences to `personas.json`, add notifications to `distractions.json`, test the full 4-phase flow for that persona, commit.

---

### Task 17: Scoring Refactor + Chronotypes

**Files:**
- Modify: `js/scoring.js`
- Create: `data/chronotypes.json`

- [ ] **Step 1: Create chronotypes.json**

```json
{
  "types": {
    "magnet": {
      "label": "The Magnet",
      "subtitle": "Social Puller Chronotype",
      "icon": "🧲",
      "color": "#a855f7",
      "identity": "If a human is on the other end, you can't not look.",
      "mechanism": "Partial message previews create open loops your brain wants to close.",
      "signal": "social_dominant"
    },
    "rabbit": {
      "label": "The Rabbit",
      "subtitle": "Curiosity Holer Chronotype",
      "icon": "🕳️",
      "color": "#ff6b35",
      "identity": "Information pulls you sideways. You don't get distracted by noise — you get distracted by interesting.",
      "mechanism": "Infinite feeds are designed to make the next item slightly more interesting than the last.",
      "signal": "content_dominant"
    },
    "checker": {
      "label": "The Checker",
      "subtitle": "Badge Watcher Chronotype",
      "icon": "🔔",
      "color": "#1e90ff",
      "identity": "The red dot is an itch. You check, dismiss, return. Death by a thousand glances.",
      "mechanism": "Badge counts exploit completionism — your brain registers uncleared notifications as unfinished tasks.",
      "signal": "high_frequency_low_duration"
    },
    "fortress": {
      "label": "The Fortress",
      "subtitle": "Focus Lock Chronotype",
      "icon": "🏰",
      "color": "#00d4aa",
      "identity": "Nothing got through. Either you've trained this, or you've learned to shut it all out.",
      "mechanism": null,
      "signal": "zero_engagement"
    },
    "drifter": {
      "label": "The Drifter",
      "subtitle": "Internal Fade Chronotype",
      "icon": "🌊",
      "color": "#ff9f43",
      "identity": "You didn't click anything. But you still slowed down. Focus dissolved from the weight of having too many things to track.",
      "mechanism": "Cognitive load accumulates even from notifications you ignore — your brain still processes them.",
      "signal": "low_clicks_high_delta"
    }
  }
}
```

- [ ] **Step 2: Update scoring.js with new weights and chronotype blending**

Update the weight constants in `scoring.js`:

Change `perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15` to `perfScore * 0.55 + distractScore * 0.30 + passiveScore * 0.15`.

Update `classifyProfile` to return primary + secondary:

```js
function classifyProfile(clickedNotifications, gradualDrift, phases) {
  const result = { primary: 'drifter', secondary: null };

  if (clickedNotifications.length === 0) {
    const perfDelta = phases?.cascade?.time / Math.max(phases?.clean?.time || 1, 1);
    if (perfDelta < 1.5) {
      result.primary = 'fortress';
    } else {
      result.primary = 'drifter';
    }
    return result;
  }

  if (gradualDrift && clickedNotifications.length <= 1) {
    result.primary = 'drifter';
    return result;
  }

  // Categorize clicks
  const counts = {};
  clickedNotifications.forEach(n => {
    const cat = n.category || 'other';
    counts[cat] = (counts[cat] || 0) + 1;
  });

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const total = clickedNotifications.length;

  // Check for checker pattern: many clicks, short duration each, no dominant type
  const avgTimePerClick = clickedNotifications.reduce((sum, n) => sum + (n.timeSinceAppearance || 0), 0) / total;
  if (total >= 4 && avgTimePerClick < 2000 && sorted.length >= 2) {
    const topRatio = sorted[0][1] / total;
    if (topRatio < 0.5) {
      result.primary = 'checker';
      result.secondary = mapCategoryToType(sorted[0][0]);
      return result;
    }
  }

  // Dominant category
  const dominant = sorted[0];
  const dominanceRatio = dominant[1] / total;

  if (dominanceRatio >= 0.4) {
    result.primary = mapCategoryToType(dominant[0]);
    if (sorted.length > 1) {
      result.secondary = mapCategoryToType(sorted[1][0]);
    }
  } else {
    result.primary = 'checker';
  }

  return result;
}

function mapCategoryToType(category) {
  switch (category) {
    case 'social': return 'magnet';
    case 'content': return 'rabbit';
    case 'work':
    case 'promo':
      return 'checker';
    default: return 'drifter';
  }
}
```

Update `calculateScore` to use the new classifyProfile signature and store the result:

```js
const profileResult = classifyProfile(allClicked, gradualDrift, phases);
// ...
return {
  raw: Math.round(raw),
  attentionSeconds: clamped,
  era: era.label,
  eraYear: era.year,
  profileType: profileResult.primary,
  secondaryType: profileResult.secondary,
  percentile: 0,
  distractionBreakdown: buildBreakdown(allClicked)
};
```

- [ ] **Step 3: Commit**

```bash
git add data/chronotypes.json js/scoring.js
git commit -m "feat: add chronotype classification with primary/secondary blending and updated scoring weights"
```

---

### Task 18: Onboarding Refactor

**Files:**
- Modify: `js/onboarding.js`

Add persona-specific hooks, "don't rush" framing, "Ready?" button.

- [ ] **Step 1: Update onboarding.js**

Replace the post-selection messages with persona-specific hooks from the spec:

```js
const PERSONA_HOOKS = {
  knowledge_worker: "So you know what it's like — Slack says you're Active, your calendar owns your day, and everyone needs something from you right now. Let's see how your brain handles that.",
  student: "The assignment's due soon. The group chat won't stop. Your friend just sent you something you know is going to be funny. Sound familiar? Let's see what actually happens to your focus.",
  creative: "You opened the browser to find one reference image. Twenty minutes later you've scrolled through 200 posts and can't remember what you were looking for. We're about to recreate that — on purpose.",
  other: "You pick up your phone to do one thing. Ten minutes later you don't remember what it was. That's not a you problem — it's by design. Let's show you exactly how it works."
};
```

Replace the framing section to use the spec's exact copy:

```js
async function showFraming(chat) {
  // No header — go straight to chat
}
```

And update `runOnboarding` to:
1. Ask persona question
2. Show persona-specific hook
3. Ask optional age
4. Show "2.5 minutes / mentally taxing / don't rush" framing
5. Show "Ready?" with "Let's go" button

- [ ] **Step 2: Commit**

```bash
git add js/onboarding.js
git commit -m "refactor: update onboarding with persona-specific hooks and don't-rush framing"
```

---

### Task 19: Chatbot Debrief

**Files:**
- Modify: `js/debrief.js`

Replace the stub with the full chatbot debrief that pulls real session data and explains what was measured.

- [ ] **Step 1: Implement debrief.js**

The debrief reads from `State.phases` and `State.passive` to generate real behavioral reveals. Uses the same chat bubble system from onboarding. Flows through 4 reveals (mouse trajectory, notification engagement, baseline erosion, cognitive residue) with one-line mechanism explanations.

Key implementation: each reveal is a chat bubble with real numbers pulled from state. The "Show me →" button transitions to the reveal phase.

- [ ] **Step 2: Commit**

```bash
git add js/debrief.js
git commit -m "feat: add chatbot debrief with 4 behavioral reveals and mechanism explanations"
```

---

### Task 20: Indie Game Reveal Card + Capture

**Files:**
- Modify: `js/reveal.js`
- Modify: `css/reveal.css`
- Modify: `js/capture.js`

Rebuild the reveal as the indie game persona card with 5 animated beats.

- [ ] **Step 1: Rewrite reveal.css with indie game aesthetic**

Dark gradient backgrounds, particle accents, glow effects, the Spotify Wrapped-style card layout. The mockup from the brainstorm session (in `.superpowers/brainstorm/`) is the reference.

Key CSS: gradient card backgrounds per chronotype color, stat grid with large numbers, distraction breakdown bar, era timeline with glow marker, share card layout.

- [ ] **Step 2: Rewrite reveal.js with 5-beat sequence**

Beat 1: Particle convergence → number
Beat 2: Meta moment text
Beat 3: Chronotype card with primary + secondary, loads from `chronotypes.json`
Beat 4: Era timeline + percentile
Beat 5: Challenge + CTA

Each beat animates in with CSS transitions. The chronotype card uses the color and icon from the JSON data.

- [ ] **Step 3: Update capture.js with share card + challenge mechanic**

Canvas-generated share card encoding score + type + era. Web Share API with clipboard fallback. "What's your distraction type?" as share text. Intension early access CTA.

- [ ] **Step 4: Full end-to-end test**

Run through the complete experience as Knowledge Worker. Verify:
1. Onboarding → persona hook → framing → "Let's go"
2. Desktop environment → 4 phases with transitions
3. Notifications during light and cascade
4. Debrief chatbot with real numbers
5. Reveal: particle convergence → meta → chronotype card → timeline → challenge
6. Share card generates, CTA links to intension.us

- [ ] **Step 5: Commit**

```bash
git add js/reveal.js js/capture.js css/reveal.css
git commit -m "feat: rebuild reveal as indie game persona card with 5-beat sequence and share mechanics"
```

---

## Deferred to v0.4

- **Phone environment (`phone.js`)** — Spec calls for iOS phone path. v0.3 focuses on Mac desktop for all personas to prove the experience. Phone path is a natural v0.4 addition once the app renderer system is proven.
- **Audio pings** — Optional sound on notifications. Deferred to avoid browser autoplay friction.
- **Real Instagram oEmbed** — Feed app uses styled cards first. Real embeds added once the flow is proven.

---

## Post-Implementation

After all 20 tasks:

1. **Deploy preview:** `cd ~/development/attention-diagnostic && vercel deploy`
2. **Send Conor the preview URL** for testing
3. **Update active-work.md** with v0.3 status
4. **Sync to Primitive** if Conor has set up the shared context
