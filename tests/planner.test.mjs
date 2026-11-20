/** The planner. O-1 settled urgency as two-dimensional with gated bands and
 *  hysteresis, so these pin the two things a single scalar would get wrong:
 *  Consolidation and Triage are opposite responses to the same deadline, and a
 *  band does not flip back the moment the gap drifts across a boundary. */
import { suite, test, assert, loadModules } from './_harness.mjs';

function fresh(plan = {}) {
  return loadModules(
    ['src/js/evidence.js', 'src/js/mastery-profile.js', 'src/js/demand.js',
     'src/js/readiness.js', 'src/js/revision.js', 'src/js/planner.js'],
    { ST: { plan: { ...plan } } });
}

const DAY = 86400000;
const t0 = Date.parse('2026-01-01T09:00:00.000Z');
const at = d => new Date(t0 + d * DAY).toISOString();
const cell = (id, weight) => ({ id, title: id, deliverables: ['d'], taskClasses: ['t' + id], weight });

/** Make `n` of `total` core cells reach proficient. */
function build(ctx, total, ready) {
  for (let i = 0; i < total; i++) ctx.admitCell(cell('c' + i, 'core'));
  for (let i = 0; i < ready; i++) {
    for (let k = 0; k < 2; k++) {
      const a = ctx.recordAttempt({ itemId: `c${i}-${k}`, timed: true, at: at(k * 3) });
      ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'c' + i, diagnosticity: 1 }] });
    }
  }
}

suite('planner — the two axes');

test('with no exam date the planner stays normal and says so', () => {
  const ctx = fresh();
  build(ctx, 4, 0);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.band, 'normal');
  assert.match(ctx.plannerHeadline(p), /تاریخ آزمون ثبت نشده/);
});

test('a distant exam with a large gap is focused, not triage', () => {
  const ctx = fresh({ examDate: at(40) });
  build(ctx, 8, 0);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'focused');
});

test('close exam, small gap gives consolidation', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 8);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'consolidation');
});

test('close exam, large gap gives triage — the opposite response to the same deadline', () => {
  const ctx = fresh({ examDate: at(5), triageConfirmed: 1 });
  build(ctx, 8, 0);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'triage');
});

test('consolidation returns less work, triage returns the highest-value work', () => {
  const calm = fresh({ examDate: at(5) });
  build(calm, 8, 8);
  const c = calm.plannerPlan({ now: at(0) });

  const hard = fresh({ examDate: at(5), triageConfirmed: 1 });
  build(hard, 8, 0);
  const t = hard.plannerPlan({ now: at(0) });

  assert.equal(c.band, 'consolidation');
  assert.equal(t.band, 'triage');
  assert.ok(c.items.length <= 4, 'consolidation should reduce load, not raise it');
  assert.ok(t.setAside.length > 0, 'triage must name what it is giving up');
});

test('consolidation schedules no new material', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 8);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.empty(p.items.filter(i => i.type === 'coverage').map(i => i.target),
    'new material scheduled in consolidation');
});

test('the day of the exam stops new learning whatever the readiness', () => {
  const ctx = fresh({ examDate: at(0.4) });
  build(ctx, 8, 0);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'execution');
});

test('after the exam the band leaves exam mode unconditionally', () => {
  const ctx = fresh({ examDate: at(-1) });
  build(ctx, 8, 0);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'postExam');
});

suite('planner — autonomy boundaries');

test('triage is proposed, not entered, until it is confirmed', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 0);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.needsConfirmation, true);
  assert.equal(p.proposed, 'triage');
  assert.ok(p.band !== 'triage', 'triage was entered without confirmation');
  assert.match(ctx.plannerHeadline(p), /صریحاً بپذیرید/);
});

test('confirming triage lets the band take effect', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 0);
  ctx.plannerPlan({ now: at(0) });
  ctx.confirmTriage();
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'triage');
});

test('escalation is immediate and reports that it changed', () => {
  const ctx = fresh({ examDate: at(10), band: 'normal' });
  build(ctx, 8, 0);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.band, 'focused');
  assert.equal(p.changed, true);
  assert.ok(p.reason, 'a change must carry its reason');
});

test('the planner never reports the learner as ready', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 8);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.ready, undefined, 'a readiness verdict leaked out of the planner');
  assert.notMatch(ctx.plannerHeadline(p), /آماده‌اید|آماده هستید/);
});

suite('planner — hysteresis');

test('a band does not relax the moment the gap crosses back', () => {
  const ctx = fresh({ examDate: at(10) });
  build(ctx, 8, 0);
  assert.equal(ctx.plannerPlan({ now: at(0) }).band, 'focused');

  // close the gap to exactly the boundary — not past the margin
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 2; k++) {
      const a = ctx.recordAttempt({ itemId: `late-${i}-${k}`, timed: true, at: at(k) });
      ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'c' + i, diagnosticity: 1 }] });
    }
  }
  const held = ctx.plannerPlan({ now: at(1) });
  assert.equal(held.band, 'focused', 'the band relaxed without clearing the margin');
  assert.equal(held.held, undefined, 'applyBand reports held state separately');
});

test('once the gap clears the margin the band does relax', () => {
  const ctx = fresh({ examDate: at(10) });
  build(ctx, 8, 0);
  ctx.plannerPlan({ now: at(0) });
  for (let i = 0; i < 8; i++) {
    for (let k = 0; k < 2; k++) {
      const a = ctx.recordAttempt({ itemId: `all-${i}-${k}`, timed: true, at: at(k) });
      ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'c' + i, diagnosticity: 1 }] });
    }
  }
  assert.equal(ctx.plannerPlan({ now: at(1) }).band, 'aware');
});

suite('planner — target wiring');

test('the readiness target is one block covering every weight class', () => {
  const ctx = fresh();
  const t = ctx.PLANNER_ASSUMPTIONS.target;
  assert.equal(t, ctx.EXAM_READY_TARGET, 'the planner must read the settled target, not a copy');
  for (const w of ['core', 'standard', 'peripheral', 'unweighted'])
    assert.ok(t[w] && t[w].state, `${w} has no target`);
  assert.equal(t.core.examLike, true, 'core must require exam-like conditions');
});

test('a pending triage proposal still operates at focused, not normal', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 0);
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.needsConfirmation, true);
  assert.equal(p.band, 'focused', 'the planner sat in normal while proposing triage');
});

test('the headline reports the pending proposal, not the band in force', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 8, 0);
  const h = ctx.plannerHeadline(ctx.plannerPlan({ now: at(0) }));
  assert.match(h, /تریاژ/);
  assert.notMatch(h, /ثبت نشده/, 'claimed no exam date while one was set');
});

test('with a date set the normal-band wording drops the no-date clause', () => {
  const ctx = fresh({ examDate: at(400) });
  build(ctx, 4, 4);
  const p = ctx.plannerPlan({ now: at(0) });
  if (p.band === 'normal') assert.notMatch(ctx.plannerHeadline(p), /ثبت نشده/);
});

test('triage names everything it removes, not just the overflow', () => {
  const ctx = fresh({ examDate: at(5), triageConfirmed: 1 });
  // many unweighted cells: the band's filter removes them all as new material
  for (let i = 0; i < 10; i++) ctx.admitCell(cell('u' + i, 'unweighted'));
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.band, 'triage');
  assert.equal(p.items.length + p.setAside.length, 10,
    'cells vanished from the plan without being named');
  assert.ok(p.setAside.length > 0);
});

test('consolidation also names the new material it is holding back', () => {
  const ctx = fresh({ examDate: at(5) });
  build(ctx, 20, 20);                       // broad readiness keeps the gap small
  for (let i = 0; i < 2; i++) ctx.admitCell(cell('new' + i, 'core'));
  const p = ctx.plannerPlan({ now: at(0) });
  assert.equal(p.band, 'consolidation');
  assert.ok(p.setAside.some(x => x.type === 'coverage'),
    'held-back new material was dropped silently');
});

suite('exam-ready target (O-2)');

test('durable is never the bar for any weight class', () => {
  const ctx = fresh();
  const t = ctx.EXAM_READY_TARGET;
  assert.ok(!Object.values(t).some(x => x.state === 'durable'),
    'durable requires a retention gap that cannot be cleared before a near exam');
});

test('a core cell proved only in generous conditions is not exam-ready', () => {
  const ctx = fresh({ examDate: at(10) });
  ctx.admitCell(cell('c0', 'core'));
  for (let k = 0; k < 3; k++) {                       // unaided but untimed
    const a = ctx.recordAttempt({ itemId: 'u' + k, timed: false, at: at(k) });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'c0', diagnosticity: 1 }] });
  }
  assert.equal(ctx.masteryOf('c0', { now: at(5) }).state, 'proficient');
  assert.equal(ctx.readinessGap({ now: at(5) }).below, 1,
    'open-book proficiency counted as exam-ready for a core cell');
});

test('one exam-like attempt closes the condition gap for a core cell', () => {
  const ctx = fresh({ examDate: at(10) });
  ctx.admitCell(cell('c0', 'core'));
  for (let k = 0; k < 3; k++) {
    const a = ctx.recordAttempt({ itemId: 'u' + k, timed: k === 2, at: at(k) });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'c0', diagnosticity: 1 }] });
  }
  assert.equal(ctx.readinessGap({ now: at(5) }).below, 0);
});

test('a standard cell does not require exam-like conditions', () => {
  const ctx = fresh({ examDate: at(10) });
  ctx.admitCell(cell('s0', 'standard'));
  for (let k = 0; k < 2; k++) {
    const a = ctx.recordAttempt({ itemId: 's' + k, timed: false, at: at(k) });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 's0', diagnosticity: 1 }] });
  }
  assert.equal(ctx.readinessGap({ now: at(5) }).below, 0);
});

test('a peripheral cell clears at developing', () => {
  const ctx = fresh({ examDate: at(10) });
  ctx.admitCell(cell('p0', 'peripheral'));
  const a = ctx.recordAttempt({ itemId: 'p-item', timed: false, at: at(0) });
  ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'p0', diagnosticity: 1 }] });
  assert.equal(ctx.masteryOf('p0', { now: at(1) }).state, 'developing');
  assert.equal(ctx.readinessGap({ now: at(1) }).below, 0);
});

test('unknown weight takes the standard bar, not the core one', () => {
  const ctx = fresh({ examDate: at(10) });
  ctx.admitCell(cell('u0', 'unweighted'));
  for (let k = 0; k < 2; k++) {
    const a = ctx.recordAttempt({ itemId: 'uu' + k, timed: false, at: at(k) });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'u0', diagnosticity: 1 }] });
  }
  assert.equal(ctx.readinessGap({ now: at(5) }).below, 0,
    'uncertainty about weight was counted twice — once as risk, again as a higher bar');
});
