/** Attempt-time capture. The capture level is a property of the item and is
 *  decided before the attempt, so a terse answer records an unobtainable
 *  intent rather than silently thinning the evidence base. */
import { suite, test, assert, loadModules } from './_harness.mjs';
import { DATA } from '../tools/manifest.mjs';

function fresh(state = {}) {
  return loadModules(
    [...DATA, 'src/js/evidence.js', 'src/js/capture.js', 'src/js/mastery-profile.js'],
    { ST: { ex: {}, quiz: {}, ...state } });
}

suite('attempt capture');

test('solving an exercise records one attempt against its own topic', () => {
  const ctx = fresh();
  const ex = ctx.EXERCISES.exL1[0];
  const at = ctx.captureExerciseAttempt(ex.id, true);
  assert.equal(at.itemId, 'ex:' + ex.id);
  assert.equal(ctx.tokenCount(ex.topic), 1);
  assert.equal(ctx.evidenceSummary(ex.topic).right, 1);
});

test('being stuck is recorded as difficulty, not as a diagnosed error', () => {
  const ctx = fresh();
  const ex = ctx.EXERCISES.exL1[0];
  ctx.captureExerciseAttempt(ex.id, false);
  const s = ctx.evidenceSummary(ex.topic);
  assert.equal(s.wrong, 1);
  assert.equal(s.slips, 0);
  const ob = Object.values(ctx.ST.ev.obs)[0];
  assert.equal(ob.errorKind, null, 'being stuck must not be pre-diagnosed as conceptual');
});

test('hints opened before submitting make the success assisted', () => {
  const ctx = fresh({ ex: { '1-1': { hintsOpened: 2, a: '' } } });
  const at = ctx.captureExerciseAttempt('1-1', true);
  assert.equal(at.conditions.hints, 2);
  assert.equal(ctx.unaided(at), false);
});

test('assisted success alone never passes emerging, however often repeated', () => {
  const ctx = fresh({ ex: { '1-1': { hintsOpened: 1 } } });
  for (let i = 0; i < 4; i++) ctx.captureExerciseAttempt('1-1', true);
  const topic = ctx.EXERCISES.exL1.find(e => e.id === '1-1').topic;
  assert.equal(ctx.masteryOf(topic).state, 'emerging');
});

test('the professor’s key exercises are marked for diagnostic capture up front', () => {
  const ctx = fresh();
  const key = ctx.EXERCISES.exL1.find(e => /کلیدی/.test(e.lvl));
  assert.ok(key, 'fixture: a key exercise exists');
  assert.equal(ctx.captureLevelFor(key), 'diagnostic');
});

test('diagnostic intent with nothing written records an unobtainable capture', () => {
  const ctx = fresh();
  const key = ctx.EXERCISES.exL1.find(e => /کلیدی/.test(e.lvl));
  ctx.ST.ex[key.id] = { a: '   ' };
  const at = ctx.captureExerciseAttempt(key.id, true);
  assert.equal(at.captureIntent, 'diagnostic');
  assert.equal(at.captureAchieved, 'baseline', 'the gap must stay visible, not vanish');
});

test('diagnostic intent with written work is actually achieved', () => {
  const ctx = fresh();
  const key = ctx.EXERCISES.exL1.find(e => /کلیدی/.test(e.lvl));
  ctx.ST.ex[key.id] = { a: 'از اصل سوم شروع کردم و B را به دو قطعهٔ ناسازگار شکستم' };
  const at = ctx.captureExerciseAttempt(key.id, true);
  assert.equal(at.captureAchieved, 'diagnostic');
  assert.match(at.work, /اصل سوم/, 'raw work must be kept verbatim');
});

test('a quiz item is weaker evidence than a worked exercise', () => {
  const ctx = fresh();
  const qid = Object.keys(ctx.QUIZZES)[0];
  ctx.captureQuizAttempt(qid, 0, true);
  const topic = ctx.QUIZZES[qid].topics[0];
  const quizStrength = ctx.evidenceSummary(topic).strength;

  const ctx2 = fresh();
  const ex = ctx2.EXERCISES.exL1.find(e => e.topic === topic);
  if (!ex) { assert.ok(quizStrength < 1, 'a recall item should not count as a full test'); return; }
  ctx2.captureExerciseAttempt(ex.id, true);
  assert.ok(quizStrength < ctx2.evidenceSummary(topic).strength,
    'a multiple-choice item counted as much as worked problem');
});

test('a quiz item informs every topic it covers but stays one trial', () => {
  const ctx = fresh();
  const qid = Object.keys(ctx.QUIZZES).find(k => (ctx.QUIZZES[k].topics || []).length > 1);
  if (!qid) return;
  ctx.captureQuizAttempt(qid, 0, true);
  for (const t of ctx.QUIZZES[qid].topics) assert.equal(ctx.tokenCount(t), 1, t);
});

test('revealing the worked solution burns the problem', () => {
  const ctx = fresh();
  assert.equal(ctx.isBurned('a1:p5'), false);
  ctx.captureSolutionReveal('a1:p5');
  assert.equal(ctx.isBurned('a1:p5'), true);
});

test('the ledger offers no way to delete evidence', () => {
  const ctx = fresh();
  for (const name of ['deleteAttempt', 'removeAttempt', 'clearEvidence', 'deleteObservation'])
    assert.equal(typeof ctx[name], 'undefined', `${name} would let evidence be erased`);
});

suite('assignment capture');

function a1ctx(state = {}) {
  return loadModules(
    [...DATA, 'src/js/evidence.js', 'src/js/capture.js', 'src/js/mastery-profile.js'],
    { ST: { ex: {}, quiz: {}, a1: {}, ...state } });
}

test('problem topics come from the coverage map, not a restated list', () => {
  const ctx = a1ctx();
  const t = ctx.topicsForProblem('p11');
  assert.ok(t.includes('bayes'), 'p11 is the Bayes problem');
  assert.ok(t.includes('total'), 'p11 also exercises total probability');
  assert.ok(!t.includes('mix'), 'p11 has nothing to do with mixed variables');
});

test('a correct review checkpoint credits every topic the problem exercises', () => {
  const ctx = a1ctx();
  ctx.captureAssignmentAttempt('p11', true, ctx.topicsForProblem('p11'), 'نوشتم');
  for (const t of ['bayes', 'total']) assert.equal(ctx.evidenceSummary(t).right, 1, t);
  assert.equal(ctx.tokenCount('bayes'), 1, 'one checkpoint became several trials');
});

test('hints opened on the variants make the assignment attempt assisted', () => {
  const ctx = a1ctx({ a1: { p5: { hint: { v1: 2, v2: 1 } } } });
  const at = ctx.captureAssignmentAttempt('p5', true, ['pdf'], 'x');
  assert.equal(at.conditions.hints, 3);
  assert.equal(ctx.unaided(at), false);
});

test('revealing a worked solution burns the problem for later probes', () => {
  const ctx = a1ctx();
  ctx.captureSolutionReveal('a1:p7');
  assert.equal(ctx.isBurned('a1:p7'), true);
  const after = ctx.captureAssignmentAttempt('p7', true, ['pdf'], 'x');
  assert.equal(after.sawSolutionBefore, true, 'a post-reveal attempt must not look unaided');
});

suite('exam capture');

test('a practice exam answer is unaided, timed and closed-book', () => {
  const ctx = a1ctx();
  const at = ctx.captureExamAttempt('a1:p3', true, ['pmf', 'cond']);
  assert.equal(ctx.examLike(at), true);
  assert.equal(ctx.evidenceSummary('pmf').examLikeTokens, 1);
});

test('exam keys are normalised onto the platform namespace', () => {
  const ctx = a1ctx();
  assert.equal(ctx.captureExamAttempt('q:quizL1:0', true, ['exp']).itemId, 'quiz:quizL1:0');
  assert.equal(ctx.captureExamAttempt('a1:p3', true, ['pmf']).itemId, 'a1:p3');
});

test('a question whose solution was revealed cannot become exam-like evidence', () => {
  const ctx = a1ctx();
  ctx.captureSolutionReveal('a1:p5');
  const at = ctx.captureExamAttempt('a1:p5', true, ['pdf']);
  assert.equal(at.sawSolutionBefore, true, 'the earlier exposure was lost');
  assert.equal(ctx.examLike(at), false, 'a revealed answer laundered into clean evidence');
  assert.equal(ctx.evidenceSummary('pdf').examLikeTokens, 0);
});

test('an earlier attempt without a reveal does not spoil exam-like evidence', () => {
  const ctx = a1ctx();
  ctx.captureAssignmentAttempt('p3', false, ['pmf'], 'tried and failed');
  const at = ctx.captureExamAttempt('a1:p3', true, ['pmf']);
  assert.equal(ctx.examLike(at), true, 'merely having attempted it before is not contamination');
});
