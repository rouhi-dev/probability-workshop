/** The exam-demand model, R-A to R-H. These pin the rules that keep the demand
 *  surface a description of the exam rather than a reflection of the learner:
 *  evidence scarcity never reshapes it, tags are preferred over splits, and
 *  weight needs two genuinely independent provenances. */
import { suite, test, assert, loadModules } from './_harness.mjs';

function fresh() {
  return loadModules(
    ['src/js/evidence.js', 'src/js/mastery-profile.js', 'src/js/demand.js', 'src/js/readiness.js'],
    { ST: {} });
}

const cell = (id, over = {}) => ({
  id, title: id, deliverables: ['compute ' + id], taskClasses: ['tc-' + id], ...over,
});

suite('demand model — admission and exclusion');

test('a section with no exam deliverable is not admitted', () => {
  const ctx = fresh();
  assert.equal(ctx.admitCell({ id: 'matrix-review', deliverables: [] }), null);
});

test('prerequisites get a priority tier and never a weight or coverage', () => {
  const ctx = fresh();
  ctx.admitCell(cell('random-vectors'));
  const p = ctx.excludeAsPrerequisite(
    { id: 'matrix-review', title: 'matrix algebra' }, ['random-vectors'], 'blocking');
  assert.equal(p.tier, 'blocking');
  assert.equal(p.weight, undefined, 'a prerequisite acquired an exam weight');
  const cov = ctx.coverageReport();
  assert.equal(cov.cells, 1, 'a prerequisite leaked into exam coverage');
});

test('an admitted cell starts unreviewed, not reviewed', () => {
  const ctx = fresh();
  assert.equal(ctx.admitCell(cell('marginals')).status, 'unreviewed');
});

suite('demand model — splitting (R-C)');

const splitProposal = (over = {}) => ({
  parts: [cell('a'), cell('b')],
  examRelevance: true,
  evidence: 'source-separation',
  expressibleAsTag: false,
  justification: 'the notes treat these as separate difficulties with their own exercises',
  ...over,
});

test('a split needs independent exam relevance, not just two deliverables', () => {
  const ctx = fresh();
  ctx.admitCell(cell('inequalities'));
  const r = ctx.canSplit('inequalities', splitProposal({ examRelevance: false }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /exam relevance/);
});

test('tag preference is checked before the split is finalised', () => {
  const ctx = fresh();
  ctx.admitCell(cell('distributions'));
  const r = ctx.canSplit('distributions', splitProposal({ expressibleAsTag: true }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /tag preferred/);
});

test('learner evidence is inadmissible as the reason to split', () => {
  const ctx = fresh();
  ctx.admitCell(cell('inequalities'));
  const r = ctx.canSplit('inequalities', splitProposal({
    justification: 'we have too few attempts here to tell them apart',
  }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /justification void/);
});

test('a valid split re-classes each child rather than dividing the parent', () => {
  const ctx = fresh();
  const parent = ctx.admitCell(cell('inequalities', { weight: 'core' }));
  assert.equal(parent.weight, 'core');
  const r = ctx.splitCell('inequalities', splitProposal());
  assert.equal(r.ok, true);
  for (const id of r.children) {
    const c = ctx.ST.demand.cells[id];
    assert.equal(c.weight, 'unweighted', 'child inherited a weight instead of being re-classed');
    assert.equal(c.parentWeightPrior, 'core', 'the parent class should survive as a prior');
  }
  assert.equal(ctx.ST.demand.cells.inequalities, undefined, 'parent cell should be gone');
});

suite('demand model — merging (R-D)');

const mergeProposal = (over = {}) => ({
  sameIntervention: true,
  independentExamRelevance: false,
  justification: 'the same remedy addresses both and the exam does not distinguish them',
  ...over,
});

test('cells with independent exam relevance never merge', () => {
  const ctx = fresh();
  ctx.admitCell(cell('joint'));
  ctx.admitCell(cell('independence'));
  const r = ctx.canMerge('joint', 'independence',
    mergeProposal({ independentExamRelevance: true }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /independent exam relevance/);
});

test('sparse evidence is never a ground for merging', () => {
  const ctx = fresh();
  ctx.admitCell(cell('x'));
  ctx.admitCell(cell('y'));
  const r = ctx.canMerge('x', 'y', mergeProposal({
    justification: 'separating them would give us too little evidence per cell',
  }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /justification void/);
});

test('unisolable is explicitly rejected as a merge reason', () => {
  const ctx = fresh();
  ctx.admitCell(cell('x'));
  ctx.admitCell(cell('y'));
  const r = ctx.canMerge('x', 'y', mergeProposal({ reason: 'unisolable' }));
  assert.equal(r.ok, false);
  assert.match(r.reason, /unisolable/);
});

test('a merge records component classes instead of taking the highest', () => {
  const ctx = fresh();
  ctx.admitCell(cell('moments', { weight: 'core' }));
  ctx.admitCell(cell('complex-rv', { weight: 'peripheral' }));
  const r = ctx.mergeCells('moments', 'complex-rv', mergeProposal({ id: 'moments+complex' }));
  assert.equal(r.ok, true);
  const m = ctx.ST.demand.cells['moments+complex'];
  assert.equal(m.weight, 'unweighted', 'merge inherited a class instead of re-classing');
  assert.deep(m.components.map(c => c.weight), ['core', 'peripheral'],
    'component classes must survive the merge');
});

suite('demand model — weight independence (R-E)');

test('two signals from one authoring act are one observable, not two', () => {
  const ctx = fresh();
  ctx.admitCell(cell('psd'));
  const r = ctx.assignWeight('psd', [
    { signal: 'page count', provenance: 'authoring', suggests: 'core' },
    { signal: 'emphasis marks', provenance: 'authoring', suggests: 'core' },
  ]);
  assert.equal(r.weight, 'unweighted', 'notes volume and notes emphasis corroborated each other');
});

test('authoring plus assessment history does establish a class', () => {
  const ctx = fresh();
  ctx.admitCell(cell('psd'));
  const r = ctx.assignWeight('psd', [
    { signal: 'emphasis marks', provenance: 'authoring', suggests: 'core' },
    { signal: 'appears in assignment 1', provenance: 'assessment', suggests: 'core' },
  ]);
  assert.equal(r.weight, 'core');
  assert.equal(r.basis.length, 2);
});

test('no corroboration leaves the cell unweighted rather than guessing', () => {
  const ctx = fresh();
  ctx.admitCell(cell('estimation'));
  assert.equal(ctx.assignWeight('estimation', [
    { signal: 'pages', provenance: 'authoring', suggests: 'standard' },
  ]).weight, 'unweighted');
});

suite('demand model — isolation (R-F, R-G)');

test('a grouped cell reports unisolable and routes to content work', () => {
  const ctx = fresh();
  ctx.admitCell(cell('joint-density'));
  ctx.admitCell(cell('independence-test'));
  ctx.defineGroup('joint+ind', ['joint-density', 'independence-test']);
  const st = ctx.cellStates('joint-density');
  assert.equal(st.isolation, 'unisolable');
  assert.equal(st.nextAction, 'author-isolating-question');
});

test('an unassessed isolated cell routes to a probe instead', () => {
  const ctx = fresh();
  ctx.admitCell(cell('bayes'));
  assert.equal(ctx.cellStates('bayes').nextAction, 'schedule-probe');
});

test('one spanning attempt does not read as two independent probes', () => {
  const ctx = fresh();
  ctx.admitCell(cell('joint-density'));
  ctx.admitCell(cell('independence-test'));
  ctx.defineGroup('joint+ind', ['joint-density', 'independence-test']);
  const a = ctx.recordAttempt({ itemId: 'p4', groupId: 'joint+ind', timed: true });
  ctx.recordObservation(a.id, {
    verdict: true, targets: [{ id: 'joint-density' }, { id: 'independence-test' }],
  });
  const cov = ctx.coverageReport();
  assert.equal(cov.covered, 2, 'both cells were probed, jointly');
  assert.equal(cov.distinctTokens, 1, 'one attempt inflated into two trials');
  assert.equal(cov.coveredBySharedAttribution, 2);
});

suite('demand model — collapse check and status');

test('one cell with one exclusive task class flags a collapsed layer', () => {
  const ctx = fresh();
  ctx.admitCell(cell('lonely'));
  assert.equal(ctx.collapsedLayers('lonely'), true);
});

test('a task class shared across cells does not flag a collapse', () => {
  const ctx = fresh();
  ctx.admitCell({ id: 'a', deliverables: ['d'], taskClasses: ['shared'] });
  ctx.admitCell({ id: 'b', deliverables: ['d'], taskClasses: ['shared'] });
  assert.equal(ctx.collapsedLayers('a'), false);
});

test('contested cells keep their status and are not tidied away', () => {
  const ctx = fresh();
  ctx.admitCell(cell('unclear'));
  ctx.markContested('unclear', 'cannot tell whether the exam distinguishes these');
  assert.equal(ctx.ST.demand.cells.unclear.status, 'contested');
});

suite('readiness reporting');

test('coverage and performance are reported separately, with no composite score', () => {
  const ctx = fresh();
  ctx.admitCell(cell('a', { weight: 'core' }));
  ctx.admitCell(cell('b', { weight: 'standard' }));
  const r = ctx.readinessReport();
  assert.ok(r.coverage, 'coverage missing');
  assert.ok(r.performance, 'performance missing');
  assert.equal(r.score, undefined, 'a composite readiness score leaked out');
  assert.equal(r.percent, undefined, 'a readiness percentage leaked out');
});

test('the floor points at the highest-risk weakest cell, not the average', () => {
  const ctx = fresh();
  ctx.admitCell(cell('well-known', { weight: 'core' }));
  ctx.admitCell(cell('untouched-core', { weight: 'core' }));
  ctx.admitCell(cell('untouched-peripheral', { weight: 'peripheral' }));
  for (let i = 0; i < 3; i++) {
    const a = ctx.recordAttempt({ itemId: 'wk' + i, timed: true });
    ctx.recordObservation(a.id, { verdict: true, targets: [{ id: 'well-known' }] });
  }
  assert.equal(ctx.readinessFloor().cell, 'untouched-core');
});

test('an unweighted cell outranks a known-standard one, because unknown is risk', () => {
  const ctx = fresh();
  ctx.admitCell(cell('known-standard', { weight: 'standard' }));
  ctx.admitCell(cell('unknown-weight', { weight: 'unweighted' }));
  assert.equal(ctx.readinessFloor().cell, 'unknown-weight');
});

test('the headline names the gap without exposing the taxonomy', () => {
  const ctx = fresh();
  ctx.admitCell(cell('مشتق فرآیند', { weight: 'core' }));
  const r = ctx.readinessReport();
  assert.match(r.headline, /مشتق فرآیند/);
  assert.notMatch(r.headline, /unweighted|notAssessed|cell/);
});

test('every report carries the demand-model version that produced it', () => {
  const ctx = fresh();
  ctx.admitCell(cell('a'));
  const before = ctx.readinessReport().demandVersion;
  ctx.admitCell(cell('inequalities'));
  ctx.splitCell('inequalities', splitProposal());
  assert.ok(ctx.readinessReport().demandVersion > before, 'version did not advance on a split');
});
