"use strict";
/* ---------- revision ---------- */
/* بازبینی = فاصله‌های پایه، تعدیل‌شده با شواهد. صفِ پیشنهاد است، نه برنامهٔ تحمیلی. */

/* The record (3.3) confirms hybrid revision — baseline spaced intervals adjusted
   by learning evidence — but never enumerates the revision types. These four are
   an IMPLEMENTATION ASSUMPTION, each traceable to a clause that is confirmed:

     retention   — recency and decay (3.2), deliberate probes (4.2)
     transfer    — unseen variant after a gap (4.1)
     remediation — demonstrated weakness (3.5)
     coverage    — cells with no evidence at all (4.3)

   They are collected here so they stay reversible if the real four differ. */
var REVISION = {
  RETENTION: "retention", TRANSFER: "transfer",
  REMEDIATION: "remediation", COVERAGE: "coverage"
};
var REVISION_FA = {
  retention: "تثبیت", transfer: "انتقال",
  remediation: "رفع ضعف", coverage: "پوشش"
};

/* Baseline intervals in days, before any evidence adjustment. Also assumptions. */
var REVISION_BASELINE = {
  retention: 14,     /* long enough that recall is retrieval, not echo */
  transfer: 10,      /* a gap, then a different surface */
  remediation: 2,    /* a diagnosed weakness is worked soon, not filed away */
  coverage: 0        /* never probed: nothing to wait for */
};

/* Evidence adjusts the baseline. Confidence stretches it, weakness and staleness
   compress it. Nothing here reorders the learner's day — that is the planner,
   and the planner's policy is still open (O-1). */
function revisionInterval(type, m){
  var base = REVISION_BASELINE[type];
  if(base === 0) return 0;
  var f = 1;
  if(m.confidence === "high") f *= 1.6;
  else if(m.confidence === "low") f *= 0.6;
  if(m.state === "developing" || m.state === "emerging") f *= 0.6;
  if(m.recency === "stale") f *= 0.4;
  if(m.ceiling === "group") f *= 0.8;     /* shared attribution is weaker ground */
  return Math.max(1, Math.round(base * f));
}

function daysSince(iso, now){
  if(!iso) return Infinity;
  var a = Date.parse(iso), b = Date.parse(now);
  if(!isFinite(a) || !isFinite(b)) return Infinity;
  return (b - a) / 86400000;
}

/* An item can only carry a transfer probe if an unseen variant still exists —
   a burned family cannot test transfer, it can only test recall (4.1). */
function hasUnburnedVariant(targetId){
  evInit();
  var any = false;
  observationsFor(targetId).forEach(function(o){
    var at = ST.ev.attempts[o.attemptId];
    if(at && !isBurned(at.itemId)) any = true;
  });
  /* with no evidence at all there is nothing burned either */
  return any || tokenCount(targetId) === 0;
}

/* What this target is owed, if anything. One suggestion per target, highest
   need first — never a stack of competing cards for the same thing. */
function revisionFor(targetId, opts){
  var o = opts || {};
  var now = o.now || new Date().toISOString();
  var m = masteryOf(targetId, { now: now });
  var age = daysSince(m.lastSeen, now);

  if(m.state === "notAssessed"){
    return { target: targetId, type: REVISION.COVERAGE, dueIn: 0,
             reason: "هیچ شاهدی ثبت نشده است", state: m.state };
  }
  if(m.evidence.wrong > 0 && (m.state === "developing" || m.state === "emerging")){
    var remed = revisionInterval(REVISION.REMEDIATION, m);
    return { target: targetId, type: REVISION.REMEDIATION,
             dueIn: Math.max(0, remed - age), interval: remed,
             reason: "خطای مفهومی ثبت‌شده و هنوز جبران نشده", state: m.state };
  }
  if(m.state === "proficient" || m.state === "durable"){
    /* a standing claim earns a transfer probe before a retention probe, because
       transfer is the weaker-supported of the two */
    if(m.evidence.examLikeTokens === 0 && hasUnburnedVariant(targetId)){
      var tr = revisionInterval(REVISION.TRANSFER, m);
      return { target: targetId, type: REVISION.TRANSFER,
               dueIn: Math.max(0, tr - age), interval: tr,
               reason: "ادعای تسلط هنوز روی نسخهٔ ندیده آزموده نشده", state: m.state };
    }
    var ret = revisionInterval(REVISION.RETENTION, m);
    return { target: targetId, type: REVISION.RETENTION,
             dueIn: Math.max(0, ret - age), interval: ret,
             reason: "سنجش ماندگاری پس از فاصله", state: m.state };
  }
  var fallback = revisionInterval(REVISION.REMEDIATION, m);
  return { target: targetId, type: REVISION.REMEDIATION,
           dueIn: Math.max(0, fallback - age), interval: fallback,
           reason: "شواهد هنوز برای ادعای تسلط کافی نیست", state: m.state };
}

/* The queue is ordered by what is most overdue, then by exam risk. It is a
   suggestion list the learner reads, not a schedule imposed on them. */
function revisionQueue(targetIds, opts){
  demandInit();
  var ids = targetIds || Object.keys(ST.demand.cells);
  var rows = ids.map(function(id){
    var r = revisionFor(id, opts);
    var cell = ST.demand.cells[id];
    r.title = cell ? cell.title : id;
    r.weight = cell ? cell.weight : WEIGHT.UNWEIGHTED;
    r.risk = cell ? riskOf(cell) : 0;
    return r;
  });
  rows.sort(function(a,b){
    if(a.dueIn !== b.dueIn) return a.dueIn - b.dueIn;
    return b.risk - a.risk;
  });
  return rows;
}

function dueNow(targetIds, opts){
  return revisionQueue(targetIds, opts).filter(function(r){ return r.dueIn <= 0; });
}

/* Counts by type, for a summary that does not collapse into one number. */
function revisionSummary(targetIds, opts){
  var q = revisionQueue(targetIds, opts);
  var counts = {};
  Object.keys(REVISION).forEach(function(k){ counts[REVISION[k]] = 0; });
  q.forEach(function(r){ if(r.dueIn <= 0) counts[r.type]++; });
  return { counts: counts, due: q.filter(function(r){ return r.dueIn <= 0; }).length, total: q.length };
}
