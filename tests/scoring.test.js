// tests/scoring.test.js
import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';

globalThis.window = { App: { State: {}, EventBus: { on(){}, emit(){} } } };

await import('../js/scoring.js');
const { calculateScore, classifyProfile, mapToEra, calculatePercentile } = window.Scoring;

describe('calculateScore', () => {
  it('returns attention seconds in 15-75 range', () => {
    const phases = {
      clean: { time: 5000, errors: 0, clicks: [] },
      light: { time: 6000, errors: 0, notificationsClicked: [], clicks: [] },
      cascade: { time: 9000, errors: 2, notificationsClicked: [
        { category: 'social' }, { category: 'social' }
      ], abandonedTask: false, clicks: [] },
      recovery: { time: 6500, errors: 0, refocusDelta: 1500, soughtDistractions: false, clicks: [] }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const result = calculateScore(phases, passive);
    assert.ok(result.attentionSeconds >= 15, `Score ${result.attentionSeconds} below minimum`);
    assert.ok(result.attentionSeconds <= 75, `Score ${result.attentionSeconds} above maximum`);
  });

  it('scores higher when user ignores all distractions', () => {
    const focused = {
      clean: { time: 4000, errors: 0, clicks: [] },
      light: { time: 4200, errors: 0, notificationsClicked: [], clicks: [] },
      cascade: { time: 4500, errors: 0, notificationsClicked: [], abandonedTask: false, clicks: [] },
      recovery: { time: 4100, errors: 0, refocusDelta: 100, soughtDistractions: false, clicks: [] }
    };
    const distracted = {
      clean: { time: 4000, errors: 0, clicks: [] },
      light: { time: 7000, errors: 1, notificationsClicked: [{ category: 'social' }], clicks: [] },
      cascade: { time: 12000, errors: 4, notificationsClicked: [
        { category: 'social' }, { category: 'content' }, { category: 'social' }
      ], abandonedTask: true, clicks: [] },
      recovery: { time: 8000, errors: 1, refocusDelta: 4000, soughtDistractions: true, clicks: [] }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const focusedScore = calculateScore(focused, passive);
    const distractedScore = calculateScore(distracted, passive);
    assert.ok(focusedScore.attentionSeconds > distractedScore.attentionSeconds,
      `Focused (${focusedScore.attentionSeconds}) should be > distracted (${distractedScore.attentionSeconds})`);
  });
});

describe('classifyProfile', () => {
  it('returns magnet (social) when social notifications dominate', () => {
    const clicked = [{ category: 'social' }, { category: 'social' }, { category: 'social' }, { category: 'content' }];
    const result = classifyProfile(clicked, false, {});
    assert.equal(result.primary, 'magnet');
  });
  it('returns fortress when nothing clicked', () => {
    const phases = { clean: { time: 1 }, cascade: { time: 1 } };
    const result = classifyProfile([], false, phases);
    assert.equal(result.primary, 'fortress');
  });
  it('returns checker when no dominant category', () => {
    const clicked = [{ category: 'social' }, { category: 'content' }, { category: 'work' }];
    const result = classifyProfile(clicked, true, {});
    assert.equal(result.primary, 'checker');
  });
});

describe('mapToEra', () => {
  it('maps 65s to 2004', () => { assert.equal(mapToEra(65).year, 2004); });
  it('maps 25s to 2024', () => { assert.equal(mapToEra(25).year, 2024); });
  it('maps 42s to 2012', () => { assert.equal(mapToEra(42).year, 2012); });
});
