"use strict";
/* ---------- attempt-time capture ---------- */
/* سطح ثبت، پیش از تلاش تعیین می‌شود — نه بر اساس اینکه یادگیرنده چقدر نوشته باشد. */

/* IMPLEMENTATION ASSUMPTION, not a product decision: how diagnostic each kind of
   item is for the topic it targets. A multiple-choice recall item genuinely
   tests less than a worked exercise, and treating them alike would let a run of
   quiz answers look like demonstrated skill. */
var DIAGNOSTICITY = { exercise: 1, quizItem: 0.5, assignment: 1 };

/* Capture level is a property of the item, decided before the attempt opens.
   The professor's own key exercises earn diagnostic capture. */
function captureLevelFor(ex){
  if(!ex) return CAPTURE.BASELINE;
  if(/کلیدی/.test(ex.lvl || "")) return CAPTURE.DIAGNOSTIC;
  if(/متوسط/.test(ex.lvl || "")) return CAPTURE.DIAGNOSTIC;
  return CAPTURE.BASELINE;
}

function findExercise(exId){
  var found = null;
  Object.keys(typeof EXERCISES === "undefined" ? {} : EXERCISES).forEach(function(k){
    EXERCISES[k].forEach(function(e){ if(e.id === exId) found = e; });
  });
  return found;
}

/* How many hints the learner opened before submitting. Assisted success is not
   the same datum as unaided success, so this has to be recorded, not inferred. */
function hintsUsed(exId){
  var r = ST.ex[exId] || {};
  return +(r.hintsOpened || 0);
}

/* ---------- exercises ---------- */

/* Called on the transition into "solved" or "stuck" — never on toggling off,
   because evidence is never erased by changing your mind about a label. */
function captureExerciseAttempt(exId, verdict){
  var ex = findExercise(exId);
  if(!ex) return null;
  var r = ST.ex[exId] || {};
  var intent = captureLevelFor(ex);
  var at = recordAttempt({
    itemId: "ex:" + exId,
    captureIntent: intent,
    /* diagnostic capture was intended; whether it was obtainable depends on
       whether the learner wrote anything to tag */
    captureAchieved: (intent === CAPTURE.DIAGNOSTIC && !(r.a || "").trim())
      ? CAPTURE.BASELINE : intent,
    hints: hintsUsed(exId),
    work: r.a || "",
    outcome: verdict ? "solved" : "stuck"
  });
  recordObservation(at.id, {
    decisionPoint: "exercise " + exId,
    dimension: "independent problem solving",
    verdict: verdict,
    provenance: PROV.OBSERVED,     /* solved-or-stuck is reported, not interpreted */
    targets: [{ id: ex.topic, kind: "topic", diagnosticity: DIAGNOSTICITY.exercise }]
  });
  return at;
}

/* ---------- quiz items ---------- */

function captureQuizAttempt(qid, itemIndex, correct){
  var Q = (typeof QUIZZES === "undefined" ? null : QUIZZES[qid]);
  if(!Q) return null;
  var at = recordAttempt({
    itemId: "quiz:" + qid + ":" + itemIndex,
    captureIntent: CAPTURE.BASELINE,
    outcome: correct ? "correct" : "incorrect"
  });
  recordObservation(at.id, {
    decisionPoint: "recall item " + (itemIndex + 1),
    dimension: "method selection",
    verdict: !!correct,
    provenance: PROV.OBSERVED,
    targets: (Q.topics || []).map(function(t){
      return { id: t, kind: "topic", diagnosticity: DIAGNOSTICITY.quizItem };
    })
  });
  return at;
}

/* ---------- assignment problems ---------- */

/* Revealing the worked solution burns the item for independent evidence, so it
   is recorded as an attempt in its own right rather than silently. */
/* Takes a fully qualified item id ("a1:p5", "ex:1-1") so that exercises and
   assignment problems cannot be conflated into one namespace. */
function captureSolutionReveal(itemId){
  return recordAttempt({
    itemId: itemId,
    captureIntent: CAPTURE.BASELINE,
    solutionSeen: true,
    outcome: "solution-revealed"
  });
}

/* Practice exam answers are the only exam-like evidence the product can produce:
   unaided, timed, closed-book. The item key is normalised onto the same
   namespace the rest of the platform uses, so a question whose solution was
   already revealed cannot launder itself into clean evidence by reappearing on
   a practice paper — the ledger sees the earlier exposure. */
function captureExamAttempt(poolKey, correct, topics){
  var itemId = String(poolKey || "").replace(/^q:/, "quiz:");
  var at = recordAttempt({
    itemId: itemId,
    captureIntent: CAPTURE.BASELINE,
    timed: true,
    materialsOpen: false,
    outcome: correct ? "correct" : "incorrect"
  });
  recordObservation(at.id, {
    decisionPoint: "exam item",
    dimension: "independent problem solving",
    verdict: !!correct,
    provenance: PROV.OBSERVED,
    targets: (topics || []).map(function(t){
      return { id: t, kind: "topic", diagnosticity: DIAGNOSTICITY.assignment };
    })
  });
  return at;
}

/* Which topics an assignment problem actually exercises, read from the coverage
   map so the mapping has a single source rather than being restated here. */
function topicsForProblem(problemId){
  if(typeof COVERAGE === "undefined" || !COVERAGE.direct) return [];
  return Object.keys(COVERAGE.direct).filter(function(topic){
    return COVERAGE.direct[topic].indexOf(problemId) >= 0;
  });
}

/* Hints opened on a problem's variants, so an assisted solve is not mistaken
   for an unaided one. */
function assignmentHints(problemId){
  var s = (ST.a1 && ST.a1[problemId]) || {};
  var h = s.hint || {};
  return Object.keys(h).reduce(function(n,k){ return n + (+h[k]||0); }, 0);
}

function captureAssignmentAttempt(problemId, verdict, topics, work){
  var at = recordAttempt({
    itemId: "a1:" + problemId,
    captureIntent: CAPTURE.DIAGNOSTIC,
    captureAchieved: (work || "").trim() ? CAPTURE.DIAGNOSTIC : CAPTURE.BASELINE,
    hints: assignmentHints(problemId),
    work: work || "",
    outcome: verdict ? "solved" : "stuck"
  });
  recordObservation(at.id, {
    decisionPoint: "assignment problem " + problemId,
    dimension: "independent problem solving",
    verdict: verdict,
    provenance: PROV.OBSERVED,
    targets: (topics || []).map(function(t){
      return { id: t, kind: "topic", diagnosticity: DIAGNOSTICITY.assignment };
    })
  });
  return at;
}
