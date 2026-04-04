'use strict';

(function() {
  const { State } = window.App;

  function calcPerformanceDelta(phases, game) {
    const calmInterval = phases.calm.avgTapInterval || 1;
    const chaosInterval = phases.chaos.avgTapInterval || calmInterval;
    const speedRatio = chaosInterval / calmInterval;
    const speedScore = Math.max(0, 100 - (Math.min(speedRatio, 4) - 1) * 33.3);

    const errorDelta = phases.chaos.errors - phases.calm.errors;
    const errorScore = Math.max(0, 100 - errorDelta * 15);

    const refocusMs = phases.silence.timeToFirstTap || 0;
    const refocusScore = Math.max(0, 100 - (Math.min(refocusMs, 8000) / 8000) * 100);

    const streakRatio = game.highestReached > 0 ? game.maxStreak / game.highestReached : 0;
    const streakBonus = Math.min(streakRatio * 20, 15);

    return Math.max(0, Math.min(100, speedScore * 0.35 + errorScore * 0.2 + refocusScore * 0.3 + streakBonus));
  }

  function calcDistractionScore(game, phases) {
    const notifTaps = game.notificationTaps.length;
    const notifPenalty = Math.min(notifTaps * 12, 60);
    const decoyPenalty = Math.min(game.decoyTaps * 8, 30);
    const seekPenalty = phases.silence.soughtDistractions ? 15 : 0;
    return Math.max(0, 100 - notifPenalty - decoyPenalty - seekPenalty);
  }

  function calcPassiveScore(passive) {
    let score = 80;
    score -= Math.min(passive.tabSwitches * 10, 30);
    return Math.max(0, Math.min(100, score));
  }

  function calculateScore(phases, passive, game) {
    const perfScore = calcPerformanceDelta(phases, game);
    const distractScore = calcDistractionScore(game, phases);
    const passiveScore = calcPassiveScore(passive);
    const raw = perfScore * 0.60 + distractScore * 0.25 + passiveScore * 0.15;
    const attentionSeconds = Math.round(15 + (raw / 100) * 60);
    const clamped = Math.max(15, Math.min(75, attentionSeconds));

    const allClicked = game.notificationTaps;
    const gradualDrift = phases.chaos.avgTapInterval > phases.calm.avgTapInterval * 2 && allClicked.length <= 1;
    const profile = classifyProfile(allClicked, gradualDrift, phases);
    const era = mapToEra(clamped);

    return {
      raw: Math.round(raw),
      attentionSeconds: clamped,
      era: era.label,
      eraYear: era.year,
      profileType: profile.primary,
      secondaryType: profile.secondary,
      percentile: 0,
      distractionBreakdown: buildBreakdown(allClicked)
    };
  }

  function classifyProfile(clickedNotifications, gradualDrift, phases) {
    const result = { primary: 'drifter', secondary: null };

    if (clickedNotifications.length === 0) {
      const calmInterval = phases.calm.avgTapInterval || 1;
      const chaosInterval = phases.chaos.avgTapInterval || 0;
      const perfDelta = calmInterval > 0 ? chaosInterval / calmInterval : 1;
      result.primary = perfDelta < 1.5 ? 'fortress' : 'drifter';
      return result;
    }

    if (gradualDrift && clickedNotifications.length <= 1) {
      result.primary = 'drifter';
      return result;
    }

    const counts = {};
    clickedNotifications.forEach(n => {
      const cat = n.category || 'other';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = clickedNotifications.length;

    const avgDwell = clickedNotifications.reduce((s, n) => s + (n.timeSinceAppearance || 0), 0) / total;
    if (total >= 4 && avgDwell < 2000 && sorted.length >= 2) {
      const topRatio = sorted[0][1] / total;
      if (topRatio < 0.5) {
        result.primary = 'checker';
        result.secondary = categoryToType(sorted[0][0]);
        return result;
      }
    }

    const dominant = sorted[0];
    const dominanceRatio = dominant[1] / total;
    if (dominanceRatio >= 0.4) {
      result.primary = categoryToType(dominant[0]);
      if (sorted.length > 1) result.secondary = categoryToType(sorted[1][0]);
    } else {
      result.primary = 'checker';
    }

    return result;
  }

  function categoryToType(cat) {
    switch (cat) {
      case 'social': return 'magnet';
      case 'content': return 'rabbit';
      case 'work': case 'promo': return 'checker';
      default: return 'drifter';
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
