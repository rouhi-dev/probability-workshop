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
   هیچ مسیری در این سامانه نمی‌تواند این را «انجام‌شده» کند، چون هیچ قلمی از این
   دسته وجود ندارد. تمرین جزوه، فعالیت کلاسی و کوییز هیچ‌کدام جایگزین آن نیستند. */
function officialHwStatus(){
  var m = EX_SOURCES.official;
  var items = [];   /* عمداً خالی — هیچ فایلی ارائه نشده است */
  return {
    provided: m.available,
    total: items.length,
    done: 0,
    coverageKnown: false,
    label: m.label,
    emptyState: m.emptyState,
    emptyHint: m.emptyHint
  };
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

/* شمارش اقلام مسیر به تفکیک منشأ */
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
  var s = officialHwStatus();
  el.innerHTML =
    '<div class="bench"><header><h4>'+esc(s.label)+'</h4>'+
      '<span class="tag">ارائه نشده</span></header>'+
    '<div class="pad">'+
      '<p class="bd" style="margin:0"><b>'+esc(s.emptyState)+'</b></p>'+
      '<p class="bd" style="color:var(--ink-2);margin:8px 0 0">'+esc(s.emptyHint)+'</p>'+
    '</div></div>';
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
