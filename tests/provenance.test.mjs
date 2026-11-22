/** Exercise provenance. The learner must always be able to tell a problem printed
 *  in the lecture notes from a class activity, a quiz, an AI-authored exercise,
 *  and the instructor's official homework — which has not been supplied at all. */
import { suite, test, assert, loadModules, read } from './_harness.mjs';
import { DATA } from '../tools/manifest.mjs';

const g = loadModules(DATA);
const { PATH_SRV, EX_SOURCES, BANK_SRC, EXERCISES, QUIZZES } = g;
const U = PATH_SRV.units;
const allSrcQ = U.flatMap(u => u.srcQ.map(q => ({ unit: u.id, ...q })));

suite('provenance — source model');

test('the model defines the three required sources plus the ones the data needs', () => {
  for (const id of ['jozve', 'official', 'ai']) assert.ok(EX_SOURCES[id], `missing source ${id}`);
  // The audit found class activities and quizzes are NOT lecture-note problems,
  // so they carry their own types rather than being folded into "jozve".
  for (const id of ['classwork', 'quiz']) assert.ok(EX_SOURCES[id], `missing source ${id}`);
});

test('every source carries a label, a description and the basis for the classification', () => {
  const bad = Object.values(EX_SOURCES).filter(m => !m.label || !m.desc || !m.basis || !m.id || !m.order);
  assert.empty(bad.map(m => m.id || '(no id)'), 'incomplete source record');
});

test('exactly one source is the official instructor homework, and it is unavailable', () => {
  const off = Object.values(EX_SOURCES).filter(m => m.isOfficialHomework);
  assert.equal(off.length, 1, 'official homework source count');
  assert.equal(off[0].id, 'official');
  assert.equal(off[0].available, false, 'official homework must be marked not provided');
  assert.ok(off[0].emptyState, 'official homework needs an explicit empty state');
  assert.equal(off[0].doc, null, 'no document may be claimed for unsupplied homework');
});

test('no source other than the official one claims to be instructor homework', () => {
  const wrong = Object.values(EX_SOURCES).filter(m => m.id !== 'official' && m.isOfficialHomework);
  assert.empty(wrong.map(m => m.id));
});

suite('provenance — every path exercise is classified');

test('every exercise reference in the path carries an explicit source', () => {
  assert.empty(allSrcQ.filter(q => !q.src).map(q => `${q.unit}: ${q.s} ${q.q}`), 'unclassified exercise');
});

test('every source id used by the path exists in the model', () => {
  assert.empty(allSrcQ.filter(q => !EX_SOURCES[q.src]).map(q => `${q.unit}: ${q.src}`), 'unknown source id');
});

test('the lecture-note problems are classified as lecture-note, not as homework', () => {
  const jz = allSrcQ.filter(q => q.s === 'سری اول');
  assert.ok(jz.length > 0, 'expected lecture-note problem-set references');
  assert.empty(jz.filter(q => q.src !== 'jozve').map(q => `${q.unit}: ${q.q} -> ${q.src}`), 'misclassified');
  assert.equal(EX_SOURCES.jozve.isOfficialHomework, false);
});

test('class activities and quizzes are not folded into the lecture-note source', () => {
  const cw = allSrcQ.filter(q => q.s === 'فعالیت کلاسی');
  const qz = allSrcQ.filter(q => q.s.startsWith('کوییز'));
  assert.ok(cw.length > 0 && qz.length > 0, 'expected class activity and quiz references');
  assert.empty(cw.filter(q => q.src !== 'classwork').map(q => q.unit), 'class activity misclassified');
  assert.empty(qz.filter(q => q.src !== 'quiz').map(q => q.unit), 'quiz misclassified');
});

test('nothing in the path is classified as official instructor homework', () => {
  assert.empty(allSrcQ.filter(q => q.src === 'official').map(q => `${q.unit}: ${q.q}`),
    'the instructor has supplied no homework, so nothing may claim that source');
});

test('every classified reference keeps its original number and document locator', () => {
  assert.empty(allSrcQ.filter(q => !q.s || !q.q || !q.at).map(q => `${q.unit}: ${JSON.stringify(q)}`),
    'provenance metadata lost');
});

suite('provenance — question bank');

test('every bank set has a declared source', () => {
  const keys = [...Object.keys(EXERCISES), ...Object.keys(QUIZZES)];
  assert.empty(keys.filter(k => !BANK_SRC[k]), 'bank set with no declared provenance');
});

test('bank sources resolve to real source records', () => {
  assert.empty(Object.entries(BANK_SRC).filter(([, v]) => !EX_SOURCES[v]).map(([k, v]) => `${k} -> ${v}`));
});

test('the AI-authored bank is distinguishable and never claims a document', () => {
  assert.ok(Object.values(BANK_SRC).includes('ai'), 'expected AI-authored bank items');
  assert.equal(EX_SOURCES.ai.doc, null, 'AI-authored items must not cite a source document');
  assert.equal(EX_SOURCES.ai.isOfficialHomework, false);
});

test('no bank set is passed off as lecture-note or instructor material', () => {
  const bad = Object.entries(BANK_SRC).filter(([, v]) => v === 'jozve' || v === 'official');
  assert.empty(bad.map(([k, v]) => `${k} -> ${v}`), 'app-authored bank item claiming an external source');
});

suite('provenance — assessment semantics stay separate');

test('completing lecture-note exercises cannot mark official homework complete', () => {
  // officialHwStatus() derives from an empty item list, so no progress state can move it.
  const js = read('src/js/provenance.js');
  assert.match(js, /function officialHwStatus\(/, 'status function missing');
  assert.notMatch(js, /ST\.ex/, 'official homework status must not read exercise progress');
  assert.notMatch(js, /ST\.quiz/, 'official homework status must not read quiz progress');
});

test('official homework reports unknown coverage rather than zero-of-zero completeness', () => {
  const js = read('src/js/provenance.js');
  assert.match(js, /coverageKnown:\s*false/, 'coverage must be reported as unknown');
});

test('the readiness index disclaims official assessment readiness', () => {
  const js = read('src/js/dashboard.js');
  assert.match(js, /نمایندهٔ آمادگی برای ارزیابی رسمی استاد نیست/, 'readiness must not imply official readiness');
});

test('the mastery model itself is unchanged', () => {
  const js = read('src/js/mastery.js');
  assert.match(js, /if\(hasQuiz && q\.right>=q\.need && ex>=2\) return "mastered";/, 'mastery rule changed');
  assert.match(js, /function statusOf\(tid\)/, 'statusOf missing');
});

suite('provenance — user interface');

test('the shared chip helper is the only place labels come from', () => {
  const js = read('src/js/provenance.js');
  assert.match(js, /function srcChip\(/, 'chip helper missing');
  // No UI file may hardcode a source label string.
  for (const f of ['src/js/path.js', 'src/js/exercises.js', 'src/js/dashboard.js']) {
    const body = read(f);
    assert.notMatch(body, /تمرین جزوه — دکتر نادر اصفهانی/, `${f} hardcodes a source label`);
    assert.notMatch(body, /تکلیف رسمی استاد/, `${f} hardcodes a source label`);
    assert.notMatch(body, /تمرین تألیفی هوش مصنوعی/, `${f} hardcodes a source label`);
  }
});

test('path unit cards show a source chip per exercise and for the linked bank', () => {
  const js = read('src/js/path.js');
  assert.match(js, /srcChip\(q\.src\)/, 'per-exercise chip missing');
  assert.match(js, /<li class="srcq">/, 'exercise rows need a distinct class so chips can be verified');
  assert.match(js, /srcChip\(bankSrcOf\(k\)\)/, 'bank provenance chip missing');
});

test('the legacy exercise cards and the dashboard table show provenance too', () => {
  assert.match(read('src/js/exercises.js'), /srcChip\(bankSrcOf\(key\)/, 'exercise card chip missing');
  assert.match(read('src/js/dashboard.js'), /srcChip\(bankSrcOf\(k\)/, 'dashboard table chip missing');
  assert.match(read('src/js/dashboard.js'), /<th>منشأ<\/th>/, 'dashboard table needs a source column');
});

test('the official-homework panel and the source legend are in the view', () => {
  const html = read('src/views/path.html');
  assert.match(html, /id="officialHw"/, 'official homework panel missing');
  assert.match(html, /id="srcLegend"/, 'source legend missing');
  assert.match(read('tools/manifest.mjs'), /src\/data\/provenance\.js/, 'provenance data not built');
  assert.match(read('tools/manifest.mjs'), /src\/js\/provenance\.js/, 'provenance renderer not built');
});

test('the empty state explains that files were not supplied, not that none were set', () => {
  const m = EX_SOURCES.official;
  assert.match(m.emptyState, /ارائه نشده/, 'empty state wording');
  assert.match(m.emptyHint, /نه اینکه استادی تکلیفی نداده باشد/, 'must rule out the zero-homework reading');
});

suite('provenance — the learning path is untouched');

test('the 14 units, their sections and their page boundaries are unchanged', () => {
  assert.equal(U.length, 14, 'unit count');
  assert.deep(U.map(u => u.sec),
    ['۲-۱', '۲-۲', '۲-۳', '۲-۴', '۳-۱', '۳-۲', '۳-۳', '۳-۴', '۳-۵', '۴-۱', '۴-۲', '۴-۳', '۴-۴', '۴-۵']);
  assert.equal(PATH_SRV.meta.startPdf, 9);
  assert.equal(PATH_SRV.meta.endPdf, 47);
});

test('no lecture-note exercise was removed while adding provenance', () => {
  // 25 problem-set references were present before this change; none may be dropped.
  assert.equal(allSrcQ.filter(q => q.src === 'jozve').length, 25, 'lecture-note reference count');
  assert.equal(allSrcQ.length, 38, 'total exercise reference count');
});
