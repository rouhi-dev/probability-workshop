/** The evidence ledger. These pin the rules the decision record calls
 *  non-negotiable: one attempt is never several independent performances,
 *  slips are not conceptual errors, and a disputed judgement never becomes
 *  confirmed by attrition. */
import { suite, test, assert, loadModules } from './_harness.mjs';

function fresh() {
  return loadModules(['src/js/evidence.js'], { ST: {} });
}

suite('evidence ledger');

test('one attempt yields one independence token however many targets it informs', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p4' });
  ctx.recordObservation(at.id, {
    decisionPoint: 'set up the joint CDF',
    verdict: true,
    targets: [{ id: 'joint-cdf' }, { id: 'marginal' }, { id: 'limits' }],
  });
  ctx.recordObservation(at.id, {
    decisionPoint: 'integrate out y',
    verdict: false,
    targets: [{ id: 'marginal' }],
  });
  for (const t of ['joint-cdf', 'marginal', 'limits'])
    assert.equal(ctx.tokenCount(t), 1, `${t} counted more than one trial from one attempt`);
});

test('two separate attempts on different items do count as two tokens', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'p4' });
  const b = ctx.recordAttempt({ itemId: 'p5' });
  ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'marginal' }] });
  ctx.recordObservation(b.id, { verdict: true, targets: [{ id: 'marginal' }] });
  assert.equal(ctx.tokenCount('marginal'), 2);
});

test('seeing the full solution burns the item for independent evidence', () => {
  const ctx = fresh();
  assert.equal(ctx.isBurned('p7'), false, 'unseen item should not be burned');
  ctx.recordAttempt({ itemId: 'p7', solutionSeen: true });
  assert.equal(ctx.isBurned('p7'), true);
});

test('a retry after the solution was seen is not unaided evidence', () => {
  const ctx = fresh();
  ctx.recordAttempt({ itemId: 'p7', solutionSeen: true });
  const retry = ctx.recordAttempt({ itemId: 'p7' });
  assert.equal(retry.sawSolutionBefore, true, 'provenance chain lost the earlier exposure');
  assert.equal(ctx.unaided(retry), false);
});

test('exam-like requires unaided, timed and closed-book together', () => {
  const ctx = fresh();
  const open = ctx.recordAttempt({ itemId: 'a', timed: true, materialsOpen: true });
  const untimed = ctx.recordAttempt({ itemId: 'b', timed: false });
  const hinted = ctx.recordAttempt({ itemId: 'c', timed: true, hints: 1 });
  const clean = ctx.recordAttempt({ itemId: 'd', timed: true });
  assert.equal(ctx.examLike(open), false, 'open materials should not count as exam-like');
  assert.equal(ctx.examLike(untimed), false, 'untimed should not count as exam-like');
  assert.equal(ctx.examLike(hinted), false, 'hinted should not count as exam-like');
  assert.equal(ctx.examLike(clean), true);
});

test('an arithmetic slip is not counted as a conceptual failure', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p5' });
  ctx.recordObservation(at.id, {
    verdict: false, errorKind: 'slip', targets: [{ id: 'normalisation' }],
  });
  const s = ctx.evidenceSummary('normalisation');
  assert.equal(s.wrong, 0, 'a slip must not lower conceptual evidence');
  assert.equal(s.slips, 1);
});

test('a conceptual error does count against the skill', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p5' });
  ctx.recordObservation(at.id, {
    verdict: false, errorKind: 'conceptual', targets: [{ id: 'normalisation' }],
  });
  assert.equal(ctx.evidenceSummary('normalisation').wrong, 1);
});

test('slips spread across unrelated targets become an execution finding', () => {
  const ctx = fresh();
  for (const t of ['normalisation', 'limits', 'transform']) {
    const at = ctx.recordAttempt({ itemId: 'item-' + t });
    ctx.recordObservation(at.id, { verdict: false, errorKind: 'slip', targets: [{ id: t }] });
  }
  const r = ctx.executionReliability();
  assert.equal(r.spread, 3);
  assert.equal(r.finding, true, 'three slips across three targets should surface');
});

test('a single slip is noise, not a finding', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p5' });
  ctx.recordObservation(at.id, { verdict: false, errorKind: 'slip', targets: [{ id: 'limits' }] });
  assert.equal(ctx.executionReliability().finding, false);
});

test('a disputed judgement does not score and never becomes confirmed', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p9' });
  const ob = ctx.recordObservation(at.id, {
    verdict: false, provenance: 'inferred', targets: [{ id: 'first-step-conditioning' }],
  });
  ctx.disputeObservation(ob.id);
  const s = ctx.evidenceSummary('first-step-conditioning');
  assert.equal(s.wrong, 0, 'a disputed judgement must not count against the learner');
  assert.equal(s.disputed, 1);
  ctx.confirmObservation(ob.id);
  assert.equal(ctx.ST.ev.obs[ob.id].provenance, 'disputed', 'dispute resolved by attrition');
});

test('what was directly observed cannot be disputed away', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p3' });
  const ob = ctx.recordObservation(at.id, {
    verdict: false, provenance: 'observed', targets: [{ id: 'poisson-model' }],
  });
  ctx.disputeObservation(ob.id);
  assert.equal(ctx.ST.ev.obs[ob.id].provenance, 'observed');
});

test('evidence from a confounded group is marked shared, not isolated', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'p4', groupId: 'joint+independence' });
  ctx.recordObservation(at.id, {
    verdict: true, targets: [{ id: 'joint-density' }, { id: 'independence-test' }],
  });
  assert.equal(ctx.evidenceSummary('joint-density').attribution, 'shared');
  assert.equal(ctx.evidenceSummary('independence-test').attribution, 'shared');
});

test('diagnosticity weights strength without changing the token count', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'direct' });
  ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'skill', diagnosticity: 1 }] });
  const b = ctx.recordAttempt({ itemId: 'incidental' });
  ctx.recordObservation(b.id, { verdict: true, targets: [{ id: 'skill', diagnosticity: 0.2 }] });
  const s = ctx.evidenceSummary('skill');
  assert.equal(s.tokens, 2);
  assert.close(s.strength, 1.2, 1e-9, 'incidental touch counted as a full test');
});

test('capture intent is recorded even when the response could not supply it', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({
    itemId: 'p2', captureIntent: 'diagnostic', captureAchieved: 'baseline',
  });
  assert.equal(at.captureIntent, 'diagnostic');
  assert.equal(at.captureAchieved, 'baseline', 'unobtainable capture must stay visible');
});

test('recording a later failure never removes earlier evidence', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'x1' });
  ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'bayes' }] });
  const b = ctx.recordAttempt({ itemId: 'x2' });
  ctx.recordObservation(b.id, { verdict: false, errorKind: 'conceptual', targets: [{ id: 'bayes' }] });
  const s = ctx.evidenceSummary('bayes');
  assert.equal(s.right, 1, 'prior success was erased');
  assert.equal(s.wrong, 1);
  assert.equal(s.tokens, 2);
});

test('the learner’s raw work is kept verbatim', () => {
  const ctx = fresh();
  const work = 'F_X(x) = \\int_{-\\infty}^{x} f(t)\\,dt  — نوشتم ولی حدود را غلط گذاشتم';
  const at = ctx.recordAttempt({ itemId: 'p5', work });
  assert.equal(at.work, work);
});
