"use strict";
/* ---------- readiness view ---------- */

var READY_STATE_CLASS = {
  notAssessed: "", emerging: "learning", developing: "practice",
  proficient: "mastered", durable: "mastered"
};
var READY_CONF_FA = { none:"بدون شاهد", low:"کم", moderate:"متوسط", high:"زیاد" };
var READY_REC_FA  = { none:"—", fresh:"تازه", aging:"رو به کهنگی", stale:"کهنه" };
var READY_WEIGHT_FA = { core:"هستهٔ آزمون", standard:"متعارف", peripheral:"حاشیه‌ای", unweighted:"وزن نامعلوم" };

function renderReadiness(){
  var host = $("#readyHead");
  if(!host) return;
  seedDemand();
  var r = readinessReport();
  var c = r.coverage;

  /* The headline is a pointer at one gap, in one sentence, with no taxonomy. */
  host.innerHTML =
    '<div class="quiz" style="background:var(--surface-2)">' +
      '<b style="font-size:15px">' + esc(r.headline) + '</b>' +
      (c.scopeUnconfirmed ? '<p style="margin:8px 0 0;color:var(--muted);font-size:13px">' +
        'دامنهٔ آزمون هنوز تأیید نشده است؛ ' + fa(c.scopeUnconfirmed) +
        ' سلول با فرض «در دامنه» شمرده شده‌اند. تا وقتی تأیید نشود، وزن‌ها نامعلوم می‌مانند.' +
        '</p>' : '') +
    '</div>';

  /* Coverage: counted over cells, with distinct trials reported beside it so one
     attempt spanning several cells cannot read as several probes. */
  var cov = $("#readyCoverage");
  if(cov){
    cov.innerHTML =
      '<div class="viewhead" style="margin-top:22px"><h3>۱ · پوشش</h3>' +
      '<p class="lede">چه مقدار از دامنه اصلاً سنجیده شده است. این عدد دربارهٔ شما نیست — دربارهٔ برنامه است.</p></div>' +
      '<div id="readyCovGrid" class="row" style="gap:10px;flex-wrap:wrap">' +
        covCard("سلول‌های دامنه", c.cells) +
        covCard("سنجیده‌شده", c.covered) +
        covCard("سنجیده‌نشده", c.uncovered) +
        covCard("تلاش‌های مستقل", c.distinctTokens) +
        covCard("جداشدنی نیست", c.byIsolation.unisolable) +
      '</div>' +
      (c.coveredBySharedAttribution ?
        '<p style="margin:10px 0 0;color:var(--muted);font-size:13px">' +
        fa(c.coveredBySharedAttribution) + ' سلول فقط از راه شاهد مشترک پوشش دارند؛ ' +
        'شاهدشان به گروه تعلق دارد، نه به تک‌تکشان.</p>' : '');
  }

  var tbl = $("#readyTable");
  if(!tbl) return;
  var rows = r.performance.rows.slice().sort(function(a,b){
    return (READY_WEIGHT_ORDER[b.weight]||0) - (READY_WEIGHT_ORDER[a.weight]||0);
  });
  tbl.innerHTML =
    '<div class="viewhead" style="margin-top:22px"><h3>۲ · عملکرد</h3>' +
    '<p class="lede">آنجا که شاهدی هست، شاهد چه می‌گوید. ستون «اطمینان» عمداً عدد نیست: ' +
    'با چند تلاش، هر عددی دقتِ کاذب است.</p></div>' +
    '<div class="ex"><table style="width:100%;border-collapse:collapse;font-size:13px">' +
    '<thead><tr>' + ["مبحث","جایگاه در آزمون","وضعیت","اطمینان","تازگی"].map(function(h){
      return '<th style="text-align:right;padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted);font-weight:500">'+h+'</th>';
    }).join("") + '</tr></thead><tbody>' +
    rows.map(function(x){
      return '<tr>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line)">' +
          '<span class="dot ' + (READY_STATE_CLASS[x.state]||"") + '"></span> ' + esc(x.title) +
          (x.ceiling === "group" ? ' <span style="color:var(--muted)">(سقف گروهی)</span>' : '') + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted)">' + (READY_WEIGHT_FA[x.weight]||x.weight) + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line)">' + esc(x.label) + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted)">' + (READY_CONF_FA[x.confidence]||x.confidence) + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted)">' + (READY_REC_FA[x.recency]||x.recency) + '</td>' +
      '</tr>';
    }).join("") +
    '</tbody></table></div>';
  typeset(tbl);
}

var READY_WEIGHT_ORDER = { core:4, unweighted:3, standard:2, peripheral:1 };

function covCard(label, n){
  return '<div style="flex:1 1 120px;min-width:110px;background:var(--surface-1);border-radius:8px;padding:11px 13px">' +
    '<div style="font-size:12px;color:var(--muted)">' + label + '</div>' +
    '<div style="font-size:22px;font-weight:500;margin-top:3px">' + fa(n) + '</div></div>';
}
