/** Exercise provenance. The learner must always be able to tell a problem printed
 *  in the lecture notes from a class activity, a quiz, an AI-authored exercise,
 *  and the instructor's official homework — which has not been supplied at all. */
import { suite, test, assert, loadModules, read } from './_harness.mjs';
import { DATA } from '../tools/manifest.mjs';

const g = loadModules(DATA);
const { PATH_SRV, EX_SOURCES, BANK_SRC, EXERCISES, QUIZZES, EXTRA_Q, SLIDES } = g;
const U = PATH_SRV.units;
/* mirrors unitQuestions() in src/js/provenance.js — the one accessor the UI uses */
const questionsOf = u => [...(u.srcQ || []), ...((EXTRA_Q && EXTRA_Q[u.id]) || [])];
const allSrcQ = U.flatMap(u => questionsOf(u).map(q => ({ unit: u.id, ...q })));

suite('provenance — source model');

test('the model defines the three required sources plus the ones the data needs', () => {
  for (const id of ['jozve', 'official', 'ai']) assert.ok(EX_SOURCES[id], `missing source ${id}`);
  // The audit found class activities and quizzes are NOT lecture-note problems,
  // so they carry their own types rather than being folded into "jozve".
  for (const id of ['classwork', 'quiz', 'papoulis']) assert.ok(EX_SOURCES[id], `missing source ${id}`);
});

test('every source carries a label, a description and the basis for the classification', () => {
  const bad = Object.values(EX_SOURCES).filter(m => !m.label || !m.desc || !m.basis || !m.id || !m.order);
  assert.empty(bad.map(m => m.id || '(no id)'), 'incomplete source record');
});

test('exactly one source is the official instructor homework, and it names its document', () => {
  const off = Object.values(EX_SOURCES).filter(m => m.isOfficialHomework);
  assert.equal(off.length, 1, 'official homework source count');
  assert.equal(off[0].id, 'official');
  // The assignment PDF was supplied and its 11 problems are transcribed in
  // src/data/assignment-*.js, so this source is available and must say so.
  assert.equal(off[0].available, true, 'official homework is provided');
  assert.ok(off[0].doc, 'official homework must name the document it came from');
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
  // Completion comes only from the assignment's own state machine.
  assert.match(js, /a1Status/, 'official completion must come from the assignment itself');
});

test('official homework reports its real size and never claims to cover the path', () => {
  const js = read('src/js/provenance.js');
  assert.match(js, /ASSIGNMENT\.problems/, 'status must read the real assignment');
  assert.match(js, /coverageKnown:\s*false/, 'coverage over the active scope stays unknown');
  assert.match(js, /function officialGaps\(/, 'the uncovered topics must be surfaced');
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

test('path unit cards label every question group and the linked bank', () => {
  const js = read('src/js/path.js');
  // Questions are grouped by source, so the chip sits on the group header and
  // every question inherits it through data-src on the enclosing group.
  assert.match(js, /srcChip\(g\.src,\s*\{full:true\}\)/, 'group source chip missing');
  assert.match(js, /data-src="'\+g\.src\+'"/, 'group must expose its source for verification');
  assert.match(js, /<li class="srcq">/, 'question rows need a distinct class');
  assert.match(js, /class="qtext"/, 'authored question text needs a stable hook');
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

test('the official-homework panel states plainly that it does not cover this scope', () => {
  const js = read('src/js/provenance.js');
  assert.match(js, /به‌معنای پوشش دامنهٔ فعال نیست/, 'must deny scope coverage');
  assert.match(js, /officialGaps\(\)/, 'must list what the assignment misses');
});

test('the path connects to the real evidence ledger', () => {
  const js = read('src/js/provenance.js');
  assert.match(js, /function unitEvidence\(/, 'unit evidence accessor missing');
  assert.match(js, /evidenceSummary\(/, 'must read the existing ledger, not a private store');
  assert.match(read('src/js/path.js'), /unitEvidence\(u\)/, 'units must surface their evidence');
});

suite('provenance — the learning path is untouched');

test('the 14 units, their sections and their page boundaries are unchanged', () => {
  assert.equal(U.length, 14, 'unit count');
  assert.deep(U.map(u => u.sec),
    ['۲-۱', '۲-۲', '۲-۳', '۲-۴', '۳-۱', '۳-۲', '۳-۳', '۳-۴', '۳-۵', '۴-۱', '۴-۲', '۴-۳', '۴-۴', '۴-۵']);
  assert.equal(PATH_SRV.meta.startPdf, 9);
  assert.equal(PATH_SRV.meta.endPdf, 47);
});

test('no lecture-note exercise was removed while adding other sources', () => {
  // The 25 problem-set references and the original 38 path references must survive.
  assert.equal(allSrcQ.filter(q => q.src === 'jozve').length, 25, 'lecture-note reference count');
  assert.equal(U.flatMap(u => u.srcQ).length, 38, 'original path reference count');
  assert.ok(allSrcQ.length > 38, 'new sources should have been added on top');
});

suite('questions — the three requested categories');

test('every unit has questions grouped into named sources', () => {
  assert.empty(U.filter(u => questionsOf(u).length === 0).map(u => u.id), 'unit with no questions at all');
});

test('the lecture-note, Papoulis and authored categories all exist in the path', () => {
  const used = new Set(allSrcQ.map(q => q.src));
  for (const id of ['jozve', 'papoulis', 'ai']) assert.ok(used.has(id), `category ${id} is empty`);
});

test('Papoulis references cite the Persian notes, never the book itself', () => {
  const pp = allSrcQ.filter(q => q.src === 'papoulis');
  assert.ok(pp.length > 0, 'expected Papoulis-sourced problems');
  assert.empty(pp.filter(q => !/جزوات پاپولیس‌محور/.test(q.s)).map(q => `${q.unit}: ${q.s}`),
    'must name the Persian notes, not the book');
  assert.empty(pp.filter(q => !/ص PDF/.test(q.at)).map(q => `${q.unit}: ${q.q}`), 'needs a PDF page locator');
  assert.empty(pp.filter(q => !/^[۰-۹]+-[۰-۹]+$/.test(q.q)).map(q => `${q.unit}: ${q.q}`),
    'Papoulis problems keep their original chapter-problem numbering');
});

test('authored questions carry their full text, since they have no document', () => {
  const ai = allSrcQ.filter(q => q.src === 'ai');
  assert.ok(ai.length > 0, 'expected authored questions');
  assert.empty(ai.filter(q => !q.text || q.text.length < 40).map(q => `${q.unit}: ${q.q}`),
    'authored question without usable text');
  assert.empty(ai.filter(q => /ص PDF|جزوه|سری اول/.test(q.at)).map(q => `${q.unit}: ${q.q}`),
    'authored question must not cite a source document');
});

test('no authored question is presented as coming from a document', () => {
  const ai = allSrcQ.filter(q => q.src === 'ai');
  assert.empty(ai.filter(q => q.s !== 'تألیفی').map(q => `${q.unit}: ${q.s}`), 'wrong label on authored question');
});

test('question ids are unique inside every unit', () => {
  const dupes = [];
  for (const u of U) {
    const seen = new Set();
    for (const q of questionsOf(u)) {
      const k = `${q.src}|${q.s}|${q.q}`;
      if (seen.has(k)) dupes.push(`${u.id}: ${k}`);
      seen.add(k);
    }
  }
  assert.empty(dupes, 'duplicate question reference');
});

test('no chapter-5 Papoulis problem leaked in (3-24 needs a covariance matrix)', () => {
  const banned = allSrcQ.filter(q => q.src === 'papoulis' && q.q === '۳-۲۴');
  assert.empty(banned.map(q => q.unit), 'problem 3-24 uses a covariance matrix — out of scope');
});

suite('slides — one visual per unit');

test('every unit has exactly one slide', () => {
  assert.equal(SLIDES.length, U.length, 'slide count');
  const ids = SLIDES.map(s => s.u);
  assert.deep(ids, U.map(u => u.id), 'slide order must follow the units');
  assert.equal(new Set(ids).size, ids.length, 'duplicate slide');
});

test('every slide carries a figure, a headline, a reading guide and a trap', () => {
  assert.empty(SLIDES.filter(s => !s.t || !s.big || !s.svg || !s.read || !s.trap).map(s => s.u));
});

test('every slide figure is an accessible, theme-aware SVG', () => {
  assert.empty(SLIDES.filter(s => !/^<svg /.test(s.svg)).map(s => s.u), 'not an inline SVG');
  assert.empty(SLIDES.filter(s => !/aria-label='[^']{8,}'/.test(s.svg)).map(s => s.u), 'missing text alternative');
  assert.empty(SLIDES.filter(s => !/role='img'/.test(s.svg)).map(s => s.u), 'missing role=img');
  // Hardcoded hex colours would break the dark theme. Match only colour
  // attributes — numeric HTML entities like &#937; are not colours.
  assert.empty(SLIDES.filter(s => /(fill|stroke)\s*=\s*'#/.test(s.svg)).map(s => s.u), 'hardcoded colour in slide');
  assert.empty(SLIDES.filter(s => !/var\(--/.test(s.svg)).map(s => s.u), 'slide uses no theme tokens');
});

test('slides introduce no random-vector material', () => {
  const banned = ['بردار تصادفی', 'ماتریس کوواریانس', 'سفیدکردن', 'مقدار ویژه', 'تجزیهٔ طیفی'];
  const hits = [];
  for (const s of SLIDES) {
    const hay = [s.t, s.big, s.read, s.trap].join(' ');
    for (const b of banned) if (hay.includes(b)) hits.push(`${s.u} mentions «${b}»`);
  }
  assert.empty(hits, 'random-vector material in a slide');
});

test('the renderer draws the slide and groups questions by source', () => {
  const js = read('src/js/path.js');
  assert.match(js, /slideFor\(u\.id\)/, 'slide not rendered inside the unit card');
  assert.match(js, /groupedQuestions\(u\)/, 'questions not grouped by source');
  assert.match(read('src/js/provenance.js'), /function unitQuestions\(/, 'single accessor missing');
  assert.match(read('tools/manifest.mjs'), /src\/data\/slides\.js/, 'slides not built');
  assert.match(read('tools/manifest.mjs'), /src\/data\/questions-extra\.js/, 'extra questions not built');
});
