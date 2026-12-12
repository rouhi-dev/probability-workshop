"use strict";
/* ---------- nav ---------- */
var NAV = [
  {g:"مسیر فعال"},
  {id:"v-path", t:"متغیر تصادفی تکی → پیش از بردار تصادفی", path:true},
  {g:"مرور کلی"},
  {id:"v-dash", t:"داشبورد"},
  {id:"v-road", t:"نقشهٔ راه ۱۴ روزه"},
  {id:"v-map",  t:"نقشهٔ وابستگی مفاهیم"},
  {id:"v-thm",  t:"فهرست اثبات‌ها"},
  {id:"v-pre",  t:"پیش‌نیازهای ریاضی"},
  {id:"v-ready",t:"آمادگی آزمون"},
  {id:"v-hist", t:"بازبینی و تاریخچه"},
  {g:"تمرین سری اول"},
  {id:"v-a1",   t:"حل عمیق ۱۱ مسئله", a1:true},
  {id:"v-exam", t:"آزمون تمرینی"},
  {g:"درس‌ها"},
  {id:"v-l1",  t:"۱ · آزمایش، فضای نمونه، پیشامد", topics:["exp","event","sigma"]},
  {id:"v-q",   t:"پرسش استاد · ناپیوستگی و CDF", topics:["cdf"]},
  {id:"v-l2",  t:"۲ · اصول کلموگروف و قضیه‌ها", topics:["axiom","thms"]},
  {id:"v-l3",  t:"۳ · احتمال شرطی و قاعدهٔ زنجیره‌ای", topics:["cond","chain"]},
  {id:"v-l4",  t:"۴ · استقلال", topics:["indep"]},
  {id:"v-l5",  t:"۵ · احتمال کل و قضیهٔ بیز", topics:["total","bayes"]},
  {id:"v-l6",  t:"۶ · آزمایش‌های تکراری و دوجمله‌ای", topics:["rep"]},
  {id:"v-l7",  t:"۷ · متغیر تصادفی به‌عنوان نگاشت", topics:["rv"]},
  {id:"v-l8",  t:"۸ · PMF، PDF و متغیرهای آمیخته", topics:["pmf","pdf","mix"]}
];
function renderNav(){
  var cur = viewIdFromHash();
  if(cur === "v-a1w") cur = "v-a1";   /* میزکار مسئله، زیرمجموعهٔ تمرین است */
  var h = NAV.map(function(n){
    if(n.g) return '<div class="grp">'+n.g+'</div>';
    if(n.lock) return '<a class="locked" title="پس از نمایش تسلط در درس قبل باز می‌شود"><span class="dot"></span>'+n.t+' 🔒</a>';
    var dot="";
    if(n.path){
      var pc = pathCounts();
      dot = pc.mastered===PATH_SRV.units.length ? " mastered"
          : pc.practice>0 ? " practice"
          : (pc.learning>0 || pc.mastered>0) ? " learning" : " todo";
    }
    if(n.a1){
      var ms = ASSIGNMENT.problems.filter(function(x){ return a1Status(x.id)==="mastered"; }).length;
      var any = ASSIGNMENT.problems.some(function(x){ return a1Status(x.id)!=="todo"; });
      dot = ms===ASSIGNMENT.problems.length ? " mastered" : (any ? " learning" : "");
    }
    if(n.topics){
      var sts = n.topics.map(statusOf);
      var worst = sts.indexOf("todo")>=0 ? (sts.every(function(s){return s==="todo";})?"todo":"learning")
                : sts.indexOf("practice")>=0 ? "practice"
                : sts.every(function(s){return s==="mastered";}) ? "mastered" : "learning";
      dot = ' '+worst;
    }
    return '<a href="#'+n.id+'" class="'+(n.id===cur?"on":"")+'"><span class="dot'+dot+'"></span>'+n.t+'</a>';
  }).join("");
  $("#rail").innerHTML = h;
  var shown = viewIdFromHash();
  $$(".view").forEach(function(v){ v.hidden = (v.id!==shown); });
  var lockedNote = $("#rail").querySelectorAll("a.locked");
  Array.prototype.forEach.call(lockedNote, function(a){
    a.addEventListener("click", function(ev){ ev.preventDefault(); });
  });
}
