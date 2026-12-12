"use strict";
/* ---------- exercise provenance: resolution and display ---------- */

function srcMeta(id){
  return EX_SOURCES[id] || {id:id, label:id, short:id, tone:"", available:true, isOfficialHomework:false};
}

/* نشانِ منشأ. همه‌جا از همین یک تابع می‌آید تا برچسب‌ها واگرا نشوند. */
function srcChip(id, opts){
  var m = srcMeta(id), o = opts || {};
  var txt = o.full ? m.label : m.short;
  return '<span class="pill '+(m.tone||"")+'" title="'+esc(m.label)+(m.desc?' — '+esc(m.desc):'')+'">'+esc(txt)+'</span>';
}

/* منشأ یک مجموعه از بانک پرسش (exL1 / quizQ / …) */
function bankSrcOf(key){ return BANK_SRC[key] || "ai"; }

/* وضعیت تکالیف رسمی استاد.
   این تابع از ASSIGNMENT می‌خواند، نه از پیشرفت تمرین‌های دیگر. حل تمرین جزوه،
   فعالیت کلاسی، کوییز یا تمرین تألیفی هیچ‌کدام این شمارش را تکان نمی‌دهد. */
function officialHwStatus(){
  var m = EX_SOURCES.official;
  var probs = (typeof ASSIGNMENT !== "undefined" && ASSIGNMENT.problems) ? ASSIGNMENT.problems : [];
  var done = 0;
  if(typeof a1Status === "function"){
    probs.forEach(function(p){ if(a1Status(p.id) === "mastered") done++; });
  }
  return {
    provided: m.available,
    total: probs.length,
    done: done,
    /* پوشش نسبت به دامنهٔ فعال مسیر هنوز «معلوم» نیست و در ادامه صریح گزارش می‌شود */
    coverageKnown: false,
    label: m.label,
    doc: m.doc
  };
}

/* آنچه تمرین رسمی از دامنهٔ فعال مسیر پوشش نمی‌دهد.
   COVERAGE.notCovered خودش این را فهرست کرده؛ اینجا فقط بازگو می‌شود. */
function officialGaps(){
  if(typeof COVERAGE === "undefined" || !COVERAGE.notCovered) return [];
  return COVERAGE.notCovered;
}

/* تنها راه دسترسی به پرسش‌های یک واحد.
   دو فهرست پشت صحنه وجود دارد (path-srv و questions-extra) ولی هیچ
   رندرکننده یا آزمونی مستقیم سراغشان نمی‌رود. */
function unitQuestions(u){
  var extra = (typeof EXTRA_Q !== "undefined" && EXTRA_Q[u.id]) ? EXTRA_Q[u.id] : [];
  return (u.srcQ || []).concat(extra);
}

/* پرسش‌های یک واحد، دسته‌بندی‌شده بر اساس منشأ و به ترتیب مصوب. */
function groupedQuestions(u){
  var by = {};
  unitQuestions(u).forEach(function(q){ (by[q.src] = by[q.src] || []).push(q); });
  return Object.keys(by)
    .sort(function(a,b){ return srcMeta(a).order - srcMeta(b).order; })
    .map(function(id){ return {src:id, meta:srcMeta(id), items:by[id]}; });
}

/* شواهد یک واحد مسیر، از دفتر شواهد موجود.
   واحد خودش هدف نیست؛ هدف‌ها همان مبحث‌های نگاشت‌شدهٔ آن‌اند. */
function unitEvidence(u){
  var out = [];
  (u.topics || []).forEach(function(tid){
    if(typeof evidenceSummary !== "function") return;
    var sum = evidenceSummary(tid);
    var t = (typeof TOPICS !== "undefined") ? TOPICS.filter(function(x){ return x.id===tid; })[0] : null;
    out.push({ id:tid, name: t ? t.name : tid, tokens: sum.tokens, unaided: sum.unaidedTokens });
  });
  return { targets: out };
}

/* شمارش اقلام مسیر به تفکیک منشأ *//* شمارش اقلام مسیر به تفکیک منشأ */
function pathSrcCounts(){
  var c = {};
  PATH_SRV.units.forEach(function(u){
    unitQuestions(u).forEach(function(q){ c[q.src] = (c[q.src]||0) + 1; });
  });
  return c;
}

function renderOfficialHw(){
  var el = $("#officialHw");
  if(!el) return;
  var st = officialHwStatus();
  var gaps = officialGaps();
  el.innerHTML =
    '<div class="bench"><header><h4>'+esc(st.label)+'</h4>'+
      '<span class="tag">'+fa(st.done)+' / '+fa(st.total)+' حل‌شده</span></header>'+
    '<div class="pad">'+
      '<p class="bd" style="margin:0">تمرین سری اول استاد با <b>'+fa(st.total)+' مسئله</b> در سامانه هست و '+
        'متن مسائل عیناً از <span class="en">'+esc(st.doc)+'</span> استخراج شده است. '+
        '<a href="#v-a1">رفتن به حل عمیق ۱۱ مسئله ←</a></p>'+
      '<div class="note" style="margin:12px 0 0"><span class="lbl">پوشش نسبت به این مسیر</span>'+
        'حل این تمرین <b>به‌معنای پوشش دامنهٔ فعال نیست</b>. تمرین سری اول دربارهٔ متغیر تصادفی تکی تا سطح '+
        'CDF و PDF است و این موضوعات از دامنهٔ مسیر را اصلاً لمس نمی‌کند:'+
        '<ul style="margin:6px 0 0;padding-inline-start:18px;font-size:13.2px">'+
        gaps.slice(0,4).map(function(g){ return '<li>'+g.t+'</li>'; }).join("")+
        '</ul></div>'+
    '</div></div>';
  typeset(el);
}

function renderSrcLegend(){
  var el = $("#srcLegend");
  if(!el) return;
  var ids = Object.keys(EX_SOURCES).sort(function(a,b){ return EX_SOURCES[a].order - EX_SOURCES[b].order; });
  var counts = pathSrcCounts();
  el.innerHTML = '<table class="tbl"><thead><tr><th>منشأ</th><th>در این مسیر</th><th>معنا</th><th>مبنای تشخیص</th></tr></thead><tbody>'+
    ids.map(function(id){
      var m = EX_SOURCES[id];
      var n = m.available ? (counts[id]||0) : null;
      return '<tr>'+
        '<td>'+srcChip(id,{full:true})+'</td>'+
        '<td style="font-family:var(--mono);font-size:12.5px">'+
          (n===null ? '<span style="color:var(--warn)">ارائه نشده</span>' : fa(n)+' قلم')+'</td>'+
        '<td style="font-size:13.2px">'+esc(m.desc)+'</td>'+
        '<td style="font-size:12.6px;color:var(--ink-2)">'+esc(m.basis)+'</td>'+
      '</tr>';
    }).join("")+'</tbody></table>';
}
