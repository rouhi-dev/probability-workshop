/** Revision scheduling and the learning history. Intervals are baselines
 *  adjusted by evidence; the queue is a suggestion list, never a schedule; and
 *  the history reports the uncomfortable numbers rather than hiding them. */
import { suite, test, assert, loadModules } from './_harness.mjs';

function fresh() {
  return loadModules(
    ['src/js/evidence.js', 'src/js/mastery-profile.js', 'src/js/demand.js',
     'src/js/readiness.js', 'src/js/revision.js', 'src/js/history.js'],
    { ST: {}, fa: n => String(n) });
}

const DAY = 86400000;
const t0 = Date.parse('2026-01-01T09:00:00.000Z');
const at = d => new Date(t0 + d * DAY).toISOString();
const cell = id => ({ id, title: id, deliverables: ['d'], taskClasses: ['tc-' + id] });

function succeed(ctx, target, n, spacing = 0, startDay = 0, opts = {}) {
  for (let i = 0; i < n; i++) {
    const a = ctx.recordAttempt({
      itemId: `${target}-item-${i}`, timed: opts.timed !== false,
      at: at(startDay + i * spacing),
    });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: target, diagnosticity: 1 }] });
  }
}

suite('revision scheduling');

test('a topic with no evidence is a coverage item due immediately', () => {
  const ctx = fresh();
  const r = ctx.revisionFor('untouched', { now: at(0) });
  assert.equal(r.type, 'coverage');
  assert.equal(r.dueIn, 0);
});

test('a diagnosed weakness becomes remediation, not retention', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'x', timed: true, at: at(0) });
  ctx.recordObservation(a.id, {
    verdict: false, errorKind: 'conceptual', targets: [{ id: 'limits' }],
  });
  assert.equal(ctx.revisionFor('limits', { now: at(0) }).type, 'remediation');
});

test('a slip does not turn a topic into a remediation item', () => {
  const ctx = fresh();
  succeed(ctx, 'limits', 3, 7);
  const s = ctx.recordAttempt({ itemId: 'slip', timed: true, at: at(15) });
  ctx.recordObservation(s.id, {
    verdict: false, errorKind: 'slip', targets: [{ id: 'limits' }],
  });
  assert.ok(ctx.revisionFor('limits', { now: at(15) }).type !== 'remediation',
    'an arithmetic slip was treated as a conceptual weakness');
});

test('a proficient claim never tested under exam conditions earns a transfer probe', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 2, 3, 0, { timed: false });   // unaided but untimed
  const r = ctx.revisionFor('bayes', { now: at(20) });
  assert.equal(r.type, 'transfer');
  assert.match(r.reason, /ندیده/);
});

test('once exam-like evidence exists the probe becomes retention', () => {
  const ctx = fresh();
  succeed(ctx, 'bayes', 3, 7);                        // timed, so exam-like
  assert.equal(ctx.revisionFor('bayes', { now: at(20) }).type, 'retention');
});

test('confidence stretches the interval and weakness compresses it', () => {
  const strong = fresh();
  succeed(strong, 'a', 3, 7);
  const long = strong.revisionFor('a', { now: at(15) }).interval;

  const thin = fresh();
  succeed(thin, 'b', 1, 0);
  const short = thin.revisionFor('b', { now: at(1) }).interval;
  assert.ok(long > short, 'a well-evidenced topic should wait longer than a thin one');
});

test('stale evidence pulls the next probe forward', () => {
  const ctx = fresh();
  succeed(ctx, 'cf', 3, 7);
  const fresh1 = ctx.revisionFor('cf', { now: at(15) }).interval;
  const stale = ctx.revisionFor('cf', { now: at(90) }).interval;
  assert.ok(stale < fresh1, 'stale evidence did not shorten the interval');
});

test('a burned family cannot carry a transfer probe', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'only-item', solutionSeen: true, at: at(0) });
  ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'burned-topic' }] });
  assert.equal(ctx.hasUnburnedVariant('burned-topic'), false);
});

test('the queue puts the most overdue first and breaks ties by exam risk', () => {
  const ctx = fresh();
  ctx.admitCell({ ...cell('core-gap'), weight: 'core' });
  ctx.admitCell({ ...cell('peripheral-gap'), weight: 'peripheral' });
  const q = ctx.revisionQueue(null, { now: at(0) });
  assert.equal(q[0].target, 'core-gap', 'exam risk should break the tie');
  assert.equal(q[0].dueIn, 0);
});

test('the summary counts by type and never collapses to one number', () => {
  const ctx = fresh();
  ctx.admitCell(cell('a'));
  ctx.admitCell(cell('b'));
  const s = ctx.revisionSummary(null, { now: at(0) });
  assert.equal(s.counts.coverage, 2);
  assert.equal(s.score, undefined, 'a composite revision score leaked out');
});

suite('learning history');

test('history reports assisted and revealed attempts, not just successes', () => {
  const ctx = fresh();
  ctx.recordAttempt({ itemId: 'ex:1', hints: 2, at: at(0), outcome: 'solved' });
  ctx.recordAttempt({ itemId: 'ex:2', solutionSeen: true, at: at(1) });
  ctx.recordAttempt({ itemId: 'ex:3', timed: true, at: at(2), outcome: 'solved' });
  const h = ctx.historySummary();
  assert.equal(h.attempts, 3);
  assert.equal(h.assisted, 2, 'hinted and revealed attempts are both assisted');
  assert.equal(h.unaided, 1);
  assert.equal(h.solutionsRevealed, 1);
  assert.equal(h.examLike, 1);
});

test('history is newest first', () => {
  const ctx = fresh();
  ctx.recordAttempt({ itemId: 'ex:old', at: at(0) });
  ctx.recordAttempt({ itemId: 'ex:new', at: at(5) });
  assert.equal(ctx.historyRows()[0].itemId, 'ex:new');
});

test('a capture shortfall is visible in the row and the summary', () => {
  const ctx = fresh();
  ctx.recordAttempt({
    itemId: 'ex:9', at: at(0), captureIntent: 'diagnostic', captureAchieved: 'baseline',
  });
  assert.equal(ctx.historyRows()[0].captureShortfall, true);
  assert.equal(ctx.historySummary().captureShortfalls, 1);
});

test('a run of slips is stated as a finding rather than left to be inferred', () => {
  const ctx = fresh();
  for (const t of ['a', 'b', 'c']) {
    const a = ctx.recordAttempt({ itemId: 'i-' + t, at: at(0) });
    ctx.recordObservation(a.id, { verdict: false, errorKind: 'slip', targets: [{ id: t }] });
  }
  assert.ok(ctx.historyFindings().some(f => f.kind === 'execution'));
});

test('never working under exam conditions is surfaced once there is enough history', () => {
  const ctx = fresh();
  for (let i = 0; i < 6; i++) ctx.recordAttempt({ itemId: 'ex:' + i, at: at(i) });
  assert.ok(ctx.historyFindings().some(f => f.kind === 'conditions'));
});

test('a disputed judgement is carried into the history row', () => {
  const ctx = fresh();
  const a = ctx.recordAttempt({ itemId: 'ex:1', at: at(0) });
  const ob = ctx.recordObservation(a.id, {
    verdict: false, provenance: 'inferred', targets: [{ id: 'x' }],
  });
  ctx.disputeObservation(ob.id);
  assert.equal(ctx.historyRows()[0].observations[0].provenance, 'disputed');
  assert.equal(ctx.historySummary().disputedJudgements, 1);
});
