// === measurement.js — Game signal collection ===
'use strict';

(function() {
  const { State, EventBus } = window.App;

  let silenceClickHandler = null;

  function onVisibility() {
    if (document.hidden) {
      State.passive.tabSwitches++;
      window.Canvas?.pause();
    } else {
      window.Canvas?.resume();
    }
  }

  function onBlur() {
    State.passive.externalInterrupts++;
  }

  function trackSilenceClicks() {
    silenceClickHandler = (e) => {
      const isNumberBubble = e.target.closest('.number-bubble');
      if (!isNumberBubble) {
        State.phases.silence.soughtDistractions = true;
      }
    };
    document.addEventListener('pointerdown', silenceClickHandler);
  }

  function stopSilenceTracking() {
    if (silenceClickHandler) {
      document.removeEventListener('pointerdown', silenceClickHandler);
      silenceClickHandler = null;
    }
  }

  function startTracking() {
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
  }

  function stopTracking() {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('blur', onBlur);
    stopSilenceTracking();
  }

  EventBus.on('phase:change', ({ phase }) => {
    if (phase === 'silence') trackSilenceClicks();
  });

  EventBus.on('phase:start', ({ phase }) => {
    if (phase === 'game') startTracking();
  });
  EventBus.on('phase:end', ({ phase }) => {
    if (phase === 'game') stopTracking();
  });

  window.Measurement = { startTracking, stopTracking };
})();
