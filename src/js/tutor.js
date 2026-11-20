"use strict";
/* ---------- tutor boundary ---------- */
/* راهنمایی پلکانی است و هرگز از «پاسخ کامل» شروع نمی‌کند.
   اگر هیچ مدلی در دسترس نباشد، راهنمایی‌های نوشته‌شده سرویس می‌دهند — نه یک گفت‌وگوی ساختگی. */

/* Four guidance modes, least revealing first. The learner escalates; nothing
   escalates on their behalf (record 3.1, and the project's teaching contract). */
var TUTOR_LEVEL = { SOCRATIC: "socratic", HINT: "hint", STEPWISE: "stepwise", DIRECT: "direct" };
var TUTOR_LADDER = [TUTOR_LEVEL.SOCRATIC, TUTOR_LEVEL.HINT, TUTOR_LEVEL.STEPWISE, TUTOR_LEVEL.DIRECT];
var TUTOR_LEVEL_FA = {
  socratic: "یک پرسش راهنما", hint: "راهنمایی بعدی",
  stepwise: "گام‌به‌گام", direct: "توضیح مستقیم"
};

/* Providers are registered, never assumed. A host that can reach a model calls
   registerTutorProvider(); nothing here invents an API that may not exist. */
var TUTOR_PROVIDERS = [];
function registerTutorProvider(p){
  if(!p || !p.id || typeof p.ask !== "function") return false;
  TUTOR_PROVIDERS = TUTOR_PROVIDERS.filter(function(x){ return x.id !== p.id; });
  TUTOR_PROVIDERS.push(p);
  return true;
}

function tutorConfig(){
  ST.tutor = ST.tutor || {};
  return ST.tutor;
}

/* ---------- the authored provider ---------- */

/* Not a placeholder. These are the progressive hints and strategy blocks written
   for each exercise and problem; they are the product's real teaching content. */
function authoredFor(ctx){
  if(!ctx) return null;
  if(ctx.kind === "exercise"){
    var ex = findExercise(ctx.itemId);
    if(!ex) return null;
    return { hints: ex.hints || [], strategy: null };
  }
  if(ctx.kind === "assignment" && typeof a1Problem === "function"){
    var p = a1Problem(ctx.itemId);
    if(!p) return null;
    return { hints: (p.strategy && p.strategy.steps) || [], strategy: p.strategy || null };
  }
  return null;
}

function authoredProvider(){
  return {
    id: "authored",
    label: "راهنمای نوشته‌شده",
    kind: "authored",
    detect: function(){ return true; },
    ask: function(req){
      var a = authoredFor(req.context);
      if(!a || !a.hints.length){
        return Promise.resolve({
          text: "برای این مورد راهنمایی نوشته‌شده‌ای ثبت نشده است.",
          source: "authored", exhausted: true, inferred: []
        });
      }
      /* The ladder maps onto how much of the authored sequence is revealed. */
      var used = req.hintsUsed || 0;
      /* There is no authored Socratic question, and serving a hint dressed as
         one would be a lie. Ask the learner to locate the stall instead — that
         is a real move, and it needs no model. */
      if(req.level === TUTOR_LEVEL.SOCRATIC){
        return Promise.resolve({
          text: "پیش از راهنمایی: دقیقاً کدام گام را نتوانستید بنویسید؟ " +
                "آخرین چیزی که مطمئن بودید درست است چه بود، و اولین جایی که شک کردید کجا بود؟ " +
                "همین را در کادر پاسخ بنویسید — تشخیص خطا از روی همین جمله ممکن می‌شود.",
          source: "authored", socraticFallback: true, inferred: []
        });
      }
      if(req.level === TUTOR_LEVEL.DIRECT || req.level === TUTOR_LEVEL.STEPWISE){
        return Promise.resolve({
          text: a.hints.join("\n\n"), source: "authored",
          revealedAll: req.level === TUTOR_LEVEL.DIRECT, inferred: []
        });
      }
      if(used >= a.hints.length){
        return Promise.resolve({
          text: "راهنمایی‌های نوشته‌شده تمام شد. مرحلهٔ بعد، توضیح مستقیم است — ولی پیش از آن، بنویسید دقیقاً کجا گیر کرده‌اید.",
          source: "authored", exhausted: true, inferred: []
        });
      }
      return Promise.resolve({ text: a.hints[used], source: "authored", inferred: [] });
    }
  };
}

/* ---------- the endpoint provider ---------- */

/* A model is reachable only through an endpoint the learner configures, which
   must be their own proxy: the API key belongs on that server and never in this
   page. Nothing is sent anywhere until a URL is set. */
function endpointProvider(){
  return {
    id: "endpoint",
    label: "دستیار هوشمند",
    kind: "model",
    detect: function(){ return !!tutorConfig().endpoint; },
    ask: function(req){
      var url = tutorConfig().endpoint;
      if(!url) return Promise.reject(new Error("no endpoint configured"));
      return fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: req.level,
          context: req.context,
          work: req.work || "",
          hintsUsed: req.hintsUsed || 0,
          /* the contract the proxy must honour */
          policy: { revealSolution: req.level === TUTOR_LEVEL.DIRECT, language: "fa" }
        })
      }).then(function(r){
        if(!r.ok) throw new Error("tutor endpoint returned " + r.status);
        return r.json();
      }).then(function(d){
        return {
          text: String((d && d.text) || ""),
          source: "model",
          /* anything the model concludes about the learner is an inference, and
             is recorded as one so it can be disputed */
          inferred: (d && d.observations) || []
        };
      });
    }
  };
}

function initTutorProviders(){
  registerTutorProvider(authoredProvider());
  registerTutorProvider(endpointProvider());
}

/* ---------- status ---------- */

function activeTutorProvider(){
  var model = TUTOR_PROVIDERS.filter(function(p){
    return p.kind === "model" && p.detect();
  })[0];
  if(model) return model;
  return TUTOR_PROVIDERS.filter(function(p){ return p.kind === "authored"; })[0] || null;
}

function tutorStatus(){
  var p = activeTutorProvider();
  var model = TUTOR_PROVIDERS.some(function(x){ return x.kind === "model" && x.detect(); });
  return {
    available: !!p,
    provider: p ? p.id : null,
    label: p ? p.label : null,
    degraded: !model,
    reason: model ? null : "هیچ سرویس مدلی پیکربندی نشده است؛ راهنمایی‌های نوشته‌شده سرویس می‌دهند."
  };
}

/* ---------- asking ---------- */

/* The default is never a full answer: an unspecified request starts at the
   bottom of the ladder. */
function nextTutorLevel(current){
  var i = TUTOR_LADDER.indexOf(current);
  if(i < 0) return TUTOR_LADDER[0];
  return TUTOR_LADDER[Math.min(i + 1, TUTOR_LADDER.length - 1)];
}

/* A model failure must never leave the learner with nothing, so the authored
   ladder answers instead and says so. */
function requestGuidance(context, level, work){
  var lvl = TUTOR_LADDER.indexOf(level) >= 0 ? level : TUTOR_LEVEL.SOCRATIC;
  var req = {
    level: lvl, context: context, work: work || "",
    hintsUsed: tutorHintsUsed(context)
  };
  var p = activeTutorProvider();
  if(!p) return Promise.resolve({ text:"", source:"none", inferred:[], failed:true });
  return p.ask(req).then(function(res){
    applyTutorEffect(context, lvl, res);
    return res;
  }).catch(function(){
    var fallback = TUTOR_PROVIDERS.filter(function(x){ return x.kind === "authored"; })[0];
    if(!fallback) return { text:"", source:"none", inferred:[], failed:true };
    return fallback.ask(req).then(function(res){
      res.fellBack = true;
      applyTutorEffect(context, lvl, res);
      return res;
    });
  });
}

function tutorHintsUsed(context){
  if(!context) return 0;
  if(context.kind === "exercise") return hintsUsed(context.itemId);
  if(context.kind === "assignment") return assignmentHints(context.itemId);
  return 0;
}

/* Guidance changes what the evidence means, so it is written into the record
   rather than left implicit. Asking for the full answer burns the item. */
function applyTutorEffect(context, level, res){
  if(!context) return;
  /* A question reveals nothing, so it neither advances the hint ladder nor makes
     the attempt assisted. Only content that was given counts. */
  if(level === TUTOR_LEVEL.SOCRATIC) return;
  if(context.kind === "exercise"){
    var r = ST.ex[context.itemId] || (ST.ex[context.itemId] = {});
    if(level === TUTOR_LEVEL.DIRECT || (res && res.revealedAll)){
      r.solutionSeen = 1;
      captureSolutionReveal("ex:" + context.itemId);
    } else {
      r.hintsOpened = (+(r.hintsOpened || 0)) + 1;
    }
    if(typeof save === "function") save();
    return;
  }
  if(context.kind === "assignment" && ST.a1){
    var s = ST.a1[context.itemId] || (ST.a1[context.itemId] = {});
    if(level === TUTOR_LEVEL.DIRECT || (res && res.revealedAll)){
      if(!s.sol) captureSolutionReveal("a1:"+context.itemId);
      s.sol = 1;
    } else {
      s.hint = s.hint || {};
      s.hint.tutor = (+(s.hint.tutor || 0)) + 1;
    }
    if(typeof save === "function") save();
  }
}

/* A diagnosis produced by a model is an inference about the learner, so it is
   recorded with that provenance and stays disputable. */
function recordTutorInference(attemptId, diagnosis){
  if(!attemptId || !diagnosis) return null;
  return recordObservation(attemptId, {
    decisionPoint: diagnosis.decisionPoint || "tutor diagnosis",
    dimension: diagnosis.dimension || "reasoning quality",
    verdict: diagnosis.verdict === undefined ? null : diagnosis.verdict,
    provenance: PROV.INFERRED,
    errorKind: diagnosis.errorKind || null,
    targets: (diagnosis.targets || []).map(function(t){
      return { id: t.id || t, kind: "topic", diagnosticity: t.diagnosticity == null ? 0.5 : t.diagnosticity };
    })
  });
}
