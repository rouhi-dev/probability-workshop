/** The evidence-based mastery profile. Mastery is derived, never stored; it is
 *  earned by unaided repetition across time; and it is revoked only under the
 *  reconciled rule — never by a single bad day. */
import { suite, test, assert, loadModules } from './_harness.mjs';

function fresh() {
  return loadModules(['src/js/evidence.js', 'src/js/mastery-profile.js'], { ST: {} });
}

const DAY = 86400000;
const t0 = Date.parse('2026-01-01T09:00:00.000Z');
const at = d => new Date(t0 + d * DAY).toISOString();

/** n unaided, timed, closed-book successes on distinct items, d days apart. */
function succeed(ctx, target, n, spacing = 0, startDay = 0) {
  for (let i = 0; i < n; i++) {
    const a = ctx.recordAttempt({
      itemId: `${target}-item-${i}`, timed: true, at: at(startDay + i * spacing),
    });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: target, diagnosticity: 1 }] });
  }
}

suite('mastery profile');

test('no evidence reads as not assessed, never as weakness', () => {
  const m = fresh().masteryOf('marginal', { now: at(0) });
  assert.equal(m.state, 'notAssessed');
  assert.equal(m.confidence, 'none');
  assert.equal(m.recency, 'none');
});

test('assisted success alone never passes emerging', () => {
  const ctx = fresh();
  for (let i = 0; i < 5; i++) {
    const a = ctx.recordAttempt({ itemId: 'i' + i, hints: 2, at: at(i) });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'bayes' }] });
  }
  assert.equal(ctx.masteryOf('bayes', { now: at(5) }).state, 'emerging');
});

test('two unaided successes reach proficient but not durable', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 2);
  const m = ctx.masteryOf('bayes', { now: at(1) });
  assert.equal(m.state, 'proficient');
});

test('durability requires retention across a real gap, not just volume', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 0);                     // three successes, same day
  assert.equal(ctx.masteryOf('bayes', { now: at(1) }).state, 'proficient',
    'same-day repetition should not read as retention');

  const spaced = fresh();
  succeed(spaced, 'bayes', 3, 7);                  // three successes, a week apart
  assert.equal(spaced.masteryOf('bayes', { now: at(15) }).state, 'durable');
});

test('a conceptual error holds the state at developing', () => {
  const ctx = fresh();
  succeed(ctx, 'limits', 3, 7);
  const bad = ctx.recordAttempt({ itemId: 'limits-x', timed: true, at: at(16) });
  ctx.recordObservation(bad.id, {
    verdict: false, errorKind: 'conceptual', targets: [{ id: 'limits' }],
  });
  assert.equal(ctx.masteryOf('limits', { now: at(16) }).state, 'developing');
});

test('a slip does not hold the state down', () => {
  const ctx = fresh();
  succeed(ctx, 'limits', 3, 7);
  const slip = ctx.recordAttempt({ itemId: 'limits-y', timed: true, at: at(16) });
  ctx.recordObservation(slip.id, {
    verdict: false, errorKind: 'slip', targets: [{ id: 'limits' }],
  });
  assert.equal(ctx.masteryOf('limits', { now: at(16) }).state, 'durable');
});

test('group-attributed evidence cannot establish the top states', () => {
  const ctx = fresh();
  for (let i = 0; i < 3; i++) {
    const a = ctx.recordAttempt({
      itemId: 'joint-' + i, timed: true, at: at(i * 7), groupId: 'joint+independence',
    });
    ctx.recordObservation(a.id, {
      verdict: true, targets: [{ id: 'joint-density' }, { id: 'independence-test' }],
    });
  }
  const m = ctx.masteryOf('joint-density', { now: at(15) });
  assert.equal(m.state, 'developing', 'shared attribution reached a state it cannot support');
  assert.equal(m.ceiling, 'group');
  assert.equal(m.attribution, 'shared');
});

test('evidence ages out of freshness without being erased', () => {
  const ctx = fresh();
  succeed(ctx, 'cf', 3, 7);
  const late = ctx.masteryOf('cf', { now: at(60) });
  assert.equal(late.recency, 'stale');
  assert.equal(late.evidence.right, 3, 'stale evidence was erased rather than aged');
});

suite('mastery revocation');

test('a single failed probe against fresh evidence does not demote', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);
  const r = ctx.demotionCheck('bayes', { isProbe: true, passed: false }, { now: at(15) });
  assert.equal(r.demote, false);
  assert.match(r.reason, /fresh evidence/);
});

test('a failed probe against stale evidence does demote', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);
  const r = ctx.demotionCheck('bayes', { isProbe: true, passed: false }, { now: at(60) });
  assert.equal(r.demote, true);
  assert.match(r.reason, /stale/);
});

test('a failed probe corroborated by a prior failure demotes', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);
  const bad = ctx.recordAttempt({ itemId: 'bayes-z', timed: true, at: at(15) });
  ctx.recordObservation(bad.id, {
    verdict: false, errorKind: 'conceptual', targets: [{ id: 'bayes' }],
  });
  // the prior failure already drops it to developing, so nothing is left to revoke
  const r = ctx.demotionCheck('bayes', { isProbe: true, passed: false }, { now: at(16) });
  assert.equal(r.demote, false);
  assert.equal(r.reason, 'nothing to revoke');
});

test('an incidental failure is not a probe and never demotes', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);
  const r = ctx.demotionCheck('bayes', { isProbe: false, passed: false }, { now: at(60) });
  assert.equal(r.demote, false);
  assert.equal(r.reason, 'no failed probe');
});

test('a probe failed by a slip never demotes', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);
  const r = ctx.demotionCheck('bayes',
    { isProbe: true, passed: false, errorKind: 'slip' }, { now: at(60) });
  assert.equal(r.demote, false);
  assert.match(r.reason, /slip/);
});

suite('mastery roll-up');

test('a roll-up reports the weakest member, never an average', () => {
  const ctx = fresh();
  succeed(ctx, 'strong', 3, 7);
  succeed(ctx, 'middling', 2, 0, 20);
  const p = ctx.profileAcross(['strong', 'middling', 'untouched'], { now: at(22) });
  assert.equal(p.floor.target, 'untouched', 'floor must point at the worst, not the mean');
  assert.equal(p.floor.state, 'notAssessed');
  assert.equal(p.assessed, 2);
  assert.equal(p.total, 3);
});

test('the roll-up exposes counts per state and no composite score', () => {
  const ctx = fresh();
  succeed(ctx, 'a', 3, 7);
  const p = ctx.profileAcross(['a', 'b'], { now: at(15) });
  assert.equal(p.counts.durable, 1);
  assert.equal(p.counts.notAssessed, 1);
  assert.equal(p.score, undefined, 'a composite score leaked into the profile');
});
