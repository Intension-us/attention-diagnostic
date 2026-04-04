// === Browser App Renderer — js/apps/browser.js ===
// Simulated web browser for the Attention Diagnostic.
// Supports action types: search | find_in_article | copy_url
// Contract: window.Apps.browser.{ render, onAction, getMetrics, destroy }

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
  // SHARED: ADDRESS BAR
  // ============================
  function buildAddressBar(url, query) {
    const bar = el('div');
    bar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid #e0e0e0;flex-shrink:0;';

    // Nav icons
    const navGroup = el('div');
    navGroup.style.cssText = 'display:flex;gap:6px;';
    ['‹', '›', '↻'].forEach(icon => {
      const btn = el('span');
      btn.style.cssText = 'font-size:16px;color:#9aa0a6;cursor:default;user-select:none;padding:0 2px;';
      btn.textContent = icon;
      navGroup.appendChild(btn);
    });

    const urlBox = el('div');
    urlBox.style.cssText = 'flex:1;background:#f1f3f4;border-radius:20px;padding:6px 14px;font-size:13px;color:#202124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:default;display:flex;align-items:center;gap:6px;';

    const lockIcon = el('span');
    lockIcon.style.cssText = 'font-size:12px;color:#1a73e8;flex-shrink:0;';
    lockIcon.textContent = '\uD83D\uDD12';

    const urlText = el('span');
    urlText.textContent = url || (query ? 'google.com/search?q=' + encodeURIComponent(query) : 'google.com');

    urlBox.appendChild(lockIcon);
    urlBox.appendChild(urlText);
    bar.appendChild(navGroup);
    bar.appendChild(urlBox);

    // Bookmark icon
    const bookmark = el('span');
    bookmark.style.cssText = 'font-size:16px;color:#9aa0a6;cursor:default;';
    bookmark.textContent = '\u2606';
    bar.appendChild(bookmark);

    return bar;
  }

  // ============================
  // RENDER: SEARCH (Google-style SERPs)
  // ============================
  function renderSearch(container, stepConfig) {
    container.innerHTML = '';

    const query = stepConfig.query || 'search query';
    const target = stepConfig.target || {};
    const decoys = stepConfig.decoys || [];
    const results = shuffle([
      { ...target, _isTarget: true },
      ...decoys.map(d => ({ ...d, _isTarget: false }))
    ]);

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#fff;font-family:arial,sans-serif;';

    // Chrome-like top bar (tab strip)
    const tabStrip = el('div');
    tabStrip.style.cssText = 'display:flex;align-items:flex-end;background:#dee1e6;padding:6px 8px 0;gap:2px;flex-shrink:0;';
    const tab = el('div');
    tab.style.cssText = 'background:#fff;border-radius:8px 8px 0 0;padding:5px 16px;font-size:12px;color:#202124;font-weight:500;max-width:160px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    tab.textContent = query + ' - Google Search';
    tabStrip.appendChild(tab);
    root.appendChild(tabStrip);

    // Address bar
    root.appendChild(buildAddressBar(null, query));

    // Google header
    const googleHeader = el('div');
    googleHeader.style.cssText = 'display:flex;align-items:center;gap:12px;padding:10px 16px;border-bottom:1px solid #e0e0e0;flex-shrink:0;';

    const googleLogo = el('span');
    googleLogo.style.cssText = 'font-size:20px;font-weight:700;letter-spacing:-1px;';
    googleLogo.innerHTML = '<span style="color:#4285f4">G</span><span style="color:#ea4335">o</span><span style="color:#fbbc05">o</span><span style="color:#4285f4">g</span><span style="color:#34a853">l</span><span style="color:#ea4335">e</span>';

    const searchBox = el('div');
    searchBox.style.cssText = 'flex:1;border:1px solid #dfe1e5;border-radius:24px;padding:8px 16px;font-size:14px;color:#202124;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.08);';
    searchBox.textContent = query;

    googleHeader.appendChild(googleLogo);
    googleHeader.appendChild(searchBox);
    root.appendChild(googleHeader);

    // Results tabs
    const tabsBar = el('div');
    tabsBar.style.cssText = 'display:flex;gap:0;padding:0 16px;border-bottom:1px solid #e0e0e0;flex-shrink:0;';
    ['All', 'Images', 'News', 'Videos', 'Maps'].forEach((tab, i) => {
      const t = el('div');
      t.style.cssText = 'padding:8px 12px;font-size:13px;cursor:pointer;border-bottom:3px solid ' + (i === 0 ? '#1a73e8' : 'transparent') + ';color:' + (i === 0 ? '#1a73e8' : '#70757a') + ';font-weight:' + (i === 0 ? '600' : '400') + ';';
      t.textContent = tab;
      tabsBar.appendChild(t);
    });
    root.appendChild(tabsBar);

    // Results area
    const resultsArea = el('div');
    resultsArea.style.cssText = 'flex:1;overflow-y:auto;padding:12px 16px;display:flex;flex-direction:column;gap:18px;';

    const statsLine = el('div');
    statsLine.style.cssText = 'font-size:13px;color:#70757a;margin-bottom:4px;';
    statsLine.textContent = 'About 1,240,000 results (0.42 seconds)';
    resultsArea.appendChild(statsLine);

    results.forEach(result => {
      const item = el('div');
      item.style.cssText = 'cursor:pointer;padding:6px 8px;border-radius:6px;transition:background 0.1s;';
      item.setAttribute('tabindex', '0');
      item.setAttribute('role', 'link');
      item.setAttribute('aria-label', result.title || 'Search result');

      const siteInfo = el('div');
      siteInfo.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:3px;';
      const favicon = el('div');
      favicon.style.cssText = 'width:16px;height:16px;border-radius:2px;background:#f1f3f4;display:flex;align-items:center;justify-content:center;font-size:10px;';
      favicon.textContent = (result.domain || 'W')[0].toUpperCase();
      const domain = el('span');
      domain.style.cssText = 'font-size:12px;color:#202124;';
      domain.textContent = result.domain || 'www.example.com';
      const chevron = el('span');
      chevron.style.cssText = 'font-size:10px;color:#70757a;';
      chevron.textContent = '›';
      siteInfo.appendChild(favicon);
      siteInfo.appendChild(domain);
      siteInfo.appendChild(chevron);
      item.appendChild(siteInfo);

      const titleEl = el('div');
      titleEl.style.cssText = 'font-size:18px;color:#1a0dab;font-weight:400;margin-bottom:3px;line-height:1.3;';
      titleEl.textContent = result.title || '';
      item.appendChild(titleEl);

      const urlEl = el('div');
      urlEl.style.cssText = 'font-size:13px;color:#006621;margin-bottom:4px;';
      urlEl.textContent = result.url || result.domain || '';
      item.appendChild(urlEl);

      const descEl = el('div');
      descEl.style.cssText = 'font-size:14px;color:#4d5156;line-height:1.5;';
      descEl.textContent = result.description || '';
      item.appendChild(descEl);

      on(item, 'mouseenter', () => { item.style.background = 'rgba(0,0,0,0.03)'; });
      on(item, 'mouseleave', () => { item.style.background = 'transparent'; });

      function handleClick() {
        _clicks++;
        if (result._isTarget) {
          titleEl.style.color = '#177dcd';
          fireAction({ selected: true, title: result.title, url: result.url });
        } else {
          _errors++;
          item.style.background = 'rgba(255,71,87,0.08)';
          setTimeout(() => { item.style.background = 'transparent'; }, 500);
        }
      }

      on(item, 'click', handleClick);
      on(item, 'keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick(); }
      });

      resultsArea.appendChild(item);
    });

    root.appendChild(resultsArea);
    container.appendChild(root);
  }

  // ============================
  // RENDER: FIND_IN_ARTICLE
  // ============================
  function renderFindInArticle(container, stepConfig) {
    container.innerHTML = '';

    const article = stepConfig.article || {};
    const url = article.url || stepConfig.url || 'en.wikipedia.org/wiki/Article';

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#fff;font-family:Georgia,"Times New Roman",serif;';

    // Tab strip
    const tabStrip = el('div');
    tabStrip.style.cssText = 'display:flex;align-items:flex-end;background:#dee1e6;padding:6px 8px 0;flex-shrink:0;font-family:arial,sans-serif;';
    const tab = el('div');
    tab.style.cssText = 'background:#fff;border-radius:8px 8px 0 0;padding:5px 16px;font-size:12px;color:#202124;font-weight:500;max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    tab.textContent = article.title || 'Article';
    tabStrip.appendChild(tab);
    root.appendChild(tabStrip);

    // Address bar
    root.appendChild(buildAddressBar(url));

    // Article content
    const articleArea = el('div');
    articleArea.style.cssText = 'flex:1;overflow-y:auto;padding:20px 24px;';

    const articleTitle = el('h1');
    articleTitle.style.cssText = 'font-size:24px;font-weight:700;color:#202124;margin:0 0 8px;font-family:arial,sans-serif;border-bottom:1px solid #a2a9b1;padding-bottom:8px;';
    articleTitle.textContent = article.title || 'Article Title';
    articleArea.appendChild(articleTitle);

    const metaLine = el('div');
    metaLine.style.cssText = 'font-size:12px;color:#54595d;margin-bottom:16px;font-family:arial,sans-serif;';
    metaLine.textContent = 'From the free encyclopedia';
    articleArea.appendChild(metaLine);

    const paragraphs = article.paragraphs || [];
    paragraphs.forEach(para => {
      const p = el('p');
      p.style.cssText = 'font-size:14px;color:#202124;line-height:1.7;margin-bottom:14px;';
      p.innerHTML = para;

      // Wire up <strong> clicks
      const strongs = p.querySelectorAll('strong');
      strongs.forEach(strongEl => {
        strongEl.style.cssText = 'cursor:pointer;background:rgba(255,230,0,0.3);padding:1px 2px;border-radius:2px;font-weight:700;';
        strongEl.setAttribute('tabindex', '0');
        strongEl.setAttribute('role', 'button');
        strongEl.setAttribute('aria-label', 'Extract: ' + strongEl.textContent);

        function handleExtract() {
          _clicks++;
          strongEl.style.background = 'rgba(0,212,170,0.3)';
          fireAction({ extracted: strongEl.textContent.trim() });
        }

        on(strongEl, 'click', (e) => { e.stopPropagation(); handleExtract(); });
        on(strongEl, 'keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleExtract(); }
        });
      });

      articleArea.appendChild(p);
    });

    root.appendChild(articleArea);
    container.appendChild(root);
  }

  // ============================
  // RENDER: COPY_URL
  // ============================
  function renderCopyUrl(container, stepConfig) {
    container.innerHTML = '';

    const url = stepConfig.url || 'https://example.com/page';

    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#fff;font-family:arial,sans-serif;';

    // Tab strip
    const tabStrip = el('div');
    tabStrip.style.cssText = 'display:flex;align-items:flex-end;background:#dee1e6;padding:6px 8px 0;flex-shrink:0;';
    const tab = el('div');
    tab.style.cssText = 'background:#fff;border-radius:8px 8px 0 0;padding:5px 16px;font-size:12px;color:#202124;font-weight:500;max-width:200px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    tab.textContent = stepConfig.pageTitle || 'Page';
    tabStrip.appendChild(tab);
    root.appendChild(tabStrip);

    // Address bar with copy button
    const bar = el('div');
    bar.style.cssText = 'display:flex;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid #e0e0e0;flex-shrink:0;';

    const navGroup = el('div');
    navGroup.style.cssText = 'display:flex;gap:6px;';
    ['\u2039', '\u203a', '\u21bb'].forEach(icon => {
      const btn = el('span');
      btn.style.cssText = 'font-size:16px;color:#9aa0a6;cursor:default;padding:0 2px;';
      btn.textContent = icon;
      navGroup.appendChild(btn);
    });

    const urlBox = el('div');
    urlBox.style.cssText = 'flex:1;background:#f1f3f4;border-radius:20px;padding:6px 14px;font-size:13px;color:#202124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:text;display:flex;align-items:center;gap:6px;';

    const lockIcon = el('span');
    lockIcon.style.cssText = 'font-size:12px;color:#1a73e8;flex-shrink:0;';
    lockIcon.textContent = '\uD83D\uDD12';

    const urlText = el('span');
    urlText.textContent = url;

    urlBox.appendChild(lockIcon);
    urlBox.appendChild(urlText);

    const copyBtn = el('button', 'app-action-btn');
    copyBtn.textContent = 'Copy';
    copyBtn.setAttribute('aria-label', 'Copy URL');
    copyBtn.style.cssText += 'font-size:12px;padding:5px 12px;border-radius:16px;';

    on(copyBtn, 'click', () => {
      _clicks++;
      copyBtn.textContent = 'Copied!';
      copyBtn.style.background = '#34a853';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
        copyBtn.style.background = '';
      }, 1000);
      fireAction({ url });
    });

    on(copyBtn, 'keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); _clicks++; fireAction({ url }); }
    });

    bar.appendChild(navGroup);
    bar.appendChild(urlBox);
    bar.appendChild(copyBtn);
    root.appendChild(bar);

    // Page preview
    const pagePreview = el('div');
    pagePreview.style.cssText = 'flex:1;padding:24px;overflow-y:auto;';

    const pageTitle = el('h1');
    pageTitle.style.cssText = 'font-size:26px;font-weight:700;color:#202124;margin:0 0 12px;';
    pageTitle.textContent = stepConfig.pageTitle || 'Page Title';
    pagePreview.appendChild(pageTitle);

    const pageMeta = el('div');
    pageMeta.style.cssText = 'font-size:12px;color:#70757a;margin-bottom:20px;display:flex;gap:16px;';
    pageMeta.innerHTML = '<span>Published April 2, 2026</span><span>5 min read</span>';
    pagePreview.appendChild(pageMeta);

    const pageBody = el('p');
    pageBody.style.cssText = 'font-size:15px;color:#3c4043;line-height:1.7;';
    pageBody.textContent = stepConfig.snippet || 'This page contains the information you need. Copy the URL above to share it.';
    pagePreview.appendChild(pageBody);

    // Hint callout
    const hint = el('div');
    hint.style.cssText = 'margin-top:20px;padding:12px 16px;background:#e8f0fe;border-radius:8px;font-size:13px;color:#1a73e8;border-left:3px solid #1a73e8;';
    hint.textContent = 'Copy the URL in the address bar to complete this task.';
    pagePreview.appendChild(hint);

    root.appendChild(pagePreview);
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

    const action = (stepConfig && stepConfig.action) || 'search';

    switch (action) {
      case 'search':
        renderSearch(container, stepConfig);
        break;
      case 'find_in_article':
        renderFindInArticle(container, stepConfig);
        break;
      case 'copy_url':
        renderCopyUrl(container, stepConfig);
        break;
      default:
        renderSearch(container, stepConfig);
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

  window.Apps.browser = {
    render,
    onAction,
    getMetrics,
    destroy
  };
})();
