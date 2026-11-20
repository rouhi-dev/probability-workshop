"use strict";
/* ---------- exam readiness ---------- */
/* سه خروجی جدا: پوشش، عملکرد، و «کف». هیچ نمرهٔ واحدی ساخته نمی‌شود. */

/* Risk ordering for prioritisation. Unweighted is *unknown*, not low: an
   unexamined cell of unknown weight is the most dangerous object on the map,
   so it outranks a known-standard cell (record R-E). */
var RISK_ORDER = { core: 4, unweighted: 3, standard: 2, peripheral: 1 };

function riskOf(cell){
  return RISK_ORDER[cell.weight] || 0;
}

/* Weakness ordering, worst first. */
var WEAKNESS_ORDER = { notAssessed: 5, emerging: 4, developing: 3, proficient: 2, durable: 1 };

/* ---------- 1. coverage ---------- */

/* Counted over Partition cells. Distinct tokens are reported alongside, so one
   attempt spanning several cells cannot read as several independent probes. */
function coverageReport(cellIds, opts){
  demandInit();
  var ids = cellIds || Object.keys(ST.demand.cells);
  var tokens = {}, covered = 0, shared = 0;
  var byEvidence = { unassessed:0, partiallyEvidenced:0, evidenced:0 };
  var byIsolation = { isolated:0, unisolable:0 };
  var unconfirmedScope = 0;

  ids.forEach(function(id){
    var cell = ST.demand.cells[id];
    var st = cellStates(id, opts);
    byEvidence[st.evidence]++;
    byIsolation[st.isolation]++;
    if(st.evidence !== "unassessed") covered++;
    if(st.isolation === "unisolable" && st.evidence !== "unassessed") shared++;
    if(cell && cell.scopeUnconfirmed) unconfirmedScope++;
    observationsFor(id).forEach(function(o){ tokens[o.token] = 1; });
  });

  return {
    cells: ids.length,
    covered: covered,
    uncovered: ids.length - covered,
    coveredBySharedAttribution: shared,
    distinctTokens: Object.keys(tokens).length,
    byEvidence: byEvidence,
    byIsolation: byIsolation,
    scopeUnconfirmed: unconfirmedScope,
    demandVersion: ST.demand.version
  };
}

/* ---------- 2. performance ---------- */

/* What the evidence says, where there is any. Never merged with coverage. */
function performanceReport(cellIds, opts){
  demandInit();
  var ids = cellIds || Object.keys(ST.demand.cells);
  return {
    rows: ids.map(function(id){
      var m = masteryOf(id, opts);
      var cell = ST.demand.cells[id];
      return {
        cell: id,
        title: cell ? cell.title : id,
        weight: cell ? cell.weight : WEIGHT.UNWEIGHTED,
        state: m.state,
        label: m.label,
        confidence: m.confidence,
        recency: m.recency,
        ceiling: m.ceiling,
        attribution: m.attribution
      };
    }),
    demandVersion: ST.demand.version
  };
}

/* ---------- 3. the floor ---------- */

/* A selector, not an aggregate: it names one cell and produces no number.
   Highest risk first, then weakest evidence. */
function readinessFloor(cellIds, opts){
  demandInit();
  var ids = cellIds || Object.keys(ST.demand.cells);
  var best = null, bestKey = null;
  ids.forEach(function(id){
    var cell = ST.demand.cells[id];
    if(!cell) return;
    var m = masteryOf(id, opts);
    var key = [riskOf(cell), WEAKNESS_ORDER[m.state] || 0];
    if(!bestKey || key[0] > bestKey[0] || (key[0] === bestKey[0] && key[1] > bestKey[1])){
      bestKey = key;
      best = {
        cell: id,
        title: cell.title,
        weight: cell.weight,
        state: m.state,
        label: m.label,
        confidence: m.confidence,
        isolation: cellStates(id, opts).isolation,
        scopeUnconfirmed: cell.scopeUnconfirmed
      };
    }
  });
  return best;
}

/* One sentence a learner can act on, with no taxonomy exposed. */
function floorSentence(floor){
  if(!floor) return "هنوز سلولی برای ارزیابی ثبت نشده است.";
  if(floor.state === "notAssessed"){
    return "مهم‌ترین نقطهٔ باز: «" + floor.title + "» — هنوز هیچ شاهدی از آن ثبت نشده است.";
  }
  if(floor.isolation === "unisolable"){
    return "مهم‌ترین نقطهٔ باز: «" + floor.title + "» — شواهد موجود از آن جدا نمی‌شود؛ به سؤالی نیاز است که فقط همین را بسنجد.";
  }
  return "مهم‌ترین نقطهٔ باز: «" + floor.title + "» — وضعیت فعلی: " + floor.label + ".";
}

/* The three outputs together, deliberately never reduced to one figure. */
function readinessReport(cellIds, opts){
  var floor = readinessFloor(cellIds, opts);
  return {
    coverage: coverageReport(cellIds, opts),
    performance: performanceReport(cellIds, opts),
    floor: floor,
    headline: floorSentence(floor),
    demandVersion: ST.demand.version
  };
}
