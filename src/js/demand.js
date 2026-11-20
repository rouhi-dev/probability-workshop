"use strict";
/* ---------- exam demand model ---------- */
/* پارتیشن، کلاس‌های وظیفه و برچسب‌ها. پوشش و وزن فقط در پارتیشن زندگی می‌کنند. */

/* Ordinal only. Never numeric, never summed, never divided. */
var WEIGHT = { CORE: "core", STANDARD: "standard", PERIPHERAL: "peripheral", UNWEIGHTED: "unweighted" };

var CELL_STATUS = { UNREVIEWED: "unreviewed", REVIEWED: "reviewed", CONTESTED: "contested" };

/* Prerequisites use a deliberately different vocabulary from weight classes so
   the two can never be confused, compared or summed (record 4.4). */
var PRIORITY = { BLOCKING: "blocking", SUPPORTING: "supporting", BACKGROUND: "background" };

/* Independence is provenance, not label: every signal drawn from writing the
   notes is ONE observable, however many forms it takes (record R-E). */
var PROVENANCE = { AUTHORING: "authoring", ASSESSMENT: "assessment", SCOPE: "scope" };

function demandInit(){
  ST.demand = ST.demand || {};
  ST.demand.cells = ST.demand.cells || {};
  ST.demand.prereqs = ST.demand.prereqs || {};
  ST.demand.groups = ST.demand.groups || {};
  ST.demand.version = ST.demand.version || 1;
  return ST.demand;
}

/* ---------- R-A / R-B: admission and exclusion ---------- */

/* The deliverable test. "Used in" an exam question is not "asked as" one. */
function hasExamDeliverable(spec){
  return !!(spec && spec.deliverables && spec.deliverables.length);
}

function admitCell(spec){
  demandInit();
  var s = spec || {};
  if(!hasExamDeliverable(s)) return null;        /* fails R-B — caller should exclude instead */
  var cell = {
    id: s.id,
    title: s.title || s.id,
    source: s.source || null,                    /* traceability back to the course structure */
    deliverables: s.deliverables.slice(),
    taskClasses: (s.taskClasses || []).slice(),
    tags: (s.tags || []).slice(),
    weight: s.weight || WEIGHT.UNWEIGHTED,
    weightBasis: s.weightBasis || [],
    scopeUnconfirmed: !!s.scopeUnconfirmed,
    status: CELL_STATUS.UNREVIEWED,
    justifications: []
  };
  ST.demand.cells[cell.id] = cell;
  return cell;
}

/* Prerequisites carry priority tiers and never coverage or weight. */
function excludeAsPrerequisite(spec, servesCellIds, tier){
  demandInit();
  var p = {
    id: spec.id,
    title: spec.title || spec.id,
    source: spec.source || null,
    serves: (servesCellIds || []).slice(),
    tier: tier || PRIORITY.SUPPORTING
  };
  ST.demand.prereqs[p.id] = p;
  return p;
}

/* ---------- justification guard (R-H) ---------- */

/* A justification citing evidence volume, study time or convenience is void.
   This is the only control on drift available to a single maintainer. */
var VOID_JUSTIFICATION = /(evidence|attempt|sample|data|too few|sparse|thin|study time|hours|capacity|convenien|time we have|faster|simpler for me)/i;

function justificationValid(text){
  if(typeof text !== "string" || text.trim().length < 8) return false;
  return !VOID_JUSTIFICATION.test(text);
}

/* ---------- R-C: splitting ---------- */

/* Four clauses, all required. Clause 4 (tag preference) is checked BEFORE the
   split is finalised, not as a later sweep. */
function canSplit(cellId, proposal){
  demandInit();
  var cell = ST.demand.cells[cellId];
  var p = proposal || {};
  if(!cell) return { ok:false, reason:"unknown cell" };
  if(!(p.parts && p.parts.length >= 2)) return { ok:false, reason:"needs two or more deliverables" };
  if(!p.examRelevance) return { ok:false, reason:"no independent exam relevance claimed" };
  /* only exam-side evidence is admissible */
  var ok = ["source-separation","past-assessment","scope-statement"].indexOf(p.evidence) >= 0;
  if(!ok) return { ok:false, reason:"inadmissible evidence for exam relevance" };
  if(p.expressibleAsTag) return { ok:false, reason:"expressible as a tag — tag preferred over split" };
  if(!justificationValid(p.justification)) return { ok:false, reason:"justification void or missing" };
  return { ok:true };
}

function splitCell(cellId, proposal){
  var check = canSplit(cellId, proposal);
  if(!check.ok) return check;
  var cell = ST.demand.cells[cellId];
  var children = proposal.parts.map(function(part){
    var c = admitCell({
      id: part.id,
      title: part.title,
      source: part.source || cell.source,
      deliverables: part.deliverables,
      taskClasses: part.taskClasses,
      tags: part.tags,
      /* each child is classed afresh; the parent's class is a prior, not a budget */
      weight: part.weight || WEIGHT.UNWEIGHTED,
      scopeUnconfirmed: cell.scopeUnconfirmed
    });
    c.justifications.push(proposal.justification);
    c.parentWeightPrior = cell.weight;
    return c;
  });
  delete ST.demand.cells[cellId];
  ST.demand.version++;
  return { ok:true, children: children.map(function(c){ return c.id; }) };
}

/* ---------- R-D: merging ---------- */

function canMerge(aId, bId, proposal){
  demandInit();
  var a = ST.demand.cells[aId], b = ST.demand.cells[bId];
  var p = proposal || {};
  if(!a || !b) return { ok:false, reason:"unknown cell" };
  if(!p.sameIntervention) return { ok:false, reason:"interventions differ" };
  if(p.independentExamRelevance) return { ok:false, reason:"distinction has independent exam relevance" };
  if(p.reason === "unisolable") return { ok:false, reason:"unisolable is never a ground for merging" };
  if(!justificationValid(p.justification)) return { ok:false, reason:"justification void or missing" };
  return { ok:true };
}

function mergeCells(aId, bId, proposal){
  var check = canMerge(aId, bId, proposal);
  if(!check.ok) return check;
  var a = ST.demand.cells[aId], b = ST.demand.cells[bId];
  var merged = admitCell({
    id: proposal.id || (aId + "+" + bId),
    title: proposal.title || (a.title + " + " + b.title),
    source: a.source,
    deliverables: a.deliverables.concat(b.deliverables),
    taskClasses: a.taskClasses.concat(b.taskClasses),
    tags: a.tags.concat(b.tags),
    /* re-classed from observables about the merged whole, never aggregated */
    weight: proposal.weight || WEIGHT.UNWEIGHTED,
    scopeUnconfirmed: a.scopeUnconfirmed || b.scopeUnconfirmed
  });
  /* the component record keeps the knowledge that one part was peripheral */
  merged.components = [
    { id:a.id, title:a.title, weight:a.weight },
    { id:b.id, title:b.title, weight:b.weight }
  ];
  merged.justifications.push(proposal.justification);
  delete ST.demand.cells[aId];
  delete ST.demand.cells[bId];
  ST.demand.version++;
  return { ok:true, cell: merged.id };
}

/* ---------- R-E: weight classes ---------- */

/* Two observables agree only if they come from different provenances. */
function assignWeight(cellId, observables){
  demandInit();
  var cell = ST.demand.cells[cellId];
  if(!cell) return null;
  var byClass = {};
  (observables || []).forEach(function(o){
    if(!o || !o.suggests || !o.provenance) return;
    byClass[o.suggests] = byClass[o.suggests] || {};
    byClass[o.suggests][o.provenance] = 1;
  });
  var chosen = WEIGHT.UNWEIGHTED, basis = [];
  Object.keys(byClass).forEach(function(cls){
    var provs = Object.keys(byClass[cls]);
    if(provs.length >= 2 && chosen === WEIGHT.UNWEIGHTED){ chosen = cls; basis = provs; }
  });
  cell.weight = chosen;
  cell.weightBasis = basis;
  return { weight: chosen, basis: basis };
}

/* ---------- R-F / R-G: isolation and groups ---------- */

function defineGroup(groupId, memberCellIds){
  demandInit();
  ST.demand.groups[groupId] = { id: groupId, members: (memberCellIds || []).slice() };
  return ST.demand.groups[groupId];
}

function groupOf(cellId){
  demandInit();
  var gid = Object.keys(ST.demand.groups).filter(function(g){
    return ST.demand.groups[g].members.indexOf(cellId) >= 0;
  })[0];
  return gid ? ST.demand.groups[gid] : null;
}

/* Two orthogonal axes: volume (planner) and attribution (content). */
function cellStates(cellId, opts){
  demandInit();
  var sum = evidenceSummary(cellId);
  var g = groupOf(cellId);
  var evState = sum.tokens === 0 ? "unassessed"
              : (sum.right + sum.wrong) > 0 ? "evidenced" : "partiallyEvidenced";
  var isolation = (g || sum.attribution === "shared") ? "unisolable" : "isolated";
  return {
    cell: cellId,
    evidence: evState,
    isolation: isolation,
    group: g ? g.id : null,
    groupMembers: g ? g.members.slice() : null,
    /* content work comes first: probing an unisolable cell yields group evidence */
    nextAction: isolation === "unisolable" ? "author-isolating-question"
              : evState === "unassessed" ? "schedule-probe" : null
  };
}

/* ---------- R-H ---------- */

function markReviewed(cellId, justification){
  demandInit();
  var c = ST.demand.cells[cellId];
  if(!c) return null;
  if(!justificationValid(justification)) return { ok:false, reason:"justification void or missing" };
  c.status = CELL_STATUS.REVIEWED;
  c.justifications.push(justification);
  return { ok:true, status: c.status };
}

/* Contested cells stay at the finer granularity and are never tidied away. */
function markContested(cellId, note){
  demandInit();
  var c = ST.demand.cells[cellId];
  if(!c) return null;
  c.status = CELL_STATUS.CONTESTED;
  if(note) c.justifications.push(note);
  return { ok:true, status: c.status };
}

/* The collapse check: one cell, one task class, serving only that cell. */
function collapsedLayers(cellId){
  demandInit();
  var c = ST.demand.cells[cellId];
  if(!c || c.taskClasses.length !== 1) return false;
  var tc = c.taskClasses[0];
  var servesOthers = Object.keys(ST.demand.cells).some(function(k){
    return k !== cellId && ST.demand.cells[k].taskClasses.indexOf(tc) >= 0;
  });
  return !servesOthers;
}

function allCells(){
  demandInit();
  return Object.keys(ST.demand.cells).map(function(k){ return ST.demand.cells[k]; });
}
