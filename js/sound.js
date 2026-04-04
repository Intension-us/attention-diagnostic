// === sound.js — Game audio via Web Audio API ===
'use strict';

(function() {
  let ctx = null;
  let initialized = false;
  let muted = false;

  function init() {
    if (initialized) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      initialized = true;
    } catch (e) {
      muted = true;
    }
  }

  // Init on first interaction
  ['click', 'pointerdown', 'touchstart'].forEach(evt => {
    document.addEventListener(evt, () => init(), { once: true, passive: true });
  });

  function playTone(freq, duration, type, volume, ramp) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(volume || 0.1, ctx.currentTime);
    if (ramp) gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + duration);
  }

  window.Sound = {
    // Correct tap — short bright pop
    correct() {
      playTone(880, 0.08, 'sine', 0.08, true);
      setTimeout(() => playTone(1100, 0.06, 'sine', 0.05, true), 30);
    },

    // Wrong tap — low thud
    wrong() {
      playTone(180, 0.15, 'square', 0.06, true);
    },

    // Streak milestone — ascending chime
    milestone() {
      playTone(660, 0.1, 'sine', 0.07, true);
      setTimeout(() => playTone(880, 0.1, 'sine', 0.07, true), 80);
      setTimeout(() => playTone(1100, 0.15, 'sine', 0.08, true), 160);
    },

    // Notification ding — classic two-tone (subtle)
    notifDing() {
      playTone(830, 0.08, 'sine', 0.04, true);
      setTimeout(() => playTone(1050, 0.12, 'sine', 0.05, true), 100);
    },

    // Phase transition — low subtle sweep
    phaseShift() {
      if (!ctx || muted) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.03, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.4);
    },

    // Silence — everything goes quiet, a soft low tone
    silence() {
      playTone(220, 0.5, 'sine', 0.02, true);
    },

    mute() { muted = true; },
    unmute() { muted = false; init(); }
  };
})();
