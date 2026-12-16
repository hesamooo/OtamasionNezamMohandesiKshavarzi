/* Office 636: deterministic worksheet. No files, network, or case mutations. */
(function(root){
  'use strict';
  const base='https://www.nazroshd.ir/other_file/%D9%86%D8%B4%D8%B1%DB%8C%D9%87-474.pdf';
  const mushroomBase='https://www.nazroshd.ir/other_file/%D9%86%D8%B8%D8%A7%D9%85-%DA%AF%D9%84%D8%AE%D8%A7%D9%86%D9%87-%D8%A7%DB%8C-%DA%A9%D8%B4%D9%88%D8%B1.pdf';
  const groups = {geometry:'زمین و هندسه', water:'نیاز آبی و دورهٔ کشت', drip:'آبیاری قطره‌ای و پمپ', air:'تهویه و سرمایش',heat:'گرمایش',light:'نور و تابش',load:'بارهای سازه‌ای برای برآورد', mushroom:'قارچ: سالن، بستر و تولید', livestock:'دام: رشد، خوراک، آب و تولید', poultry:'طیور: گله، خوراک و تولید', fish:'شیلات: زی‌توده، آب و خوراک', bee:'زنبور عسل و تولیدات کندو', wildlife:'حیات‌وحش: اندازه‌گیری محیط نگهداری', review:'روابط نیازمند بازبینی'};
  const f=(id,label,unit,min=0,max=Infinity,integer=false)=>({id,label,unit,min,max,integer});
  const p=(id,l,u)=>f(id,l,u,Number.MIN_VALUE);
  const a=(id='area',l='مساحت مورد محاسبه')=>p(id,l,'مترمربع');
  const met=(id,l)=>p(id,l,'متر');
  const pct=(id,l)=>f(id,l,'درصد',0,100);
  const frac=(id,l)=>f(id,l,'۰ تا ۱',0,1);
  const count=(id,l)=>f(id,l,'عدد',1,1e9,true);
  const temp=(id,l)=>f(id,l,'°C',-100,150);
  const signed=(id,l,u)=>f(id,l,u,-Infinity);
  const v=(value,unit,label='نتیجه')=>({value,unit,label});
  const models=[];
  function add(id,group,title,page,formula,fields,calc,note='',book='474'){
    models.push({id,group,title,page,formula,fields,calc,note,book});
  }
  function block(id,title,page,note){
    add(id,'review',title,page,'محاسبه غیرفعال',[],null,note);
  }
  const coverFields=[a('cover','سطح واقعی پوشش'),a('floor','سطح زیر کشت برای گزارش توان ویژه'),p('k','ضریب انتقال پوشش','W/(m²·K)'),temp('inside','دمای طراحی داخل'),temp('outside','دمای طراحی بیرون')];
  function delta(x){if(x.inside<x.outside)throw Error('این مسیر برای گرمایش است؛ دمای داخل نباید از دمای بیرون کمتر باشد.');return x.inside-x.outside;}
  add('footprint','geometry','سطح اشغال و سهم آن از قطعه',105,'سهم = ۱۰۰ × سطح اشغال ÷ مساحت کل زمین',[a('land','مساحت کل زمین'),a('foot','سطح اشغال از نقشه')],x=>{
    if(x.foot>x.land)throw Error('سطح اشغال از مساحت کل زمین بیشتر است.');
    return [v(100*x.foot/x.land,'٪','سهم اشغال'),v(x.land-x.foot,'مترمربع','باقیماندهٔ هندسی قطعه')];
  },'رابطهٔ هندسی، نه درصد مجاز ساخت.','derived');
  add('span-volume','geometry','حجم سازهٔ قوسی هم‌دهانه، رابطهٔ ۱۳',110,'V = n × L × W × (h₁ + ۰٫۶۶۷ h₂)',[count('n','تعداد دهانه‌های همسان'),met('l','طول دهانه'),met('w','عرض یک دهانه'),f('h1','ارتفاع دیواره تا شروع قوس','متر'),met('h2','خیز قوس')],x=>[v(x.n*x.l*x.w*(x.h1+.667*x.h2),'مترمکعب','حجم هندسی'),v(x.n*x.l*x.w,'مترمربع','مساحت کف')],'فرمول هندسی اجرا شده؛ حاصل چاپی مثال صفحهٔ بعد با ابعاد آن سازگار نیست.');
  add('shell-measured','geometry','سطح پوشش بر پایهٔ مقاطع اندازه‌گیری‌شده',118,'سطح پوشش = ۲ × سطح انتها + ۲ × طول × ارتفاع جانبی + طول × جمع طول قوس‌ها',[a('end','مساحت یک انتهای کامل'),met('l','طول سازه'),f('height','ارتفاع دیواره جانبی','متر'),met('arc','جمع طول کمان همهٔ دهانه‌ها')],x=>[v(2*x.end+2*x.l*x.height+x.l*x.arc,'مترمربع')],'برای دو انتهای همسان و پوستهٔ یکنواخت. مستقیماً از اندازه‌ها؛ جای رابطهٔ هندسی مبهم ۱۷ را نمی‌گیرد.','derived');
  add('pet-core','water','جزء اصلی برآورد تبخیر و تعرق، در رابطهٔ ۲۰',127,'جزء تابشی = tr × C × Rs × W',[frac('tr','ضریب عبور پوشش'),p('c','ضریب تصحیح رطوبت و باد از جدول','بدون واحد'),f('rs','تابش به معادل عمق تبخیر','میلی‌متر در روز'),frac('w','ضریب دما و ارتفاع')],x=>[v(x.tr*x.c*x.rs*x.w,'میلی‌متر در روز','جزء تابشی، نه PET نهایی')],'معنای جملهٔ تصحیح در چاپ مبهم است. برای مرحلهٔ آب، PET معتبر و کامل را مستقل وارد کنید.');
  add('pet-france','water','PET مدل تابشی گزارش‌شده برای فرانسه',134,'PET = ۰٫۶۷ × Rg ÷ ۶۰ − ۰٫۲',[p('rg','تابش در گلخانه','cal/cm²/day')],x=>{
    const z=.67*x.rg/60-.2; if(z<0)throw Error('مدل نتیجهٔ منفی می‌دهد و برای این ورودی قابل استفاده نیست.');return [v(z,'میلی‌متر در روز')];
  },'مدل وابسته به محل و اعتبارسنجی محلی؛ مقدار پیش‌فرض خفر نیست.');
  add('monthly-water','water','تبخیر و تعرق و نیاز آب یک ماه یا مرحله',134,'AET = PET × Kc × روز؛ WR = AET × (۱ + li) × سطح زیرکشت',[p('pet','میانگین روزانهٔ PET داخل گلخانه','میلی‌متر در روز'),p('kc','ضریب محصول مرحله','بدون واحد'),count('days','روزهای این ماه یا مرحله'),pct('loss','افزودهٔ اتلاف نسبت به نیاز خالص li'),a('crop','سطح واقعی زیر کشت')],x=>{
    const depth=x.pet*x.kc*x.days, gross=depth*(1+x.loss/100)*x.crop;
    return [v(depth,'میلی‌متر','عمق خالص مرحله'),v(gross,'لیتر','آب کل مرحله'),v(gross/x.days,'لیتر در روز','میانگین مرحله')];
  },'li درصد اضافه بر خالص است، نه راندمان. اگر راندمان معلوم است، li = (۱/راندمان کسری − ۱) × ۱۰۰.');
  add('cycle-water','water','میانگین کل دورهٔ کشت گوجه یا محصول دیگر',134,'میانگین وزنی = مجموع آب مراحل ÷ مجموع روزهای واقعی',[a('crop','سطح واقعی زیر کشت'),{id:'phases',label:'هر سطر: روز ؛ PET روزانه ؛ Kc ؛ درصد افزودهٔ اتلاف',unit:'چهار ستون؛ هر مرحله در یک سطر',multiline:true}],x=>{
    let days=0,net=0,total=0;
    for(const [d,pet,kc,loss] of x.phases){days+=d;net+=d*pet*kc*x.crop;total+=d*pet*kc*(1+loss/100)*x.crop;}
    if(days>3660)throw Error('مجموع روزها بیش از بازهٔ این برگه است.');
    return [v(days,'روز','طول دوره'),v(net,'لیتر','آب خالص دوره'),v(total,'لیتر','آب آبیاری کل دوره'),v(total/days,'لیتر در روز','میانگین دوره')];
  },'مثلاً ۳۰؛۳؛۰٫۸؛۱۰ را فقط به‌صورت دادهٔ آزمایشی وارد کنید. Kc و PET باید برای همان مرحله و شرایط گلخانه تعیین شوند. نشریه برای گوجه بازهٔ ۰٫۵ تا ۱٫۲ آورده، نه یک ضریب ثابت برای کل دوره. هیچ دبی یا حقابه‌ای استنتاج نمی‌شود.','derived');
  add('gross-efficiency','water','حجم آبیاری با راندمان اندازه‌گیری‌شده',134,'کل آب = آب خالص ÷ (راندمان ÷ ۱۰۰)',[p('net','آب خالص دوره','لیتر'),f('eta','راندمان واقعی آبیاری','درصد',Number.MIN_VALUE,100)],x=>[v(x.net/(x.eta/100),'لیتر','آب ناخالص'),v(100*(100/x.eta-1),'٪','معادل درصد افزودهٔ li')],'روش تبدیل راندمان به حجم؛ درصد افزودهٔ اتلاف را دوباره اعمال نکنید.','derived');
  add('interval','drip','حداکثر فاصلهٔ دو آبیاری، رابطهٔ ۲۱',136,'f = dx ÷ dt',[p('dx','حداکثر عمق خالص آب آبیاری','میلی‌متر'),p('dt','حداکثر تعرق روزانه','میلی‌متر در روز')],x=>[v(x.dx/x.dt,'روز')]);
  add('runtime','drip','زمان آبیاریِ نوبت، رابطهٔ ۲۲',136,'T = G ÷ (n × q)',[p('g','حجم آب همان نوبت','لیتر'),count('n','تعداد قطره‌چکان هم‌زمان'),p('q','دبی یک قطره‌چکان','لیتر در ساعت')],x=>[v(x.g/(x.n*x.q),'ساعت','زمان نوبت'),v(x.n*x.q,'لیتر در ساعت','دبی همان بلوک')],'حجم یک ماه را به جای حجم نوبت وارد نکنید.');
  add('head-budget','drip','سهم افت مجاز خط فرعی و مانیفلد',138,'Hs=۰٫۲۰Ha؛ Hl=۰٫۵۵Hs؛ Hm=۰٫۴۵Hs',[met('ha','هد کاری قطره‌چکان')],x=>[v(.2*x.ha,'متر ستون آب','کل'),v(.11*x.ha,'متر ستون آب','خط فرعی'),v(.09*x.ha,'متر ستون آب','مانیفلد')],'برای الگوی طراحی نشریه؛ شرایط قطره‌چکان و یکنواختی باید کنترل شوند.');
  const slope=[f('loss','افت اصطکاکی کل قطعه','متر ستون آب'),signed('rise','اختلاف ارتفاع: سربالایی مثبت؛ سرپایینی منفی','متر')];
  function nonneg(n){if(n<0)throw Error('نتیجه منفی شد؛ نشانهٔ اختلاف ارتفاع و شرایط شبکه را بازبینی کنید.');return n;}
  add('lateral','drip','هد ورودی خط فرعی، رابطهٔ ۲۳',139,'Hl = Ha + ¾ Hf + ½ Δz',[met('head','هد کاری قطره‌چکان'),...slope],x=>[v(nonneg(x.head+.75*x.loss+.5*x.rise),'متر ستون آب')],'Δz علامت‌دار است.');
  add('manifold-budget','drip','افت مجاز مانیفلد، رابطهٔ ۲۴',139,'Hm = ۰٫۴۵ Hs ± ۰٫۵ He',[met('budget','افت مجاز کل واحد Hs'),signed('adjust','اصلاح شیب He با علامت طراحی','متر')],x=>[v(nonneg(.45*x.budget+.5*x.adjust),'متر ستون آب')],'علامت اصلاح باید برای همان آرایش توسط طراح تعیین شود.');
  add('manifold','drip','هد ورودی مانیفلد، رابطهٔ ۲۵',139,'Hm = Hl + ¾ Hf + ½ Δz',[met('head','هد ورودی خط فرعی'),...slope],x=>[v(nonneg(x.head+.75*x.loss+.5*x.rise),'متر ستون آب')]);
  add('pipe','drip','قطر داخلی بر پایهٔ سرعت هدف',140,'Q=A×v؛ D=√(۴Q/(πv))',[p('flow','دبی در لوله','لیتر در ثانیه'),p('speed','سرعت طراحی','متر در ثانیه')],x=>{
    const area=x.flow/1000/x.speed;return [v(area,'مترمربع','سطح مقطع'),v(1000*Math.sqrt(4*area/Math.PI),'میلی‌متر','قطر داخلی نظری')];
  },'قطر اسمی تجاری، افت فشار و سرعت نهایی جداگانه بررسی شوند.');
  add('darcy','drip','افت اصطکاکی به روش مستقل دارسی–ویسباخ',140,'Hf = f × (L/D) × v²/(۲g)',[met('length','طول قطعهٔ لوله'),p('id','قطر داخلی واقعی','میلی‌متر'),p('speed','سرعت متوسط در همان قطعه','متر در ثانیه'),p('f','ضریب اصطکاک دارسی از تحلیل جریان','بدون واحد')],x=>[v(x.f*x.length/(x.id/1000)*x.speed**2/(2*9.80665),'متر ستون آب')],'روش جایگزین اشاره‌شده در متن؛ افت اتصالات جداست. از ضریب فنینگ استفاده نکنید.','derived');
  add('pump','drip','هد کل دینامیکی، رابطهٔ ۲۷',141,'TDH = Pa + افت شبکه و متعلقات + ΔE + ۰٫۲۰ × مجموع افت اصطکاکی',[met('head','هد کاری موردنیاز'),f('pipe','جمع افت اصطکاکی خطوط و اتصالات','متر'),f('other','افت‌های دیگر که در جمع قبلی نیامده','متر'),signed('static','هد استاتیک کل شامل مکش','متر')],x=>[v(nonneg(x.head+1.2*x.pipe+x.other+x.static),'متر ستون آب')],'۲۰٪ فقط به افت‌های اصطکاکی اضافه می‌شود. از شمارش دوبارهٔ یک افت پرهیز کنید.');
  add('pump-power','drip','توان هیدرولیکی و توان محور پمپ',142,'P_h=ρgQH؛ P_shaft=P_h/η',[p('q','دبی طراحی سیستم','لیتر در ثانیه'),met('head','هد کل دینامیکی'),f('eta','راندمان پمپ در نقطهٔ کار','درصد',Number.MIN_VALUE,100)],x=>{
    const power=1000*9.80665*(x.q/1000)*x.head/1000;
    return [v(power,'کیلووات','توان هیدرولیکی'),v(power/(x.eta/100),'کیلووات','توان نظری محور')];
  },'رابطهٔ مهندسی برای آب با چگالی تقریبی ۱۰۰۰؛ انتخاب موتور به منحنی پمپ، راندمان موتور و شرایط بهره‌برداری نیاز دارد.','derived');
  add('vent-aperture','air','بازهٔ سطح بازشو، رابطهٔ ۱۰',109,'Avent = A_floor × (۰٫۱۵ تا ۰٫۲۵)',[a('floor','مساحت کف سازه')],x=>[v(.15*x.floor,'مترمربع','۱۵٪ کف'),v(.25*x.floor,'مترمربع','۲۵٪ کف')],'بازهٔ طراحی متن؛ انتخاب نهایی وابسته به اقلیم، آرایش و سطح بازشوی مؤثر است.');
  add('width-vent','air','عرض مفید با بازشوهای طولی، رابطهٔ ۱۱',109,'W = n × عرض بازشو ÷ نسبت سطح بازشو',[count('n','تعداد بازشوهای طولی همسان'),met('width','عرض مفید هر بازشو'),f('ratio','نسبت انتخابی سطح بازشو به کف','درصد',15,25)],x=>[v(100*x.n*x.width/x.ratio,'متر')],'فرض بازشوی طولی پیوسته در طول یکسان؛ نمونهٔ ۲×۱٫۵÷۰٫۱۵ برابر ۲۰ متر.');
  add('flow-fan','air','تهویه بر اساس مساحت، رابطهٔ ۱۲',110,'Vf = VA × AG',[a('floor','مساحت کف سازه'),p('rate','نرخ طراحی انتخاب‌شده از نمودار','m³/(m²·h)')],x=>[v(x.floor*x.rate,'مترمکعب در ساعت')],'نرخ تهویه باید از شرایط اختلاف دما و تعرق همان طرح تعیین شود.');
  add('flow-ach','air','دبی و نرخ تعویض هوا',108,'Q = V × ACH؛ Q/A شاخص دبی بر سطح',[p('volume','حجم واقعی سازه','مترمکعب'),p('ach','تعویض هوا','بار در ساعت'),a('floor','مساحت کف')],x=>{
    const q=x.volume*x.ach;return [v(q,'مترمکعب در ساعت','دبی'),v(q/x.floor,'m³/(m²·h)','دبی به ازای سطح')];
  },'نرخ تعویض ورودی است؛ عدد پیش‌فرض طراحی نیست.');
  add('fan-ngma','air','دبی خام و اصلاح‌شدهٔ فن–پد',111,'V = کف × نرخ انتخابی × بزرگ‌ترین ضریب اصلاح حاکم',[a('floor','مساحت کف سازه'),f('rate','نرخ خام ۲٫۱ تا ۳','m³/(m²·min)',2.1,3),p('distance','ضریب فاصله از جدول ۱۶-۱','بدون واحد'),p('altitude','ضریب ارتفاع از جدول ۱۷-۱','بدون واحد'),p('temperature','ضریب دما از جدول ۱۸-۱','بدون واحد')],x=>[v(x.floor*x.rate,'مترمکعب در دقیقه','خام'),v(x.floor*x.rate*Math.max(x.distance,x.altitude,x.temperature),'مترمکعب در دقیقه','اصلاح‌شده')],'ضرایب را از جدول و شرایط معتبر بگیرید؛ اینجا در هم ضرب نمی‌شوند.');
  add('pad','air','سطح و ارتفاع پد سلولزی، رابطهٔ ۱۴',112,'A_pad = V/۷۳؛ ارتفاع = سطح/طول',[p('flow','دبی طراحی فن','مترمکعب در دقیقه'),met('length','طول مفید پد')],x=>[v(x.flow/73,'مترمربع','سطح پد'),v(x.flow/(73*x.length),'متر','ارتفاع پد')],'برای شرایط و نوع پد رابطهٔ نشریه؛ مشخصات سازنده را کنترل کنید.');
  add('pad-pump','air','گردش، ذخیره و آب جبرانی پد، رابطهٔ ۱۵ و ادامه',113,'گردش = ۶٫۲×طول؛ مخزن = ۳۰٫۵×سطح؛ جبرانی = ۰٫۵×سطح',[met('length','طول پد'),a('pad','سطح پد')],x=>[v(6.2*x.length,'لیتر در دقیقه','گردش آب'),v(30.5*x.pad,'لیتر','حجم نمونهٔ مخزن'),v(.5*x.pad,'لیتر در دقیقه','آب جبرانی')],'گردش آب مصرف خالص نیست. عددهای نشریه را برای شرایط طرح و سازنده بازبینی کنید.');
  add('heating','heat','گرمایش پوسته، رابطهٔ ۱۶',[117,118],'Q=AH×K′×ΔT؛ q=Q/AG',coverFields,x=>{
    const q=x.cover*x.k*delta(x);return [v(q,'وات','توان کل'),v(q/x.floor,'وات بر مترمربع','توان بر واحد سطح'),v(.859845*q,'کیلوکالری در ساعت','واحد جایگزین')];
  },'بار پایهٔ پوشش؛ بار نفوذ هوا، اتلاف‌های دیگر و منحنی تجهیز جدا هستند.');
  add('heat-envelope','heat','مقاومت و اتلاف پوشش، رابطهٔ ۱۸',119,'U=۱/R؛ Q=A×U×ΔT',[a('area','سطح پوشش'),p('r','مقاومت حرارتی کل همان پوشش','m²·K/W'),temp('inside','دمای داخل'),temp('outside','دمای بیرون')],x=>[v(1/x.r,'W/(m²·K)','U'),v(x.area/x.r*delta(x),'وات','اتلاف پوشش')]);
  add('heat-air-example','heat','جمع بار گرمایش در مثال امپریال نشریه',120,'H = AUΔT + ۰٫۰۲ MΔT',[p('area','سطح پوشش','ft²'),p('u','ضریب انتقال پوشش','BTU/(h·ft²·°F)'),p('air','حجم هوای تعویض‌شده در ساعت','ft³/h'),f('dt','اختلاف دمای مثبت','°F')],x=>[v(x.area*x.u*x.dt,'BTU/h','پوشش'),v(.02*x.air*x.dt,'BTU/h','هوای تعویضی'),v((x.area*x.u+.02*x.air)*x.dt,'BTU/h','جمع')],'فقط بازسازی مثال چاپی با ۰٫۰۲؛ ضریب در متن رابطهٔ ۱۹ متفاوت چاپ شده است. این کارت مبنای انتخاب نهایی هیتر نیست.');
  add('solar','light','تابش خورشیدی آنگستروم، رابطهٔ ۱',21,'Qs = Q₀ (A + B × n/N)',[p('q0','تابش بالای جو','MJ/(m²·day)'),frac('a','ضریب A'),frac('b','ضریب B'),f('n','ساعات واقعی آفتابی','ساعت',0,24),f('N','طول روز نجومی','ساعت',Number.MIN_VALUE,24)],x=>{
    if(x.n>x.N||x.a+x.b>1)throw Error('ساعات آفتاب یا ضرایب از دامنهٔ این رابطه خارج است.');
    return [v(x.q0*(x.a+x.b*x.n/x.N),'MJ/(m²·day)')];
  },'ضرایب را از کالیبراسیون منطقه بگیرید. در این کارت واحد تابش ورودی و خروجی یکی است.');
  add('transmission','light','ضریب عبور و انرژی رسیده، روابط ۲ تا ۴',[31,32],'τ = I/I₀؛ انرژی عبوری = τ E₀؛ قابل استفاده = τ E₀ η',[p('i0','نور یا تابش ورودی هم‌واحد','واحد تابش'),f('i','نور یا تابش عبوری','همان واحد تابش'),p('e','انرژی ورودی همان دوره','MJ/m²'),frac('eff','بازده فتوسنتزی برآوردی')],x=>{
    if(x.i>x.i0)throw Error('تابش عبوری بیش از تابش ورودی است؛ واحد و اندازه‌گیری را کنترل کنید.');
    const t=x.i/x.i0;return [v(t,'بدون واحد','ضریب عبور'),v(t*x.e,'MJ/m²','انرژی عبوری'),v(t*x.e*x.eff,'MJ/m²','انرژی قابل استفاده')];
  },'نور عبوری و ورودی باید به روش و طیف یکسان اندازه‌گیری شوند.');
  add('lighting','light','نور روزانه، نور کمکی و تعداد چراغ',124,'DLI داخل ≈ ۲٫۱۵ Rs τ؛ PPFD کمکی = ΔDLI×۱۰⁶/(۳۶۰۰h)',[f('solar','انرژی تابشی بیرون','MJ/(m²·day)'),frac('tr','عبور نور پوشش'),p('target','DLI طراحی محصول','mol/(m²·day)'),f('hours','ساعت روشنایی کمکی','h',Number.MIN_VALUE,24),a('net','سطح روشن‌شونده'),p('fixture','شار فوتونی هر چراغ از کاتالوگ','µmol/s'),f('loss','ضریب جبران افت','ضریب',1,10)],x=>{
    const inside=2.15*x.solar*x.tr, missing=Math.max(0,x.target-inside), ppfd=missing*1e6/(3600*x.hours);
    return [v(inside,'mol/(m²·day)','DLI داخل'),v(missing,'mol/(m²·day)','کمبود'),v(ppfd,'µmol/(m²·s)','PPFD کمکی'),v(Math.ceil(ppfd*x.net*x.loss/x.fixture),'دستگاه','تعداد نظری چراغ')];
  },'توزیع نور، فاصلهٔ چراغ و طیف باید بررسی شوند. ضریب تبدیل تابش روزانه تقریبی است.');
  add('dead-cover','load','بار سطحی پوشش از ضخامت و چگالی',41,'جرم سطحی = چگالی × ضخامت میلی‌متری ÷ ۱۰۰۰',[p('rho','چگالی واقعی پوشش','kg/m³'),p('mm','ضخامت واقعی پوشش','میلی‌متر')],x=>[v(x.rho*x.mm/1000,'kg/m²','جرم سطحی'),v(.00980665*x.rho*x.mm/1000,'kN/m²','بار وزنی')],'فقط پوشش؛ ضخامت مثالی به‌عنوان مشخصات محصول وارد نشود.');
  add('wind','load','فشار پایه و فشار یا مکش باد',[41,42],'q=۰٫۰۰۵ V²؛ P=Ce Cq q',[p('wind','سرعت مبنای باد','کیلومتر در ساعت'),p('ce','ضریب مواجهه Ce طبق مرجع','بدون واحد'),signed('cq','ضریب جهت/شکل Cq طبق مرجع','بدون واحد')],x=>{
    const q=.005*x.wind**2,p=q*x.ce*x.cq;
    return [v(q,'kgf/m²','فشار مبنا'),v(p,'kgf/m²','فشار (+) یا مکش (−)'),v(p*.00980665,'kN/m²','واحد SI')];
  },'بازسازی روش تاریخی؛ ورودی‌ها باید با آیین‌نامهٔ معتبر و مهندس سازه تطبیق داده شوند.');
  add('ce','load','ضریب مواجهه تاریخی برای خارج شهر',42,'Ce = ۲ (z/۱۰)^۰٫۱۶',[met('z','ارتفاع مشخصه سازه')],x=>[v(2*(x.z/10)**.16,'بدون واحد')],'این رابطه فقط برای فرض مواجههٔ مشخص و تاریخی است؛ به جای ضرایب جاری استفاده نشود.');
  add('snow','load','بار برف سقف، رابطهٔ ۸',49,'Pr = Cs × Ps',[p('ps','بار برف مبنا','kN/m²'),f('cs','ضریب شکل/شیب سقف','بدون واحد')],x=>[v(x.ps*x.cs,'kN/m²')],'برای شکل‌های قوسی بخش‌های متفاوت سقف را جداگانه کنترل کنید.');
  add('load-combos','load','ترکیب بارهای نمونهٔ رابطهٔ ۹',84,'D؛ D+L؛ D+S؛ D±W؛ D+L±W؛ D+S±W',[f('d','بار مرده D','kN/m²'),f('l','بار زنده L','kN/m²'),f('s','بار برف S','kN/m²'),f('w','قدر مطلق باد W','kN/m²')],x=>{
    const {d,l,s,w}=x;return [['D',d],['D+L',d+l],['D+S',d+s],['D+W',d+w],['D−W',d-w],['D+L+W',d+l+w],['D+L−W',d+l-w],['D+S+W',d+s+w],['D+S−W',d+s-w]].map(i=>v(i[1],'kN/m²',i[0]));
  },'ترکیب تاریخیِ مقادیر هم‌واحد و هم‌جهت؛ جای تحلیل سازه و تأیید مهندس نیست.');
  add('rooms','mushroom','مساحت کف و حجم سالن‌های هم‌اندازه',105,'کف = n×L×W؛ حجم هندسی = کف×h',[count('n','تعداد سالن‌های هم‌اندازه'),met('l','طول داخلی هر سالن'),met('w','عرض داخلی هر سالن'),met('h','ارتفاع مفید داخلی')],x=>[v(x.n*x.l*x.w,'مترمربع','کل کف سالن'),v(x.n*x.l*x.w*x.h,'مترمکعب','حجم هندسی')],'برای سالن‌های متفاوت جدا حساب و جمع کنید. مساحت کف سالن به‌معنی مساحت بستر نیست.','mushroom');
  add('beds','mushroom','مساحت مفید بسترهای هم‌اندازه',105,'سطح بستر = تعداد سالن × تعداد قفسه × طبقات فعال × طول و عرض بستر',[count('rooms','تعداد سالن یکسان'),count('racks','قفسه در هر سالن'),count('tiers','طبقهٔ فعال هر قفسه'),met('l','طول مفید یک طبقه'),met('w','عرض مفید یک طبقه')],x=>[v(x.rooms*x.racks*x.tiers*x.l*x.w,'مترمربع')],'راهرو و طبقات غیرفعال در مساحت بستر منظور نمی‌شوند.','mushroom');
  add('substrate','mushroom','بستر، خاک پوششی و بار هر دوره',105,'جرم بستر = A×بارگذاری؛ حجم پوشش = A×(cm/۱۰۰)',[a('bed','سطح مفید بستر'),p('load','بارگذاری واقعی بستر','kg/m²'),f('depth','ضخامت واقعی خاک پوششی','سانتی‌متر')],x=>[v(x.bed*x.load,'کیلوگرم','جرم بستر'),v(x.bed*x.depth/100,'مترمکعب','حجم خاک پوششی')],'مبنای تر یا خشک بارگذاری را از مدارک تولید تعیین کنید. حدنصاب قانونی نیست.','mushroom');
  add('mushroom-yield','mushroom','تولید هر دوره و ظرفیت سالانه از سطح بستر',105,'برداشت = سطح بستر × عملکرد؛ تولید سالانه = برداشت × دوره ÷ ۱۰۰۰',[a('bed','سطح مفید بستر فعال'),p('yield','عملکرد واقعی','kg/(m²·cycle)'),count('cycles','دورهٔ تکمیل‌شدهٔ سال')],x=>[v(x.bed*x.yield,'کیلوگرم در دوره','تولید دوره'),v(x.bed*x.yield*x.cycles/1000,'تن در سال','تولید سالانه')],'برای سطح بستر استفاده‌شده، نه سطح زمین یا کل ساختمان.','mushroom');
  add('mushroom-yield-mass','mushroom','تولید از جرم بستر و عملکرد مستند',105,'برداشت = جرم بستر × kg محصول/kg بستر؛ سالانه = برداشت × دوره ÷۱۰۰۰',[p('mass','جرم بستر تر یا خشک، مطابق مبنای عملکرد','کیلوگرم در دوره'),p('yield','عملکرد همان مبنا: کیلوگرم محصول تر بر کیلوگرم بستر','kg/kg'),count('cycles','دورهٔ تکمیل‌شده در سال')],x=>[v(x.mass*x.yield,'کیلوگرم در دوره','تولید دوره'),v(x.mass*x.yield*x.cycles/1000,'تن در سال','تولید سالانه')],'عملکرد روی بستر خشک را به جرم بستر تر اعمال نکنید. درصد بازده را ابتدا بر ۱۰۰ تقسیم کنید.','mushroom');
  add('mushroom-freshair','mushroom','دبی هوای تازه با نرخ مصوب طرح',105,'Qfresh = V × ACHfresh',[p('volume','حجم مفید هوا','مترمکعب'),p('ach','نرخ هوای تازه از طراحی سالن','بار در ساعت')],x=>[v(x.volume*x.ach,'مترمکعب در ساعت')],'شدت تهویه از نیاز گونه، مرحله و CO₂ تعیین می‌شود. این رابطه هوای گردشی یا ظرفیت دستگاه را تعیین نمی‌کند.','mushroom');
  block('verify-17','رابطهٔ ۱۷: پوستهٔ تیپ قوسی',118,'نمایش جزء انتهای قوس در همان صفحه یکسان نیست؛ به‌جای آن سطح پوسته را از ابعاد اندازه‌گیری‌شده حساب کنید.');
  block('verify-19','رابطهٔ ۱۹: گرمای ناشی از تعویض هوا',[119,120],'ضریب چاپ‌شده در متن با عدد مثال متفاوت است. بازسازی مثال به‌صورت کارت آزمایشی جداست.');
  block('verify-20','رابطهٔ ۲۰: تصحیح نهایی PET',127,'خوانش جملهٔ تصحیح در نسخهٔ موجود قطعی نیست. جزء تابشی کارت جدا دارد؛ نتیجهٔ نهایی مستقل وارد می‌شود.');
  block('verify-26','رابطهٔ ۲۶: افت هیزن–ویلیامز',140,'ضریب چاپ‌شده با واحد اعلام‌شدهٔ دبی سازگار نیست؛ این رابطه را تا تطبیق با مرجع هیدرولیکی اعمال نکنید.');
  block('requires-design','تحلیل قاب، پی و اتصالات',[82,102],'نمونه‌ها به تحلیل سازه و نرم‌افزار تخصصی وابسته‌اند؛ نتیجهٔ تأیید سازه از یک فرم عددی صادر نمی‌شود.');

  // These are technical reporting identities, not Iranian licensing minima or prescribed rates.
  const refs = {
    growth:'https://extension.okstate.edu/fact-sheets/postweaning-evaluation-programs-for-beef-bulls',
    feed:'https://extension.umn.edu/agriculture/animals-and-livestock/dairy/feeding-total-mixed-rations',
    cattleWater:'https://extension.okstate.edu/fact-sheets/estimating-water-requirements-for-mature-beef-cows',
    cattleFcr:'https://extension.okstate.edu/fact-sheets/early-weaning-for-the-beef-herd',
    poultry:'https://www.fao.org/4/Y5169E/y5169e05.htm',
    henDay:'https://www.fao.org/4/am134e/am134e.pdf#page=34',
    fish:'https://www.fao.org/fishery/docs/CDrom/FAO_Training/FAO_Training/General/x6709e/x6709e10.htm',
    honey:'https://www.nass.usda.gov/Statistics_by_State/Washington/Publications/Current_News_Release/2025/HNY03.pdf#page=2',
    wildlife:'https://www.govinfo.gov/content/pkg/CFR-2024-title9-vol1/xhtml/CFR-2024-title9-vol1-part3-subpartF.html'
  };
  function addGeneral(id,g,t,expr,fields,calc,note,ref){
    add(id,g,t,null,expr,fields,calc,note,'technical');
    if(ref) models.at(-1).ref=refs[ref];
  }
  function growth(a,b){if(b<=a)throw Error('برای این شاخص، افزایش وزن خالص باید مثبت باشد.');return b-a;}
  function rate(n,d){if(n>d)throw Error('تعداد رخداد نمی‌تواند بیشتر از جمعیت مبنا باشد.');return 100*n/d;}
  const kg=(id,l)=>p(id,l,'کیلوگرم');
  const days=(id='days')=>count(id,'تعداد روزهای دوره');
  const animalNote='نرخ‌ها و فضا را از اندازه‌گیری یا نظر کارشناس وارد کنید؛ نتیجه حدنصاب قانونی نیست.';
  addGeneral('livestock-adg','livestock','افزایش وزن روزانهٔ دام','(وزن پایان − وزن شروع) ÷ روزها',[kg('start','میانگین وزن شروع'),kg('end','میانگین وزن پایان'),days()],x=>[v((x.end-x.start)/x.days,'کیلوگرم/رأس/روز')],'برای یک گروه ثابت، با توزین هم‌شرایط. نتیجه می‌تواند منفی باشد.','growth');
  addGeneral('livestock-target','livestock','مدت نظری رسیدن به وزن هدف','(وزن هدف − وزن فعلی) ÷ رشد روزانه',[kg('start','وزن فعلی'),kg('end','وزن هدف'),p('gain','رشد روزانهٔ معتبر','kg/رأس/روز')],x=>[v(growth(x.start,x.end)/x.gain,'روز')],'فرض می‌کند نرخ رشد در این بازه ثابت است.','growth');
  addGeneral('livestock-ration','livestock','جیرهٔ روزانه و کل دوره از مصرف واردشده','خوراک روزانه = تعداد × خوراک هر رأس؛ کل = روزانه × روزها',[count('heads','تعداد دام هم‌گروه'),p('kg','خوراک تازه به ازای هر رأس','kg/روز'),days()],x=>[v(x.heads*x.kg,'کیلوگرم در روز','روزانه'),v(x.heads*x.kg*x.days,'کیلوگرم','دوره')],'مقدار مصرف، ورودی است؛ جیره تجویز نمی‌شود.','feed');
  addGeneral('livestock-dry','livestock','ماده خشک و پروتئین خام جیره','DM = وزن تر × (۱ − رطوبت/۱۰۰)؛ پروتئین = DM × CP/۱۰۰',[kg('fed','وزن خوراک تر'),f('moisture','رطوبت خوراک','درصد',0,99.999),pct('cp','پروتئین خام روی مبنای ماده خشک')],x=>{
    const dm=x.fed*(1-x.moisture/100);return [v(dm,'کیلوگرم ماده خشک','جرم ماده خشک'),v(dm*x.cp/100,'کیلوگرم','جرم پروتئین')];
  },'پروتئین باید روی مبنای ماده خشک گزارش شده باشد.','feed');
  addGeneral('livestock-fcr','livestock','ضریب تبدیل خوراک دام','خوراک مصرفی بر مبنای خشک ÷ افزایش وزن زندهٔ همان گروه',[kg('feed','خوراک مصرفی خشک'),kg('start','وزن زنده کل در شروع'),kg('end','وزن زنده کل در پایان')],x=>[v(x.feed/growth(x.start,x.end),'kg DM/kg افزایش وزن')],'تعداد و اعضای گروه ثابت باشند؛ تغییر ترکیب دام‌ها نتیجه را منحرف می‌کند.','cattleFcr');
  addGeneral('livestock-water','livestock','آب آشامیدنی دام از مصرف سرانه','تعداد × لیتر هر رأس در روز',[count('n','تعداد دام'),p('rate','مصرف تأییدشدهٔ هر رأس','لیتر/رأس/روز')],x=>[v(x.n*x.rate,'لیتر در روز')],'شست‌وشو و سرمایش جدا هستند؛ نرخ به خوراک، دما و مرحله وابسته است.','cattleWater');
  addGeneral('livestock-milk','livestock','تولید شیر دوره','دام‌های شیرده × میانگین kg در دام‌روز × روزها',[count('n','تعداد متوسط ثابت دام شیرده'),p('milk','جرم شیر هر دام در روز','kg/روز'),days()],x=>[v(x.n*x.milk,'کیلوگرم در روز','روزانه'),v(x.n*x.milk*x.days,'کیلوگرم','دوره')],'تولید را با جرم گزارش کنید؛ کیلوگرم و لیتر یکی نیستند.','feed');
  addGeneral('livestock-area','livestock','سهم واقعی فضا به ازای دام','مساحت مفید ثبت‌شده ÷ تعداد واقعی دام',[a('area','سطح مفید جایگاه'),count('n','تعداد دام در همان فضا')],x=>[v(x.area/x.n,'مترمربع/رأس')],animalNote);
  addGeneral('poultry-density','poultry','تراکم سالن به‌صورت قطعه و وزن','تعداد ÷ کف مفید؛ تعداد × وزن زنده متوسط ÷ کف مفید',[count('n','تعداد زنده فعلی'),kg('weight','وزن زنده متوسط هر قطعه'),a('area','مساحت کف مفید سالن')],x=>[v(x.n/x.area,'قطعه/مترمربع'),v(x.n*x.weight/x.area,'کیلوگرم زنده/مترمربع')],'زمین کل یا فضاهای غیرقابل‌استفاده را وارد نکنید؛ حد مجاز سلامت یا پروانه نیست.','poultry');
  addGeneral('poultry-hen-day','poultry','درصد تخم‌گذاری مرغ‌روز','۱۰۰ × تخم تولیدشده ÷ مجموع مرغ‌های زنده در هر روز',[f('eggs','تعداد تخم در دوره','عدد',0,1e9,true),count('henDays','مجموع مرغ‌روز زنده')],x=>[v(rate(x.eggs,x.henDays),'٪')],'مثلاً ۹۵ مرغ در یک روز و ۹۴ مرغ در روز بعد: ۱۸۹ مرغ‌روز.','henDay');
  addGeneral('poultry-eggmass','poultry','جرم تخم و تبدیل خوراک تخم‌گذار','جرم تخم = تعداد × وزن گرم ÷ ۱۰۰۰؛ FCR = خوراک ÷ جرم تخم',[count('eggs','تعداد تخم'),p('grams','وزن متوسط تخم','گرم'),kg('feed','خوراک مصرفی همان دوره')],x=>{
    const mass=x.eggs*x.grams/1000;return [v(mass,'کیلوگرم','جرم تخم'),v(x.feed/mass,'kg خوراک/kg تخم','ضریب تبدیل'),v(x.feed/(x.eggs/12),'kg خوراک/دوجین','خوراک به ازای دوجین')];
  },'خوراک و تخم باید مربوط به دوره و گلهٔ یکسان باشند.','poultry');
  addGeneral('poultry-fcr','poultry','ضریب تبدیل پرندهٔ گوشتی','خوراک مصرفی ÷ افزایش مثبت جرم زنده',[kg('feed','خوراک مصرفی'),kg('start','جرم زندهٔ گروه در شروع'),kg('end','جرم زندهٔ همان گروه در پایان')],x=>[v(x.feed/growth(x.start,x.end),'kg/kg')],'در گله دارای تلفات، روش اصلاح و مبنای خوراک در گزارش درج شود.','poultry');
  addGeneral('poultry-loss','poultry','تلفات و بقا در دورهٔ بسته','تلفات = ۱۰۰×تعداد تلف/تعداد اولیه؛ بقا = ۱۰۰−تلفات',[count('start','تعداد اولیه'),f('loss','تعداد تلفات','عدد',0,1e9,true)],x=>{const r=rate(x.loss,x.start);return [v(r,'٪','تلفات'),v(100-r,'٪','بقا')];},'فقط برای دورهٔ بدون ورود و خروج دیگر.');
  addGeneral('poultry-water','poultry','آب گله از مصرف هر قطعه','تعداد زنده × مصرف هر قطعه',[count('n','تعداد زنده'),p('rate','مصرف تأییدشدهٔ هر پرنده','لیتر/قطعه/روز')],x=>[v(x.n*x.rate,'لیتر در روز')],'نرخ نوشیدن با سن، شرایط و شرایط سالن تغییر می‌کند؛ آب شست‌وشو جدا.');
  addGeneral('fish-biomass','fish','زی‌توده و خوراک روزانهٔ ماهی','kg = تعداد زنده × گرم ÷۱۰۰۰؛ خوراک روزانه = زی‌توده × نرخ/۱۰۰',[count('live','تعداد زنده'),p('g','میانگین وزن زنده','گرم در ماهی'),pct('rate','نرخ خوراک‌دهی تعیین‌شده در روز')],x=>{
    const kg=x.live*x.g/1000;return [v(kg,'کیلوگرم','زی‌توده'),v(kg*x.rate/100,'کیلوگرم در روز','خوراک')];
  },'نرخ خوراک ورودی است؛ از مساحت زمین یا ظرفیت اسمی استخراج نمی‌شود.','fish');
  addGeneral('fish-fcr','fish','ضریب تبدیل خوراک شیلات','خوراک خشک ÷ افزایش مثبت زی‌تودهٔ تر',[kg('feed','خوراک خشک مصرفی'),kg('start','زی‌تودهٔ تر شروع'),kg('end','زی‌تودهٔ تر پایان')],x=>[v(x.feed/growth(x.start,x.end),'kg خشک/kg تر')],'برای دوره و گروه یکسان؛ تغییر موجودی یا تلفات باید در روش گزارش لحاظ شود.','fish');
  addGeneral('fish-density','fish','تراکم زی‌توده در حجم واقعی آب','زی‌توده ÷ حجم آب',[kg('kg','زی‌تودهٔ فعلی'),p('volume','حجم واقعی آب','مترمکعب')],x=>[v(x.kg/x.volume,'kg/m³')],'گزارش تراکم است، نه تعیین ظرفیت مجاز یا اکسیژن‌رسانی.','fish');
  addGeneral('fish-pond','fish','حجم هندسی استخر و تعویض آب','V = مساحت آب × عمق متوسط؛ زمان نظری=V÷Q',[a('area','سطح آب استخر'),met('depth','عمق متوسط مؤثر'),p('flow','دبی ورودی اندازه‌گیری‌شده','لیتر در ثانیه')],x=>{
    const vol=x.area*x.depth;return [v(vol,'مترمکعب','حجم'),v(vol/(3.6*x.flow),'ساعت','زمان ماند نظری'),v(86.4*x.flow/vol,'بار در روز','تعویض نظری')];
  },'فرض عمق میانگین معتبر و اختلاط نظری؛ برای تجویز تهویه یا کیفیت آب کافی نیست.');
  addGeneral('fish-survival','fish','بقا و رشد ویژهٔ ماهی','بقا = زنده/اولیه؛ SGR=۱۰۰×ln(وزن پایان/شروع)/روز',[count('stock','تعداد ورودی'),f('live','تعداد زنده پایان','عدد',0,1e9,true),p('start','وزن متوسط اولیه','گرم'),p('end','وزن متوسط نهایی','گرم'),days()],x=>[v(rate(x.live,x.stock),'٪','بقا'),v(100*Math.log(x.end/x.start)/x.days,'٪ در روز','رشد ویژه')],'گروه بسته؛ رشد ویژه بر وزن متوسط هم‌واحد است.','fish');
  addGeneral('bee-honey','bee','تولید عسل از کلنی‌های تولیدکننده','عسل دوره = تعداد کلنی تولیدکننده × میانگین عملکرد همان دوره',[count('n','کلنی‌های واقعاً تولیدکننده'),p('yield','عسل هر کلنی در دوره','کیلوگرم')],x=>[v(x.n*x.yield,'کیلوگرم در دوره')],'به کلنی غیرتولیدکننده تعمیم ندهید.','honey');
  addGeneral('bee-efficiency','bee','عملکرد واقعی عسل به ازای کلنی','تولید اندازه‌گیری‌شده ÷ کلنی‌های تولیدکننده',[kg('honey','جرم عسل برداشت‌شده در دوره'),count('n','کلنی تولیدکننده')],x=>[v(x.honey/x.n,'کیلوگرم/کلنی در دوره')],'صورت و مخرج مربوط به دورهٔ یکسان باشند.','honey');
  addGeneral('bee-royal','bee','ژل رویال: تولید از برداشت اندازه‌گیری‌شده','گرم در دوره = سلول‌های واقعاً برداشت‌شده × گرم ژل در سلول × تعداد نوبت',[count('cells','میانگین صحیح سلول‌های برداشت‌شده هر نوبت'),p('g','جرم اندازه‌گیری‌شده ژل هر سلول','گرم'),count('turn','تعداد نوبت‌های مشابه')],x=>[v(x.cells*x.g*x.turn,'گرم در دوره'),v(x.cells*x.g*x.turn/1000,'کیلوگرم در دوره')],'رابطهٔ حساب تولید است؛ ضریب زیستی یا حدنصاب مجوز نیست.');
  addGeneral('bee-queen','bee','درصد پذیرش سلول و موفقیت جفت‌گیری ملکه','۱۰۰ × پذیرفته/عرضه‌شده؛ ۱۰۰ × موفق/ارزیابی‌شده',[count('offered','سلول ارائه‌شده'),f('accepted','سلول پذیرفته‌شده','عدد',0,1e9,true),count('examined','ملکه ارزیابی‌شده'),f('mated','ملکه موفق','عدد',0,1e9,true)],x=>[v(rate(x.accepted,x.offered),'٪','پذیرش'),v(rate(x.mated,x.examined),'٪','موفقیت')],'دو مخرج جداست و هیچ نرخ پیش‌فرضی اعمال نمی‌شود.');
  addGeneral('wild-enclosure','wildlife','محاسبه هندسی محوطه و سهم فضای واقعی','سطح هندسی = طول × عرض؛ سهم واقعی = سطح مفید ÷ شمار افراد',[met('length','طول محوطه مستطیلی'),met('width','عرض محوطه مستطیلی'),a('usable','سطح مفیدِ بررسی‌شده'),count('n','شمار فعلی افراد')],x=>{
    const bounds=x.length*x.width;if(x.usable>bounds)throw Error('سطح مفید بیش از محدودهٔ هندسی وارد شده است.');
    return [v(bounds,'مترمربع','سطح هندسی'),v(x.usable/x.n,'مترمربع/فرد','سهم فعلی')];
  },'فقط نگهداری مجاز؛ نه تعیین ظرفیت، مجوز اسارت یا استاندارد رفاه گونه. منبع خارجی صرفاً برای تمایز رفاه از شاخص هندسی.','wildlife');
  addGeneral('wild-monitor','wildlife','ثبت مصرف مشاهده‌شده در نگهداری مجاز','خوراک یا آب روزانه = مجموع مشاهده‌شده ÷ روزها؛ سرانه = روزانه ÷ شمار ثابت',[kg('feed','خوراک مصرف‌شده در کل دوره'),p('water','آب مصرف‌شده در کل دوره','لیتر'),count('n','تعداد ثابت و ثبت‌شده افراد'),days()],x=>[v(x.feed/x.days/x.n,'کیلوگرم/فرد/روز','خوراک مشاهده‌شده'),v(x.water/x.days/x.n,'لیتر/فرد/روز','آب مشاهده‌شده')],'دستور خوراک‌دهی یا تصمیم دربارهٔ انتقال/نگهداری نیست. گونه و شرایط را متخصص و مرجع ذی‌صلاح تعیین می‌کنند.','wildlife');

  function numeric(raw){
    if(typeof raw==='number')return raw;
    let t=String(raw??'').trim().replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/−/g,'-').replace(/٫/g,'.').replace(/[٬،]/g,',');
    if(!/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(t))return NaN;
    return Number(t.replace(/,/g,''));
  }
  const defaultCover=60; // Editable design scenario requested by the office; not a legal limit.
  function quickGreenhouse(rawLand, options={}){
    function read(raw,label,max,whole=false){
      const n=numeric(raw);
      if(!Number.isFinite(n)||n<=0||n>max||(whole&&!Number.isSafeInteger(n)))
        throw Error('«'+label+'» را با عدد مثبت و در دامنهٔ نوشته‌شده وارد کنید.');
      return n;
    }
    function optional(key,label,max,whole=false){
      const raw=options[key];
      return String(raw??'').trim()==='' ? null : read(raw,label,max,whole);
    }
    const land=read(rawLand,'مساحت کل زمین',1e9);
    const cover=optional('cover','درصد اشغال سازه (تا ۱۰۰)',100)??defaultCover;
    const footprint=land*(cover/100), remainder=land-footprint;
    const cropShare=optional('cropShare','درصد سطح زیر کشت از سازه (تا ۱۰۰)',100);
    const declaredUnit=options.waterUnit;
    const flowBasis=declaredUnit==='flow-ha'?10000:declaredUnit==='flow-1000'?1000:null;
    const isDaily=declaredUnit==='daily-area', isTotalFlow=declaredUnit==='flow-total';
    if(String(options.waterRate??'').trim()!==''&&!isDaily&&!isTotalFlow&&flowBasis===null)
      throw Error('پیش از محاسبه، واحد و مبنای نوشته‌شده در سند را انتخاب کنید.');
    const waterRate=optional('waterRate','نرخ آب یا دبی با واحد انتخاب‌شده',1e6);
    const days=isDaily?optional('days','روزهای دوره (حداکثر ۳۶۶۰، عدد صحیح)',3660,true):null;
    const cropBasis=options.cropBasis==='land'?'land':'footprint';
    const crop=cropShare===null?null:(cropBasis==='land'?land:footprint)*(cropShare/100);
    if(crop!==null&&crop>footprint)throw Error('سطح خالص کشت از سطح سازه بیشتر شده است؛ مبنا یا درصدها را بررسی کنید.');
    const hours=isTotalFlow||flowBasis!==null?optional('hours','ساعت کارکرد روزانه (تا ۲۴ ساعت)',24):null;
    const daily=!isDaily||crop===null||waterRate===null?null:crop*waterRate;
    const total=daily===null||days===null?null:daily*days;
    const flow=waterRate===null?null:isTotalFlow?waterRate:flowBasis===null?null:waterRate*(footprint/flowBasis);
    const hourlyM3=flow===null?null:flow*3.6;
    const operatingM3=hourlyM3===null||hours===null?null:hourlyM3*hours;
    return {land,cover,footprint,remainder,cropShare,cropBasis,waterRate,days,crop,daily,total,flow,flowBasis,hours,hourlyM3,operatingM3};
  }
  function parsePhases(str) {
    const rows=String(str??'').split(/\r?\n/).filter(x=>x.trim());
    if(!rows.length||rows.length>36)throw Error('بین یک تا ۳۶ مرحله وارد کنید.');
    return rows.map((s,i)=>{
      const x=s.split(/[؛;\t]/).map(numeric), [d,p,k,l]=x;
      if(x.length!==4||!x.every(Number.isFinite)||!Number.isInteger(d)||d<1||d>366||p<=0||k<=0||l<0||l>100)
        throw Error('ردیف '+(i+1)+' معتبر نیست: روز صحیح؛ PET مثبت؛ Kc مثبت؛ درصد اتلاف ۰ تا ۱۰۰.');
      return x;
    });
  }
  function run(id,raw){
    const m=models.find(t=>t.id===id);
    if(!m?.calc)throw Error('این رابطه برای محاسبهٔ خودکار فعال نیست.');
    const input={};
    for(const field of m.fields){
      if(field.multiline){input[field.id]=parsePhases(raw[field.id]);continue;}
      const n=numeric(raw[field.id]);
      if(!Number.isFinite(n)||Math.abs(n)>1e12||n<field.min||n>field.max||(field.integer&&!Number.isSafeInteger(n)))
        throw Error('«'+field.label+'» را با واحد و دامنهٔ درست وارد کنید.');
      input[field.id]=n;
    }
    const result=m.calc(input);
    if(result.some(r=>!Number.isFinite(r.value)||Math.abs(r.value)>1e15))throw Error('نتیجه خارج از محدودهٔ این برگه است.');
    return result;
  }
  const crops=Object.freeze({
    tomato:{name:'گوجه‌فرنگی',peak:10.5},
    cucumber:{name:'خیار'},
    pepper:{name:'فلفل دلمه‌ای'},
    lettuce:{name:'کاهو'},
    eggplant:{name:'بادمجان'},
    melon:{name:'طالبی'},
    rose:{name:'رز',peak:29.5},
    other:{name:'محصول دیگر'}
  });
  function cropIrrigation({crop,basis,mode,phases}){
    if(!Object.hasOwn(crops,crop))throw Error('محصول طرح را انتخاب کنید.');
    if(!Number.isFinite(basis)||basis<=0)throw Error('ابتدا سطح زیر کشت را از روی سهم آن در کف سازه مشخص کنید.');
    if(mode==='reference'){
      const peak=crops[crop].peak;
      if(!peak)throw Error('برای این محصول نرخ اوجِ قابل استفاده در این مرجع ثبت نشده است.');
      return {rate:peak,litres:basis*peak};
    }
    if(mode!=='cycle')throw Error('روش محاسبه را انتخاب کنید.');
    const values=run('cycle-water',{crop:basis,phases});
    return {days:values[0].value,net:values[1].value,litres:values[2].value,daily:values[3].value,
      stages:parsePhases(phases).map(([d,pet,kc,loss])=>({d,pet,kc,loss,litres:basis*d*pet*kc*(1+loss/100)}))};
  }
  function quickFromProduct(land, product, options={}){
    const geometry=quickGreenhouse(land,{cover:options.cover});
    const selected=Object.hasOwn(crops,product);
    const wantsOffice=selected&&String(options.cropShare??'').trim()==='';
    const usingOfficeCrop=wantsOffice&&geometry.footprint>=geometry.land*0.6;
    const scenario=usingOfficeCrop?{cropShare:60,cropBasis:'land'}:options;
    const result=quickGreenhouse(land,{cover:options.cover,cropShare:scenario.cropShare,cropBasis:scenario.cropBasis});
    const comparison=result.crop!==null&&selected&&crops[product].peak?
      cropIrrigation({crop:product,basis:result.crop,mode:'reference'}):null;
    return {...result,comparison,usingOfficeCrop,officeConflict:wantsOffice&&!usingOfficeCrop};
  }
  root.NezamTechnical474={groups,models,numeric,run,quickGreenhouse,cropIrrigation,quickFromProduct};
  if(typeof document==='undefined')return;
  const $=s=>document.getElementById('technical474-'+s);
  const labelNum=n=>n.toLocaleString('fa-IR',{maximumFractionDigits:5});
  const make=(tag,value,cls)=>{const e=document.createElement(tag);if(value)e.textContent=value;if(cls)e.className=cls;return e;};
  const greenOrder=['geometry','water','drip','air','heat','light','load','review'];
  const orderFor = k => k==='greenhouse' ? greenOrder : [Object.hasOwn(groups,k)?k:'mushroom'];
  let kind='greenhouse', group='water', step=0;
  let cache={};
  function elOption(value,label){const e=make('option',label);e.value=value;return e;}
  function visibleModels(){return models.filter(x=>x.group===group);}
  const quickInputs={cover:'quick-cover',cropShare:'quick-crop',waterRate:'quick-rate',days:'quick-days',hours:'quick-hours'};
  function appendEquation(out,name,formula,unit){
    const li=make('li',null,'mb-1');
    const eq=make('bdi',formula,'fw-bold');eq.dir='ltr';
    li.append(make('span',name+': '),eq,make('span',' '+unit));out.append(li);
  }
  const phaseFields=[['روزهای مرحله','numeric'],['PET داخل، میلی‌متر در روز','decimal'],['ضریب محصول مرحله (Kc)','decimal'],['اتلاف افزوده (درصد)','decimal']];
  let phaseSequence=0;
  function addPhase(){
    const phaseKey=++phaseSequence;
    const host=$('crop-phases');
    if(host.children.length>=36)return;
    const row=make('fieldset',null,'border rounded p-2 mb-2');
    row.append(make('legend','مرحلهٔ '+labelNum(host.children.length+1),'float-none w-auto fs-6 mb-1'));
    const fields=make('div',null,'row g-2');
    for(const [name,mode] of phaseFields){
      const label=make('label',name,'col-6 col-lg-3');
      const input=make('input',null,'form-control form-control-sm');
      input.inputMode=mode;input.dir='ltr';
      input.id='technical474-phase-'+phaseKey+'-'+fields.children.length;
      input.addEventListener('input',renderQuick);
      const key=['phaseDays','phasePet','phaseKc','phaseLoss'][fields.children.length];
      label.append(input);fields.append(label);
      root.NezamFieldGuides?.addHelp(input,root.NezamFieldGuides.desk[key]);
    }
    const remove=make('button','حذف این مرحله','btn btn-sm btn-outline-secondary mt-2');remove.type='button';
    remove.addEventListener('click',()=>{
      row.remove();
      if(!host.children.length)addPhase();
      Array.from(host.children).forEach((el,i)=>{el.querySelector('legend').textContent='مرحلهٔ '+labelNum(i+1);});
      $('crop-add').disabled=false;
      renderQuick();$('crop-add').focus();
    });
    row.append(fields,remove);host.append(row);
    $('crop-add').disabled=host.children.length>=36;
  }
  function resetPhases(){
    $('crop-phases').replaceChildren();addPhase();
  }
  function renderCrop(q){
    const out=$('crop-result'), hint=$('crop-hint'), crop=$('crop-product').value;
    const mode=$('crop-mode').value;
    out.replaceChildren();
    $('crop-guide').hidden=!q;
    const selected=Object.hasOwn(crops,crop)?crops[crop]:null;
    const peak=$('crop-mode').querySelector('[value="reference"]');
    peak.disabled=!selected?.peak;
    if(mode==='reference'&&!selected?.peak)$('crop-mode').value='cycle';
    const current=$('crop-mode').value;
    $('crop-phase-box').hidden=current!=='cycle'||!selected||q?.crop==null;
    $('crop-measured-box').hidden=current!=='measured';
    if(!q)return;
    const n=labelNum;
    if(current==='measured'){
      const unit=$('quick-water-unit').value, isDaily=unit==='daily-area';
      const hasCrop=!!selected&&q.crop!==null;
      $('quick-rate').disabled=!unit||(isDaily&&!hasCrop);
      $('quick-days-wrap').hidden=!isDaily||!hasCrop;
      $('quick-hours-wrap').hidden=!unit||isDaily;
      if(!unit){hint.textContent='واحد و مبنا را دقیقاً مطابق سند انتخاب کنید؛ دبی با مصرف روزانه فرق دارد.';return;}
      if(isDaily&&!hasCrop){
        hint.textContent=!selected?'برای میانگین روزانه، ابتدا محصول را انتخاب کنید.':'برای میانگین روزانه، سهم زیر کشت را وارد کنید؛ سطح سازه به‌جای آن استفاده نمی‌شود.';
        return;
      }
      hint.textContent=isDaily?'فقط نرخ معتبر همین محصول و دوره بر مترمربع زیر کشت را وارد کنید. عددی با واحد لیتر بر ثانیه را اینجا نزنید.':
        'دبی را با همان مبنای سند وارد کنید. حجم آب فقط با مدت کارکرد محاسبه می‌شود و معادل مصرف واقعی گیاه یا حقابه نیست.';
      try{
        const data=quickGreenhouse(q.land,{cover:q.cover,cropShare:q.cropShare,cropBasis:q.cropBasis,waterUnit:unit,waterRate:$('quick-rate').value,days:$('quick-days').value,hours:$('quick-hours').value});
        if(data.daily!==null){
          appendEquation(out,'میانگین روزانهٔ آبیاری '+selected.name,n(q.crop)+' × '+n(data.waterRate)+' = '+n(data.daily),'لیتر در روز');
          if(data.total!==null)appendEquation(out,'آب کل دوره',n(data.daily)+' × '+n(data.days)+' = '+n(data.total),'لیتر');
        }
        if(data.flow!==null){
          const fmtFlow=v=>v.toLocaleString('fa-IR',{maximumSignificantDigits:10});
          if(data.flowBasis===null)appendEquation(out,'دبی کل واردشده، بدون ضرب در مساحت',fmtFlow(data.flow),'لیتر بر ثانیه');
          else appendEquation(out,'دبی برآوردی بر پایهٔ سطح سازه',fmtFlow(data.waterRate)+' × '+n(q.footprint)+' ÷ '+n(data.flowBasis)+' = '+fmtFlow(data.flow),'لیتر بر ثانیه');
          appendEquation(out,'حجم متناظر با یک ساعت کارکرد',fmtFlow(data.flow)+' × ۳٫۶ = '+fmtFlow(data.hourlyM3),'مترمکعب در ساعت');
          if(data.operatingM3!==null)appendEquation(out,'حجم روزانه بر پایهٔ ساعت کارکرد',fmtFlow(data.flow)+' × '+n(data.hours)+' × ۳٫۶ = '+fmtFlow(data.operatingM3),'مترمکعب در روز');
        }
      }catch(e){hint.textContent=e.message;}
      return;
    }
    if(!selected){hint.textContent='گام ۲: محصول را انتخاب کنید.';return;}
    if(q.crop===null){hint.textContent='گام ۳: سهم زیر کشت و مبنای آن را مشخص کنید. راهرو و فضاهای بدون کشت ممکن است بخشی از کف سازه باشند.';return;}
    const name=selected.name;
    if(current==='reference'){
      const estimate=cropIrrigation({crop,basis:q.crop,mode:current});
      appendEquation(out,'برآورد مقایسه‌ای اوج '+name,n(q.crop)+' × '+n(estimate.rate)+' = '+n(estimate.litres),'لیتر در روز');
      hint.textContent='گام ۴: این مقایسه از جدول اوج منبع است و برای خفر کالیبره نشده؛ میانگین دوره یا دبی مجوز نیست.';
      return;
    }
    const rows=Array.from($('crop-phases').children,row=>Array.from(row.querySelectorAll('input'),input=>input.value.trim()));
    const phases=rows.flatMap((row,i)=>row.every(value=>value==='')&&i===0&&rows.length===1?[]:[row.join('؛')]).join('\n');
    if(!phases){hint.textContent='میانگین معتبر خفر از مساحت و محصول به‌تنهایی به دست نمی‌آید. فقط اگر دادهٔ طرح را دارید، روزهای هر مرحله، PET داخل گلخانه، Kc و اتلاف را وارد کنید.';return;}
    try{
      const data=cropIrrigation({crop,basis:q.crop,mode:current,phases});
      data.stages.forEach(({d,pet,kc,loss,litres},i)=>appendEquation(out,'آب مرحلهٔ '+n(i+1),
        n(q.crop)+' × '+n(d)+' × '+n(pet)+' × '+n(kc)+' × (۱ + '+n(loss)+' ÷ ۱۰۰) = '+n(litres),'لیتر'));
      appendEquation(out,'میانگین روزانهٔ کل دورهٔ '+name,n(data.litres)+' ÷ '+n(data.days)+' = '+n(data.daily),'لیتر در روز');
      hint.textContent='جمع آب آبیاری '+n(data.days)+' روز: '+n(data.litres)+' لیتر. این نتیجه در پرونده ذخیره نمی‌شود.';
    }catch(e){hint.textContent=e.message;}
  }
  function renderQuick(){
    const output=$('quick-result'), status=$('quick-status'), preview=$('quick-preview');
    output.replaceChildren();preview.replaceChildren();
    $('quick-assumption').textContent='نسبت سازه: '+($('quick-cover').value.trim()||labelNum(defaultCover))+'٪، فرض قابل تغییر طرح؛ نه ضابطهٔ مجوز.';
    if(!$('quick-land').value.trim()){status.textContent='گام ۱: مساحت کل زمین را وارد کنید.';renderCrop(null);return;}
    try{
      const q=quickFromProduct($('quick-land').value,$('crop-product').value,{cover:$('quick-cover').value,cropShare:$('quick-crop').value,cropBasis:$('quick-crop-basis').value});
      const n=labelNum;
      appendEquation(output,'سطح برآوردی سازه',n(q.land)+' × '+n(q.cover)+' ÷ ۱۰۰ = '+n(q.footprint),'مترمربع');
      appendEquation(output,'باقیماندهٔ هندسی قطعه',n(q.land)+' − '+n(q.footprint)+' = '+n(q.remainder),'مترمربع');
      if(q.crop!==null)appendEquation(output,'سطح برآوردی زیر کشت ('+(q.cropBasis==='land'?'از کل زمین':'از کف سازه')+')',n(q.cropBasis==='land'?q.land:q.footprint)+' × '+n(q.cropShare)+' ÷ ۱۰۰ = '+n(q.crop),'مترمربع');
      status.textContent=q.usingOfficeCrop?'سطح خالص خودکار از فرض دفتر (۶۰٪ کل زمین) محاسبه شد؛ این نسبت ضابطهٔ مجوز نیست.':
        q.officeConflict?'فرض ۶۰٪ کل زمین از سطح سازه بیشتر است؛ نسبت یا سطح خالص طرح را مشخص کنید.':
        'مساحت را وارد و محصول را انتخاب کنید؛ عدد دیگری برای برآورد اولیه لازم نیست.';
      if(q.comparison){
        appendEquation(preview,'مقایسهٔ اوجِ مرجع، نه نیاز متوسط خفر',n(q.crop)+' × '+n(q.comparison.rate)+' = '+n(q.comparison.litres),'لیتر در روز');
        const src=make('a','نشریهٔ ۴۷۴، جدول اوج، نه ضریب محلی');
        src.href=base+'#page=135';src.target='_blank';src.rel='noopener noreferrer';
        const li=make('li');li.append(src);preview.append(li);
      }else if($('crop-product').value)preview.append(make('li','برای اوج آب این محصول، عدد قابل استناد در این برگه موجود نیست.'));

      renderCrop(q);
    }catch(e){
      status.textContent=e.message;
      // Preserve the valid land calculation and keep dependent inputs accessible.
      try{
        const q=quickGreenhouse($('quick-land').value,{cover:$('quick-cover').value});
        const n=labelNum;
        appendEquation(output,'سطح برآوردی سازه',n(q.land)+' × '+n(q.cover)+' ÷ ۱۰۰ = '+n(q.footprint),'مترمربع');
        appendEquation(output,'باقیماندهٔ هندسی قطعه',n(q.land)+' − '+n(q.footprint)+' = '+n(q.remainder),'مترمربع');
        $('crop-guide').hidden=false;
        $('crop-result').replaceChildren();$('crop-hint').textContent='برای ادامه، عدد نامعتبر را اصلاح کنید.';
      }catch{renderCrop(null);}
    }
  }
  function init(){
    if(!$('root'))return;
    if(!$('category'))return;
    $('quick-cover').placeholder=labelNum(defaultCover);
    $('crop-product').append(...Object.entries(crops).map(([key,c])=>elOption(key,c.name)));
    for(const id of ['quick-land',...Object.values(quickInputs)])$(id).addEventListener('input',renderQuick);
    $('crop-add').addEventListener('click',()=>{addPhase();$('crop-phases').lastElementChild.querySelector('input').focus();renderQuick();});
    resetPhases();
    $('crop-product').addEventListener('change',()=>{resetPhases();$('quick-rate').value='';$('quick-days').value='';renderQuick();});
    $('crop-mode').addEventListener('change',renderQuick);
    $('quick-water-unit').addEventListener('change',()=>{$('quick-rate').value='';$('quick-days').value='';$('quick-hours').value='';renderQuick();});
    $('quick-crop-basis').addEventListener('change',()=>{$('quick-crop').value='';renderQuick();});
    $('crop-land60').addEventListener('click',()=>{$('quick-crop-basis').value='land';$('quick-crop').value='۶۰';renderQuick();});
    $('crop-all').addEventListener('click',()=>{$('quick-crop-basis').value='footprint';$('quick-crop').value='۱۰۰';renderQuick();});
    $('quick-reset').addEventListener('click',()=>{
      for(const id of ['quick-land',...Object.values(quickInputs),'crop-product','quick-water-unit'])$(id).value='';
      resetPhases();
      $('quick-crop-basis').value='footprint';
      $('crop-mode').value='cycle';
      renderQuick();$('quick-land').focus();
    });
    renderQuick();
    $('kind').addEventListener('change',()=>{kind=$('kind').value; group=kind==='greenhouse'?'water':kind;step=0;updateGroups();});
    root.NezamTechnical474.openFromCase=()=>{
      const key=document.getElementById('c-act-type')?.value || '';
      kind=key.startsWith('mushroom_')?'mushroom':key.startsWith('fish_')?'fish':key.startsWith('poultry_')?'poultry':
        ['calf','cow','lamb','goat','sheep_high','camel'].includes(key)?'livestock':'greenhouse';
      if(kind==='greenhouse'){
        for(const id of [...Object.values(quickInputs),'crop-product','quick-water-unit'])$(id).value='';
        resetPhases();
        $('quick-crop-basis').value='footprint';
        $('crop-mode').value='cycle';
        const land=key.startsWith('greenhouse_')?document.getElementById('c-actual-land')?.value:'';
        $('quick-land').value=land||'';renderQuick();
      }
      $('kind').value=kind;group=kind==='greenhouse'?'water':kind;step=0;updateGroups();
      root.switchMainPane('pane-technical');
    };
    $('category').addEventListener('change',()=>{group=$('category').value;step=0;render();});
    $('jump').addEventListener('change',()=>{step=Number($('jump').value);render();});
    $('back').addEventListener('click',()=>move(-1)); $('next').addEventListener('click',()=>move(1));
    $('form').addEventListener('submit',e=>{e.preventDefault();compute();});
    $('calculate').addEventListener('click',compute);
    $('reset').addEventListener('click',()=>{cache={};render();});
    updateGroups();
  }
  function updateGroups(){
    const order=orderFor(kind);
    $('quick').hidden=kind!=='greenhouse';
    root.NezamCapacityQuick?.setKind(kind);
    $('category').replaceChildren(...order.map(k=>elOption(k,groups[k])));$('category').value=group;render();
  }
  function move(direction){
    if(visibleModels()[step+direction]){step+=direction;render();return;}
    const order=orderFor(kind), target=order[order.indexOf(group)+direction];
    if(target){group=target;step=direction>0?0:visibleModels().length-1;$('category').value=group;render();}
  }
  function compute(){
    const m=visibleModels()[step];
    $('result').replaceChildren();
    try{
      const data=run(m.id,cache[m.id]||{});
      const substitution=make('details',null,'mb-2');
      substitution.append(make('summary','اعداد جای‌گذاری‌شده در رابطه'));
      for(const field of m.fields){
        const raw=cache[m.id][field.id];
        const shown=field.multiline?raw:labelNum(numeric(raw));
        const el=make('div',field.label+' = '+shown+' ('+field.unit+')','text-break');
        el.style.whiteSpace='pre-line';
        substitution.append(el);
      }
      $('result').append(...data.map(x=>make('p',x.label+': '+labelNum(x.value)+' '+x.unit,'mb-1 fw-bold')),substitution);
      $('status').textContent='محاسبه انجام شد؛ هیچ مقداری در پرونده ثبت نشد.';
    }catch(e){$('status').textContent=e.message;}
  }
  function render(){
    const options=visibleModels(), m=options[step];if(!m)return;
    $('jump').replaceChildren(...options.map((f,i)=>elOption(String(i),f.title)));$('jump').value=String(step);
    $('progress').textContent='گام '+labelNum(step+1)+' از '+labelNum(options.length)+' در «'+groups[group]+'»';
    $('title').textContent=m.title;$('expression').textContent=m.formula;$('note').textContent=m.note;
    const pages=Array.isArray(m.page)?m.page:[m.page];
    $('source').replaceChildren(...pages.filter(Number.isInteger).map(page=>{
      const e=make('a',(m.book==='mushroom'?'فرم رسمی قارچ، ساختار ورودی‌ها؛ صفحهٔ ':m.book==='derived'?'مرجع زمینه؛ صفحهٔ ':'نشریهٔ ۴۷۴؛ صفحهٔ ')+labelNum(page)+' فایل PDF','me-2 d-inline-block');
      e.href=(m.book==='mushroom'?mushroomBase:base)+'#page='+page;e.target='_blank';e.rel='noopener noreferrer';return e;
    }));
    if(m.ref){const link=make('a','مرجع روش یا تعریف شاخص ↗','me-2 d-inline-block'); link.href=m.ref;link.target='_blank';link.rel='noopener noreferrer';$('source').append(link);}
    if(m.book==='technical')$('source').append(make('span','محاسبهٔ فنی، نه نصاب مجوز','text-muted'));
    $('fields').replaceChildren();$('result').replaceChildren();$('status').textContent='';
    if(!cache[m.id])cache[m.id]={};
    for(const def of m.fields){
      const wrap=make('label',def.label+' ('+def.unit+')','col-md-6 small fw-bold');
      const el=make(def.multiline?'textarea':'input',null,'form-control form-control-sm');
      el.dir='ltr';if(!def.multiline){el.type='text';el.inputMode=def.integer?'numeric':'decimal';}else{el.rows=3;el.placeholder='۳۰؛۳؛۰٫۸؛۱۰';}
      el.id='technical474-value-'+def.id;
      el.value=cache[m.id][def.id]||'';
      el.addEventListener('input',()=>{cache[m.id][def.id]=el.value;$('result').replaceChildren();$('status').textContent='';});
      wrap.append(el);$('fields').append(wrap);
      const guide=root.NezamFieldGuides?.lookup(m.id,def.id);
      if(guide)root.NezamFieldGuides.addHelp(el,guide);
    }
    $('calculate').disabled=!m.calc;
    const order=orderFor(kind);
    $('back').disabled=step===0&&group===order[0];
    $('next').disabled=step===options.length-1&&group===order.at(-1);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window==='undefined'?globalThis:window);
