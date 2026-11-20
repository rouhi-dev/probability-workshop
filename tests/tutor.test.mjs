/** The tutor boundary. The product must stay usable with no model reachable,
 *  must never start at the full answer, must say which kind of help answered,
 *  and must write what the help cost into the evidence record. */
import { suite, test, assert, loadModules } from './_harness.mjs';
import { DATA } from '../tools/manifest.mjs';

function fresh(state = {}, stubs = {}) {
  const ctx = loadModules(
    [...DATA, 'src/js/evidence.js', 'src/js/capture.js', 'src/js/tutor.js',
     'src/js/mastery-profile.js'],
    { ST: { ex: {}, quiz: {}, a1: {}, tutor: {}, ...state }, save: () => {}, ...stubs });
  ctx.initTutorProviders();
  return ctx;
}

const exCtx = id => ({ kind: 'exercise', itemId: id });

suite('tutor boundary — availability');

test('with no model configured the tutor is degraded but still available', () => {
  const s = fresh().tutorStatus();
  assert.equal(s.available, true, 'the product must stay usable without a model');
  assert.equal(s.degraded, true);
  assert.equal(s.provider, 'authored');
  assert.ok(s.reason, 'degraded mode must explain itself');
});

test('configuring an endpoint switches the active provider to the model', () => {
  const ctx = fresh({ tutor: { endpoint: 'https://proxy.example/tutor' } });
  const s = ctx.tutorStatus();
  assert.equal(s.degraded, false);
  assert.equal(s.provider, 'endpoint');
});

test('no endpoint means nothing is sent anywhere', () => {
  let called = false;
  const ctx = fresh({}, { fetch: () => { called = true; return Promise.reject(new Error('x')); } });
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(() => {
    assert.equal(called, false, 'a request left the page with no endpoint configured');
  });
});

suite('tutor boundary — the ladder');

test('an unrecognised level falls to the least revealing rung, never the answer', () => {
  const ctx = fresh();
  return ctx.requestGuidance(exCtx('1-1'), 'everything').then(res => {
    assert.ok(res.socraticFallback, 'an unknown level should not reveal anything');
  });
});

test('the socratic rung asks rather than serving a hint in disguise', () => {
  const ctx = fresh();
  return ctx.requestGuidance(exCtx('1-1'), 'socratic').then(res => {
    const ex = ctx.EXERCISES.exL1.find(e => e.id === '1-1');
    assert.ok(res.socraticFallback);
    assert.notMatch(res.text, new RegExp(ex.hints[0].slice(0, 25)), 'hint served as a question');
  });
});

test('the hint rung serves the authored hints in order', () => {
  const ctx = fresh();
  const ex = ctx.EXERCISES.exL1.find(e => e.id === '1-1');
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(res => {
    assert.equal(res.text, ex.hints[0]);
    assert.equal(res.source, 'authored');
    return ctx.requestGuidance(exCtx('1-1'), 'hint');
  }).then(res => {
    assert.equal(res.text, ex.hints[1], 'the ladder did not advance');
  });
});

test('nextTutorLevel climbs one rung and stops at the top', () => {
  const ctx = fresh();
  assert.equal(ctx.nextTutorLevel('socratic'), 'hint');
  assert.equal(ctx.nextTutorLevel('stepwise'), 'direct');
  assert.equal(ctx.nextTutorLevel('direct'), 'direct');
});

suite('tutor boundary — effect on evidence');

test('taking a hint is written into the record as assistance', () => {
  const ctx = fresh();
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(() => {
    assert.equal(ctx.hintsUsed('1-1'), 1);
    const at = ctx.captureExerciseAttempt('1-1', true);
    assert.equal(ctx.unaided(at), false, 'a hinted solve was recorded as unaided');
  });
});

test('asking for the direct answer burns the item', () => {
  const ctx = fresh();
  return ctx.requestGuidance(exCtx('1-1'), 'direct').then(() => {
    assert.equal(ctx.isBurned('ex:1-1'), true);
    assert.equal(ctx.ST.ex['1-1'].solutionSeen, 1);
  });
});

test('a direct answer on an assignment problem burns it exactly once', () => {
  const ctx = fresh();
  const c = { kind: 'assignment', itemId: 'p5' };
  return ctx.requestGuidance(c, 'direct')
    .then(() => ctx.requestGuidance(c, 'direct'))
    .then(() => {
      const reveals = Object.values(ctx.ST.ev.attempts)
        .filter(a => a.conditions.solutionSeen);
      assert.equal(reveals.length, 1, 'repeat reveals should not stack burn records');
    });
});

suite('tutor boundary — model path');

test('a model failure falls back to authored help rather than leaving nothing', () => {
  const ctx = fresh(
    { tutor: { endpoint: 'https://proxy.example/tutor' } },
    { fetch: () => Promise.reject(new Error('offline')) });
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(res => {
    assert.equal(res.fellBack, true);
    assert.equal(res.source, 'authored');
    assert.ok(res.text.length > 0, 'the learner was left with nothing');
  });
});

test('a non-ok response from the endpoint is a failure, not silent success', () => {
  const ctx = fresh(
    { tutor: { endpoint: 'https://proxy.example/tutor' } },
    { fetch: () => Promise.resolve({ ok: false, status: 500 }) });
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(res => {
    assert.equal(res.fellBack, true);
  });
});

test('the request carries the no-reveal policy on every rung below direct', () => {
  let body = null;
  const ctx = fresh(
    { tutor: { endpoint: 'https://proxy.example/tutor' } },
    { fetch: (_u, o) => { body = JSON.parse(o.body); return Promise.resolve({
        ok: true, status: 200, json: () => Promise.resolve({ text: 'ok' }) }); } });
  return ctx.requestGuidance(exCtx('1-1'), 'hint').then(() => {
    assert.equal(body.policy.revealSolution, false);
    assert.equal(body.policy.language, 'fa');
    assert.equal(body.level, 'hint');
  });
});

test('a model diagnosis is recorded as inferred and stays disputable', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'ex:1-1' });
  const ob = ctx.recordTutorInference(at.id, {
    decisionPoint: 'chose the wrong partition',
    errorKind: 'conceptual',
    verdict: false,
    targets: [{ id: 'exp' }],
  });
  assert.equal(ob.provenance, 'inferred');
  assert.equal(ctx.evidenceSummary('exp').inferredOnly, 1);
  ctx.disputeObservation(ob.id);
  assert.equal(ctx.evidenceSummary('exp').wrong, 0, 'a disputed inference still counted');
});

test('an inferred diagnosis is weaker evidence than observed work', () => {
  const ctx = fresh();
  const at = ctx.recordAttempt({ itemId: 'ex:1-1' });
  ctx.recordTutorInference(at.id, { verdict: true, targets: [{ id: 'exp' }] });
  assert.ok(ctx.evidenceSummary('exp').strength < 1,
    'a model opinion counted as much as observed work');
});

test('a socratic question is not assistance and does not consume a hint', () => {
  const ctx = fresh();
  const ex = ctx.EXERCISES.exL1.find(e => e.id === '1-1');
  return ctx.requestGuidance(exCtx('1-1'), 'socratic').then(() => {
    assert.equal(ctx.hintsUsed('1-1'), 0, 'a question consumed a hint');
    const at = ctx.captureExerciseAttempt('1-1', true);
    assert.equal(ctx.unaided(at), true, 'being asked a question made the attempt assisted');
    return ctx.requestGuidance(exCtx('1-1'), 'hint');
  }).then(res => {
    assert.equal(res.text, ex.hints[0], 'the ladder skipped its first rung');
  });
});
