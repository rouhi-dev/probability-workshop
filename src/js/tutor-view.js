"use strict";
/* ---------- tutor panel ---------- */

/* The panel states plainly which kind of help is answering. A learner who thinks
   a model is reading their work when it is not has been misled. */
function tutorStatusLine(){
  var s = tutorStatus();
  if(!s.available) return '<span style="color:var(--muted)">راهنمایی در دسترس نیست.</span>';
  if(s.degraded){
    return '<span style="color:var(--muted)">' + esc(s.label) + ' — ' + esc(s.reason) + '</span>';
  }
  return '<span style="color:var(--good)">' + esc(s.label) + ' متصل است.</span>';
}

function tutorPanel(ctx){
  var used = tutorHintsUsed(ctx);
  var buttons = TUTOR_LADDER.map(function(l){
    var revealing = (l === TUTOR_LEVEL.DIRECT);
    return '<button class="btn" style="padding:3px 11px;font-size:12px' +
      (revealing ? ';border-color:var(--warn);color:var(--warn)' : '') + '"' +
      ' data-tut="' + l + '" data-tutkind="' + ctx.kind + '" data-tutid="' + ctx.itemId + '">' +
      TUTOR_LEVEL_FA[l] + (revealing ? ' ⚠' : '') + '</button>';
  }).join(" ");

  return '<div class="quiz" data-tutpanel="' + ctx.itemId + '" style="background:var(--surface-1);margin-top:10px">' +
    '<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:8px">' +
      '<b style="font-size:13px">کمک پلکانی</b>' +
      '<span style="font-size:12px">' + tutorStatusLine() + '</span>' +
    '</div>' +
    '<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">' + buttons + '</div>' +
    '<p style="margin:7px 0 0;font-size:12px;color:var(--muted)">' +
      'تا اینجا <span data-tutcount="' + ctx.itemId + '">' + fa(used) + '</span> راهنمایی گرفته‌اید. ' +
      '«توضیح مستقیم» مسئله را برای سنجش مستقل می‌سوزاند و در پرونده ثبت می‌شود.</p>' +
    '<div data-tutout="' + ctx.itemId + '" style="margin-top:9px"></div>' +
    tutorConfigBlock() +
  '</div>';
}

/* Configuration is disclosed, not hidden: the endpoint is the learner's own
   proxy and the key lives there, never in this page. */
function tutorConfigBlock(){
  if(!tutorStatus().degraded) return "";
  var cur = tutorConfig().endpoint || "";
  return '<details style="margin-top:9px"><summary style="font-size:12px;color:var(--muted)">' +
    'اتصال یک سرویس مدل (اختیاری)</summary>' +
    '<p style="font-size:12px;color:var(--muted);margin:7px 0">نشانی باید به <b>سرویس واسط خودتان</b> اشاره کند. ' +
    'کلید API روی همان سرور می‌ماند و هرگز در این صفحه ذخیره نمی‌شود. بدون نشانی، هیچ داده‌ای به بیرون فرستاده نمی‌شود.</p>' +
    '<input type="url" data-tutep="1" placeholder="https://your-proxy.example/tutor" value="' + esc(cur) + '" ' +
    'style="width:100%;padding:7px 9px;border:1px solid var(--line);border-radius:6px;background:var(--surface-2);color:inherit">' +
    /* the explicit name matters here: this control lives inside a collapsed
       <details>, where a name taken from rendered text is not available */
    '<button class="btn" style="margin-top:7px;padding:3px 11px;font-size:12px" ' +
    'aria-label="ذخیرهٔ نشانی سرویس مدل" data-tutepsave="1">ذخیرهٔ نشانی</button>' +
    '</details>';
}

function bindTutorPanel(host){
  host.querySelectorAll("[data-tut]").forEach(function(b){
    b.addEventListener("click", function(){
      var level = b.getAttribute("data-tut");
      var ctx = { kind: b.getAttribute("data-tutkind"), itemId: b.getAttribute("data-tutid") };
      if(level === TUTOR_LEVEL.DIRECT &&
         !confirm("توضیح مستقیم، این مسئله را به‌عنوان «پاسخ دیده‌شده» ثبت می‌کند و دیگر نمی‌تواند شاهد مستقل بدهد. ادامه؟")){
        return;
      }
      var out = host.querySelector('[data-tutout="' + ctx.itemId + '"]');
      if(out) out.innerHTML = '<span style="color:var(--muted);font-size:13px">…</span>';
      var work = (ST.ex[ctx.itemId] || {}).a || "";
      requestGuidance(ctx, level, work).then(function(res){
        if(!out) return;
        if(!res || !res.text){
          out.innerHTML = '<span style="color:var(--muted);font-size:13px">پاسخی دریافت نشد.</span>';
          return;
        }
        out.innerHTML =
          '<div class="h" style="font-size:13px">' + res.text.split("\n\n").map(function(p){
            return '<p style="margin:0 0 7px">' + p + '</p>';
          }).join("") + '</div>' +
          '<p style="margin:5px 0 0;font-size:11px;color:var(--muted)">' +
            (res.source === "model" ? "از سرویس مدل" : "از راهنمای نوشته‌شده") +
            (res.fellBack ? " — سرویس مدل در دسترس نبود" : "") + '</p>';
        typeset(out);
        /* update the counter in place — re-rendering the list here would wipe
           the guidance the learner just asked for */
        var cnt = host.querySelector('[data-tutcount="' + ctx.itemId + '"]');
        if(cnt) cnt.textContent = fa(tutorHintsUsed(ctx));
        if(typeof renderDash === "function") renderDash();
      });
    });
  });
  var save1 = host.querySelector("[data-tutepsave]");
  if(save1) save1.addEventListener("click", function(){
    var inp = host.querySelector("[data-tutep]");
    if(!inp) return;
    tutorConfig().endpoint = inp.value.trim();
    save(); renderEx("exL1"); renderEx("exQ");
  });
}
