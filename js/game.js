// === game.js — Number Chase core mechanic ===
'use strict';

(function() {
  const { State, PhaseRegistry, EventBus } = window.App;

  let config = null;

  async function loadConfig() {
    if (config) return config;
    const resp = await fetch('data/game-config.json');
    config = await resp.json();
    return config;
  }

  // ===========================
  // INTRO PHASE
  // ===========================
  PhaseRegistry.register('intro', runIntro);

  function delay(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function runIntro() {
    const container = document.getElementById('phase-intro');
    container.classList.add('active');
    container.innerHTML = '<div class="chat-intro" id="chat-area"></div>';
    const chat = document.getElementById('chat-area');

    // Helper: add a bot message with typing animation
    async function botMsg(html, typingMs) {
      const typing = document.createElement('div');
      typing.className = 'chat-bubble bot typing';
      typing.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
      chat.appendChild(typing);
      chat.scrollTop = chat.scrollHeight;
      await delay(typingMs || 800);
      typing.remove();

      const bubble = document.createElement('div');
      bubble.className = 'chat-bubble bot';
      bubble.innerHTML = html;
      chat.appendChild(bubble);
      chat.scrollTop = chat.scrollHeight;
      await delay(200);
    }

    // Helper: show option buttons and wait for selection
    function showOptions(options) {
      return new Promise(resolve => {
        const row = document.createElement('div');
        row.className = 'chat-options';
        options.forEach(opt => {
          const btn = document.createElement('button');
          btn.className = 'chat-option-btn';
          btn.textContent = opt.label;
          btn.addEventListener('click', () => {
            // Show user's choice as a bubble
            const userBubble = document.createElement('div');
            userBubble.className = 'chat-bubble user';
            userBubble.textContent = opt.label;
            row.replaceWith(userBubble);
            chat.scrollTop = chat.scrollHeight;
            resolve(opt.value);
          }, { once: true });
          row.appendChild(btn);
        });
        chat.appendChild(row);
        chat.scrollTop = chat.scrollHeight;
      });
    }

    // --- Flow ---

    // Step 1: Greeting
    await botMsg("Hey! 👋 Welcome to the Attention Trainer.", 600);
    await botMsg("Quick questions, then we test your focus.", 700);

    // Step 2: Demographics — persona
    await botMsg("What do you do?", 500);
    const persona = await showOptions([
      { label: '🎓 Student', value: 'student' },
      { label: '💼 Knowledge Worker', value: 'knowledge_worker' },
      { label: '🎨 Creative', value: 'creative' },
      { label: '🤷 Other', value: 'other' }
    ]);
    State.persona = persona;
    await delay(300);

    // Step 3: Age (optional but useful for peer comparison)
    await botMsg("Age range? (for comparison)", 500);
    const age = await showOptions([
      { label: '18-24', value: '18-24' },
      { label: '25-34', value: '25-34' },
      { label: '35-44', value: '35-44' },
      { label: '45+', value: '45+' }
    ]);
    State.age = age;
    await delay(300);

    // Step 3b: Device choice
    await botMsg("What are you playing on?", 500);
    const deviceChoice = await showOptions([
      { label: '📱 Phone', value: 'phone' },
      { label: '💻 Computer', value: 'mac' }
    ]);
    // Override auto-detection with user choice
    State.device = deviceChoice === 'phone' ? 'phone' : 'mac';
    await delay(300);

    // Step 4: Explain the game
    await botMsg("Here's how it works.", 600);
    await botMsg("Numbers will appear on screen. <strong>Tap them in order</strong> — 1, 2, 3, and so on. Simple.", 1000);
    await botMsg("It lasts <strong>60 seconds</strong>. But it won't stay simple.", 800);

    // Step 5: Explain distraction types
    await botMsg("Two kinds of distractions will try to break your focus:", 800);
    await botMsg(`
      <div style="margin:4px 0;">
        <div style="color:#ff5f57;font-weight:700;margin-bottom:4px;">🔴 Natural distractions</div>
        <div style="color:#999;font-size:12px;">Decoy numbers, movement, visual noise. These are the things that naturally make it harder to focus.</div>
      </div>
      <div style="margin-top:10px;">
        <div style="color:#a855f7;font-weight:700;margin-bottom:4px;">🔔 Synthetic distractions</div>
        <div style="color:#999;font-size:12px;">Notifications, alerts, messages. The things designed to steal your attention.</div>
      </div>
    `, 1200);

    // Step 6: Explain the choice
    await botMsg(`
      <div style="color:#ccc;">You can <strong style="color:#00d4aa;">dismiss notifications</strong> by tapping them — clears the distraction, but costs you time.</div>
      <div style="color:#999;font-size:12px;margin-top:6px;">Or ignore them. But they still affect you.</div>
    `, 1000);

    await botMsg("Your score shows how well you handle distractions. Ready?", 600);

    // Step 7: START
    await delay(200);
    const startRow = document.createElement('div');
    startRow.className = 'chat-options';
    startRow.innerHTML = '<button class="intro-start-btn">START</button>';
    chat.appendChild(startRow);
    chat.scrollTop = chat.scrollHeight;

    await new Promise(resolve => {
      startRow.querySelector('.intro-start-btn').addEventListener('click', resolve, { once: true });
    });

    container.classList.remove('active');
  }

  // ===========================
  // GAME PHASE
  // ===========================
  PhaseRegistry.register('game', runGame);

  const TOTAL_DURATION = 60; // seconds
  const GRID_COUNT = 12;     // numbers visible at once
  const BUBBLE_SIZE = 56;    // px, must match CSS
  const MARGIN = 16;         // px from edges

  let gameContainer = null;
  let gameArea = null;
  let timerBarFill = null;
  let streakNumberEl = null;
  let numbers = [];           // { el, value, x, y, isDecoy, isTarget }
  let nextNumber = 1;
  let gameStartTime = 0;
  let gameRunning = false;
  let currentGamePhase = 'calm';
  let lastTapTime = 0;
  let driftInterval = null;
  let phaseTimers = [];

  async function runGame() {
    await loadConfig();
    gameContainer = document.getElementById('phase-game');
    gameContainer.classList.add('active');
    gameContainer.innerHTML = '';

    // Timer bar
    const timerBar = document.createElement('div');
    timerBar.className = 'timer-bar';
    timerBar.innerHTML = '<div class="timer-bar-fill" style="width:100%"></div>';
    gameContainer.appendChild(timerBar);
    timerBarFill = timerBar.querySelector('.timer-bar-fill');

    // Streak display
    const streakDisplay = document.createElement('div');
    streakDisplay.className = 'streak-display';
    streakDisplay.innerHTML = '<div class="streak-number">0</div><div class="streak-label">streak</div>';
    gameContainer.appendChild(streakDisplay);
    streakNumberEl = streakDisplay.querySelector('.streak-number');

    // Game area
    gameArea = document.createElement('div');
    gameArea.className = 'game-area';
    gameContainer.appendChild(gameArea);

    // Init game state
    nextNumber = 1;
    State.game.currentNumber = 1;
    numbers = [];
    gameRunning = false;  // don't accept taps yet
    lastTapTime = 0;

    // Guard against START click propagating to game bubbles
    await new Promise(r => setTimeout(r, 200));

    // Spawn initial numbers
    spawnNumbers(GRID_COUNT);
    highlightTarget();

    // Wait one frame for layout, then enable taps
    await new Promise(r => requestAnimationFrame(r));
    gameStartTime = performance.now();
    gameRunning = true;
    requestAnimationFrame(updateTimer);

    // Schedule phase transitions
    schedulePhases();

    // Start ambient particles
    if (window.Canvas) window.Canvas.addAmbientDots(15);

    // Wait for game to finish
    await new Promise(resolve => {
      EventBus.on('game:end', resolve);
    });

    // Cleanup
    stopGame();
    gameContainer.classList.remove('active');
  }

  function schedulePhases() {
    const phases = config.phases;
    let elapsed = 0;

    // calm: 0-10s
    currentGamePhase = 'calm';
    State.currentPhase = 'calm';

    // creep: 10-25s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'creep';
      State.currentPhase = 'creep';
      window.Sound?.phaseShift();
      EventBus.emit('phase:change', { phase: 'creep' });
      startDrift(phases.creep.numberDrift);
      spawnDecoys(phases.creep.decoys);
      startEmojiDistractions('light');
    }, phases.calm.duration * 1000));

    elapsed += phases.calm.duration;

    // chaos: 25-50s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'chaos';
      State.currentPhase = 'chaos';
      window.Sound?.phaseShift();
      EventBus.emit('phase:change', { phase: 'chaos' });
      setDriftSpeed(phases.chaos.numberDrift);
      spawnDecoys(phases.chaos.decoys - (phases.creep.decoys || 0));
      startEmojiDistractions('heavy');
    }, (elapsed + phases.creep.duration) * 1000));

    elapsed += phases.creep.duration;

    // silence: 50-60s
    phaseTimers.push(setTimeout(() => {
      currentGamePhase = 'silence';
      State.currentPhase = 'silence';
      window.Sound?.silence();
      EventBus.emit('phase:change', { phase: 'silence' });
      stopDrift();
      removeDecoys();
      stopEmojiDistractions();
      // Record time-to-first-tap in silence
      State.phases.silence._silenceStart = performance.now();
    }, (elapsed + phases.chaos.duration) * 1000));

    elapsed += phases.chaos.duration;

    // End
    phaseTimers.push(setTimeout(() => {
      gameRunning = false;
      EventBus.emit('game:end');
    }, elapsed * 1000 + phases.silence.duration * 1000));
  }

  function updateTimer() {
    if (!gameRunning) return;
    const elapsed = (performance.now() - gameStartTime) / 1000;
    const pct = Math.max(0, 1 - elapsed / TOTAL_DURATION) * 100;
    timerBarFill.style.width = pct + '%';

    if (pct < 17) timerBarFill.className = 'timer-bar-fill critical';
    else if (pct < 33) timerBarFill.className = 'timer-bar-fill warning';
    else timerBarFill.className = 'timer-bar-fill';

    requestAnimationFrame(updateTimer);
  }

  // ===========================
  // NUMBER MANAGEMENT
  // ===========================

  function getRandomPosition() {
    const safeTop = 60;    // below timer + streak
    const safeBottom = 60; // above footer
    const maxX = window.innerWidth - BUBBLE_SIZE - MARGIN;
    const maxY = window.innerHeight - BUBBLE_SIZE - safeBottom;
    const minX = MARGIN;
    const minY = safeTop;

    // Try to avoid overlap with existing numbers
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = minX + State.rng() * (maxX - minX);
      const y = minY + State.rng() * (maxY - minY);
      const tooClose = numbers.some(n =>
        Math.abs(n.x - x) < BUBBLE_SIZE + 8 && Math.abs(n.y - y) < BUBBLE_SIZE + 8
      );
      if (!tooClose) return { x, y };
    }
    // Fallback: just pick random
    return {
      x: minX + State.rng() * (maxX - minX),
      y: minY + State.rng() * (maxY - minY)
    };
  }

  function spawnNumbers(count) {
    for (let i = 0; i < count; i++) {
      const value = nextNumber + i;
      const pos = getRandomPosition();
      const el = createBubble(value, pos.x, pos.y, false);
      numbers.push({ el, value, x: pos.x, y: pos.y, isDecoy: false, isTarget: false });
    }
  }

  function createBubble(value, x, y, isDecoy) {
    const el = document.createElement('div');
    el.className = 'number-bubble' + (isDecoy ? ' decoy' : '');
    el.textContent = value;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', isDecoy ? 'Decoy ' + value : 'Number ' + value);

    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleTap(value, isDecoy, el);
    });

    gameArea.appendChild(el);
    return el;
  }

  function highlightTarget() {
    numbers.forEach(n => {
      n.el.classList.toggle('target', n.value === State.game.currentNumber && !n.isDecoy);
      n.isTarget = n.value === State.game.currentNumber && !n.isDecoy;
    });
  }

  function spawnDecoys(count) {
    for (let i = 0; i < count; i++) {
      // Decoy: a number near the current target to confuse
      const offset = (State.rng() > 0.5 ? 1 : -1) * Math.ceil(State.rng() * 3);
      let decoyValue = State.game.currentNumber + offset;
      if (decoyValue < 1) decoyValue = State.game.currentNumber + Math.abs(offset);

      const pos = getRandomPosition();
      const el = createBubble(decoyValue, pos.x, pos.y, true);
      el.style.setProperty('--dx', Math.round((State.rng() - 0.5) * 20));
      el.style.setProperty('--dy', Math.round((State.rng() - 0.5) * 16));
      numbers.push({ el, value: decoyValue, x: pos.x, y: pos.y, isDecoy: true, isTarget: false });
    }
  }

  function removeDecoys() {
    numbers = numbers.filter(n => {
      if (n.isDecoy) {
        n.el.classList.add('pop-out');
        setTimeout(() => n.el.remove(), 250);
        return false;
      }
      return true;
    });
  }

  // ===========================
  // TAP HANDLING
  // ===========================

  function handleTap(value, isDecoy, el) {
    if (!gameRunning) return;
    if (performance.now() - gameStartTime < 300) return; // ignore taps in first 300ms
    const now = performance.now();

    // Silence: record time-to-first-tap
    if (currentGamePhase === 'silence' && State.phases.silence.timeToFirstTap === 0) {
      const silenceStart = State.phases.silence._silenceStart || now;
      State.phases.silence.timeToFirstTap = now - silenceStart;
    }

    if (isDecoy) {
      // Wrong — decoy tap
      el.classList.add('wrong-flash');
      setTimeout(() => el.classList.remove('wrong-flash'), 300);
      State.game.decoyTaps++;
      State.phases[currentGamePhase].errors++;
      breakStreak('decoy');
      navigator.vibrate && navigator.vibrate([30, 50, 30]);
      window.Sound?.wrong();
      EventBus.emit('game:wrong-tap', { type: 'decoy', phase: currentGamePhase });
      return;
    }

    if (value !== State.game.currentNumber) {
      // Wrong — not the target
      el.classList.add('wrong-flash');
      setTimeout(() => el.classList.remove('wrong-flash'), 300);
      State.phases[currentGamePhase].errors++;
      breakStreak('wrong');
      navigator.vibrate && navigator.vibrate([30, 50, 30]);
      window.Sound?.wrong();
      EventBus.emit('game:wrong-tap', { type: 'wrong', phase: currentGamePhase });
      return;
    }

    // Correct tap!
    lastTapTime = now;

    State.game.tapTimes.push({ number: value, timestamp: now, phase: currentGamePhase, correct: true });
    State.game.currentNumber++;
    State.game.highestReached = Math.max(State.game.highestReached, value);
    State.game.streak++;
    State.game.maxStreak = Math.max(State.game.maxStreak, State.game.streak);
    State.phases[currentGamePhase].taps++;

    // Update avg tap interval for phase
    const phaseTaps = State.game.tapTimes.filter(t => t.phase === currentGamePhase && t.correct);
    if (phaseTaps.length >= 2) {
      const intervals = [];
      for (let i = 1; i < phaseTaps.length; i++) {
        intervals.push(phaseTaps[i].timestamp - phaseTaps[i - 1].timestamp);
      }
      State.phases[currentGamePhase].avgTapInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    }

    // Visual feedback
    el.classList.add('correct-flash');
    navigator.vibrate && navigator.vibrate(15);
    window.Sound?.correct();
    if (window.Canvas) {
      const rect = el.getBoundingClientRect();
      window.Canvas.addRipple(rect.left + rect.width / 2, rect.top + rect.height / 2, '#00d4aa');
    }

    // Update streak display
    updateStreakDisplay();

    // Check streak milestones
    if (State.game.streak > 0 && State.game.streak % 5 === 0) {
      showMilestone(State.game.streak);
      navigator.vibrate && navigator.vibrate(50);
      window.Sound?.milestone();
    }

    // Remove tapped number and spawn replacement
    setTimeout(() => {
      const idx = numbers.findIndex(n => n.el === el);
      if (idx !== -1) {
        const removed = numbers[idx];
        removed.el.classList.add('pop-out');
        setTimeout(() => removed.el.remove(), 250);
        numbers.splice(idx, 1);
      }

      // Spawn a new number to maintain density
      const realNumbers = numbers.filter(n => !n.isDecoy);
      if (realNumbers.length < GRID_COUNT) {
        const maxVal = realNumbers.length > 0
          ? Math.max(...realNumbers.map(n => n.value))
          : State.game.currentNumber - 1;
        const newValue = maxVal + 1;
        const pos = getRandomPosition();
        const newEl = createBubble(newValue, pos.x, pos.y, false);
        numbers.push({ el: newEl, value: newValue, x: pos.x, y: pos.y, isDecoy: false, isTarget: false });
      }

      highlightTarget();
    }, 100);

    EventBus.emit('game:correct-tap', { number: value, streak: State.game.streak, phase: currentGamePhase });
  }

  function breakStreak(cause) {
    if (State.game.streak > 0) {
      State.game.streakBreaks.push({
        at: State.game.currentNumber,
        cause: cause,
        phase: currentGamePhase,
        streakLength: State.game.streak
      });
    }
    State.game.streak = 0;
    updateStreakDisplay();
  }

  function updateStreakDisplay() {
    if (!streakNumberEl) return;
    streakNumberEl.textContent = State.game.streak;
    streakNumberEl.classList.add('bump');
    setTimeout(() => streakNumberEl.classList.remove('bump'), 100);
  }

  function showMilestone(streak) {
    const el = document.createElement('div');
    el.className = 'streak-milestone';
    el.textContent = streak + 'x FOCUS';
    gameContainer.appendChild(el);
    setTimeout(() => el.remove(), 800);
  }

  // ===========================
  // NUMBER DRIFT
  // ===========================

  function startDrift(speed) {
    if (driftInterval) clearInterval(driftInterval);
    setDriftSpeed(speed);
  }

  function setDriftSpeed(speed) {
    if (driftInterval) clearInterval(driftInterval);
    if (speed <= 0) return;

    driftInterval = setInterval(() => {
      numbers.forEach(n => {
        const dx = (State.rng() - 0.5) * speed * 4;
        const dy = (State.rng() - 0.5) * speed * 4;
        n.x = Math.max(MARGIN, Math.min(window.innerWidth - BUBBLE_SIZE - MARGIN, n.x + dx));
        n.y = Math.max(60, Math.min(window.innerHeight - BUBBLE_SIZE - 60, n.y + dy));
        n.el.style.left = n.x + 'px';
        n.el.style.top = n.y + 'px';
      });
    }, 50);
  }

  function stopDrift() {
    if (driftInterval) {
      clearInterval(driftInterval);
      driftInterval = null;
    }
  }

  // ===========================
  // EMOJI DISTRACTIONS (visual noise)
  // ===========================
  let emojiInterval = null;
  const DISTRACTION_EMOJIS = ['📱', '💬', '❤️', '🔔', '📧', '🎵', '📸', '🛒', '🎮', '💰', '🗞️', '👀', '🤳', '📺'];

  function startEmojiDistractions(density) {
    if (emojiInterval) clearInterval(emojiInterval);
    const interval = density === 'heavy' ? 800 : 2000;
    emojiInterval = setInterval(() => {
      if (!gameRunning) return;
      spawnFloatingEmoji();
    }, interval);
  }

  function stopEmojiDistractions() {
    if (emojiInterval) { clearInterval(emojiInterval); emojiInterval = null; }
  }

  function spawnFloatingEmoji() {
    const emoji = DISTRACTION_EMOJIS[Math.floor(State.rng() * DISTRACTION_EMOJIS.length)];
    const el = document.createElement('div');
    el.style.cssText = `
      position:absolute;font-size:${24 + Math.floor(State.rng() * 16)}px;
      pointer-events:none;opacity:0;z-index:2;
      left:${10 + State.rng() * 80}%;
      top:${10 + State.rng() * 70}%;
      transition:opacity 0.3s ease, transform 2.5s ease;
    `;
    el.textContent = emoji;
    gameArea.appendChild(el);

    requestAnimationFrame(() => {
      el.style.opacity = '0.6';
      el.style.transform = `translateY(-${40 + State.rng() * 60}px) rotate(${(State.rng() - 0.5) * 30}deg) scale(${0.8 + State.rng() * 0.4})`;
    });

    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2000);
  }

  // ===========================
  // CLEANUP
  // ===========================

  function stopGame() {
    gameRunning = false;
    stopDrift();
    stopEmojiDistractions();
    phaseTimers.forEach(t => clearTimeout(t));
    phaseTimers = [];
    numbers.forEach(n => n.el.remove());
    numbers = [];
    if (window.Canvas) window.Canvas.clearDots();
  }

  // Expose for distractions.js
  window.Game = {
    getGameArea: () => gameArea,
    isRunning: () => gameRunning,
    getCurrentPhase: () => currentGamePhase,
    breakStreak
  };
})();
