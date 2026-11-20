"use strict";
/* ---------- revision queue & history view ---------- */

var REV_TYPE_COLOR = {
  coverage: "var(--warn)", remediation: "var(--bad)",
  transfer: "var(--accent)", retention: "var(--good)"
};
var HIST_PROV_FA = {
  observed: "مشاهده‌شده", inferred: "استنباط‌شده",
  confirmed: "تأییدشده", disputed: "مورد اعتراض"
};

function faDate(iso){
  if(!iso) return "—";
  try{
    return new Intl.DateTimeFormat("fa-IR", {
      month:"short", day:"numeric", hour:"2-digit", minute:"2-digit"
    }).format(new Date(iso));
  }catch(e){ return iso.slice(0, 16); }
}

/* Internal identifiers stay internal: the learner sees the name of the thing,
   not the key it is filed under. */
function topicName(id){
  if(typeof TOPICS === "undefined") return id;
  var t = TOPICS.filter(function(x){ return x.id === id; })[0];
  return t ? t.name : id;
}
function itemLabel(itemId){
  var bits = String(itemId || "").split(":");
  if(bits[0] === "ex")   return "تمرین " + fa(bits[1] || "");
  if(bits[0] === "a1")   return "مسئلهٔ " + fa(String(bits[1] || "").replace(/^p/, ""));
  if(bits[0] === "quiz") return "پرسش " + fa((+bits[2] || 0) + 1);
  return itemId;
}

function renderHistory(){
  var host = $("#revQueue");
  if(!host) return;
  seedDemand();

  /* findings first: a pattern the learner should be told, not left to infer */
  var fHost = $("#histFindings");
  if(fHost){
    var f = historyFindings();
    fHost.innerHTML = f.length ? f.map(function(x){
      return '<div class="quiz" style="background:var(--surface-2);border-right:3px solid var(--warn)">' +
        '<p style="margin:0;font-size:13px">' + esc(x.text) + '</p></div>';
    }).join("") : "";
  }

  var sum = revisionSummary();
  var q = revisionQueue().slice(0, 12);
  host.innerHTML =
    '<div class="viewhead" style="margin-top:18px"><h3>صف بازبینی</h3>' +
    '<p class="lede">' + fa(sum.due) + ' مورد اکنون سررسید است از ' + fa(sum.total) + ' مبحث. ' +
    'نوع هر مورد می‌گوید چرا پیشنهاد شده.</p></div>' +
    '<div class="ex"><table style="width:100%;border-collapse:collapse;font-size:13px"><tbody>' +
    q.map(function(r){
      var due = r.dueIn <= 0
        ? '<b style="color:var(--warn)">اکنون</b>'
        : 'تا ' + fa(Math.ceil(r.dueIn)) + ' روز دیگر';
      return '<tr>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line)">' +
          '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:' +
          (REV_TYPE_COLOR[r.type] || "var(--muted)") + ';margin-left:7px"></span>' +
          esc(r.title) + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted)">' +
          REVISION_FA[r.type] + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);color:var(--muted)">' +
          esc(r.reason) + '</td>' +
        '<td style="padding:7px 9px;border-bottom:1px solid var(--line);white-space:nowrap">' + due + '</td>' +
      '</tr>';
    }).join("") +
    '</tbody></table></div>';

  var sHost = $("#histSummary");
  if(sHost){
    var h = historySummary();
    sHost.innerHTML =
      '<div class="viewhead" style="margin-top:22px"><h3>تاریخچه</h3>' +
      '<p class="lede">' + (h.attempts ? 'از ' + faDate(h.first) + ' تاکنون.' : 'هنوز تلاشی ثبت نشده است.') + '</p></div>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap">' +
        covCard("تلاش", h.attempts) +
        covCard("بدون کمک", h.unaided) +
        covCard("با کمک", h.assisted) +
        covCard("شرایط آزمون", h.examLike) +
        covCard("پاسخ دیده‌شده", h.solutionsRevealed) +
        covCard("قضاوت استنباطی", h.inferredJudgements) +
      '</div>';
  }

  var lHost = $("#histList");
  if(!lHost) return;
  var rows = historyRows({ limit: 40 });
  lHost.innerHTML = rows.length
    ? '<div class="ex" style="margin-top:14px">' + rows.map(function(r){
        var marks = [];
        if(r.solutionSeen) marks.push('<span style="color:var(--bad)">پاسخ دیده شد</span>');
        else if(!r.unaided) marks.push('<span style="color:var(--warn)">با ' + fa(r.hints) + ' راهنمایی</span>');
        else marks.push('<span style="color:var(--good)">بدون کمک</span>');
        if(r.examLike) marks.push('شرایط آزمون');
        if(r.captureShortfall) marks.push('<span style="color:var(--muted)">بدون متن برای تحلیل</span>');
        var disputed = r.observations.some(function(o){ return o.provenance === PROV.DISPUTED; });
        return '<div style="padding:9px 0;border-bottom:1px solid var(--line)">' +
          '<div class="row" style="justify-content:space-between;gap:8px;flex-wrap:wrap">' +
            '<b style="font-size:13px">' + esc(itemLabel(r.itemId)) + '</b>' +
            '<span style="font-size:12px;color:var(--muted)">' + faDate(r.at) + '</span>' +
          '</div>' +
          '<div style="font-size:12px;color:var(--muted);margin-top:3px">' + marks.join(" · ") +
            (r.targets.length ? ' · مباحث: ' + r.targets.map(function(t){ return esc(topicName(t)); }).join("، ") : '') +
            (disputed ? ' · <span style="color:var(--accent)">' + HIST_PROV_FA.disputed + '</span>' : '') +
          '</div></div>';
      }).join("") + '</div>'
    : '';
}
