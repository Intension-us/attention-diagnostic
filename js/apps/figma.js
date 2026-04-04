// === Figma App Renderer — js/apps/figma.js ===
// Simulated Figma for the Attention Diagnostic.
// Supports action types: find_component | copy_link
// Contract: window.Apps.figma.{ render, onAction, getMetrics, destroy }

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
  // COMPONENT DEFINITIONS
  // ============================
  const COMPONENTS = [
    { id: 'hero',    label: 'Hero Section',    color: '#2d6a9f', x: 60,  y: 40,  w: 280, h: 80  },
    { id: 'nav',     label: 'Nav Bar',         color: '#1a3a5c', x: 60,  y: 140, w: 280, h: 36  },
    { id: 'card',    label: 'Card Component',  color: '#3a5a3a', x: 60,  y: 196, w: 120, h: 70  },
    { id: 'cta',     label: 'CTA Button',      color: '#7a3a3a', x: 200, y: 196, w: 140, h: 70  },
    { id: 'footer',  label: 'Footer',          color: '#2a2a4a', x: 60,  y: 286, w: 280, h: 50  },
    { id: 'sidebar', label: 'Sidebar Nav',     color: '#4a3a6a', x: 360, y: 40,  w: 80,  h: 180 },
    { id: 'modal',   label: 'Modal Dialog',    color: '#5a4a2a', x: 360, y: 240, w: 180, h: 96  },
  ];

  // ============================
  // RENDER: FIND_COMPONENT
  // ============================
  function renderFindComponent(container, stepConfig) {
    container.innerHTML = '';

    const targetId = (stepConfig.target && stepConfig.target.componentId) || 'cta';
    const targetComponent = COMPONENTS.find(c => c.id === targetId) || COMPONENTS[3];

    // Root layout
    const root = el('div');
    root.style.cssText = 'display:flex;height:100%;overflow:hidden;background:#1e1e1e;';

    // --- Left sidebar: layers panel ---
    const sidebar = el('div');
    sidebar.style.cssText = 'width:160px;min-width:140px;background:#2c2c2c;border-right:1px solid #3a3a3a;display:flex;flex-direction:column;flex-shrink:0;';

    const sidebarHeader = el('div');
    sidebarHeader.style.cssText = 'padding:10px 12px 6px;font-size:10px;font-weight:600;color:#888;text-transform:uppercase;letter-spacing:0.06em;border-bottom:1px solid #3a3a3a;';
    sidebarHeader.textContent = 'Layers';
    sidebar.appendChild(sidebarHeader);

    const layersList = el('div');
    layersList.style.cssText = 'flex:1;overflow-y:auto;padding:4px 0;';

    COMPONENTS.forEach(comp => {
      const layerItem = el('div');
      const isTarget = comp.id === targetId;
      layerItem.style.cssText = `padding:5px 12px;font-size:11px;color:${isTarget ? '#a8d8ff' : '#9a9a9a'};cursor:default;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;`;

      const icon = el('span');
      icon.style.cssText = `width:8px;height:8px;border-radius:1px;background:${comp.color};flex-shrink:0;display:inline-block;`;
      layerItem.appendChild(icon);

      const nameSpan = el('span');
      nameSpan.textContent = comp.label;
      nameSpan.style.cssText = 'overflow:hidden;text-overflow:ellipsis;';
      layerItem.appendChild(nameSpan);

      layersList.appendChild(layerItem);
    });
    sidebar.appendChild(layersList);
    root.appendChild(sidebar);

    // --- Main column: toolbar + canvas ---
    const main = el('div');
    main.style.cssText = 'flex:1;display:flex;flex-direction:column;min-width:0;';

    // Toolbar
    const toolbar = el('div');
    toolbar.style.cssText = 'height:40px;background:#2c2c2c;border-bottom:1px solid #3a3a3a;display:flex;align-items:center;padding:0 12px;gap:10px;flex-shrink:0;';

    const logo = el('span');
    logo.style.cssText = 'font-size:13px;font-weight:700;color:#a259ff;letter-spacing:-0.02em;margin-right:4px;';
    logo.textContent = 'Figma';
    toolbar.appendChild(logo);

    const fileName = el('span');
    fileName.style.cssText = 'font-size:12px;color:#888;';
    fileName.textContent = '/ Design System';
    toolbar.appendChild(fileName);

    const spacer = el('div');
    spacer.style.cssText = 'flex:1;';
    toolbar.appendChild(spacer);

    ['Move', 'Scale', 'Comment'].forEach(tool => {
      const btn = el('button');
      btn.style.cssText = 'background:none;border:none;color:#888;font-size:10px;cursor:default;padding:4px 6px;border-radius:4px;font-family:inherit;';
      btn.textContent = tool;
      toolbar.appendChild(btn);
    });

    main.appendChild(toolbar);

    // Canvas area
    const canvasWrap = el('div');
    canvasWrap.style.cssText = 'flex:1;overflow:auto;position:relative;background:#1e1e1e;';

    const canvas = el('div');
    canvas.style.cssText = 'position:relative;margin:20px auto;width:500px;min-height:380px;';

    // Frame label
    const frameLabel = el('div');
    frameLabel.style.cssText = 'position:absolute;top:-18px;left:0;font-size:10px;color:#666;';
    frameLabel.textContent = 'Main / Components';
    canvas.appendChild(frameLabel);

    // Render components
    COMPONENTS.forEach(comp => {
      const isTarget = comp.id === targetId;

      const compEl = el('div');
      compEl.style.cssText = [
        `position:absolute;`,
        `left:${comp.x}px;top:${comp.y}px;`,
        `width:${comp.w}px;height:${comp.h}px;`,
        `background:${comp.color};`,
        `border-radius:3px;`,
        `display:flex;align-items:center;justify-content:center;`,
        `cursor:${isTarget ? 'pointer' : 'default'};`,
        `transition:box-shadow 0.15s, transform 0.15s;`,
        isTarget ? `box-shadow:0 0 0 2px rgba(168,217,255,0.35);` : '',
      ].join('');

      const label = el('span');
      label.style.cssText = `font-size:${comp.h < 40 ? 9 : 11}px;font-weight:500;color:rgba(255,255,255,0.75);pointer-events:none;text-align:center;padding:2px 6px;`;
      label.textContent = comp.label;
      compEl.appendChild(label);

      if (isTarget) {
        // Subtle pulsing highlight
        compEl.style.outline = '1.5px dashed rgba(168,217,255,0.5)';
        compEl.style.outlineOffset = '2px';

        on(compEl, 'mouseenter', () => {
          compEl.style.boxShadow = '0 0 0 2px #a8d8ff';
          compEl.style.transform = 'scale(1.015)';
        });
        on(compEl, 'mouseleave', () => {
          compEl.style.boxShadow = '0 0 0 2px rgba(168,217,255,0.35)';
          compEl.style.transform = '';
        });

        function handleClick() {
          _clicks++;
          compEl.style.outline = '2px solid #18a0fb';
          compEl.style.outlineOffset = '2px';
          fireAction({ selected: true, componentId: comp.id, label: comp.label });
        }

        on(compEl, 'click', handleClick);
      } else {
        on(compEl, 'click', () => {
          _clicks++;
          _errors++;
          compEl.style.outline = '1.5px solid rgba(255,71,87,0.5)';
          setTimeout(() => { compEl.style.outline = ''; }, 600);
        });
      }

      canvas.appendChild(compEl);
    });

    canvasWrap.appendChild(canvas);
    main.appendChild(canvasWrap);
    root.appendChild(main);
    container.appendChild(root);
  }

  // ============================
  // RENDER: COPY_LINK
  // ============================
  function renderCopyLink(container, stepConfig) {
    container.innerHTML = '';

    const componentName = (stepConfig.component && stepConfig.component.name) || 'CTA Button';
    const linkValue = (stepConfig.component && stepConfig.component.link) || 'figma.com/file/abc123?node-id=42';

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#1e1e1e;';

    // Toolbar with component name + copy link button
    const toolbar = el('div');
    toolbar.style.cssText = 'height:44px;background:#2c2c2c;border-bottom:1px solid #3a3a3a;display:flex;align-items:center;padding:0 14px;gap:10px;flex-shrink:0;';

    const logo = el('span');
    logo.style.cssText = 'font-size:13px;font-weight:700;color:#a259ff;margin-right:6px;';
    logo.textContent = 'Figma';
    toolbar.appendChild(logo);

    const compName = el('span');
    compName.style.cssText = 'font-size:12px;color:#ccc;font-weight:500;';
    compName.textContent = componentName;
    toolbar.appendChild(compName);

    const spacer = el('div');
    spacer.style.cssText = 'flex:1;';
    toolbar.appendChild(spacer);

    // Copy Link button
    const copyBtn = el('button');
    copyBtn.style.cssText = 'background:#18a0fb;color:#fff;border:none;border-radius:6px;padding:6px 14px;font-size:12px;font-weight:600;cursor:pointer;font-family:inherit;transition:opacity 0.15s;';
    copyBtn.textContent = 'Copy Link';

    on(copyBtn, 'mouseenter', () => { copyBtn.style.opacity = '0.85'; });
    on(copyBtn, 'mouseleave', () => { copyBtn.style.opacity = '1'; });

    on(copyBtn, 'click', () => {
      _clicks++;
      copyBtn.textContent = 'Copied!';
      copyBtn.style.background = '#00d4aa';
      fireAction({ link: linkValue });
    });

    toolbar.appendChild(copyBtn);
    root.appendChild(toolbar);

    // Selected component preview
    const preview = el('div');
    preview.style.cssText = 'flex:1;display:flex;align-items:center;justify-content:center;background:#1e1e1e;';

    const selectedFrame = el('div');
    selectedFrame.style.cssText = 'position:relative;width:260px;height:140px;';

    const selLabel = el('div');
    selLabel.style.cssText = 'position:absolute;top:-20px;left:0;font-size:10px;color:#888;';
    selLabel.textContent = componentName;
    selectedFrame.appendChild(selLabel);

    const compBox = el('div');
    compBox.style.cssText = 'width:100%;height:100%;background:#7a3a3a;border-radius:6px;display:flex;align-items:center;justify-content:center;outline:2px solid #18a0fb;outline-offset:3px;';

    const compText = el('span');
    compText.style.cssText = 'font-size:14px;font-weight:600;color:rgba(255,255,255,0.85);';
    compText.textContent = componentName;
    compBox.appendChild(compText);

    selectedFrame.appendChild(compBox);

    // Selection handles (corner dots)
    [
      'top:-4px;left:-4px;', 'top:-4px;right:-4px;',
      'bottom:-4px;left:-4px;', 'bottom:-4px;right:-4px;'
    ].forEach(pos => {
      const handle = el('div');
      handle.style.cssText = `position:absolute;${pos}width:8px;height:8px;background:#fff;border:2px solid #18a0fb;border-radius:1px;`;
      selectedFrame.appendChild(handle);
    });

    preview.appendChild(selectedFrame);
    root.appendChild(preview);

    // Properties panel hint at bottom
    const hint = el('div');
    hint.style.cssText = 'padding:10px 16px;background:#2c2c2c;border-top:1px solid #3a3a3a;font-size:11px;color:#666;';
    hint.textContent = 'Select the component, then click Copy Link to share it.';
    root.appendChild(hint);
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

    const action = (stepConfig && stepConfig.action) || 'find_component';

    switch (action) {
      case 'find_component':
        renderFindComponent(container, stepConfig);
        break;
      case 'copy_link':
        renderCopyLink(container, stepConfig);
        break;
      default:
        renderFindComponent(container, stepConfig);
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

  window.Apps.figma = { render, onAction, getMetrics, destroy };
})();
