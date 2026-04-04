// tests/scoring.test.js
import { describe, it } from 'node:test';
import { strict as assert } from 'node:assert';

globalThis.window = { App: { State: {}, EventBus: { on(){}, emit(){} } } };

await import('../js/scoring.js');
const { calculateScore, classifyProfile, mapToEra, calculatePercentile } = window.Scoring;

const makeGame = (overrides = {}) => ({
  notificationTaps: [],
  decoyTaps: 0,
  maxStreak: 5,
  highestReached: 10,
  ...overrides
});

describe('calculateScore', () => {
  it('returns attention seconds in 15-75 range', () => {
    const phases = {
      calm: { avgTapInterval: 500, errors: 0 },
      chaos: { avgTapInterval: 700, errors: 2 },
      silence: { timeToFirstTap: 1500, soughtDistractions: false }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const game = makeGame({ notificationTaps: [{ category: 'social' }, { category: 'social' }] });
    const result = calculateScore(phases, passive, game);
    assert.ok(result.attentionSeconds >= 15, `Score ${result.attentionSeconds} below minimum`);
    assert.ok(result.attentionSeconds <= 75, `Score ${result.attentionSeconds} above maximum`);
  });

  it('scores higher when user ignores all distractions', () => {
    const focused = {
      calm: { avgTapInterval: 500, errors: 0 },
      chaos: { avgTapInterval: 520, errors: 0 },
      silence: { timeToFirstTap: 200, soughtDistractions: false }
    };
    const distracted = {
      calm: { avgTapInterval: 500, errors: 0 },
      chaos: { avgTapInterval: 1200, errors: 4 },
      silence: { timeToFirstTap: 5000, soughtDistractions: true }
    };
    const passive = { tabSwitches: 0, mouseTrajectory: [], keystrokeDynamics: { speeds: [], backspaces: 0, hesitations: 0 } };
    const focusedGame = makeGame();
    const distractedGame = makeGame({
      notificationTaps: [{ category: 'social' }, { category: 'content' }, { category: 'social' }],
      decoyTaps: 2
    });
    const focusedScore = calculateScore(focused, passive, focusedGame);
    const distractedScore = calculateScore(distracted, passive, distractedGame);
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
    const phases = { calm: { avgTapInterval: 500 }, chaos: { avgTapInterval: 520 } };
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
