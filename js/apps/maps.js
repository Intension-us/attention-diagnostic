// === Maps App Renderer — js/apps/maps.js ===
// Simulated Apple Maps for the Attention Diagnostic.
// Supports action types: find_directions | copy_address
// Contract: window.Apps.maps.{ render, onAction, getMetrics, destroy }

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

  // ============================
  // MAP BACKGROUND (CSS art)
  // ============================
  function buildMapBackground() {
    const mapBg = el('div');
    mapBg.style.cssText = [
      'flex:1;position:relative;overflow:hidden;',
      'background:',
      'linear-gradient(rgba(168,210,155,0.3) 1px, transparent 1px),',
      'linear-gradient(90deg, rgba(168,210,155,0.3) 1px, transparent 1px),',
      '#d4e6c3;',
      'background-size:32px 32px;'
    ].join('');

    // Roads (fake)
    const roadH = el('div');
    roadH.style.cssText = 'position:absolute;left:0;top:50%;right:0;height:8px;background:#f5f0dc;border-top:1px solid #e8d98b;border-bottom:1px solid #e8d98b;transform:translateY(-50%);';
    mapBg.appendChild(roadH);

    const roadV = el('div');
    roadV.style.cssText = 'position:absolute;top:0;left:40%;bottom:0;width:6px;background:#f5f0dc;border-left:1px solid #e8d98b;border-right:1px solid #e8d98b;';
    mapBg.appendChild(roadV);

    const roadV2 = el('div');
    roadV2.style.cssText = 'position:absolute;top:0;left:70%;bottom:0;width:4px;background:#f5f0dc;border-left:1px solid #e8d98b;';
    mapBg.appendChild(roadV2);

    // Water area
    const water = el('div');
    water.style.cssText = 'position:absolute;bottom:0;right:0;width:35%;height:35%;background:rgba(147,197,220,0.5);border-radius:60% 0 0 0;';
    mapBg.appendChild(water);

    // Park
    const park = el('div');
    park.style.cssText = 'position:absolute;top:20%;left:50%;width:18%;height:22%;background:rgba(120,190,100,0.4);border-radius:6px;';
    mapBg.appendChild(park);

    return mapBg;
  }

  // ============================
  // RENDER: FIND_DIRECTIONS
  // ============================
  function renderFindDirections(container, stepConfig) {
    container.innerHTML = '';

    const destination = stepConfig.destination || 'Central Park, New York';
    const suggestions = stepConfig.suggestions || [
      { name: destination, address: '59th to 110th St, New York, NY', _isTarget: true },
      { name: 'Central Park West', address: '1 Central Park W, New York, NY 10023', _isTarget: false },
      { name: 'Central Park Zoo', address: '64th St, New York, NY 10065', _isTarget: false }
    ];

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;position:relative;';

    // Header
    const header = el('div');
    header.style.cssText = 'display:flex;align-items:center;gap:8px;padding:10px 12px;background:#fff;border-bottom:1px solid #e0e0e0;flex-shrink:0;z-index:10;';

    const backBtn = el('button', 'app-action-btn secondary');
    backBtn.textContent = '\u2039';
    backBtn.style.cssText += 'font-size:20px;padding:4px 10px;border-radius:50%;width:32px;height:32px;';
    header.appendChild(backBtn);

    const searchWrapper = el('div');
    searchWrapper.style.cssText = 'flex:1;position:relative;';
    const searchInput = el('input', 'app-search-bar');
    searchInput.type = 'text';
    searchInput.value = destination;
    searchInput.setAttribute('aria-label', 'Search destination');
    searchInput.style.cssText += 'width:100%;box-sizing:border-box;background:#f2f2f7;border-radius:10px;padding:8px 14px 8px 32px;font-size:15px;color:#1c1c1e;border:none;';
    const searchIcon = el('span');
    searchIcon.style.cssText = 'position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#8e8e93;font-size:14px;pointer-events:none;';
    searchIcon.textContent = '\uD83D\uDD0E';
    searchWrapper.appendChild(searchIcon);
    searchWrapper.appendChild(searchInput);
    header.appendChild(searchWrapper);

    root.appendChild(header);

    // Map area
    const mapArea = buildMapBackground();

    // Suggestions dropdown overlay
    const dropdown = el('div');
    dropdown.style.cssText = 'position:absolute;top:0;left:0;right:0;background:#fff;z-index:20;border-radius:0 0 12px 12px;box-shadow:0 4px 16px rgba(0,0,0,0.15);';

    let routeShown = false;

    suggestions.forEach((sug, i) => {
      const sugRow = el('div');
      sugRow.style.cssText = 'display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid #f2f2f7;cursor:pointer;transition:background 0.1s;';
      sugRow.setAttribute('tabindex', '0');
      sugRow.setAttribute('role', 'option');
      sugRow.setAttribute('aria-label', sug.name);

      const pinIcon = el('div');
      pinIcon.style.cssText = 'width:32px;height:32px;border-radius:50%;background:' + (sug._isTarget ? '#ff3b30' : '#8e8e93') + ';display:flex;align-items:center;justify-content:center;font-size:14px;color:#fff;flex-shrink:0;';
      pinIcon.textContent = '\uD83D\uDCCD';

      const sugText = el('div');
      sugText.style.cssText = 'flex:1;min-width:0;';
      const sugName = el('div');
      sugName.style.cssText = 'font-size:15px;color:#1c1c1e;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
      sugName.textContent = sug.name;
      const sugAddr = el('div');
      sugAddr.style.cssText = 'font-size:13px;color:#8e8e93;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;';
      sugAddr.textContent = sug.address || '';
      sugText.appendChild(sugName);
      sugText.appendChild(sugAddr);

      sugRow.appendChild(pinIcon);
      sugRow.appendChild(sugText);

      on(sugRow, 'mouseenter', () => { sugRow.style.background = '#f9f9f9'; });
      on(sugRow, 'mouseleave', () => { sugRow.style.background = '#fff'; });

      function handleSugClick() {
        _clicks++;
        if (sug._isTarget) {
          // Hide dropdown, show route
          dropdown.style.display = 'none';
          showRoute(mapArea, sug, routeSummary);
          routeShown = true;
          setTimeout(() => {
            fireAction({ destination: sug.name, address: sug.address });
          }, 600);
        } else {
          _errors++;
          sugRow.style.background = 'rgba(255,71,87,0.08)';
          setTimeout(() => { sugRow.style.background = '#fff'; }, 500);
        }
      }

      on(sugRow, 'click', handleSugClick);
      on(sugRow, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleSugClick(); }
      });

      dropdown.appendChild(sugRow);
    });

    mapArea.appendChild(dropdown);

    // Route summary bar (hidden initially)
    const routeSummary = el('div');
    routeSummary.style.cssText = 'display:none;padding:12px 16px;background:#fff;border-top:1px solid #e0e0e0;flex-shrink:0;';
    routeSummary.innerHTML = `
      <div style="font-size:13px;color:#8e8e93;margin-bottom:4px;">Driving \u2022 Fastest Route</div>
      <div style="display:flex;align-items:baseline;gap:10px;">
        <span style="font-size:28px;font-weight:700;color:#1c1c1e;">${stepConfig.duration || '18 min'}</span>
        <span style="font-size:15px;color:#8e8e93;">${stepConfig.distance || '8.4 mi'} \u2022 via I-278</span>
      </div>
      <div style="margin-top:8px;display:flex;gap:8px;">
        <button style="flex:1;background:#34c759;border:none;border-radius:8px;padding:8px;font-size:13px;font-weight:600;color:#fff;cursor:pointer;">Go</button>
        <button style="flex:1;background:#f2f2f7;border:none;border-radius:8px;padding:8px;font-size:13px;font-weight:500;color:#1c1c1e;cursor:pointer;">Step-by-Step</button>
      </div>
    `;

    root.appendChild(mapArea);
    root.appendChild(routeSummary);
    container.appendChild(root);
  }

  function showRoute(mapArea, destination, routeSummary) {
    // Draw destination pin
    const pin = el('div');
    pin.style.cssText = 'position:absolute;top:30%;left:40%;transform:translate(-50%,-100%);font-size:28px;z-index:5;animation:pin-drop 0.4s ease;';
    pin.textContent = '\uD83D\uDCCD';
    mapArea.appendChild(pin);

    // Draw route line
    const routeLine = el('div');
    routeLine.style.cssText = 'position:absolute;bottom:20%;left:20%;width:25%;height:4px;background:#007AFF;border-radius:2px;transform-origin:left center;z-index:4;';
    mapArea.appendChild(routeLine);

    // Show summary
    routeSummary.style.display = 'block';

    if (!document.getElementById('maps-pin-style')) {
      const style = document.createElement('style');
      style.id = 'maps-pin-style';
      style.textContent = '@keyframes pin-drop{0%{transform:translate(-50%,-200%) scale(1.4);opacity:0}60%{transform:translate(-50%,-80%) scale(0.9);opacity:1}100%{transform:translate(-50%,-100%) scale(1);opacity:1}}';
      document.head.appendChild(style);
    }
  }

  // ============================
  // RENDER: COPY_ADDRESS
  // ============================
  function renderCopyAddress(container, stepConfig) {
    container.innerHTML = '';

    const address = stepConfig.address || '350 5th Ave, New York, NY 10118';
    const locationName = stepConfig.locationName || 'Empire State Building';

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;';

    // Map background (top portion)
    const mapTop = buildMapBackground();
    mapTop.style.cssText += 'flex:0 0 55%;position:relative;';

    // Pin at center
    const pin = el('div');
    pin.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-100%);font-size:36px;z-index:5;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.3));';
    pin.textContent = '\uD83D\uDCCD';
    mapTop.appendChild(pin);

    root.appendChild(mapTop);

    // Location card
    const card = el('div');
    card.style.cssText = 'flex:1;background:#fff;padding:16px 20px;display:flex;flex-direction:column;gap:10px;overflow-y:auto;';

    const locName = el('div');
    locName.style.cssText = 'font-size:22px;font-weight:700;color:#1c1c1e;';
    locName.textContent = locationName;

    const locCategory = el('div');
    locCategory.style.cssText = 'font-size:13px;color:#8e8e93;margin-top:-4px;';
    locCategory.textContent = stepConfig.category || 'Landmark \u00b7 Tourist Attraction';

    const divider = el('div');
    divider.style.cssText = 'height:1px;background:#f2f2f7;margin:4px 0;';

    // Address row
    const addrRow = el('div');
    addrRow.style.cssText = 'display:flex;align-items:flex-start;gap:12px;padding:8px 0;';

    const addrIcon = el('div');
    addrIcon.style.cssText = 'width:32px;height:32px;border-radius:8px;background:#ff3b30;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;';
    addrIcon.textContent = '\uD83D\uDCCD';

    const addrText = el('div');
    addrText.style.cssText = 'flex:1;';
    const addrMain = el('div');
    addrMain.style.cssText = 'font-size:15px;color:#1c1c1e;line-height:1.4;';
    addrMain.textContent = address;
    const addrSub = el('div');
    addrSub.style.cssText = 'font-size:13px;color:#8e8e93;margin-top:2px;';
    addrSub.textContent = stepConfig.country || 'United States';
    addrText.appendChild(addrMain);
    addrText.appendChild(addrSub);

    addrRow.appendChild(addrIcon);
    addrRow.appendChild(addrText);
    card.appendChild(locName);
    card.appendChild(locCategory);
    card.appendChild(divider);
    card.appendChild(addrRow);

    // Action buttons row
    const actionsRow = el('div');
    actionsRow.style.cssText = 'display:flex;gap:8px;margin-top:4px;';

    const copyBtn = el('button');
    copyBtn.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px;background:#f2f2f7;border:none;border-radius:10px;cursor:pointer;transition:background 0.1s;font-family:inherit;';
    copyBtn.setAttribute('tabindex', '0');
    copyBtn.setAttribute('aria-label', 'Copy address');

    const copyIcon = el('span');
    copyIcon.style.cssText = 'font-size:18px;';
    copyIcon.textContent = '\uD83D\uDCCB';
    const copyLabel = el('span');
    copyLabel.style.cssText = 'font-size:12px;color:#1c1c1e;font-weight:500;';
    copyLabel.textContent = 'Copy Address';
    copyBtn.appendChild(copyIcon);
    copyBtn.appendChild(copyLabel);

    const directionsBtn = el('button');
    directionsBtn.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 8px;background:#f2f2f7;border:none;border-radius:10px;cursor:pointer;font-family:inherit;';
    const dirIcon = el('span');
    dirIcon.style.cssText = 'font-size:18px;';
    dirIcon.textContent = '\uD83D\uDEE3\uFE0F';
    const dirLabel = el('span');
    dirLabel.style.cssText = 'font-size:12px;color:#1c1c1e;font-weight:500;';
    dirLabel.textContent = 'Directions';
    directionsBtn.appendChild(dirIcon);
    directionsBtn.appendChild(dirLabel);

    on(copyBtn, 'mouseenter', () => { copyBtn.style.background = '#e5e5ea'; });
    on(copyBtn, 'mouseleave', () => { copyBtn.style.background = '#f2f2f7'; });

    on(copyBtn, 'click', () => {
      _clicks++;
      copyLabel.textContent = 'Copied!';
      copyBtn.style.background = '#34c759';
      copyIcon.textContent = '\u2713';
      setTimeout(() => {
        copyLabel.textContent = 'Copy Address';
        copyBtn.style.background = '#f2f2f7';
        copyIcon.textContent = '\uD83D\uDCCB';
      }, 1200);
      fireAction({ address });
    });

    on(copyBtn, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); _clicks++; fireAction({ address }); }
    });

    actionsRow.appendChild(copyBtn);
    actionsRow.appendChild(directionsBtn);
    card.appendChild(actionsRow);

    root.appendChild(card);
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

    const action = (stepConfig && stepConfig.action) || 'copy_address';

    switch (action) {
      case 'find_directions':
        renderFindDirections(container, stepConfig);
        break;
      case 'copy_address':
        renderCopyAddress(container, stepConfig);
        break;
      default:
        renderCopyAddress(container, stepConfig);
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

  window.Apps.maps = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
