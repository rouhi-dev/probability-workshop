"use strict";
/* ---------- learning history ---------- */
/* تاریخچه، روایتِ پرونده است — شامل آنچه به نفع یادگیرنده نیست. */

var HIST_KIND_FA = { ex:"تمرین", quiz:"پرسش بازیابی", a1:"مسئلهٔ تمرین ۱" };

function historyKind(itemId){
  var p = String(itemId || "").split(":")[0];
  return HIST_KIND_FA[p] ? p : "other";
}

/* Observations belonging to one attempt. */
function observationsOfAttempt(attemptId){
  evInit();
  return Object.keys(ST.ev.obs)
    .map(function(k){ return ST.ev.obs[k]; })
    .filter(function(o){ return o.attemptId === attemptId; });
}

/* Newest first. Every row says what the attempt cost, because a success bought
   with three hints and a revealed solution is not the same event as a cold one. */
function historyRows(opts){
  evInit();
  var o = opts || {};
  var rows = Object.keys(ST.ev.attempts).map(function(k){
    var at = ST.ev.attempts[k];
    var obs = observationsOfAttempt(at.id);
    var targets = {};
    obs.forEach(function(ob){ ob.targets.forEach(function(t){ targets[t.id] = 1; }); });
    return {
      id: at.id,
      at: at.at,
      itemId: at.itemId,
      kind: historyKind(at.itemId),
      outcome: at.outcome,
      hints: at.conditions.hints,
      solutionSeen: at.conditions.solutionSeen,
      sawSolutionBefore: at.sawSolutionBefore,
      timed: at.conditions.timed,
      unaided: unaided(at),
      examLike: examLike(at),
      captureIntent: at.captureIntent,
      captureAchieved: at.captureAchieved,
      captureShortfall: at.captureIntent !== at.captureAchieved,
      hasWork: !!(at.work || "").trim(),
      targets: Object.keys(targets),
      observations: obs.map(function(ob){
        return {
          dimension: ob.dimension, verdict: ob.verdict,
          provenance: ob.provenance, errorKind: ob.errorKind,
          decisionPoint: ob.decisionPoint
        };
      })
    };
  });
  rows.sort(function(a,b){ return a.at < b.at ? 1 : -1; });
  return o.limit ? rows.slice(0, o.limit) : rows;
}

/* A summary that reports the uncomfortable numbers rather than hiding them. */
function historySummary(){
  var rows = historyRows();
  var revealed = 0, assisted = 0, examLikeN = 0, disputed = 0, inferred = 0, shortfall = 0;
  rows.forEach(function(r){
    if(r.solutionSeen) revealed++;
    if(!r.unaided) assisted++;
    if(r.examLike) examLikeN++;
    if(r.captureShortfall) shortfall++;
    r.observations.forEach(function(ob){
      if(ob.provenance === PROV.DISPUTED) disputed++;
      if(ob.provenance === PROV.INFERRED) inferred++;
    });
  });
  return {
    attempts: rows.length,
    assisted: assisted,
    unaided: rows.length - assisted,
    examLike: examLikeN,
    solutionsRevealed: revealed,
    inferredJudgements: inferred,
    disputedJudgements: disputed,
    captureShortfalls: shortfall,
    first: rows.length ? rows[rows.length - 1].at : null,
    last: rows.length ? rows[0].at : null
  };
}

/* Execution reliability belongs in the history, because a run of slips is a
   finding the learner should see stated rather than inferred from marks. */
function historyFindings(){
  var out = [];
  var ex = executionReliability();
  if(ex.finding){
    out.push({
      kind: "execution",
      text: "الگوی لغزش محاسباتی در " + fa(ex.spread) + " مبحث مختلف دیده می‌شود. " +
            "این ضعف مفهومی نیست، ولی در آزمون نمره می‌برد و جداگانه تمرین می‌خواهد."
    });
  }
  var s = historySummary();
  if(s.attempts >= 5 && s.examLike === 0){
    out.push({
      kind: "conditions",
      text: "هیچ تلاشی تاکنون در شرایط آزمون‌مانند (بدون کمک، زمان‌دار، بدون منبع) ثبت نشده است. " +
            "ادعای تسلط بدون آن، ادعای تسلط در شرایط آسان‌تر است."
    });
  }
  if(s.captureShortfalls > 0){
    out.push({
      kind: "capture",
      text: fa(s.captureShortfalls) + " تلاش با قصد ثبت تشخیصی باز شد ولی چیزی برای تحلیل نوشته نشده بود."
    });
  }
  return out;
}
