"use strict";
/* ---------- evidence-based mastery profile ---------- */
/* تسلط از شواهد استخراج می‌شود، نه ذخیره. هیچ نمرهٔ تجمیعی ساخته نمی‌شود. */

/* Five states, three levels (skill / question-type / topic). State is a derived
   view over the ledger, so changing the rubric never corrupts history. */
var MSTATE = {
  NOT_ASSESSED: "notAssessed",
  EMERGING: "emerging",
  DEVELOPING: "developing",
  PROFICIENT: "proficient",
  DURABLE: "durable"
};
var MSTATE_ORDER = [MSTATE.NOT_ASSESSED, MSTATE.EMERGING, MSTATE.DEVELOPING, MSTATE.PROFICIENT, MSTATE.DURABLE];
var MSTATE_FA = {
  notAssessed: "ارزیابی‌نشده", emerging: "در حال شکل‌گیری", developing: "در حال رشد",
  proficient: "مسلط", durable: "تثبیت‌شده"
};

/* IMPLEMENTATION ASSUMPTIONS, not product-owner decisions.
   O-2 ("what mastery state counts as exam-ready, per weight class") is open, so
   these are deliberately conservative and collected in one place to stay
   reversible. Nothing downstream may hard-code them. */
var MASTERY_ASSUMPTIONS = {
  proficientTokens: 2,     /* distinct unaided successes before claiming proficiency */
  durableTokens: 3,        /* ... plus retention across a gap before claiming durability */
  retentionDays: 10,       /* gap that makes repeat success evidence of retention */
  agingDays: 21,           /* evidence older than this is no longer fresh */
  staleDays: 45            /* ... and beyond this it no longer supports the top states */
};

function msIndex(s){ return MSTATE_ORDER.indexOf(s); }

function daysBetween(aIso, bIso){
  var a = Date.parse(aIso), b = Date.parse(bIso);
  if(!isFinite(a) || !isFinite(b)) return 0;
  return Math.abs(b - a) / 86400000;
}

/* Confidence is reported as a band, not a number: with few attempts any figure
   would be false precision, and would be believed anyway. */
function confidenceBand(sum){
  if(sum.tokens === 0) return "none";
  if(sum.tokens === 1 || sum.strength < 1) return "low";
  if(sum.tokens >= MASTERY_ASSUMPTIONS.durableTokens && sum.strength >= 2) return "high";
  return "moderate";
}

function recencyBand(lastIso, nowIso){
  if(!lastIso) return "none";
  var d = daysBetween(lastIso, nowIso || new Date().toISOString());
  if(d <= MASTERY_ASSUMPTIONS.agingDays) return "fresh";
  if(d <= MASTERY_ASSUMPTIONS.staleDays) return "aging";
  return "stale";
}

/* The attempts behind a target, newest last. */
function targetAttempts(targetId){
  evInit();
  var seen = {}, out = [];
  observationsFor(targetId).forEach(function(o){
    if(seen[o.attemptId]) return;
    seen[o.attemptId] = 1;
    var at = ST.ev.attempts[o.attemptId];
    if(at) out.push(at);
  });
  return out.sort(function(a,b){ return a.at < b.at ? -1 : 1; });
}

function masteryOf(targetId, opts){
  var o = opts || {};
  var now = o.now || new Date().toISOString();
  var sum = evidenceSummary(targetId);
  var attempts = targetAttempts(targetId);
  var last = attempts.length ? attempts[attempts.length - 1].at : null;
  var recency = recencyBand(last, now);

  var state = MSTATE.NOT_ASSESSED;
  if(sum.tokens > 0){
    if(sum.unaidedTokens === 0) state = MSTATE.EMERGING;
    else if(sum.wrong > 0 || sum.unaidedTokens < MASTERY_ASSUMPTIONS.proficientTokens) state = MSTATE.DEVELOPING;
    else state = MSTATE.PROFICIENT;
  }

  /* Durability is retention, not volume: repeat success separated by a real gap. */
  if(state === MSTATE.PROFICIENT){
    var span = attempts.length >= 2 ? daysBetween(attempts[0].at, last) : 0;
    if(sum.unaidedTokens >= MASTERY_ASSUMPTIONS.durableTokens &&
       span >= MASTERY_ASSUMPTIONS.retentionDays &&
       sum.examLikeTokens > 0 &&
       recency !== "stale"){
      state = MSTATE.DURABLE;
    }
  }

  /* R-G: evidence that cannot be attributed to this cell alone can never
     establish the strongest state for it. The group may; the member may not. */
  var ceiling = null;
  if(sum.attribution === "shared" && msIndex(state) > msIndex(MSTATE.DEVELOPING)){
    state = MSTATE.DEVELOPING;
    ceiling = "group";
  }

  return {
    target: targetId,
    state: state,
    label: MSTATE_FA[state],
    confidence: confidenceBand(sum),
    recency: recency,
    lastSeen: last,
    ceiling: ceiling,
    attribution: sum.attribution,
    evidence: sum
  };
}

/* ---------- revocation ---------- */

/* Reconciles two approved rules: evidence is never erased, and a single poor
   performance never demotes. A *deliberate probe* is different in kind — a
   planned test of a standing claim on an unseen variant — but even it needs
   corroboration, or a claim whose support has gone stale. */
function demotionCheck(targetId, probe, opts){
  var o = opts || {};
  var now = o.now || new Date().toISOString();
  var current = masteryOf(targetId, { now: now });

  if(!probe || !probe.isProbe || probe.passed !== false){
    return { demote: false, reason: "no failed probe", state: current.state };
  }
  if(probe.errorKind === ERRKIND.SLIP){
    return { demote: false, reason: "slip is not conceptual evidence", state: current.state };
  }
  if(msIndex(current.state) <= msIndex(MSTATE.DEVELOPING)){
    return { demote: false, reason: "nothing to revoke", state: current.state };
  }

  var corroborated = current.evidence.wrong > 0;
  var stale = current.recency === "aging" || current.recency === "stale";
  if(!corroborated && !stale){
    return { demote: false, reason: "single probe failure against fresh evidence", state: current.state };
  }
  return {
    demote: true,
    reason: corroborated ? "probe failure corroborated by prior failure" : "probe failure against stale evidence",
    from: current.state,
    state: MSTATE_ORDER[Math.max(0, msIndex(current.state) - 1)]
  };
}

/* ---------- levels ---------- */

/* Skill, question-type and topic are reported separately and never averaged
   into one another. A roll-up reports the weakest member, not the mean. */
function profileAcross(targetIds, opts){
  var rows = (targetIds || []).map(function(id){ return masteryOf(id, opts); });
  var weakest = null;
  rows.forEach(function(r){
    if(!weakest || msIndex(r.state) < msIndex(weakest.state)) weakest = r;
  });
  var counts = {};
  MSTATE_ORDER.forEach(function(s){ counts[s] = 0; });
  rows.forEach(function(r){ counts[r.state]++; });
  return {
    rows: rows,
    counts: counts,
    floor: weakest,                       /* a pointer, never a score */
    assessed: rows.filter(function(r){ return r.state !== MSTATE.NOT_ASSESSED; }).length,
    total: rows.length
  };
}
