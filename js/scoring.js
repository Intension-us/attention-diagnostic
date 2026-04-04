'use strict';

(function() {
  const { State, EventBus } = window.App;

  function calcPerformanceDelta(phases) {
    const baseTime = phases.clean.time || 1;
    const baseErrors = phases.clean.errors;
    const timeRatio = phases.cascade.time / baseTime;
    const timeScore = Math.max(0, 100 - (Math.min(timeRatio, 4) - 1) * 33.3);
    const errorDelta = phases.cascade.errors - baseErrors;
    const errorScore = Math.max(0, 100 - errorDelta * 20);
    const refocusMs = phases.recovery.refocusDelta || 0;
    const refocusScore = Math.max(0, 100 - (Math.min(refocusMs, 10000) / 10000) * 100);
    const abandonPenalty = phases.cascade.abandonedTask ? 30 : 0;
    return Math.max(0, (timeScore * 0.4 + errorScore * 0.2 + refocusScore * 0.4) - abandonPenalty);
  }

  function calcDistractionScore(phases) {
    const allClicked = [
      ...(phases.light.notificationsClicked || []),
      ...(phases.cascade.notificationsClicked || [])
    ];
    const clickPenalty = Math.min(allClicked.length * 12, 80);
    const seekPenalty = phases.recovery.soughtDistractions ? 20 : 0;
    return Math.max(0, 100 - clickPenalty - seekPenalty);
  }

  function calcPassiveScore(passive) {
    let score = 75;
    score -= Math.min(passive.tabSwitches * 10, 30);
    return Math.max(0, Math.min(100, score));
  }

  function calculateScore(phases, passive) {
    const perfScore = calcPerformanceDelta(phases);
    const distractScore = calcDistractionScore(phases);
    const passiveScore = calcPassiveScore(passive);
    const raw = perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15;
    const attentionSeconds = Math.round(15 + (raw / 100) * 60);
    const clamped = Math.max(15, Math.min(75, attentionSeconds));
    const allClicked = [
      ...(phases.light.notificationsClicked || []),
      ...(phases.cascade.notificationsClicked || [])
    ];
    const gradualDrift = phases.cascade.time > phases.clean.time * 2 && allClicked.length <= 1;
    const profileType = classifyProfile(allClicked, gradualDrift);
    const era = mapToEra(clamped);
    return {
      raw: Math.round(raw),
      attentionSeconds: clamped,
      era: era.label,
      eraYear: era.year,
      profileType,
      percentile: 0,
      distractionBreakdown: buildBreakdown(allClicked)
    };
  }

  function classifyProfile(clickedNotifications, gradualDrift) {
    if (clickedNotifications.length === 0) return 'focus_fortress';
    if (gradualDrift) return 'slow_drifter';
    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const dominant = sorted[0];
    const dominanceRatio = dominant[1] / clickedNotifications.length;
    if (dominanceRatio < 0.4) return 'slow_drifter';
    switch (dominant[0]) {
      case 'social': return 'social_puller';
      case 'content': return 'curiosity_rabbit';
      case 'work':
      case 'promo':
        return 'notification_checker';
      default: return 'slow_drifter';
    }
  }

  function mapToEra(seconds) {
    if (seconds >= 60) return { year: 2004, label: 'The Before Times' };
    if (seconds >= 50) return { year: 2008, label: 'The Facebook Era' };
    if (seconds >= 40) return { year: 2012, label: 'The Smartphone Shift' };
    if (seconds >= 30) return { year: 2020, label: 'The Scroll Age' };
    return { year: 2024, label: 'The Age of Agents' };
  }

  function calculatePercentile(attentionSeconds, cohortMedian) {
    const ratio = attentionSeconds / cohortMedian;
    return Math.min(99, Math.max(1, Math.round(ratio * 50)));
  }

  function buildBreakdown(clickedNotifications) {
    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const total = clickedNotifications.length || 1;
    const breakdown = {};
    for (const [cat, count] of Object.entries(counts)) {
      breakdown[cat] = { count, impact: Math.round((count / total) * 4 * 10) / 10 + 'x' };
    }
    return breakdown;
  }

  window.Scoring = { calculateScore, classifyProfile, mapToEra, calculatePercentile, buildBreakdown };
})();
