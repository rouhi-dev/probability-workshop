"use strict";
/* ---------- active learning path: single random variable ---------- */

/* وضعیت یک واحد از مسیر، از روی همان مدل تسلطِ موجود ساخته می‌شود.
   واحدی که هنوز هیچ آزمون یا تمرینی در بانک ندارد، عمداً «بدون سنجش»
   گزارش می‌شود و سبز نمی‌شود — تسلطِ جعلی بدتر از نبودِ سنجش است. */
function pathStatusOf(u){
  if(!u.topics || !u.topics.length) return "nobank";
  var sts = u.topics.map(statusOf);
  if(sts.indexOf("practice")>=0) return "practice";
  if(sts.every(function(s){ return s==="mastered"; })) return "mastered";
  if(sts.every(function(s){ return s==="todo"; })) return "todo";
  return "learning";
}
var PATHLAB = {todo:"شروع‌نشده", learning:"در حال یادگیری", practice:"نیازمند تمرین بیشتر",
               mastered:"تسلط", nobank:"بدون سنجش در بانک"};
var PATHPILL = {todo:"", learning:"d", practice:"mid", mastered:"ok", nobank:""};

function pathCounts(){
  var c = {todo:0, learning:0, practice:0, mastered:0, nobank:0};
  PATH_SRV.units.forEach(function(u){ c[pathStatusOf(u)]++; });
  return c;
}

function renderPathMeta(){
  var m = PATH_SRV.meta, el = $("#pathMeta");
  if(!el) return;
  el.innerHTML =
    '<div class="bench"><header><h4>مرز دامنه — راستی‌آزمایی‌شده روی خودِ جزوه</h4>'+
      '<span class="tag">PDF '+fa(m.startPdf)+'–'+fa(m.endPdf)+'</span></header>'+
    '<div class="pad">'+
      '<table class="tbl"><tbody>'+
      '<tr><td style="width:92px"><b>آغاز</b></td><td>صفحهٔ PDF <b>'+fa(m.startPdf)+'</b> — '+m.startNote+'</td></tr>'+
      '<tr><td><b>پایان</b></td><td>صفحهٔ PDF <b>'+fa(m.endPdf)+'</b> — '+m.endNote+'</td></tr>'+
      '<tr><td><b>بیرون از دامنه</b></td><td>'+esc(m.excluded)+'</td></tr>'+
      '<tr><td><b>راستی‌آزمایی</b></td><td style="color:var(--ink-2)">'+esc(m.verified)+'</td></tr>'+
      '</tbody></table>'+
      '<div class="note" style="margin-top:12px"><span class="lbl">تصحیح دامنه</span>'+esc(m.correction)+'</div>'+
    '</div></div>';
}

function renderPathUnits(){
  var el = $("#pathUnits");
  if(!el) return;
  el.innerHTML = PATH_SRV.units.map(function(u){
    var st = pathStatusOf(u);
    var cites = u.cites.map(function(c){
      return '<div style="margin-top:4px"><span class="pill">'+esc(c.l)+'</span> '+
             '<span style="font-family:var(--mono);font-size:12px;color:var(--ink-2)"><bdi>'+c.at+'</bdi></span></div>';
    }).join("");
    var groups = groupedQuestions(u);
    var qs = groups.length
      ? groups.map(function(g){
          return '<div class="qgroup" data-src="'+g.src+'" style="margin-top:9px">'+
            '<div style="display:flex;align-items:baseline;gap:7px;flex-wrap:wrap">'+
              srcChip(g.src,{full:true})+
              '<span style="font-family:var(--mono);font-size:11px;color:var(--muted)">'+fa(g.items.length)+' پرسش</span>'+
            '</div>'+
            '<ul style="margin:4px 0 0;padding-inline-start:18px;font-size:13px">'+
            g.items.map(function(q){
              /* عدد برهنه در انتهای رشتهٔ راست‌به‌چپ با متن لاتینِ بعدی به‌هم می‌چسبد؛ هر دو ایزوله می‌شوند. */
              var head = '<b>'+esc(q.s)+' · پرسش <bdi>'+q.q+'</bdi></b>';
              var loc  = ' <span style="font-family:var(--mono);font-size:11.5px;color:var(--muted)"><bdi>'+esc(q.at)+'</bdi></span>';
              /* پرسش تألیفی سندی برای مراجعه ندارد، پس متن کاملش باید اینجا بیاید. */
              var body = q.text ? '<div class="qtext" style="margin:3px 0 0;color:var(--ink-2)">'+q.text+'</div>' : '';
              return '<li class="srcq">'+head+loc+body+'</li>';
            }).join("")+'</ul></div>';
        }).join("")
      : '<p class="bd" style="color:var(--muted);margin:4px 0 0">— در منابع موجود تمرینی برای این واحد ثبت نشده است.</p>';
    /* شواهد واقعی از دفتر شواهد، به تفکیک توکنِ مستقل — نه شمارش رکورد. */
    var ev = unitEvidence(u);
    var evTxt = ev.targets.length
      ? ev.targets.map(function(t){
          return '<span class="pill'+(t.tokens?' d':'')+'">'+esc(t.name)+': '+fa(t.tokens)+' شاهد مستقل'+
                 (t.unaided?('، '+fa(t.unaided)+' بدون کمک'):'')+'</span>';
        }).join(" ")
      : '<span style="color:var(--muted);font-size:13px">— این واحد هنوز هدفی در دفتر شواهد ندارد.</span>';
    var bankKeys = (u.bank.quizzes||[]).concat(u.bank.exercises||[]);
    var bank = bankKeys.length
      ? bankKeys.map(function(k){
          return srcChip(bankSrcOf(k))+' <span style="font-family:var(--mono);font-size:12px">'+esc(k)+'</span>';
        }).join(" · ")
      : '<span style="color:var(--muted);font-size:13px">— هیچ آزمون یا تمرینی در بانک به این واحد وصل نیست.</span>';
    var pres = u.pre.length
      ? u.pre.map(function(p){
          var pr = PREREQS.filter(function(x){ return x.id===p; })[0];
          return '<span class="pill">'+(pr?esc(pr.n):esc(p))+'</span>';
        }).join(" ")
      : '<span style="color:var(--muted);font-size:13px">—</span>';

    return '<div class="ex" id="pu-'+u.id+'">'+
      '<div class="hd">'+
        '<span class="id">'+fa(u.n)+'</span>'+
        '<b style="font-size:15px">§'+u.sec+' · '+u.t+'</b>'+
        '<span class="st">'+
          '<span class="pill" style="font-family:var(--mono)">PDF '+fa(u.from)+'–'+fa(u.to)+'</span> '+
          '<span class="pill '+PATHPILL[st]+'">'+PATHLAB[st]+'</span>'+
        '</span>'+
      '</div>'+
      '<div class="bd">'+
        slideFor(u.id)+
        '<b>مفاهیم:</b><ul style="margin:4px 0 0;padding-inline-start:18px;font-size:13.4px">'+
          u.concepts.map(function(c){ return '<li>'+c+'</li>'; }).join("")+'</ul>'+
        '<div style="margin-top:8px"><b>اثبات‌های این واحد:</b> '+
          u.proofs.map(function(p){ return '<span class="pill d">'+p+'</span>'; }).join(" ")+'</div>'+
        '<div style="margin-top:8px"><b>پیش‌نیاز ریاضی:</b> '+pres+'</div>'+
        '<div style="margin-top:8px"><b>پرسش‌های این واحد، به تفکیک منشأ:</b>'+qs+'</div>'+
        '<div style="margin-top:8px"><b>سنجش متصل به این واحد:</b> '+bank+'</div>'+
        '<div style="margin-top:8px"><b>شواهد ثبت‌شده:</b> '+evTxt+'</div>'+
        '<div style="margin-top:8px"><b>منابع:</b>'+cites+'</div>'+
        '<div class="note" style="margin-top:10px"><span class="lbl">معیار عبور</span>'+u.evidence+'</div>'+
      '</div>'+
    '</div>';
  }).join("");
  typeset(el);
}

/* اسلاید بصری یک واحد. اگر اسلایدی نباشد، چیزی رندر نمی‌شود. */
function slideFor(uid){
  var sl = null;
  for(var i=0;i<SLIDES.length;i++){ if(SLIDES[i].u===uid){ sl = SLIDES[i]; break; } }
  if(!sl) return "";
  return '<figure class="slide" style="margin:0 0 14px">'+
    '<div class="bench" style="margin:0">'+
      '<header><h4>'+esc(sl.t)+'</h4><span class="tag">SLIDE</span></header>'+
      '<div class="pad">'+
        '<p style="margin:0 0 10px;font-size:14.6px">'+sl.big+'</p>'+
        '<div class="slidefig" style="background:var(--surface-2);border:1px solid var(--line);border-radius:9px;padding:8px">'+
          sl.svg+
        '</div>'+
        '<figcaption style="margin:9px 0 0;font-size:13.2px;color:var(--ink-2)"><b>خواندن شکل:</b> '+sl.read+'</figcaption>'+
        '<p style="margin:7px 0 0;font-size:13.2px;color:var(--warn)"><b>دام رایج:</b> '+sl.trap+'</p>'+
      '</div>'+
    '</div></figure>';
}

function renderPathDeferred(){
  var el = $("#pathDeferred");
  if(!el) return;
  el.innerHTML = '<table class="tbl"><thead><tr><th>مورد</th><th>چرا بیرون از این مسیر است</th><th>جای آن در جزوه</th></tr></thead><tbody>'+
    PATH_SRV.deferred.map(function(d){
      return '<tr><td><b>'+esc(d.q)+'</b></td><td style="font-size:13.4px">'+d.why+'</td>'+
             '<td style="font-family:var(--mono);font-size:12px;color:var(--ink-2)">'+esc(d.at)+'</td></tr>';
    }).join("")+'</tbody></table>';
  typeset(el);
}

function renderPathLegend(){
  var el = $("#pathLegend");
  if(!el) return;
  el.innerHTML = Object.keys(PATH_SRV.labels).map(function(k){
    return '<div style="margin-top:6px"><span class="pill">'+esc(k)+'</span> '+
           '<span style="font-size:13px;color:var(--ink-2)">'+esc(PATH_SRV.labels[k])+'</span></div>';
  }).join("");
}

function renderPathKpi(){
  var el = $("#pathKpi");
  if(!el) return;
  var c = pathCounts(), n = PATH_SRV.units.length;
  var cells = [
    {n:fa(n), l:"واحد در دامنه"},
    {n:fa(PATH_SRV.meta.endPdf - PATH_SRV.meta.startPdf + 1), l:"صفحهٔ جزوه"},
    {n:fa(c.mastered), l:"تسلط"},
    {n:fa(c.nobank), l:"بدون سنجش در بانک"}
  ];
  el.innerHTML = cells.map(function(k){
    return '<div class="kpi"><div class="n">'+k.n+'</div><div class="l">'+k.l+'</div></div>';
  }).join("");
}

function renderPath(){
  renderPathMeta(); renderPathKpi(); renderPathUnits(); renderPathDeferred();
  renderPathLegend(); renderOfficialHw(); renderSrcLegend();
}
