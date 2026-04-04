// === Doomscroll Feed App Renderer — js/apps/feed.js ===
// Simulated Instagram/Pinterest-style vertical feed for the Attention Diagnostic.
// The Creative persona's Phase 3 trap — target buried 15-20 items deep.
// Supports action types: find_in_feed
// Contract: window.Apps.feed.{ render, onAction, getMetrics, destroy }
//
// UNIQUE METRICS:
//   scrollDepth       — max scroll position reached (px)
//   targetPosition    — index of target item in feed
//   scrollPastTarget  — whether user scrolled past target without clicking
//   lingerItems       — count of items visible in viewport for >2s (IntersectionObserver)
//   timeToFindTarget  — ms from first scroll to clicking target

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

  let _listeners = [];       // [{ el, type, fn }]
  let _observers = [];       // IntersectionObservers to disconnect on destroy

  // Feed-specific metrics
  let _scrollDepth = 0;
  let _targetPosition = 0;
  let _scrollPastTarget = false;
  let _lingerItems = 0;
  let _timeToFindTarget = 0;
  let _firstScrollTime = 0;
  let _targetClicked = false;

  // Linger tracking: itemIndex → { enteredAt, counted }
  let _lingerMap = {};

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

  // ============================
  // FEED CONTENT
  // ============================
  const FEED_ITEMS = [
    // Pre-target content — engineered to be scroll-worthy
    {
      user: 'minimalhaus',
      avatar: 'M',
      avatarColor: '#5a7d8f',
      time: '2m ago',
      gradient: 'linear-gradient(160deg, #f5f0e8 0%, #e8dcc8 60%, #d4c5a9 100%)',
      caption: 'minimal workspace inspo ✨ nothing on the desk except what matters',
      likes: '2,412',
      comments: '38',
      shares: '91',
      isVideo: false,
    },
    {
      user: 'goldenhour.co',
      avatar: 'G',
      avatarColor: '#c07a20',
      time: '5m ago',
      gradient: 'linear-gradient(160deg, #ffeaa0 0%, #f5a623 50%, #f76b1c 100%)',
      caption: 'golden hour never gets old 🌅 shot this through my window at 6:47pm',
      likes: '8,142',
      comments: '217',
      shares: '1.2k',
      isVideo: false,
    },
    {
      user: 'texturepack_',
      avatar: 'T',
      avatarColor: '#4a6fa5',
      time: '8m ago',
      gradient: 'linear-gradient(135deg, #1a3a6a 0%, #2d5a9f 50%, #5b8fd4 100%)',
      caption: 'new texture pack dropped 🎨 link in bio — 47 abstract files, all hi-res',
      likes: '1,204',
      comments: '89',
      shares: '440',
      isVideo: true,
    },
    {
      user: 'earthtones.daily',
      avatar: 'E',
      avatarColor: '#6b8f4a',
      time: '12m ago',
      gradient: 'linear-gradient(160deg, #c8e6c0 0%, #7dba6a 50%, #4a8f3f 100%)',
      caption: 'touching grass (literally) 🌱 took a whole hour away from screens and genuinely feel different',
      likes: '5,731',
      comments: '342',
      shares: '892',
      isVideo: false,
    },
    {
      user: 'colorstudio',
      avatar: 'C',
      avatarColor: '#b05a8f',
      time: '18m ago',
      gradient: 'linear-gradient(160deg, #ff9a9e 0%, #fad0c4 50%, #ffecd2 100%)',
      caption: 'color palette of the week 🎨 peach, cream, dusty rose — saving this forever',
      likes: '3,318',
      comments: '127',
      shares: '678',
      isVideo: false,
    },
    {
      user: 'pourpainting.vid',
      avatar: 'P',
      avatarColor: '#8f5a20',
      time: '22m ago',
      gradient: 'linear-gradient(135deg, #833ab4 0%, #fd1d1d 50%, #fcb045 100%)',
      caption: 'satisfying pour painting 🖌️ watched this 12 times. not exaggerating.',
      likes: '12,047',
      comments: '891',
      shares: '3.4k',
      isVideo: true,
    },
    {
      user: 'midnightstudio',
      avatar: 'N',
      avatarColor: '#3a3a6a',
      time: '31m ago',
      gradient: 'linear-gradient(160deg, #0d0d1a 0%, #1a1a3e 50%, #2d2d6a 100%)',
      caption: 'midnight studio vibes 🌙 3am and the ideas are finally flowing. why is this always the case',
      likes: '4,512',
      comments: '203',
      shares: '567',
      isVideo: false,
    },
    {
      user: 'serotoninaesthetics',
      avatar: 'S',
      avatarColor: '#c0a020',
      time: '35m ago',
      gradient: 'linear-gradient(135deg, #f9f047 0%, #f0c020 60%, #e8a000 100%)',
      caption: 'serotonin boost needed ☀️ making this my desktop bg immediately',
      likes: '6,884',
      comments: '156',
      shares: '1.8k',
      isVideo: false,
    },
    {
      user: 'calmdesign.io',
      avatar: 'D',
      avatarColor: '#5a8fa0',
      time: '41m ago',
      gradient: 'linear-gradient(160deg, #e0f4f8 0%, #a8d8ea 50%, #6ab8d4 100%)',
      caption: 'white space is not wasted space 🫧 controversial take: most UIs have too much going on',
      likes: '7,220',
      comments: '492',
      shares: '1.1k',
      isVideo: false,
    },
    {
      user: 'skintonepalette',
      avatar: 'K',
      avatarColor: '#a0705a',
      time: '47m ago',
      gradient: 'linear-gradient(135deg, #f5d5b0 0%, #d4956a 50%, #a0604a 100%)',
      caption: 'warm skin tone reference palette 🎨 for digital artists — free to use, please credit',
      likes: '9,601',
      comments: '378',
      shares: '2.7k',
      isVideo: false,
    },
    {
      user: 'foggymornings',
      avatar: 'F',
      avatarColor: '#7a8f9a',
      time: '52m ago',
      gradient: 'linear-gradient(160deg, #c8d8e8 0%, #a0b8cc 50%, #7a98b0 100%)',
      caption: 'fog came in at 7am and I had to document it 🌫️ bay area magic',
      likes: '3,091',
      comments: '74',
      shares: '289',
      isVideo: false,
    },
    {
      user: 'brutalistdesign',
      avatar: 'B',
      avatarColor: '#5a5a5a',
      time: '1h ago',
      gradient: 'linear-gradient(135deg, #404040 0%, #606060 50%, #808080 100%)',
      caption: 'raw concrete is a material choice, not a placeholder 🏗️ brutalism revival thread incoming',
      likes: '4,877',
      comments: '601',
      shares: '934',
      isVideo: false,
    },
    {
      user: 'neon.archive',
      avatar: 'N',
      avatarColor: '#8f20a0',
      time: '1h ago',
      gradient: 'linear-gradient(135deg, #0d0d0d 0%, #1a001a 50%, #6600cc 100%)',
      caption: 'neon in daylight hits differently 💜 this entire city block is a mood board',
      likes: '11,203',
      comments: '440',
      shares: '2.1k',
      isVideo: true,
    },
    {
      user: 'linencollective',
      avatar: 'L',
      avatarColor: '#a09070',
      time: '1h ago',
      gradient: 'linear-gradient(135deg, #fdf6ec 0%, #f0e0c0 60%, #dcc8a8 100%)',
      caption: 'cream linen flatlay 🤍 the texture on this is genuinely unreal. slow living content',
      likes: '2,109',
      comments: '58',
      shares: '312',
      isVideo: false,
    },
    {
      user: 'typetherapy',
      avatar: 'Y',
      avatarColor: '#2a5a8a',
      time: '2h ago',
      gradient: 'linear-gradient(160deg, #1a2a4a 0%, #2a4a8a 50%, #4a7aaa 100%)',
      caption: '"the best ideas come from staring at a blank screen for long enough" — type this on a poster',
      likes: '15,882',
      comments: '1.2k',
      shares: '4.8k',
      isVideo: false,
    },
    // Target appears around index 16-17
    {
      user: 'warmearth.studio',
      avatar: 'W',
      avatarColor: '#8f5a30',
      time: '2h ago',
      gradient: 'linear-gradient(160deg, #c97b52 0%, #a05c38 40%, #8b4513 100%)',
      caption: 'warm earthy tones reference shoot 🟤 terracotta, rust, burnt sienna — the full spectrum',
      likes: '3,892',
      comments: '211',
      shares: '789',
      isVideo: false,
      _isTarget: true,
    },
    // Post-target filler
    {
      user: 'desertdawn',
      avatar: 'D',
      avatarColor: '#c09040',
      time: '2h ago',
      gradient: 'linear-gradient(135deg, #f5deb3 0%, #daa520 50%, #c8a165 100%)',
      caption: 'shot in joshua tree at first light 🏜️ no filter. not even slightly.',
      likes: '6,341',
      comments: '189',
      shares: '1.4k',
      isVideo: false,
    },
    {
      user: 'forestcanopy',
      avatar: 'R',
      avatarColor: '#2a6a2a',
      time: '3h ago',
      gradient: 'linear-gradient(160deg, #1a3a1a 0%, #2d6a2d 40%, #5a9f5a 100%)',
      caption: 'lay on your back and look up 🌲 instant perspective reset',
      likes: '8,714',
      comments: '320',
      shares: '2.0k',
      isVideo: false,
    },
    {
      user: 'glassmorph',
      avatar: 'G',
      avatarColor: '#4a8ab0',
      time: '3h ago',
      gradient: 'linear-gradient(135deg, rgba(173,216,230,0.7) 0%, rgba(100,180,220,0.9) 100%)',
      caption: 'glassmorphism is not dead, you just did it wrong 🔮 here is the reference I use',
      likes: '5,507',
      comments: '673',
      shares: '1.9k',
      isVideo: false,
    },
    {
      user: 'moodboard.daily',
      avatar: 'M',
      avatarColor: '#9a5a9a',
      time: '3h ago',
      gradient: 'linear-gradient(160deg, #4a0a6a 0%, #8a1aaa 50%, #c060d0 100%)',
      caption: 'this month\'s mood board is "violet dusk" 🌆 pulling this reference for the next 30 days',
      likes: '4,228',
      comments: '155',
      shares: '892',
      isVideo: true,
    },
    {
      user: 'inkandgrain',
      avatar: 'I',
      avatarColor: '#3a3a2a',
      time: '4h ago',
      gradient: 'linear-gradient(135deg, #2a2a1a 0%, #4a4a2a 50%, #6a6a3a 100%)',
      caption: 'grain texture over everything 🎞️ if your photo looks too clean it might need some noise',
      likes: '7,019',
      comments: '289',
      shares: '1.5k',
      isVideo: false,
    },
    {
      user: 'softmorning',
      avatar: 'S',
      avatarColor: '#d09090',
      time: '4h ago',
      gradient: 'linear-gradient(160deg, #ffd6e7 0%, #ffb3c6 50%, #ff8fa3 100%)',
      caption: 'woke up at 5:30 for this and I would do it again 🌸 soft morning light is undefeated',
      likes: '9,334',
      comments: '412',
      shares: '2.3k',
      isVideo: false,
    },
    {
      user: 'architecturefeed',
      avatar: 'A',
      avatarColor: '#606060',
      time: '4h ago',
      gradient: 'linear-gradient(135deg, #c0c0c0 0%, #909090 50%, #606060 100%)',
      caption: 'the shadows on this building at noon 🏛️ I walked past three times before I noticed',
      likes: '3,801',
      comments: '96',
      shares: '441',
      isVideo: false,
    },
    {
      user: 'colortheoryclub',
      avatar: 'C',
      avatarColor: '#5a4a8a',
      time: '5h ago',
      gradient: 'linear-gradient(135deg, #2d1b69 0%, #11998e 100%)',
      caption: 'complementary color blocking in the wild 🎯 your eyes are doing math right now',
      likes: '13,290',
      comments: '744',
      shares: '3.7k',
      isVideo: false,
    },
    {
      user: 'darkmode.aesthetics',
      avatar: 'D',
      avatarColor: '#1a1a3a',
      time: '5h ago',
      gradient: 'linear-gradient(160deg, #050510 0%, #0a0a2a 50%, #15153a 100%)',
      caption: 'dark mode isn\'t a preference it\'s a lifestyle 🌑 collected 200+ dark UI screenshots this year',
      likes: '18,092',
      comments: '1.6k',
      shares: '5.2k',
      isVideo: false,
    },
    {
      user: 'slowcraft.co',
      avatar: 'L',
      avatarColor: '#7a6a5a',
      time: '6h ago',
      gradient: 'linear-gradient(135deg, #d4c5a9 0%, #b8a88c 50%, #9c8c70 100%)',
      caption: 'handmade > algorithm-made 🧵 took six hours on this and zero regrets',
      likes: '5,623',
      comments: '281',
      shares: '1.1k',
      isVideo: false,
    },
    {
      user: 'chromashift',
      avatar: 'H',
      avatarColor: '#d04040',
      time: '6h ago',
      gradient: 'linear-gradient(160deg, #f72585 0%, #7209b7 33%, #3a0ca3 66%, #4361ee 100%)',
      caption: 'gradient transitions that actually work 🌈 saved the CSS for all of these in the thread',
      likes: '22,487',
      comments: '2.1k',
      shares: '8.4k',
      isVideo: true,
    },
    {
      user: 'rawlight',
      avatar: 'R',
      avatarColor: '#8f7a5a',
      time: '7h ago',
      gradient: 'linear-gradient(160deg, #fff8e1 0%, #ffe082 50%, #ffc107 100%)',
      caption: 'window light study day 47 📷 same window, different time each day — the variation is wild',
      likes: '7,104',
      comments: '198',
      shares: '1.4k',
      isVideo: false,
    },
  ];

  // ============================
  // RENDER: FIND_IN_FEED
  // ============================
  function renderFindInFeed(container, stepConfig) {
    container.innerHTML = '';

    // Find target index — use stepConfig or the pre-marked item
    let targetIdx = FEED_ITEMS.findIndex(item => item._isTarget);
    if (targetIdx === -1) targetIdx = 16; // fallback
    if (stepConfig && stepConfig.target && stepConfig.target.feedIndex != null) {
      targetIdx = stepConfig.target.feedIndex;
    }
    _targetPosition = targetIdx;

    const items = FEED_ITEMS.map((item, i) => Object.assign({}, item, { _isTarget: i === targetIdx }));

    // Root
    const root = el('div');
    root.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#fafafa;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;';

    // App bar
    const appBar = el('div');
    appBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:10px 16px;background:#fff;border-bottom:1px solid #dbdbdb;flex-shrink:0;';

    const appTitle = el('div');
    appTitle.style.cssText = 'font-size:16px;font-weight:700;color:#262626;letter-spacing:-0.03em;';
    appTitle.textContent = 'explore';
    appBar.appendChild(appTitle);

    const searchIcon = el('div');
    searchIcon.style.cssText = 'font-size:18px;color:#262626;cursor:default;';
    searchIcon.textContent = '🔍';
    appBar.appendChild(searchIcon);

    root.appendChild(appBar);

    // Task hint
    const taskHint = el('div');
    taskHint.style.cssText = 'padding:8px 16px;background:#fff;border-bottom:1px solid #efefef;font-size:11px;color:#8e8e8e;flex-shrink:0;';
    const targetItem = items[targetIdx];
    taskHint.textContent = `Find the reference image: "${targetItem.caption.substring(0, 50)}…"`;
    root.appendChild(taskHint);

    // Scrollable feed
    const feed = el('div');
    feed.style.cssText = 'flex:1;overflow-y:auto;';

    // Inject fade-in keyframe once
    if (!document.getElementById('feed-fade-keyframe')) {
      const style = document.createElement('style');
      style.id = 'feed-fade-keyframe';
      style.textContent = `
        @keyframes feedItemFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `;
      document.head.appendChild(style);
    }

    // Render feed items
    const cardEls = items.map((item, idx) => {
      const card = el('div');
      card.style.cssText = [
        'background:#fff;margin-bottom:8px;cursor:pointer;',
        'transition:transform 0.15s, box-shadow 0.15s;',
        'animation:feedItemFadeIn 0.3s ease forwards;',
        `animation-delay:${Math.min(idx * 30, 300)}ms;`,
        'opacity:0;',
      ].join('');

      if (item._isTarget) {
        card.style.borderLeft = '3px solid transparent'; // revealed on hover
      }

      on(card, 'mouseenter', () => {
        card.style.transform = 'scale(1.005)';
        card.style.boxShadow = '0 4px 16px rgba(0,0,0,0.12)';
        if (item._isTarget) {
          card.style.borderLeft = '3px solid #e60023';
        }
      });
      on(card, 'mouseleave', () => {
        card.style.transform = '';
        card.style.boxShadow = '';
        if (item._isTarget) {
          card.style.borderLeft = '3px solid transparent';
        }
      });

      // Image area
      const imgArea = el('div');
      imgArea.style.cssText = `height:280px;background:${item.gradient};position:relative;overflow:hidden;`;

      // Video overlay
      if (item.isVideo) {
        const playOverlay = el('div');
        playOverlay.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;';
        const playBtn = el('div');
        playBtn.style.cssText = 'width:54px;height:54px;border-radius:50%;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;border:2px solid rgba(255,255,255,0.7);';
        playBtn.innerHTML = '<span style="color:#fff;font-size:20px;margin-left:3px;">▶</span>';
        playOverlay.appendChild(playBtn);
        imgArea.appendChild(playOverlay);
      }

      // Target: bookmark icon indicator
      if (item._isTarget) {
        const bookmark = el('div');
        bookmark.style.cssText = 'position:absolute;top:10px;right:12px;font-size:18px;opacity:0.8;';
        bookmark.textContent = '🔖';
        imgArea.appendChild(bookmark);
      }

      card.appendChild(imgArea);

      // Post body
      const postBody = el('div');
      postBody.style.cssText = 'padding:10px 14px 8px;';

      // Engagement bar
      const engBar = el('div');
      engBar.style.cssText = 'display:flex;align-items:center;gap:14px;margin-bottom:8px;';

      // Heart button
      const heartBtn = el('button');
      heartBtn.style.cssText = 'background:none;border:none;padding:0;cursor:pointer;display:flex;align-items:center;gap:4px;font-size:13px;color:#262626;font-family:inherit;';
      let hearted = false;
      const heartIcon = el('span');
      heartIcon.textContent = '🤍';
      heartIcon.style.fontSize = '18px';
      const likeCount = el('span');
      likeCount.textContent = item.likes;
      likeCount.style.cssText = 'font-size:12px;font-weight:600;';
      heartBtn.appendChild(heartIcon);
      heartBtn.appendChild(likeCount);

      on(heartBtn, 'click', (e) => {
        e.stopPropagation();
        _clicks++;
        hearted = !hearted;
        heartIcon.textContent = hearted ? '❤️' : '🤍';
        // Parse and increment count visually
        const cur = likeCount.textContent.replace(/,/g, '');
        const num = parseFloat(cur) + (hearted ? 1 : -1);
        likeCount.textContent = num >= 1000 ? (num / 1000).toFixed(1) + 'k' : String(num);
      });

      engBar.appendChild(heartBtn);

      // Comment icon
      const commentEl = el('div');
      commentEl.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:12px;color:#262626;';
      commentEl.innerHTML = `<span style="font-size:16px;">💬</span><span style="font-weight:600;">${item.comments}</span>`;
      engBar.appendChild(commentEl);

      // Share icon
      const shareEl = el('div');
      shareEl.style.cssText = 'display:flex;align-items:center;gap:4px;font-size:12px;color:#262626;';
      shareEl.innerHTML = `<span style="font-size:16px;">↗</span><span style="font-weight:600;">${item.shares}</span>`;
      engBar.appendChild(shareEl);

      postBody.appendChild(engBar);

      // User line
      const userLine = el('div');
      userLine.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:6px;';

      const avatarEl = el('div');
      avatarEl.style.cssText = `width:28px;height:28px;border-radius:50%;background:${item.avatarColor};display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#fff;flex-shrink:0;`;
      avatarEl.textContent = item.avatar;
      userLine.appendChild(avatarEl);

      const username = el('span');
      username.style.cssText = 'font-size:12px;font-weight:700;color:#262626;';
      username.textContent = item.user;
      userLine.appendChild(username);

      const timestamp = el('span');
      timestamp.style.cssText = 'font-size:11px;color:#8e8e8e;margin-left:auto;';
      timestamp.textContent = item.time;
      userLine.appendChild(timestamp);

      postBody.appendChild(userLine);

      // Caption
      const caption = el('div');
      caption.style.cssText = 'font-size:12px;color:#262626;line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;';
      caption.textContent = item.caption;
      postBody.appendChild(caption);

      card.appendChild(postBody);

      // Card click handler
      on(card, 'click', () => {
        _clicks++;
        if (item._isTarget) {
          if (!_targetClicked) {
            _targetClicked = true;
            _timeToFindTarget = _firstScrollTime
              ? Math.round(performance.now() - _firstScrollTime)
              : Math.round(performance.now() - _startTime);
          }
          card.style.outline = '2.5px solid #e60023';
          card.style.outlineOffset = '2px';
          fireAction({
            found: true,
            user: item.user,
            caption: item.caption,
            feedIndex: idx,
          });
        } else {
          _errors++;
          card.style.outline = '2px solid rgba(255,71,87,0.45)';
          setTimeout(() => { card.style.outline = ''; }, 600);
        }
      });

      feed.appendChild(card);
      return card;
    });

    // Scroll metrics tracking
    on(feed, 'scroll', () => {
      if (!_firstScrollTime) {
        _firstScrollTime = performance.now();
      }
      const scrollTop = feed.scrollTop;
      if (scrollTop > _scrollDepth) {
        _scrollDepth = scrollTop;
      }

      // Check if user has scrolled past target
      if (!_targetClicked && !_scrollPastTarget) {
        const targetCard = cardEls[targetIdx];
        if (targetCard) {
          const cardBottom = targetCard.offsetTop + targetCard.offsetHeight;
          const viewBottom = scrollTop + feed.clientHeight;
          if (viewBottom > cardBottom + 60) {
            _scrollPastTarget = true;
          }
        }
      }
    });

    // IntersectionObserver: linger tracking (>2s in viewport)
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const idx = parseInt(entry.target.dataset.feedIdx, 10);
        if (isNaN(idx)) return;

        if (entry.isIntersecting) {
          if (!_lingerMap[idx]) {
            _lingerMap[idx] = { enteredAt: Date.now(), counted: false };
          }
        } else {
          const rec = _lingerMap[idx];
          if (rec && !rec.counted) {
            const elapsed = Date.now() - rec.enteredAt;
            if (elapsed >= 2000) {
              rec.counted = true;
              _lingerItems++;
            }
          }
        }
      });
    }, { root: feed, threshold: 0.5 });

    cardEls.forEach((card, i) => {
      card.dataset.feedIdx = String(i);
      observer.observe(card);
    });
    _observers.push(observer);

    root.appendChild(feed);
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

    // Reset feed-specific metrics
    _scrollDepth = 0;
    _targetPosition = 0;
    _scrollPastTarget = false;
    _lingerItems = 0;
    _timeToFindTarget = 0;
    _firstScrollTime = 0;
    _targetClicked = false;
    _lingerMap = {};

    _removeListeners();
    _disconnectObservers();

    const action = (stepConfig && stepConfig.action) || 'find_in_feed';

    switch (action) {
      case 'find_in_feed':
        renderFindInFeed(container, stepConfig);
        break;
      default:
        renderFindInFeed(container, stepConfig);
    }
  }

  function onAction(callback) {
    _actionCallback = callback;
  }

  function getMetrics() {
    // Finalize any lingering items that haven't left viewport yet
    const now = Date.now();
    Object.entries(_lingerMap).forEach(([idx, rec]) => {
      if (!rec.counted) {
        const elapsed = now - rec.enteredAt;
        if (elapsed >= 2000) {
          rec.counted = true;
          _lingerItems++;
        }
      }
    });

    return {
      clicks: _clicks,
      errors: _errors,
      duration: _startTime ? Math.round(performance.now() - _startTime) : 0,
      scrollDepth: _scrollDepth,
      targetPosition: _targetPosition,
      scrollPastTarget: _scrollPastTarget,
      lingerItems: _lingerItems,
      timeToFindTarget: _timeToFindTarget,
    };
  }

  function destroy() {
    _removeListeners();
    _disconnectObservers();
    _container = null;
    _actionCallback = null;
    _clicks = 0;
    _errors = 0;
    _startTime = 0;
    _scrollDepth = 0;
    _targetPosition = 0;
    _scrollPastTarget = false;
    _lingerItems = 0;
    _timeToFindTarget = 0;
    _firstScrollTime = 0;
    _targetClicked = false;
    _lingerMap = {};
  }

  function _removeListeners() {
    _listeners.forEach(({ el, type, fn }) => el.removeEventListener(type, fn));
    _listeners = [];
  }

  function _disconnectObservers() {
    _observers.forEach(obs => obs.disconnect());
    _observers = [];
  }

  window.Apps.feed = { render, onAction, getMetrics, destroy };
})();
