/** Active learning path: scope boundaries, source traceability and the one rule
 *  that matters most — no random-vector material may leak into this path. */
import { suite, test, assert, loadModules, read } from './_harness.mjs';
import { DATA } from '../tools/manifest.mjs';

const g = loadModules(DATA);
const { PATH_SRV, PREREQS, TOPICS, QUIZZES, EXERCISES } = g;
const U = PATH_SRV.units;
const tids = new Set(TOPICS.map(t => t.id));
const pids = new Set(PREREQS.map(p => p.id));
const exIds = new Set(Object.keys(EXERCISES));
const qzIds = new Set(Object.keys(QUIZZES));

/* Verified by reading the scanned pages themselves, not from memory:
   PDF 9 (lower half) opens «۲) متغیر تصادفی / ۲-۱»; PDF 47 (upper part) closes
   §۴-۵ and then opens «۵ ‑ بردار تصادفی», which is out of scope. */
const START = 9, END = 47;

suite('learning path — scope boundaries');

test('the path starts and ends on the verified lecture-note pages', () => {
  assert.equal(PATH_SRV.meta.startPdf, START, 'start page');
  assert.equal(PATH_SRV.meta.endPdf, END, 'end page');
});

test('no unit begins before the start page or ends after the end page', () => {
  assert.empty(U.filter(u => u.from < START).map(u => `${u.id} from ${u.from}`), 'unit before scope');
  assert.empty(U.filter(u => u.to > END).map(u => `${u.id} to ${u.to}`), 'unit past scope');
});

test('units are numbered 1..n, ordered, and non-overlapping in page order', () => {
  assert.deep(U.map(u => u.n), U.map((_, i) => i + 1), 'unit numbering');
  const bad = [];
  for (let i = 1; i < U.length; i++) {
    if (U[i].from < U[i - 1].from) bad.push(`${U[i].id} starts before ${U[i - 1].id}`);
    if (U[i].to < U[i].from) bad.push(`${U[i].id} ends before it starts`);
  }
  assert.empty(bad);
});

test('the units cover the scope with no page gap', () => {
  const gaps = [];
  assert.equal(U[0].from, START, 'first unit must open the scope');
  assert.equal(U[U.length - 1].to, END, 'last unit must close the scope');
  for (let i = 1; i < U.length; i++) {
    if (U[i].from > U[i - 1].to + 1) gaps.push(`gap between ${U[i - 1].id} (…${U[i - 1].to}) and ${U[i].id} (${U[i].from}…)`);
  }
  assert.empty(gaps);
});

test('the lecture-note sections run ۲-۱ through ۴-۵ with nothing missing', () => {
  assert.deep(U.map(u => u.sec),
    ['۲-۱', '۲-۲', '۲-۳', '۲-۴', '۳-۱', '۳-۲', '۳-۳', '۳-۴', '۳-۵', '۴-۱', '۴-۲', '۴-۳', '۴-۴', '۴-۵']);
});

suite('learning path — no random-vector leakage');

test('no unit is tagged with a section from chapter 5 or later', () => {
  assert.empty(U.filter(u => /^[۵۶۷]/.test(u.sec)).map(u => `${u.id}: §${u.sec}`), 'out-of-scope section');
});

test('random-vector vocabulary never appears in unit concepts or titles', () => {
  // Terms that only make sense once X is a vector. Guards against silently
  // pulling §۵ material forward.
  const banned = ['بردار تصادفی', 'ماتریس کوواریانس', 'ماتریس همبستگی', 'سفیدکردن',
                  'Whitening', 'مقدار ویژه', 'بردار ویژه', 'تجزیهٔ طیفی', 'Cholesky'];
  const hits = [];
  for (const u of U) {
    const hay = [u.t, ...u.concepts, ...u.proofs, u.evidence].join(' ');
    for (const b of banned) if (hay.includes(b)) hits.push(`${u.id} (§${u.sec}) mentions «${b}»`);
  }
  assert.empty(hits, 'random-vector material inside the active path');
});

test('chapter-5 problems from the same problem set are explicitly deferred, not included', () => {
  const deferredQ = PATH_SRV.deferred.map(d => d.q).join(' | ');
  for (const n of ['۲۰', '۲۲', '۲۳', '۲۶']) {
    assert.ok(deferredQ.includes(n), `problem ${n} must be listed as deferred`);
  }
  const used = U.flatMap(u => u.srcQ.map(q => `${q.s} ${q.q}`));
  assert.empty(used.filter(s => /سری اول (۲۰|۲۲|۲۳|۲۶|۲۷)/.test(s)), 'deferred problem used in a unit');
});

test('the Stage 0 linear-algebra set stays out of the active path', () => {
  const used = U.flatMap(u => u.srcQ.map(q => q.s)).join(' | ');
  assert.notMatch(used, /سری چهارم/, 'Stage 0 exercises must not be scheduled in this path');
  assert.ok(PATH_SRV.deferred.some(d => /سری چهارم/.test(d.q)), 'Stage 0 set should be recorded as deferred');
});

suite('learning path — sourcing and traceability');

test('every citation carries an approved source label', () => {
  const allowed = new Set(Object.keys(PATH_SRV.labels));
  const bad = U.flatMap(u => u.cites.filter(c => !allowed.has(c.l)).map(c => `${u.id}: ${c.l}`));
  assert.empty(bad, 'unknown source label');
});

test('every unit cites the lecture notes as its primary source', () => {
  assert.empty(U.filter(u => !u.cites.some(c => c.l === 'جزوه')).map(u => u.id), 'unit with no lecture-note citation');
});

test('every unit records a page range and a pass criterion', () => {
  assert.empty(U.filter(u => !u.from || !u.to || !u.evidence || !u.t || !u.sec).map(u => u.id || '(no id)'));
  assert.equal(new Set(U.map(u => u.id)).size, U.length, 'duplicate unit ids');
});

test('every source question keeps its original number and a locatable reference', () => {
  const bad = U.flatMap(u => u.srcQ.filter(q => !q.s || !q.q || !q.at).map(q => `${u.id}: ${JSON.stringify(q)}`));
  assert.empty(bad, 'source question missing provenance');
});

test('Strang citations use the agreed exact-edition format', () => {
  const strang = U.flatMap(u => u.cites.filter(c => c.l === 'Strang').map(c => ({ id: u.id, at: c.at })));
  assert.ok(strang.length > 0, 'expected at least one Strang prerequisite citation');
  assert.empty(strang.filter(c => !/§\d+\.\d+/.test(c.at)).map(c => c.id), 'Strang citation without a section number');
  assert.empty(strang.filter(c => !/ص کتاب \S+ \/ ص PDF \S+/.test(c.at)).map(c => c.id),
    'Strang citation without the book-page / PDF-page pair');
});

test('the supplementary change-of-variable source is labelled, never conflated with the notes', () => {
  const cv = U.flatMap(u => u.cites.filter(c => c.l === 'تغییرمتغیر'));
  assert.ok(cv.length > 0, 'expected the ChangeVariable supplement to be used for the chapter-2 gap');
  assert.match(PATH_SRV.labels['تغییرمتغیر'], /یزد/, 'label must name the different author/course');
});

test('no citation attributes anything to Papoulis the book', () => {
  const bad = [];
  for (const u of U) {
    for (const c of u.cites) {
      if (c.l === 'جزوات-Papoulis' && !/فصل/.test(c.at)) bad.push(`${u.id}: ${c.at}`);
      if (/^Papoulis/.test(c.l)) bad.push(`${u.id}: forbidden label ${c.l}`);
    }
  }
  assert.empty(bad, 'unverifiable Papoulis attribution');
});

suite('learning path — wiring into existing systems');

test('unit topic links point at real topics in the mastery model', () => {
  assert.empty(U.flatMap(u => (u.topics || []).filter(t => !tids.has(t)).map(t => `${u.id} -> ${t}`)), 'unknown topic id');
});

test('unit prerequisite links point at real maths prerequisites', () => {
  assert.empty(U.flatMap(u => (u.pre || []).filter(p => !pids.has(p)).map(p => `${u.id} -> ${p}`)), 'unknown prereq id');
});

test('unit question-bank links point at real quizzes and exercise sets', () => {
  const bad = U.flatMap(u => [
    ...(u.bank.quizzes || []).filter(q => !qzIds.has(q)).map(q => `${u.id} -> quiz ${q}`),
    ...(u.bank.exercises || []).filter(e => !exIds.has(e)).map(e => `${u.id} -> exercises ${e}`),
  ]);
  assert.empty(bad, 'dangling question-bank reference');
});

test('at least one unit is genuinely wired to the existing bank', () => {
  assert.ok(U.some(u => (u.bank.quizzes || []).length || (u.bank.exercises || []).length),
    'the path must connect to the existing question bank somewhere');
});

suite('learning path — build and view');

test('the path view, data and renderer are all in the build manifest', () => {
  const man = read('tools/manifest.mjs');
  for (const f of ['src/views/path.html', 'src/data/path-srv.js', 'src/js/path.js']) {
    assert.ok(man.includes(f), `${f} missing from the manifest`);
  }
});

test('the path is the first navigation entry and the dashboard links to it', () => {
  assert.match(read('src/js/nav.js'), /v-path/, 'nav entry');
  assert.match(read('src/views/dashboard.html'), /href="#v-path"/, 'dashboard entry point');
});

test('units with no assessment are reported as unassessed rather than silently mastered', () => {
  assert.match(read('src/js/path.js'), /nobank/, 'unassessed status must exist');
  assert.match(read('src/views/path.html'), /بدون سنجش/, 'the view must surface it');
});

suite('learning path — bidirectional text safety');

test('mixed-direction numbers are isolated so Persian and Latin runs cannot merge', () => {
  // «سری اول · ۲» immediately followed by «PDF ۲۰۱» reads as «۲۰» without isolation.
  const js = read('src/js/path.js');
  assert.match(js, /<bdi>/, 'no bidi isolation in the path renderer');
  const opens = (js.match(/<bdi>/g) || []).length;
  const closes = (js.match(/<\/bdi>/g) || []).length;
  assert.equal(opens, closes, 'unbalanced <bdi> tags');
});
