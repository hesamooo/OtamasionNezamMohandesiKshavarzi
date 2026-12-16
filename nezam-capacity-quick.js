/* Scenario estimates only. No permit decisions, network, or record writes. */
(function(root){
  'use strict';
  const ross={text:'Aviagen، اهداف عملکرد راس ۳۰۸ مختلط، ۲۰۲۲، صفحهٔ ۴',url:'https://en.aviagen.com/assets/Tech_Center/Ross_Broiler/RossxRoss308-BroilerPerformanceObjectives2022-EN.pdf#page=4'};
  const density={text:'Aviagen، راهنمای مدیریت راس، ۲۰۲۵، ص ۹۹؛ وابسته به سالن و دما',url:'https://tmea.staging.aviagen.com/assets/Tech_Center/Ross_Broiler/Aviagen-ROSS-Broiler-Handbook-EN.pdf#page=99'};
  const census={text:'وزارت جهاد کشاورزی، آمارنامه زنبورستان‌های کشور ۱۴۰۱، جدول ۲–۱۷ فارس، ردیف خفر، ص ۳۴',url:'https://iranopendata.org/res/get/datasets/IODS2/2023/iod564.pdf#page=39'};
  const performance={ross35:{weight:2296,feed:3211,day:180},ross42:{weight:2998,feed:4586,day:207}};
  const houses={controlled:{label:'سالن با کنترل محیط (۳۰ کیلوگرم/مترمربع)',rate:30},
    hot:{label:'سالن باز با کنترل ضعیف در گرم‌ترین دوره (حد محافظه‌کارانه: ۱۶ کیلوگرم/مترمربع)',rate:16}};
  const groups={
    livestock:{label:'تعداد دام (رأس)',note:'برای ظرفیت از همان واحد ردیف استفاده کنید؛ مثلاً تعداد میش مادر یا گاو مولد، نه جمع کل گله.'},
    poultry:{label:'تعداد پرنده (قطعه)',note:'برای محاسبهٔ کف راس، تعداد پرندهٔ سن فروش را وارد کنید؛ مدل ساده، تلفات را وارد محاسبه نمی‌کند.'},
    bee:{label:'تعداد کندو یا کلنی',note:'میانگین سال ۱۴۰۱ معیار مقایسه است؛ شرایط گل‌دهی، کوچ و عملکرد امسال را پیش‌بینی نمی‌کند.'}
  };
  const registry=()=>root.NezamRegulatoryRules?.capacityReferenceRows?.()||[];
  const formats=Object.freeze({
    water:['نرخ معتبر آب واحد','لیتر/رأس یا قطعه/روز'],
    floor:['کف مفید به‌ازای هر قطعه','مترمربع/قطعه'],
    roof:['مساحت مسقف به‌ازای هر رأس یا قطعه','مترمربع/رأس یا قطعه'],
    open:['مساحت غیرمسقف به‌ازای هر رأس یا قطعه','مترمربع/رأس یا قطعه'],
    land:['نرخ مستند زمین کل برای طرح‌های خطی','مترمربع/رأس یا قطعه'],
    eggs:['تخم‌گذاری مرغ‌روز','درصد'],
    honey:['عملکرد طرح در دورهٔ مورد نظر','کیلوگرم/کلنی در دوره']
  });
  const n=x=>root.NezamTechnical474.numeric(x);
  const fmt=x=>x.toLocaleString('fa-IR',{maximumFractionDigits:5});
  const ros=id=>Object.hasOwn(performance,id);
  function profiles(group){
    if(group==='livestock')return [...registry().filter(x=>x.id!=='poultry_broiler').map(x=>[x.id,x.label+' (جدول تاریخی)']),['other','نوع دیگر یا نرخ اختصاصی طرح']];
    if(group==='poultry')return [['ross35','مرغ گوشتی راس ۳۰۸، ۳۵ روز'],['ross42','مرغ گوشتی راس ۳۰۸، ۴۲ روز'],['layer','مرغ تخم‌گذار، نرخ طرح'],['other','طیور دیگر، نرخ طرح']];
    if(group==='bee')return [['khafr','عسل؛ مقایسه با سرشماری خفر ۱۴۰۱'],['other','عسل؛ عملکرد معتبر زنبورستان خودتان']];
    return [];
  }
  function calculate(group,id,raw,assumptions={}){
    if(!profiles(group).some(([x])=>x===id))throw Error('نوع طرح را انتخاب کنید.');
    const count=n(raw);
    if(!Number.isSafeInteger(count)||count<=0||count>1e8)throw Error('ظرفیت را به صورت عدد صحیح مثبت (حداکثر ۱۰۰ میلیون) وارد کنید.');
    const rows=[],sources=[],missing=[];
    const row=(key,name,value,unit,formula)=>rows.push({key,name,value,unit,formula});
    const product=(key,name,rate,unit)=>row(key,name,count*rate,unit,fmt(count)+' × '+fmt(rate));
    function given(key){
      const raw=assumptions[key];
      if(String(raw??'').trim()==='')return null;
      const x=n(raw);
      if(!Number.isFinite(x)||x<=0||x>(key==='eggs'?100:1e6))throw Error('عدد «'+formats[key][0]+'» باید مثبت و در دامنهٔ واحد آن باشد.');
      return x;
    }
    function fromInput(key,name,unit){
      const rate=given(key);
      if(rate!==null)product(key,name,rate,unit);else missing.push(formats[key][0]);
    }
    if(group==='livestock'){
      const d=registry().find(x=>x.id===id);
      if(d){
        product('water','آب طرح بر مبنای جدول',d.water,'لیتر در روز');
        product('roof','سطح مسقف',d.roof,'مترمربع');
        product('open','سطح غیرمسقف',d.open,'مترمربع');
        if(d.minLand!=null)row('minLand','حداقل کل زمین در جدول (ثابت)',d.minLand,'مترمربع','حد نصاب ثابت');
        else missing.push('حداقل زمین کل از ضابطهٔ قابل اعمال');
        sources.push({text:d.source+'؛ کاربرد امروز باید با مرجع صدور کنترل شود.'});
        if(d.minCount!=null&&count<d.minCount)missing.push('تطبیق ظرفیت با حداقل '+fmt(d.minCount)+' رأس در همین جدول');
      }else{
        fromInput('water','آب طرح','لیتر در روز');
        fromInput('roof','سطح مسقف','مترمربع');fromInput('open','سطح غیرمسقف','مترمربع');
        fromInput('land','زمین برآوردی با نرخ طرح','مترمربع');
      }
    }
    if(group==='poultry'){
      if(ros(id)){
        const d=performance[id], mass=count*d.weight/1000;
        row('weight','وزن زندهٔ هدف گله',mass,'کیلوگرم',fmt(count)+' × '+fmt(d.weight)+' ÷ ۱٬۰۰۰');
        row('feedCycle','خوراک تجمعی هدف تا سن انتخابی',count*d.feed/1000,'کیلوگرم',fmt(count)+' × '+fmt(d.feed)+' ÷ ۱٬۰۰۰');
        row('feedDay','خوراک هدف در روز پایانی',count*d.day/1000,'کیلوگرم در روز',fmt(count)+' × '+fmt(d.day)+' ÷ ۱٬۰۰۰');
        sources.push(ross);
        const water=given('water'), archived=registry().find(x=>x.id==='poultry_broiler');
        if(water!==null)product('water','آب روزانه از نرخ طرح',water,'لیتر در روز');
        else if(archived){
          product('water','آب روزانه، مقایسه با جدول آرشیوی',archived.water,'لیتر در روز');
          sources.push({text:archived.source+'؛ عدد آرشیوی به سن یا اقلیم این گله کالیبره نشده است.'});
          missing.push('نرخ آب تأییدشده برای گله و فصل واقعی');
        }else missing.push('نرخ معتبر آب واحد');
        if(Object.hasOwn(houses,assumptions.house)){
          const rate=houses[assumptions.house].rate;
          row('floor','کف مفید بر اساس وزن و تراکم انتخابی',mass/rate,'مترمربع',fmt(mass)+' ÷ '+fmt(rate));
          sources.push(density);
        }else missing.push('نوع سالن برای برآورد کف مفید');
      }else{
        fromInput('water','آب روزانه از نرخ طرح','لیتر در روز');
        fromInput('floor','کف مفید سالن','مترمربع');
        if(id==='layer'){
          const rate=given('eggs');
          if(rate!==null)row('eggs','میانگین نظری تعداد تخم روزانه',count*rate/100,'عدد در روز',fmt(count)+' × '+fmt(rate)+' ÷ ۱۰۰');
          else missing.push('درصد تخم‌گذاری مرغ‌روز برای همین گله');
        }
      }
      fromInput('roof','سطح مسقف کل با نرخ طرح','مترمربع');
      fromInput('open','سطح غیرمسقف با نرخ طرح','مترمربع');
      fromInput('land','زمین برآوردی با نرخ طرح','مترمربع');
    }
    if(group==='bee'){
      if(id==='khafr'){
        row('honey','مقایسهٔ تولید عسل با میانگین تاریخی خفر',count*320610/36753,'کیلوگرم در سال',fmt(count)+' × (۳۲۰٬۶۱۰ ÷ ۳۶٬۷۵۳)');
        sources.push(census);
      }else fromInput('honey','تولید عسل از عملکرد طرح','کیلوگرم در دوره');
    }
    return {rows,missing,sources};
  }
  const $=id=>document.getElementById('capacity-'+id);
  const el=(tag,value='')=>{const x=document.createElement(tag);x.textContent=value;return x;};
  let group='', current='', state={};
  function form(key){
    const l=el('label',formats[key][0]+' ('+formats[key][1]+')');
    l.className='col-sm-6';
    const input=el('input');input.dir='ltr';input.inputMode='decimal';input.className='form-control form-control-sm';
    input.id='capacity-rate-'+key;input.value=state[key]||'';
    input.addEventListener('input',()=>{state[key]=input.value;render();});l.append(input);return l;
  }
  function option(k,v){const x=el('option',v);x.value=k;return x;}
  function configure(){
    const box=$('assumptions');box.replaceChildren();
    if(group==='livestock'&&current==='other')box.append(...['water','roof','open','land'].map(form));
    if(group==='bee'&&current==='other')box.append(form('honey'));
    if(group==='poultry'&&current){
      if(ros(current)){
        const label=el('label','۳. نوع سالن برای برآورد کف مفید (اختیاری)');label.className='col-sm-6';
        const s=el('select');s.id='capacity-house';s.className='form-select form-select-sm';s.append(option('','تعیین نشده'),...Object.entries(houses).map(([k,v])=>option(k,v.label)));s.value=state.house||'';
        s.addEventListener('change',()=>{state.house=s.value;render();});label.append(s);
        box.append(label,...['water','roof','open','land'].map(form));
      }else box.append(...(current==='layer'?['water','floor','roof','open','land','eggs']:['water','floor','roof','open','land']).map(form));
    }
    render();
  }
  function setKind(kind){
    if(!document.getElementById('capacity-quick'))return;
    const valid=Object.hasOwn(groups,kind);
    $('quick').hidden=!valid;
    if(!valid){group='';return;}
    if(kind===group)return;
    group=kind;current='';state={};$('count').value='';
    $('count-label').textContent='۲. '+groups[kind].label;
    $('profile').replaceChildren(option('','انتخاب نوع'),...profiles(kind).map(([k,v])=>option(k,v)));
    configure();
  }
  function render(){
    const out=$('results'),status=$('status'),sources=$('sources');out.replaceChildren();sources.replaceChildren();
    if(!current){status.textContent='گام ۱: نوع واحد و مرجع را انتخاب کنید.';return;}
    if(!$('count').value.trim()){status.textContent='گام ۲: '+groups[group].label+' را وارد کنید. '+groups[group].note;return;}
    try{
      const data=calculate(group,current,$('count').value,state);
      for(const row of data.rows){
        const li=el('li',row.name+': ');
        if(row.key!=='minLand'){const eq=el('bdi',row.formula+' = '+fmt(row.value));eq.dir='ltr';eq.className='fw-bold';li.append(eq);}
        else li.append(el('strong',fmt(row.value)));
        li.append(' '+row.unit);out.append(li);
      }
      for(const src of data.sources){
        const x=el(src.url?'a':'p',src.text);x.className='d-block mb-1';
        if(src.url){x.href=src.url;x.target='_blank';x.rel='noopener noreferrer';}sources.append(x);
      }
      status.textContent=(data.missing.length?'برای تکمیل یا بررسی: '+data.missing.join('؛ ')+'. ':'')+groups[group].note;
    }catch(e){status.textContent=e.message;}
  }
  root.NezamCapacityQuick={calculate,setKind};
  if(typeof document==='undefined')return;
  function init(){
    if(!$('profile'))return;
    $('profile').addEventListener('change',()=>{current=$('profile').value;state={};configure();});
    $('count').addEventListener('input',render);
    setKind(document.getElementById('technical474-kind')?.value);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(typeof window==='undefined'?globalThis:window);
