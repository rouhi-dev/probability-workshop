"use strict";
/* ---------- evidence ledger ---------- */
/* شواهد به «تلاش» گره می‌خورد، نه به مبحث. یک تلاش هرگز چند شاهد مستقل نیست. */

/* Provenance of a judgement (decision record, Part 6). "disputed" never decays
   into "confirmed" — only an independent probe can settle it. */
var PROV = { OBSERVED: "observed", INFERRED: "inferred", CONFIRMED: "confirmed", DISPUTED: "disputed" };

/* Capture level is decided BEFORE the attempt (decision record 3.8 supersession),
   so a terse response records an unobtainable intent rather than silently thinning. */
var CAPTURE = { BASELINE: "baseline", DIAGNOSTIC: "diagnostic", DETAILED: "detailed" };

var ERRKIND = { SLIP: "slip", CONCEPTUAL: "conceptual" };

function evInit(){
  ST.ev = ST.ev || {};
  ST.ev.attempts = ST.ev.attempts || {};
  ST.ev.obs = ST.ev.obs || {};
  return ST.ev;
}

function evId(prefix){
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

/* ---------- attempts ---------- */

/* One bounded episode on one item. Carries its own independence token: every
   observation drawn from it shares that token, so relevance fans out but
   independence never does. */
function recordAttempt(spec){
  evInit();
  var s = spec || {};
  var id = s.id || evId("at");
  var prior = attemptsOnItem(s.itemId);
  var at = {
    id: id,
    token: id,                                   /* one attempt, one token */
    itemId: s.itemId || null,
    itemVersion: s.itemVersion || 1,
    groupId: s.groupId || null,                  /* set when the item cannot isolate its targets */
    at: s.at || new Date().toISOString(),
    captureIntent: s.captureIntent || CAPTURE.BASELINE,
    captureAchieved: s.captureAchieved || s.captureIntent || CAPTURE.BASELINE,
    conditions: {
      hints: +(s.hints || 0),
      solutionSeen: !!s.solutionSeen,
      timed: !!s.timed,
      materialsOpen: !!s.materialsOpen
    },
    /* what the learner had already met, so independence is computed rather than assumed */
    priorAttempts: prior.length,
    sawSolutionBefore: prior.some(function(p){ return p.conditions.solutionSeen; }),
    work: typeof s.work === "string" ? s.work : "",   /* verbatim; tags are interpretations, this is not */
    outcome: s.outcome || null
  };
  ST.ev.attempts[id] = at;
  return at;
}

function attemptsOnItem(itemId){
  evInit();
  if(!itemId) return [];
  return Object.keys(ST.ev.attempts)
    .map(function(k){ return ST.ev.attempts[k]; })
    .filter(function(a){ return a.itemId === itemId; })
    .sort(function(a,b){ return a.at < b.at ? -1 : 1; });
}

/* Once the full solution has been seen, the item can never again yield
   independent evidence about the skills it tests, for this learner. */
function isBurned(itemId){
  return attemptsOnItem(itemId).some(function(a){ return a.conditions.solutionSeen; });
}

function unaided(at){
  return at.conditions.hints === 0 && !at.conditions.solutionSeen && !at.sawSolutionBefore;
}

/* Exam-like means unaided AND under the constraints the exam imposes. */
function examLike(at){
  return unaided(at) && at.conditions.timed && !at.conditions.materialsOpen;
}

/* ---------- observations ---------- */

/* A judgement about one decision point within an attempt, along one dimension.
   Several per attempt; each may be relevant to several targets. */
function recordObservation(attemptId, spec){
  evInit();
  var at = ST.ev.attempts[attemptId];
  if(!at) return null;
  var s = spec || {};
  var id = s.id || evId("ob");
  var ob = {
    id: id,
    attemptId: attemptId,
    token: at.token,
    decisionPoint: s.decisionPoint || "",
    dimension: s.dimension || "",
    verdict: s.verdict === undefined ? null : s.verdict,   /* true | false | null (not observed) */
    provenance: s.provenance || PROV.OBSERVED,
    errorKind: s.errorKind || null,
    /* targets carry their own diagnosticity: a skill the item merely brushed is
       weak evidence even on a flawless performance */
    targets: (s.targets || []).map(function(t){
      return { id: t.id, kind: t.kind || "skill", diagnosticity: t.diagnosticity == null ? 1 : t.diagnosticity };
    })
  };
  ST.ev.obs[id] = ob;
  return ob;
}

/* A learner challenge marks the judgement disputed. It stays disputed until an
   independent probe settles it; agreement by silence is not agreement. */
function disputeObservation(obsId){
  evInit();
  var ob = ST.ev.obs[obsId];
  if(!ob) return null;
  if(ob.provenance === PROV.OBSERVED) return ob;   /* you cannot dispute what was directly seen */
  ob.provenance = PROV.DISPUTED;
  return ob;
}

function confirmObservation(obsId){
  evInit();
  var ob = ST.ev.obs[obsId];
  if(!ob || ob.provenance === PROV.DISPUTED) return ob || null;
  ob.provenance = PROV.CONFIRMED;
  return ob;
}

function observationsFor(targetId){
  evInit();
  return Object.keys(ST.ev.obs)
    .map(function(k){ return ST.ev.obs[k]; })
    .filter(function(o){
      return o.targets.some(function(t){ return t.id === targetId; });
    });
}

/* ---------- evidence views ---------- */

/* Distinct independence tokens, never record counts. This is the whole defence
   against one attempt reading as several performances. */
function tokenCount(targetId){
  var seen = {};
  observationsFor(targetId).forEach(function(o){ seen[o.token] = 1; });
  return Object.keys(seen).length;
}

function targetDiagnosticity(ob, targetId){
  var t = ob.targets.filter(function(x){ return x.id === targetId; })[0];
  return t ? t.diagnosticity : 0;
}

/* Slips never lower conceptual evidence; they accumulate on their own axis. */
function isSlip(ob){ return ob.errorKind === ERRKIND.SLIP; }

function evidenceSummary(targetId){
  evInit();
  var obs = observationsFor(targetId);
  var tokens = {}, unaidedTokens = {}, examTokens = {}, shared = false;
  var right = 0, wrong = 0, slips = 0, disputed = 0, inferredOnly = 0, strength = 0;

  obs.forEach(function(o){
    var at = ST.ev.attempts[o.attemptId];
    if(!at) return;
    tokens[o.token] = 1;
    if(at.groupId) shared = true;
    if(unaided(at)) unaidedTokens[o.token] = 1;
    if(examLike(at)) examTokens[o.token] = 1;
    if(o.provenance === PROV.DISPUTED){ disputed++; return; }   /* disputed judgements do not score */
    if(o.provenance === PROV.INFERRED) inferredOnly++;
    if(isSlip(o)){ slips++; return; }                           /* non-diagnostic for the concept */
    if(o.verdict === true){ right++; strength += targetDiagnosticity(o, targetId); }
    else if(o.verdict === false){ wrong++; }
  });

  return {
    target: targetId,
    tokens: Object.keys(tokens).length,
    unaidedTokens: Object.keys(unaidedTokens).length,
    examLikeTokens: Object.keys(examTokens).length,
    right: right, wrong: wrong, slips: slips, disputed: disputed,
    inferredOnly: inferredOnly,
    strength: strength,
    attribution: shared ? "shared" : "isolated"
  };
}

/* Repeated slips across unrelated targets are evidence of an execution problem —
   a real, separately remediable weakness that costs real marks. */
function executionReliability(){
  evInit();
  var slipTargets = {}, slipTokens = {}, totalTokens = {};
  Object.keys(ST.ev.obs).forEach(function(k){
    var o = ST.ev.obs[k];
    totalTokens[o.token] = 1;
    if(!isSlip(o)) return;
    slipTokens[o.token] = 1;
    o.targets.forEach(function(t){ slipTargets[t.id] = 1; });
  });
  var spread = Object.keys(slipTargets).length;
  return {
    slipTokens: Object.keys(slipTokens).length,
    spread: spread,
    totalTokens: Object.keys(totalTokens).length,
    /* one slip is noise; slips spread across unrelated targets are a finding */
    finding: spread >= 3 && Object.keys(slipTokens).length >= 3
  };
}
