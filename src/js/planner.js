"use strict";
/* ---------- semi-autonomous planner ---------- */
/* فوریت دوبُعدی است: فشار زمان × شکاف آمادگی. «تثبیت» و «تریاژ» دو چیز متفاوت‌اند. */

var BAND = {
  NORMAL: "normal", AWARE: "aware", FOCUSED: "focused",
  CONSOLIDATION: "consolidation", TRIAGE: "triage",
  EXECUTION: "execution", POST_EXAM: "postExam"
};
var BAND_FA = {
  normal: "عادی", aware: "آگاه به آزمون", focused: "تمرکز بر آزمون",
  consolidation: "تثبیت", triage: "تریاژ", execution: "اجرای آزمون", postExam: "پس از آزمون"
};
/* Triage names what will not be covered, so it is never entered silently. */
var BAND_NEEDS_CONFIRM = { triage: true };
/* While a band waits for confirmation the planner does not sit in Normal — it
   operates at the strongest band that needs no permission. */
var BAND_PENDING_FALLBACK = { triage: "focused" };

/* O-2, settled: exam readiness is a (state, conditions) pair, not a state.
   `proficient` alone can mean two untimed open-book solves, and `durable`
   requires a retention gap that material taught last week cannot clear before an
   exam a fortnight away — so durable is never an exam bar, only a semester goal. */
var EXAM_READY_TARGET = {
  core:        { state: "proficient", examLike: true },
  standard:    { state: "proficient", examLike: false },
  peripheral:  { state: "developing", examLike: false },
  /* the bar defines what competence means; weight defines how much it matters.
     Unknown weight already raises a cell's claim on a probe (R-E) — raising the
     bar too would count the same uncertainty twice. */
  unweighted:  { state: "proficient", examLike: false }
};

/* IMPLEMENTATION ASSUMPTIONS. O-1 settles the *form* — two axes, gated bands,
   hysteresis — not these numbers. */
var PLANNER_ASSUMPTIONS = {
  timeBands: { far: 21, near: 8, close: 3 },   /* days remaining, descending */
  gapBands: { small: 0.25, moderate: 0.6 },    /* risk-weighted share below target */
  hysteresis: 0.08,                            /* margin a band must clear to relax */
  target: EXAM_READY_TARGET
};

var STATE_RANK = { notAssessed:0, emerging:1, developing:2, proficient:3, durable:4 };

function plannerState(){
  ST.plan = ST.plan || {};
  return ST.plan;
}

/* ---------- the two axes ---------- */

function timePressure(now){
  var p = plannerState();
  if(!p.examDate) return { level: "unknown", days: null };
  var days = (Date.parse(p.examDate) - Date.parse(now || new Date().toISOString())) / 86400000;
  if(!isFinite(days)) return { level: "unknown", days: null };
  if(days < 0) return { level: "past", days: days };
  if(days < 1) return { level: "today", days: days };
  var t = PLANNER_ASSUMPTIONS.timeBands;
  if(days > t.far) return { level: "far", days: days };
  if(days > t.near) return { level: "near", days: days };
  if(days > t.close) return { level: "close", days: days };
  return { level: "imminent", days: days };
}

/* The share of risk-weighted examinable demand that sits below its target
   state. Unweighted cells count at their risk, because unknown is risk. */
function readinessGap(opts){
  demandInit();
  var ids = Object.keys(ST.demand.cells);
  if(!ids.length) return { ratio: 0, level: "small", below: 0, total: 0 };
  var weightTotal = 0, weightBelow = 0, below = 0;
  ids.forEach(function(id){
    var cell = ST.demand.cells[id];
    var risk = riskOf(cell) || 1;
    var want = EXAM_READY_TARGET[cell.weight] || EXAM_READY_TARGET.standard;
    var m = masteryOf(id, opts);
    weightTotal += risk;
    var stateShort = (STATE_RANK[m.state] || 0) < (STATE_RANK[want.state] || 0);
    /* a core claim proved only in generous conditions is not exam-ready */
    var conditionShort = want.examLike && m.evidence.examLikeTokens === 0;
    if(stateShort || conditionShort){ weightBelow += risk; below++; }
  });
  var ratio = weightTotal ? weightBelow / weightTotal : 0;
  var g = PLANNER_ASSUMPTIONS.gapBands;
  return {
    ratio: ratio, below: below, total: ids.length,
    level: ratio <= g.small ? "small" : (ratio <= g.moderate ? "moderate" : "large")
  };
}

/* ---------- the band matrix ---------- */

var BAND_MATRIX = {
  far:      { small: BAND.AWARE,         moderate: BAND.AWARE,  large: BAND.FOCUSED },
  near:     { small: BAND.AWARE,         moderate: BAND.FOCUSED, large: BAND.FOCUSED },
  close:    { small: BAND.CONSOLIDATION, moderate: BAND.FOCUSED, large: BAND.TRIAGE },
  imminent: { small: BAND.CONSOLIDATION, moderate: BAND.TRIAGE,  large: BAND.TRIAGE }
};

function computeBand(opts){
  var o = opts || {};
  var now = o.now || new Date().toISOString();
  var t = timePressure(now), g = readinessGap({ now: now });
  if(t.level === "unknown") return { band: BAND.NORMAL, time: t, gap: g, reason: "تاریخ آزمون ثبت نشده است" };
  if(t.level === "past")    return { band: BAND.POST_EXAM, time: t, gap: g, reason: "آزمون برگزار شده است" };
  if(t.level === "today")   return { band: BAND.EXECUTION, time: t, gap: g, reason: "روز آزمون" };
  var row = BAND_MATRIX[t.level];
  return {
    band: row[g.level], time: t, gap: g,
    reason: "فشار زمان: " + t.level + " · شکاف آمادگی: " + g.level
  };
}

var BAND_SEVERITY = { normal:0, aware:1, focused:2, consolidation:2, triage:3, execution:4, postExam:0 };

/* Escalation is immediate; relaxing requires clearing a margin, so the band does
   not flip back and forth on a single day's drift. */
function currentBand(opts){
  var p = plannerState();
  var computed = computeBand(opts);
  var held = p.band;
  if(!held) return applyBand(computed, true);

  var up = (BAND_SEVERITY[computed.band] || 0) > (BAND_SEVERITY[held] || 0);
  if(up) return applyBand(computed, true);
  if(computed.band === held) return applyBand(computed, false);

  /* de-escalation: only once the gap has improved past the hysteresis margin */
  var g = PLANNER_ASSUMPTIONS.gapBands, h = PLANNER_ASSUMPTIONS.hysteresis;
  var boundary = computed.gap.level === "small" ? g.small : g.moderate;
  if(computed.gap.ratio <= boundary - h) return applyBand(computed, true);
  return {
    band: held, held: true, time: computed.time, gap: computed.gap,
    reason: "هنوز به اندازهٔ کافی فاصله نگرفته‌ایم تا سطح پایین‌تر اعلام شود",
    changed: false, label: BAND_FA[held]
  };
}

function applyBand(computed, commit){
  var p = plannerState();
  var changed = commit && p.band !== computed.band;
  var needsConfirm = BAND_NEEDS_CONFIRM[computed.band] && !p.triageConfirmed;
  var effective = needsConfirm
    ? (BAND_PENDING_FALLBACK[computed.band] || BAND.FOCUSED)
    : computed.band;
  if(commit && p.band !== effective){
    p.band = effective;
    p.bandAt = new Date().toISOString();
    p.bandReason = computed.reason;
  }
  changed = commit && changed;
  return {
    band: effective,
    label: BAND_FA[effective],
    proposed: needsConfirm ? computed.band : null,
    needsConfirmation: !!needsConfirm,
    changed: !!changed && !needsConfirm,
    time: computed.time, gap: computed.gap, reason: computed.reason
  };
}

function confirmTriage(){
  var p = plannerState();
  p.triageConfirmed = 1;
  p.band = BAND.TRIAGE;
  p.bandAt = new Date().toISOString();
  return p.band;
}

/* ---------- shaping the plan ---------- */

/* Each band shapes the queue differently. Consolidation deliberately returns
   *less*, because a prepared learner close to an exam needs rehearsal and rest,
   not new material. */
var BAND_SHAPE = {
  normal:        { allowNew: true,  retrievalOnly: false, max: 8, note: "پیشروی بر اساس پیش‌نیازها" },
  aware:         { allowNew: true,  retrievalOnly: false, max: 8, note: "وزن آزمون فقط تساوی‌ها را می‌شکند" },
  focused:       { allowNew: true,  retrievalOnly: false, max: 7, note: "ارزش آزمون بر ترتیب غالب است" },
  consolidation: { allowNew: false, retrievalOnly: true,  max: 4, note: "مطلب تازه متوقف؛ تمرین بازیابی" },
  triage:        { allowNew: false, retrievalOnly: false, max: 4, note: "فقط بیشترین بازده؛ بقیه صریحاً کنار گذاشته می‌شود" },
  execution:     { allowNew: false, retrievalOnly: true,  max: 3, note: "یادگیری تازه متوقف؛ مرور فرمول و راهبرد" },
  postExam:      { allowNew: true,  retrievalOnly: false, max: 6, note: "بازگشت به پیشروی" }
};

function plannerPlan(opts){
  var o = opts || {};
  var state = currentBand(o);
  var shape = BAND_SHAPE[state.band] || BAND_SHAPE.normal;
  var q = revisionQueue(null, o);

  /* Anything a band removes is captured, never silently discarded: a plan that
     quietly drops two thirds of the syllabus is not a plan, it is a surprise. */
  var picked = [], dropped = [];
  q.forEach(function(r){
    var isNew = (r.type === REVISION.COVERAGE);
    if(shape.retrievalOnly && isNew){ dropped.push(r); return; }        /* coverage is new material */
    if(!shape.allowNew && isNew && r.risk < 4){ dropped.push(r); return; }
    picked.push(r);
  });

  /* In the exam bands, exam risk outranks how overdue something is. */
  if(state.band === BAND.FOCUSED || state.band === BAND.TRIAGE){
    picked = picked.slice().sort(function(a,b){
      if(b.risk !== a.risk) return b.risk - a.risk;
      return a.dueIn - b.dueIn;
    });
  }

  var items = picked.slice(0, shape.max);
  /* Triage and consolidation are only honest if they name what they give up:
     what the band removed, plus what did not fit. */
  var setAside = [];
  if(state.band === BAND.TRIAGE || state.band === BAND.CONSOLIDATION || state.band === BAND.EXECUTION){
    setAside = dropped.concat(picked.slice(shape.max)).map(function(r){
      return { target: r.target, title: r.title, weight: r.weight, type: r.type };
    });
  }

  return {
    band: state.band, label: state.label, note: shape.note,
    needsConfirmation: state.needsConfirmation, proposed: state.proposed,
    changed: state.changed, reason: state.reason,
    time: state.time, gap: state.gap,
    items: items, setAside: setAside
  };
}

/* The system reports evidence. It never says the learner is ready. */
function plannerHeadline(plan){
  /* a pending proposal outranks the band currently in force, or the learner is
     told the opposite of what the planner is actually asking them */
  if(plan.needsConfirmation) return "پیشنهاد ورود به «تریاژ»: برای ادامه باید صریحاً بپذیرید چه چیزهایی پوشش داده نمی‌شود.";
  if(plan.band === BAND.NORMAL){
    return plan.time && plan.time.days != null
      ? "برنامه بر اساس پیش‌نیازها پیش می‌رود."
      : "برنامه بر اساس پیش‌نیازها پیش می‌رود؛ تاریخ آزمون ثبت نشده است.";
  }
  if(plan.band === BAND.CONSOLIDATION) return "حالت تثبیت: مطلب تازه متوقف است. این کاهش بار عمدی است، نه نشانهٔ عقب‌ماندگی.";
  if(plan.band === BAND.TRIAGE) return "حالت تریاژ: فقط مواردی که بیشترین بازده را دارند در برنامه‌اند.";
  if(plan.band === BAND.EXECUTION) return "روز آزمون: یادگیری تازه متوقف است.";
  return "حالت «" + plan.label + "» — " + plan.note + ".";
}
