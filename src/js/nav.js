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
  {g:"درس‌ها"},
  {id:"v-l1",  t:"۱ · آزمایش، فضای نمونه، پیشامد", topics:["exp","event","sigma"]},
  {id:"v-q",   t:"پرسش استاد · ناپیوستگی و CDF", topics:["cdf"]},
  {lock:true, t:"۲ · اصول کلموگروف و قضیه‌ها"},
  {lock:true, t:"۳ · احتمال شرطی"},
  {lock:true, t:"۴ · استقلال"},
  {lock:true, t:"۵ · احتمال کل و بیز"}
];
function renderNav(){
  var cur = location.hash.replace("#","") || "v-dash";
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
  $$(".view").forEach(function(v){ v.hidden = (v.id!==cur); });
  var lockedNote = $("#rail").querySelectorAll("a.locked");
  Array.prototype.forEach.call(lockedNote, function(a){
    a.addEventListener("click", function(ev){ ev.preventDefault(); });
  });
}
