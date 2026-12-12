"use strict";
/* ============================================================
   اسلاید آموزشی بصری برای هر واحد مسیر.
   هر اسلاید یک شکل SVG دارد که با توکن‌های تم رنگ می‌گیرد،
   پس در حالت روشن و تیره هر دو خوانا می‌ماند.
   ============================================================ */

var SLIDES = [
{u:"u1", t:"متغیر تصادفی یک تابع است، CDF حافظهٔ آن",
 big:"\\(X\\) عددی تصادفی نیست؛ یک <b>تابع</b> از فضای نمونه به محور حقیقی است. هر آنچه از \\(X\\) می‌دانیم در \\(F_X\\) فشرده می‌شود.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='نگاشت فضای نمونه به محور حقیقی و تابع توزیع تجمعی پلکانی'>"+
   "<ellipse cx='95' cy='80' rx='72' ry='52' fill='var(--cont-soft)' stroke='var(--cont)'/>"+
   "<text x='95' y='24' text-anchor='middle' font-size='13' fill='var(--cont)'>&#937;</text>"+
   "<circle cx='70' cy='62' r='4' fill='var(--ink)'/><circle cx='105' cy='88' r='4' fill='var(--ink)'/><circle cx='78' cy='105' r='4' fill='var(--ink)'/>"+
   "<path d='M74 62 Q170 40 236 66' stroke='var(--cont)' fill='none' marker-end='url(#ar1)'/>"+
   "<path d='M109 88 Q175 86 236 86' stroke='var(--cont)' fill='none' marker-end='url(#ar1)'/>"+
   "<path d='M82 105 Q165 124 236 106' stroke='var(--cont)' fill='none' marker-end='url(#ar1)'/>"+
   "<defs><marker id='ar1' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--cont)'/></marker></defs>"+
   "<line x1='240' y1='86' x2='248' y2='86' stroke='var(--line-2)'/>"+
   "<text x='262' y='40' font-size='12' fill='var(--muted)'>&#8477;</text>"+
   "<line x1='250' y1='150' x2='500' y2='150' stroke='var(--ink-2)'/>"+
   "<polyline points='250,150 290,150 290,128 330,128 330,96 370,96 370,60 500,60' fill='none' stroke='var(--disc)' stroke-width='2'/>"+
   "<circle cx='290' cy='128' r='3' fill='var(--disc)'/><circle cx='330' cy='96' r='3' fill='var(--disc)'/><circle cx='370' cy='60' r='3' fill='var(--disc)'/>"+
   "<line x1='250' y1='60' x2='500' y2='60' stroke='var(--line-2)' stroke-dasharray='3 3'/>"+
   "<text x='243' y='64' text-anchor='end' font-size='11' fill='var(--muted)'>1</text>"+
   "<text x='243' y='154' text-anchor='end' font-size='11' fill='var(--muted)'>0</text>"+
   "<text x='505' y='150' font-size='12' fill='var(--muted)'>x</text>"+
   "<text x='380' y='40' font-size='12' fill='var(--disc)'>F_X(x)</text></svg>",
 read:"سمت راست: هر برون‌دادِ \\(\\xi\\) به یک عدد می‌رود. سمت چپ: \\(F_X\\) ناکاهشی است، از ۰ شروع و به ۱ می‌رسد، و در هر جرم نقطه‌ای یک <b>پرش</b> دارد که ارتفاعش دقیقاً \\(P\\{X=x\\}\\) است.",
 trap:"\\(F\\) از <b>راست</b> پیوسته است نه از چپ. نقطهٔ تو‌پُر بالای پرش است، نه پایین آن."},

{u:"u2", t:"تبدیل متغیر: چند ریشه، چند سهم",
 big:"برای \\(Y=g(X)\\) هر ریشهٔ معادلهٔ \\(g(x)=y\\) سهم خودش را به \\(f_Y(y)\\) می‌دهد؛ شیب تند سهم را کوچک می‌کند.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='منحنی g ایکس و سه ریشه برای یک مقدار ثابت ایگرگ'>"+
   "<line x1='60' y1='175' x2='490' y2='175' stroke='var(--ink-2)'/><line x1='60' y1='175' x2='60' y2='25' stroke='var(--ink-2)'/>"+
   "<path d='M70 150 C130 20 180 190 250 95 C310 15 360 170 470 55' fill='none' stroke='var(--cont)' stroke-width='2'/>"+
   "<line x1='60' y1='95' x2='490' y2='95' stroke='var(--warn)' stroke-dasharray='4 3'/>"+
   "<text x='495' y='99' font-size='11' fill='var(--warn)'>y</text>"+
   "<g fill='var(--bad)'><circle cx='157' cy='95' r='4'/><circle cx='250' cy='95' r='4'/><circle cx='393' cy='95' r='4'/></g>"+
   "<g stroke='var(--bad)' stroke-dasharray='2 3'>"+
   "<line x1='157' y1='95' x2='157' y2='175'/><line x1='250' y1='95' x2='250' y2='175'/><line x1='393' y1='95' x2='393' y2='175'/></g>"+
   "<g font-size='11' fill='var(--bad)'><text x='150' y='190'>x&#8321;</text><text x='243' y='190'>x&#8322;</text><text x='386' y='190'>x&#8323;</text></g>"+
   "<text x='300' y='40' font-size='12' fill='var(--cont)'>g(x)</text></svg>",
 read:"خط افقی \\(y\\) منحنی را در سه نقطه قطع کرده است. هر \\(x_i\\) یک جملهٔ \\(f_X(x_i)/|g'(x_i)|\\) می‌سازد و این سه با هم جمع می‌شوند.",
 trap:"اگر \\(g\\) روی یک بازه <b>ثابت</b> باشد، آن بازه یک جرم نقطه‌ای می‌سازد و باید جملهٔ \\(\\delta\\) اضافه شود؛ فرمول مشتق آنجا کار نمی‌کند."},

{u:"u3", t:"چگالی توأم، و سایه‌هایش روی دو محور",
 big:"چگالی کناری همان <b>سایهٔ</b> چگالی توأم روی یک محور است: روی متغیر دیگر انتگرال می‌گیریم.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='ناحیهٔ چگالی توأم و دو چگالی کناری روی محورها'>"+
   "<line x1='110' y1='170' x2='400' y2='170' stroke='var(--ink-2)'/><line x1='110' y1='170' x2='110' y2='30' stroke='var(--ink-2)'/>"+
   "<path d='M130 160 L300 160 L300 50 z' fill='var(--cont-soft)' stroke='var(--cont)'/>"+
   "<text x='225' y='120' font-size='12' fill='var(--cont)'>f_XY(x,y)</text>"+
   "<text x='405' y='174' font-size='12' fill='var(--muted)'>x</text><text x='104' y='26' font-size='12' fill='var(--muted)'>y</text>"+
   "<path d='M130 200 Q215 176 300 200' fill='var(--disc-soft)' stroke='var(--disc)'/>"+
   "<text x='188' y='205' font-size='11' fill='var(--disc)'>f_X(x)</text>"+
   "<path d='M80 160 Q56 105 80 50' fill='var(--warn-soft)' stroke='var(--warn)'/>"+
   "<text x='30' y='108' font-size='11' fill='var(--warn)'>f_Y(y)</text>"+
   "<g stroke='var(--line-2)' stroke-dasharray='2 3'><line x1='130' y1='160' x2='130' y2='196'/><line x1='300' y1='160' x2='300' y2='196'/></g></svg>",
 read:"ناحیهٔ رنگی جایی است که \\(f_{XY}>0\\). سایهٔ پایین \\(f_X\\) است و سایهٔ کنار \\(f_Y\\).",
 trap:"دام اصلی <b>حدود انتگرال</b> است، نه خود انتگرال. روی ناحیهٔ مثلثی، حد \\(y\\) به \\(x\\) وابسته است."},

{u:"u4", t:"شرطی‌کردن یعنی یک برش، بعد نرمال‌سازی",
 big:"\\(f_{Y|X}(y\\mid x)\\) همان برش عمودی چگالی توأم در \\(x\\) است، تقسیم بر مساحت آن برش تا انتگرالش ۱ شود.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='برش عمودی از چگالی توأم و نرمال‌سازی آن'>"+
   "<line x1='60' y1='170' x2='300' y2='170' stroke='var(--ink-2)'/><line x1='60' y1='170' x2='60' y2='30' stroke='var(--ink-2)'/>"+
   "<ellipse cx='175' cy='100' rx='88' ry='52' fill='var(--cont-soft)' stroke='var(--cont)'/>"+
   "<ellipse cx='175' cy='100' rx='52' ry='30' fill='none' stroke='var(--cont)' stroke-dasharray='3 2'/>"+
   "<line x1='215' y1='34' x2='215' y2='170' stroke='var(--bad)' stroke-width='2'/>"+
   "<text x='219' y='46' font-size='11' fill='var(--bad)'>X = x</text>"+
   "<text x='305' y='174' font-size='12' fill='var(--muted)'>x</text>"+
   "<path d='M360 160 Q405 60 450 160' fill='var(--bad-soft)' stroke='var(--bad)'/>"+
   "<line x1='350' y1='160' x2='470' y2='160' stroke='var(--ink-2)'/>"+
   "<text x='368' y='50' font-size='11' fill='var(--bad)'>f_Y|X(y|x)</text>"+
   "<text x='476' y='164' font-size='12' fill='var(--muted)'>y</text>"+
   "<path d='M310 100 L344 100' stroke='var(--ink-2)' marker-end='url(#ar4)'/>"+
   "<defs><marker id='ar4' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--ink-2)'/></marker></defs>"+
   "<text x='312' y='92' font-size='10' fill='var(--muted)'>&#247; f_X(x)</text></svg>",
 read:"برش قرمز خودش چگالی نیست — انتگرالش \\(f_X(x)\\) است. تقسیم بر همان، آن را به یک چگالی واقعی تبدیل می‌کند.",
 trap:"استقلال یعنی <b>شکل</b> این برش با تغییر \\(x\\) عوض نشود. اگر فقط ارتفاعش عوض شود باز هم مستقل‌اند."},

{u:"u5", t:"امید تکرارشونده: اول شرطی، بعد میانگین",
 big:"\\(E\\{E(Y\\mid X)\\}=E(Y)\\). میانگین‌گیری دو مرحله‌ای همان میانگین یک‌مرحله‌ای است.",
 svg:"<svg viewBox='0 0 520 200' role='img' aria-label='نمودار دو مرحله‌ای امید شرطی و سپس میانگین‌گیری روی ایکس'>"+
   "<g font-size='11'>"+
   "<rect x='40' y='40' width='92' height='34' rx='7' fill='var(--cont-soft)' stroke='var(--cont)'/><text x='86' y='62' text-anchor='middle' fill='var(--cont)'>X = x&#8321;</text>"+
   "<rect x='40' y='84' width='92' height='34' rx='7' fill='var(--cont-soft)' stroke='var(--cont)'/><text x='86' y='106' text-anchor='middle' fill='var(--cont)'>X = x&#8322;</text>"+
   "<rect x='40' y='128' width='92' height='34' rx='7' fill='var(--cont-soft)' stroke='var(--cont)'/><text x='86' y='150' text-anchor='middle' fill='var(--cont)'>X = x&#8323;</text>"+
   "<rect x='196' y='40' width='120' height='34' rx='7' fill='var(--disc-soft)' stroke='var(--disc)'/><text x='256' y='62' text-anchor='middle' fill='var(--disc)'>E(Y|x&#8321;)</text>"+
   "<rect x='196' y='84' width='120' height='34' rx='7' fill='var(--disc-soft)' stroke='var(--disc)'/><text x='256' y='106' text-anchor='middle' fill='var(--disc)'>E(Y|x&#8322;)</text>"+
   "<rect x='196' y='128' width='120' height='34' rx='7' fill='var(--disc-soft)' stroke='var(--disc)'/><text x='256' y='150' text-anchor='middle' fill='var(--disc)'>E(Y|x&#8323;)</text>"+
   "<rect x='380' y='84' width='104' height='34' rx='7' fill='var(--good-soft)' stroke='var(--good)'/><text x='432' y='106' text-anchor='middle' fill='var(--good)'>E(Y)</text>"+
   "</g>"+
   "<g stroke='var(--line-2)' marker-end='url(#ar5)'>"+
   "<line x1='136' y1='57' x2='192' y2='57'/><line x1='136' y1='101' x2='192' y2='101'/><line x1='136' y1='145' x2='192' y2='145'/>"+
   "<line x1='320' y1='57' x2='376' y2='95'/><line x1='320' y1='101' x2='376' y2='101'/><line x1='320' y1='145' x2='376' y2='107'/></g>"+
   "<defs><marker id='ar5' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--line-2)'/></marker></defs>"+
   "<text x='348' y='180' text-anchor='middle' font-size='10' fill='var(--muted)'>وزن‌دهی با f_X</text></svg>",
 read:"ستون وسط یک <b>متغیر تصادفی</b> است (چون به \\(X\\) بستگی دارد). مرحلهٔ دوم روی همان میانگین می‌گیرد.",
 trap:"\\(E(Y\\mid X)\\) عدد نیست، تابعی از \\(X\\) است. همین است که اجازه می‌دهد دوباره از آن واریانس بگیریم."},

{u:"u6", t:"ضریب همبستگی همان کسینوس زاویه است",
 big:"اگر متغیرهای مرکزی را بردار ببینیم، \\(\\rho_{XY}=\\cos\\theta\\). پس \\(|\\rho|\\le 1\\) یک حقیقت هندسی است، نه یک فرمول حفظی.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='ابر نقاط با همبستگی مثبت و تعبیر برداری ضریب همبستگی به‌صورت کسینوس زاویه'>"+
   "<line x1='40' y1='170' x2='250' y2='170' stroke='var(--ink-2)'/><line x1='40' y1='170' x2='40' y2='30' stroke='var(--ink-2)'/>"+
   "<g fill='var(--cont)' opacity='.72'>"+
   "<circle cx='70' cy='150' r='3'/><circle cx='88' cy='140' r='3'/><circle cx='96' cy='152' r='3'/><circle cx='112' cy='126' r='3'/>"+
   "<circle cx='124' cy='136' r='3'/><circle cx='138' cy='112' r='3'/><circle cx='150' cy='122' r='3'/><circle cx='162' cy='96' r='3'/>"+
   "<circle cx='176' cy='108' r='3'/><circle cx='190' cy='84' r='3'/><circle cx='204' cy='94' r='3'/><circle cx='218' cy='72' r='3'/>"+
   "<circle cx='104' cy='144' r='3'/><circle cx='168' cy='116' r='3'/><circle cx='200' cy='78' r='3'/></g>"+
   "<line x1='62' y1='158' x2='226' y2='70' stroke='var(--disc)' stroke-width='2' stroke-dasharray='5 3'/>"+
   "<text x='120' y='196' font-size='11' fill='var(--muted)'>&#1575;&#1576;&#1585; &#1606;&#1602;&#1575;&#1591;</text>"+
   "<line x1='330' y1='160' x2='470' y2='160' stroke='var(--cont)' stroke-width='2' marker-end='url(#ar6)'/>"+
   "<line x1='330' y1='160' x2='432' y2='72' stroke='var(--warn)' stroke-width='2' marker-end='url(#ar6b)'/>"+
   "<path d='M372 160 A42 42 0 0 0 358 134' fill='none' stroke='var(--ink-2)'/>"+
   "<text x='378' y='142' font-size='12' fill='var(--ink-2)'>&#952;</text>"+
   "<text x='474' y='164' font-size='11' fill='var(--cont)'>X&#771;</text><text x='436' y='66' font-size='11' fill='var(--warn)'>Y&#771;</text>"+
   "<text x='400' y='196' text-anchor='middle' font-size='11' fill='var(--ink-2)'>&#961; = cos &#952;</text>"+
   "<defs><marker id='ar6' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--cont)'/></marker>"+
   "<marker id='ar6b' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--warn)'/></marker></defs></svg>",
 read:"زاویهٔ کوچک ⇒ \\(\\rho\\) نزدیک ۱. زاویهٔ قائمه ⇒ \\(\\rho=0\\) یعنی <b>ناهمبسته</b>.",
 trap:"زاویهٔ قائمه فقط یعنی وابستگی <b>خطی</b> نیست. \\(Y=X^2\\) با \\(X\\) متقارن، \\(\\rho=0\\) دارد ولی کاملاً وابسته است."},

{u:"u7", t:"نامساوی‌ها: با کمترین اطلاعات، کران بده",
 big:"مارکوف فقط میانگین می‌خواهد، چبیشف میانگین و واریانس. هیچ‌کدام شکل توزیع را نمی‌خواهند — و دقیقاً برای همین شُل‌اند.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='چگالی با دُم سایه‌زده و کران چبیشف در دو طرف میانگین'>"+
   "<line x1='40' y1='168' x2='490' y2='168' stroke='var(--ink-2)'/>"+
   "<path d='M60 168 C150 168 170 40 265 40 C360 40 380 168 470 168' fill='var(--cont-soft)' stroke='var(--cont)' stroke-width='2'/>"+
   "<path d='M60 168 C110 168 128 92 150 70 L150 168 z' fill='var(--bad-soft)' stroke='none'/>"+
   "<path d='M380 70 C402 92 420 168 470 168 L380 168 z' fill='var(--bad-soft)' stroke='none'/>"+
   "<g stroke='var(--bad)' stroke-dasharray='3 3'><line x1='150' y1='40' x2='150' y2='178'/><line x1='380' y1='40' x2='380' y2='178'/></g>"+
   "<line x1='265' y1='32' x2='265' y2='178' stroke='var(--ink-2)'/>"+
   "<g font-size='11'><text x='265' y='194' text-anchor='middle' fill='var(--ink-2)'>m_X</text>"+
   "<text x='150' y='194' text-anchor='middle' fill='var(--bad)'>m&#8722;k&#963;</text>"+
   "<text x='380' y='194' text-anchor='middle' fill='var(--bad)'>m+k&#963;</text></g>"+
   "<text x='265' y='22' text-anchor='middle' font-size='11' fill='var(--bad)'>P(&#1583;&#1615;&#1605;&#8204;&#1607;&#1575;) &#8804; 1/k&#178;</text></svg>",
 read:"هرچه \\(k\\) بزرگ‌تر، دُم کوچک‌تر و کران \\(1/k^2\\) سخت‌گیرتر. برای \\(k\\le 1\\) کران بی‌فایده است چون از ۱ بزرگ‌تر می‌شود.",
 trap:"چبیشف <b>کران</b> است نه مقدار. برای نرمال، احتمال واقعی دُمِ \\(k=2\\) حدود ۰٫۰۵ است در حالی که کران ۰٫۲۵ می‌دهد."},

{u:"u8", t:"سه معنای «مساوی بودن» دو متغیر تصادفی",
 big:"تساوی نقطه‌به‌نقطه قوی‌ترین است، تساوی در توزیع ضعیف‌ترین. پیکان‌ها فقط یک‌طرفه‌اند.",
 svg:"<svg viewBox='0 0 520 200' role='img' aria-label='سه دایرهٔ تودرتو برای تساوی نقطه‌ای، میانگین مربعی و توزیع'>"+
   "<ellipse cx='260' cy='100' rx='230' ry='82' fill='var(--warn-soft)' stroke='var(--warn)'/>"+
   "<ellipse cx='235' cy='100' rx='150' ry='62' fill='var(--disc-soft)' stroke='var(--disc)'/>"+
   "<ellipse cx='205' cy='100' rx='78' ry='40' fill='var(--good-soft)' stroke='var(--good)'/>"+
   "<text x='205' y='104' text-anchor='middle' font-size='12' fill='var(--good)'>&#1607;&#1605;&#1607;&#8204;&#1580;&#1575; (e)</text>"+
   "<text x='330' y='104' text-anchor='middle' font-size='12' fill='var(--disc)'>ms &#8594; w.p.1</text>"+
   "<text x='430' y='104' text-anchor='middle' font-size='12' fill='var(--warn)'>&#1583;&#1585; &#1578;&#1608;&#1586;&#1740;&#1593;</text>"+
   "<text x='260' y='186' text-anchor='middle' font-size='11' fill='var(--muted)'>&#1607;&#1585; &#1581;&#1604;&#1602;&#1607; &#1583;&#1585;&#1608;&#1606;&#1740; &#1602;&#1608;&#1740;&#8204;&#1578;&#1585; &#1575;&#1587;&#1578;</text></svg>",
 read:"\\(X=Y\\) در همه‌جا \\(\\Rightarrow\\) در مفهوم ms \\(\\Rightarrow\\) هم‌توزیع. عکس هیچ‌کدام برقرار نیست.",
 trap:"دو متغیر می‌توانند <b>هم‌توزیع</b> باشند ولی هرگز با هم برابر نباشند — مثلاً \\(X\\) و \\(-X\\) برای توزیع متقارن."},

{u:"u9", t:"تابع مشخصه: همان توزیع، در حوزهٔ دیگر",
 big:"\\(\\Phi_X(\\omega)=Ee^{j\\omega X}\\) تبدیل فوریهٔ \\(f_X\\) است. جمعِ مستقل در یک حوزه، <b>ضرب</b> در حوزهٔ دیگر می‌شود.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='زوج تبدیل فوریه میان چگالی و تابع مشخصه و تبدیل جمع به ضرب'>"+
   "<line x1='40' y1='120' x2='210' y2='120' stroke='var(--ink-2)'/>"+
   "<path d='M55 120 C100 120 105 42 125 42 C145 42 150 120 195 120' fill='var(--cont-soft)' stroke='var(--cont)' stroke-width='2'/>"+
   "<text x='125' y='146' text-anchor='middle' font-size='11' fill='var(--cont)'>f_X(x)</text>"+
   "<line x1='310' y1='120' x2='480' y2='120' stroke='var(--ink-2)'/>"+
   "<path d='M322 120 C352 120 362 50 395 50 C428 50 438 120 468 120' fill='var(--disc-soft)' stroke='var(--disc)' stroke-width='2'/>"+
   "<text x='395' y='146' text-anchor='middle' font-size='11' fill='var(--disc)'>&#934;_X(&#969;)</text>"+
   "<path d='M222 86 L298 86' stroke='var(--ink-2)' marker-end='url(#ar9)'/>"+
   "<path d='M298 102 L222 102' stroke='var(--ink-2)' marker-end='url(#ar9)'/>"+
   "<defs><marker id='ar9' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--ink-2)'/></marker></defs>"+
   "<text x='260' y='78' text-anchor='middle' font-size='10' fill='var(--muted)'>FT</text>"+
   "<rect x='120' y='168' width='290' height='30' rx='8' fill='var(--good-soft)' stroke='var(--good)'/>"+
   "<text x='265' y='188' text-anchor='middle' font-size='12' fill='var(--good)'>X &#8869;&#8869; Y &#8658; &#934;_{X+Y} = &#934;_X &#183; &#934;_Y</text></svg>",
 read:"مشتق‌های \\(\\Phi\\) در صفر ممان‌ها را می‌دهند؛ پس یک تابع، هم توزیع و هم همهٔ ممان‌ها را در خود دارد.",
 trap:"\\(\\Phi_{X+Y}=\\Phi_X\\Phi_Y\\) <b>فقط</b> با استقلال. ناهمبستگی برای این کافی نیست."},

{u:"u10", t:"خانوادهٔ گسسته: از برنولی تا پواسن",
 big:"یک آزمایش دو حالته، همهٔ این توزیع‌ها را می‌سازد. پواسن حدِ دوجمله‌ای است وقتی \\(n\\to\\infty\\) و \\(np\\to\\lambda\\).",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='میله‌های توزیع دوجمله‌ای و حد پواسن آن'>"+
   "<g stroke='var(--cont)' stroke-width='9' stroke-linecap='round'>"+
   "<line x1='60' y1='160' x2='60' y2='146'/><line x1='84' y1='160' x2='84' y2='112'/><line x1='108' y1='160' x2='108' y2='64'/>"+
   "<line x1='132' y1='160' x2='132' y2='52'/><line x1='156' y1='160' x2='156' y2='92'/><line x1='180' y1='160' x2='180' y2='132'/>"+
   "<line x1='204' y1='160' x2='204' y2='152'/></g>"+
   "<line x1='48' y1='160' x2='220' y2='160' stroke='var(--ink-2)'/>"+
   "<text x='134' y='182' text-anchor='middle' font-size='11' fill='var(--cont)'>B(r, p)</text>"+
   "<g stroke='var(--disc)' stroke-width='9' stroke-linecap='round'>"+
   "<line x1='320' y1='160' x2='320' y2='120'/><line x1='344' y1='160' x2='344' y2='62'/><line x1='368' y1='160' x2='368' y2='48'/>"+
   "<line x1='392' y1='160' x2='392' y2='78'/><line x1='416' y1='160' x2='416' y2='118'/><line x1='440' y1='160' x2='440' y2='144'/>"+
   "<line x1='464' y1='160' x2='464' y2='154'/></g>"+
   "<line x1='308' y1='160' x2='480' y2='160' stroke='var(--ink-2)'/>"+
   "<text x='394' y='182' text-anchor='middle' font-size='11' fill='var(--disc)'>P(&#955;)</text>"+
   "<path d='M234 100 L296 100' stroke='var(--ink-2)' marker-end='url(#ar10)'/>"+
   "<defs><marker id='ar10' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--ink-2)'/></marker></defs>"+
   "<text x='265' y='92' text-anchor='middle' font-size='10' fill='var(--muted)'>n&#8594;&#8734;, np&#8594;&#955;</text></svg>",
 read:"تابع مولد احتمال \\(\\Gamma_X(z)=Ez^X\\) این خانواده را به هم می‌دوزد: جمع مستقل‌ها یعنی ضرب \\(\\Gamma\\)ها.",
 trap:"در پواسن \\(m_X=\\sigma_X^2=\\lambda\\). این تساوی خاصِ پواسن است و برای دوجمله‌ای برقرار نیست."},

{u:"u11", t:"خانوادهٔ پیوسته: چهار شکل، چهار داستان",
 big:"یکنواخت بی‌تفاوت است، نمایی بی‌حافظه، نرمال حدِ جمع‌ها، و رایلی اندازهٔ دو نرمالِ عمود بر هم.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='چهار شکل چگالی: یکنواخت، نمایی، نرمال و رایلی'>"+
   "<g stroke-width='2' fill='none'>"+
   "<line x1='30' y1='150' x2='140' y2='150' stroke='var(--ink-2)'/>"+
   "<path d='M52 150 L52 86 L118 86 L118 150' stroke='var(--cont)' fill='var(--cont-soft)'/>"+
   "<line x1='160' y1='150' x2='270' y2='150' stroke='var(--ink-2)'/>"+
   "<path d='M172 70 C196 128 220 146 262 149 L172 149 z' stroke='var(--disc)' fill='var(--disc-soft)'/>"+
   "<line x1='290' y1='150' x2='400' y2='150' stroke='var(--ink-2)'/>"+
   "<path d='M298 149 C330 149 330 72 345 72 C360 72 360 149 392 149 z' stroke='var(--warn)' fill='var(--warn-soft)'/>"+
   "<line x1='418' y1='150' x2='500' y2='150' stroke='var(--ink-2)'/>"+
   "<path d='M420 149 C440 149 440 76 456 76 C474 76 478 136 498 149 z' stroke='var(--good)' fill='var(--good-soft)'/></g>"+
   "<g font-size='11' text-anchor='middle'>"+
   "<text x='85' y='172' fill='var(--cont)'>U(a,b)</text><text x='215' y='172' fill='var(--disc)'>E(&#955;)</text>"+
   "<text x='345' y='172' fill='var(--warn)'>N(m,&#963;&#178;)</text><text x='459' y='172' fill='var(--good)'>R(&#963;)</text></g>"+
   "<text x='260' y='196' text-anchor='middle' font-size='10' fill='var(--muted)'>&#1580;&#1583;&#1608;&#1604; &#1705;&#1575;&#1605;&#1604; &#1583;&#1585; &#1662;&#1740;&#1608;&#1587;&#1578; &#1580;&#1586;&#1608;&#1607;&#1548; PDF &#1633;&#1641;&#1637;</text></svg>",
 read:"همهٔ این‌ها در جدول صفحهٔ PDF ۱۹۵ جزوه با \\(\\Phi(\\omega)\\)، \\(m_X\\) و \\(\\sigma_X^2\\) آمده‌اند.",
 trap:"\\(f(x)\\) می‌تواند از ۱ بزرگ‌تر باشد — چگالی است نه احتمال. فقط <b>انتگرالش</b> باید ۱ شود."},

{u:"u12", t:"توأماً نرمال: بیضی‌ها همه‌چیز را می‌گویند",
 big:"مقاطع هم‌ارتفاع چگالی دو‌متغیرهٔ نرمال بیضی‌اند، و \\(\\rho\\) جهت آن بیضی را می‌چرخاند.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='سه بیضی هم‌ارتفاع برای رو منفی، صفر و مثبت'>"+
   "<g fill='var(--cont-soft)' stroke='var(--cont)'>"+
   "<ellipse cx='100' cy='100' rx='62' ry='30' transform='rotate(-32 100 100)'/>"+
   "<ellipse cx='100' cy='100' rx='36' ry='17' transform='rotate(-32 100 100)'/>"+
   "<ellipse cx='260' cy='100' rx='50' ry='50'/><ellipse cx='260' cy='100' rx='28' ry='28'/>"+
   "<ellipse cx='420' cy='100' rx='62' ry='30' transform='rotate(32 420 100)'/>"+
   "<ellipse cx='420' cy='100' rx='36' ry='17' transform='rotate(32 420 100)'/></g>"+
   "<g stroke='var(--line-2)'>"+
   "<line x1='40' y1='160' x2='160' y2='160'/><line x1='40' y1='160' x2='40' y2='44'/>"+
   "<line x1='200' y1='160' x2='320' y2='160'/><line x1='200' y1='160' x2='200' y2='44'/>"+
   "<line x1='360' y1='160' x2='480' y2='160'/><line x1='360' y1='160' x2='360' y2='44'/></g>"+
   "<g font-size='12' text-anchor='middle' fill='var(--ink-2)'>"+
   "<text x='100' y='188'>&#961; &lt; 0</text><text x='260' y='188'>&#961; = 0</text><text x='420' y='188'>&#961; &gt; 0</text></g></svg>",
 read:"\\(\\rho=0\\) بیضی را به دایره تبدیل می‌کند (با \\(\\sigma\\)های برابر) و محورها موازی مختصات می‌شوند.",
 trap:"<b>فقط</b> برای توأماً نرمال، \\(\\rho=0\\) استقلال می‌دهد. در حالت کلی این استنتاج غلط است."},

{u:"u13", t:"متغیر تصادفی مختلط: دو محور، یک متغیر",
 big:"\\(Z=X+jY\\). توان \\(P_Z=P_X+P_Y\\) جمع می‌شود، و همبستگی با <b>مزدوج</b> تعریف می‌شود: \\(r_{Z_1Z_2}=EZ_1Z_2^*\\).",
 svg:"<svg viewBox='0 0 520 200' role='img' aria-label='صفحهٔ مختلط با بردار زد و مؤلفه‌های حقیقی و موهومی'>"+
   "<line x1='120' y1='160' x2='400' y2='160' stroke='var(--ink-2)'/><line x1='200' y1='30' x2='200' y2='185' stroke='var(--ink-2)'/>"+
   "<text x='406' y='164' font-size='11' fill='var(--muted)'>Re</text><text x='192' y='26' font-size='11' fill='var(--muted)'>Im</text>"+
   "<line x1='200' y1='160' x2='330' y2='70' stroke='var(--cont)' stroke-width='2' marker-end='url(#ar13)'/>"+
   "<defs><marker id='ar13' markerWidth='8' markerHeight='8' refX='7' refY='3' orient='auto'><path d='M0 0 L7 3 L0 6 z' fill='var(--cont)'/></marker></defs>"+
   "<g stroke='var(--line-2)' stroke-dasharray='3 3'><line x1='330' y1='70' x2='330' y2='160'/><line x1='330' y1='70' x2='200' y2='70'/></g>"+
   "<circle cx='330' cy='70' r='4' fill='var(--cont)'/>"+
   "<text x='340' y='62' font-size='12' fill='var(--cont)'>Z = X + jY</text>"+
   "<text x='268' y='178' text-anchor='middle' font-size='11' fill='var(--muted)'>X</text>"+
   "<text x='188' y='118' text-anchor='end' font-size='11' fill='var(--muted)'>Y</text>"+
   "<path d='M232 160 A32 32 0 0 0 224 142' fill='none' stroke='var(--ink-2)'/>"+
   "<rect x='60' y='40' width='112' height='52' rx='8' fill='var(--good-soft)' stroke='var(--good)'/>"+
   "<text x='116' y='62' text-anchor='middle' font-size='11' fill='var(--good)'>&#963;_Z&#178; = &#963;_X&#178; + &#963;_Y&#178;</text>"+
   "<text x='116' y='80' text-anchor='middle' font-size='11' fill='var(--good)'>P_Z = P_X + P_Y</text></svg>",
 read:"طول بردار \\(|Z|\\) است و \\(E|Z|^2=P_Z\\). ضرب در مزدوج، فاز را حذف و توان را حفظ می‌کند.",
 trap:"اگر مزدوج را جا بیندازید، \\(EZ^2\\) به‌دست می‌آید که <b>توان نیست</b> و می‌تواند مختلط شود."},

{u:"u14", t:"سه تخمین، سه سطح اطلاعات",
 big:"هرچه از \\(X\\) بیشتر استفاده کنیم خطا کمتر می‌شود: ثابت \\(\\ge\\) خطی \\(\\ge\\) بهترین تخمین.",
 svg:"<svg viewBox='0 0 520 210' role='img' aria-label='ابر نقاط با سه تخمین‌گر ثابت، خطی و منحنی بهینه'>"+
   "<line x1='50' y1='168' x2='470' y2='168' stroke='var(--ink-2)'/><line x1='50' y1='168' x2='50' y2='26' stroke='var(--ink-2)'/>"+
   "<g fill='var(--ink-2)' opacity='.45'>"+
   "<circle cx='90' cy='132' r='3'/><circle cx='110' cy='148' r='3'/><circle cx='130' cy='118' r='3'/><circle cx='152' cy='136' r='3'/>"+
   "<circle cx='176' cy='104' r='3'/><circle cx='198' cy='120' r='3'/><circle cx='222' cy='92' r='3'/><circle cx='246' cy='106' r='3'/>"+
   "<circle cx='270' cy='78' r='3'/><circle cx='294' cy='94' r='3'/><circle cx='318' cy='66' r='3'/><circle cx='342' cy='84' r='3'/>"+
   "<circle cx='366' cy='58' r='3'/><circle cx='392' cy='74' r='3'/><circle cx='416' cy='52' r='3'/></g>"+
   "<line x1='60' y1='104' x2='460' y2='104' stroke='var(--muted)' stroke-width='2' stroke-dasharray='6 4'/>"+
   "<line x1='70' y1='140' x2='450' y2='56' stroke='var(--disc)' stroke-width='2'/>"+
   "<path d='M70 148 C170 118 230 86 300 80 C370 74 410 56 450 44' fill='none' stroke='var(--good)' stroke-width='2.5'/>"+
   "<g font-size='11'>"+
   "<text x='466' y='108' fill='var(--muted)'>m_S</text>"+
   "<text x='456' y='52' fill='var(--disc)'>&#1582;&#1591;&#1740;</text>"+
   "<text x='452' y='36' fill='var(--good)'>E(S|X)</text></g>"+
   "<text x='260' y='196' text-anchor='middle' font-size='11' fill='var(--ink-2)'>&#963;_S&#178; &#8805; &#963;_S&#178;(1&#8722;&#961;&#178;) &#8805; E&#963;&#178;_{S|x}</text></svg>",
 read:"خط‌چین خاکستری تخمین ثابت است، خط آبی بهترین تخمین خطی، و منحنی سبز \\(E(S\\mid X)\\).",
 trap:"برای <b>توأماً نرمال</b> منحنی سبز دقیقاً روی خط آبی می‌افتد. در غیر این صورت منحنی سبز اکیداً بهتر است."}
];
