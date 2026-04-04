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
    const raw = perfScore * 0.55 + distractScore * 0.30 + passiveScore * 0.15;
    const attentionSeconds = Math.round(15 + (raw / 100) * 60);
    const clamped = Math.max(15, Math.min(75, attentionSeconds));
    const allClicked = [
      ...(phases.light.notificationsClicked || []),
      ...(phases.cascade.notificationsClicked || [])
    ];
    const gradualDrift = phases.cascade.time > phases.clean.time * 2 && allClicked.length <= 1;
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

    // No clicks at all
    if (clickedNotifications.length === 0) {
      const cleanTime = phases?.clean?.time || 1;
      const cascadeTime = phases?.cascade?.time || 0;
      const perfDelta = cascadeTime / Math.max(cleanTime, 1);
      // Low delta = true fortress, high delta = drifter
      result.primary = perfDelta < 1.5 ? 'fortress' : 'drifter';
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

    // Checker pattern: many clicks, short dwell, no dominant category
    const avgDwell = clickedNotifications.reduce((s, n) => s + (n.timeSinceAppearance || 0), 0) / total;
    if (total >= 4 && avgDwell < 2000 && sorted.length >= 2) {
      const topRatio = sorted[0][1] / total;
      if (topRatio < 0.5) {
        result.primary = 'checker';
        result.secondary = categoryToType(sorted[0][0]);
        return result;
      }
    }

    // Dominant category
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
