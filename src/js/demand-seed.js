"use strict";
/* ---------- seeding the partition ---------- */
/* ساختار درس، فرضیهٔ اولیهٔ دانه‌بندی است — نه حکم نهایی.
   هر سلول «بازبینی‌نشده» و «بی‌وزن» متولد می‌شود تا بار اثبات حفظ شود. */

/* The authoritative section list is supplied locally and is not published with
   this repository. TOPICS is the structure that ships with the project, keyed to
   Papoulis, and serves as the initial granularity hypothesis (record R-A). */
function seedDemandFromTopics(){
  demandInit();
  if(typeof TOPICS === "undefined") return 0;
  var added = 0;
  TOPICS.forEach(function(t){
    if(ST.demand.cells[t.id]) return;                /* never clobber a reviewed cell */
    if(t.id === "calc") return;                      /* ابزار ریاضی: used in, never asked as */
    var cell = admitCell({
      id: t.id,
      title: t.name,
      source: t.ref,                                 /* traceability back to the reference */
      deliverables: ["solve a problem whose answer is " + t.name],
      taskClasses: [],
      /* scope and weights are open (record O-3): nothing is guessed here */
      weight: WEIGHT.UNWEIGHTED,
      scopeUnconfirmed: true
    });
    if(cell) added++;
  });
  return added;
}

/* Mathematical prerequisites are used inside exam questions and never asked as
   one, so they are excluded from the Partition and carry a priority tier. */
function seedPrerequisites(){
  demandInit();
  if(typeof PREREQS === "undefined") return 0;
  var cellIds = Object.keys(ST.demand.cells);
  var added = 0;
  PREREQS.forEach(function(p){
    if(ST.demand.prereqs[p.id]) return;
    excludeAsPrerequisite({ id: p.id, title: p.n }, cellIds, PRIORITY.SUPPORTING);
    added++;
  });
  return added;
}

function seedDemand(){
  return { cells: seedDemandFromTopics(), prereqs: seedPrerequisites() };
}
