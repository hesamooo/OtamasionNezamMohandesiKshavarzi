/* One establishment workflow. Recorded office decisions are not external approvals or submissions. */
(function(root){
  'use strict';
  const labels={land:'مدرک مالکیت یا حق استفاده از زمین',water:'مدرک تأمین آب',map:'نقشهٔ UTM / کروکی عرصه',
    waterSupply:'تأمین آب',waterSetback:'حریم آب',elec:'حریم برق',gas:'حریم گاز',env:'محیط زیست',
    natres:'منابع طبیعی',road:'راهداری',vet:'دامپزشکی'};
  const documentKeys=['land','water','map'];
  const inquiries=['waterSupply','waterSetback','elec','gas','env','natres','road'];
  const steps=['sub-info','sub-docs','sub-visit','sub-guide','sub-matrix','sub-establishment-final'];
  const groups=['GREENHOUSE_MUSHROOM','LIVESTOCK_POULTRY_FISHERIES'];
  const guide=c=>c?.regulatoryProfile?.permitGuide||{};
  const state=c=>c?.regulatoryProfile?.establishmentFlow||{};
  const clean=(v,max=300)=>String(v??'').trim().slice(0,max);
  const number=v=>Number(String(v??'').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace(/[٬,]/g,'').replace('٫','.'));
  const caseId=c=>String(c?.id??'');
  const isApplicable=c=>!!c&&groups.includes(c.mainGroup)&&!guide(c).isExistingOperation
    &&(guide(c).permitStage||'establishment')==='establishment'&&['issue','new',''].includes(guide(c).requestType||'');
  const reviewKeys=c=>c?.mainGroup==='LIVESTOCK_POULTRY_FISHERIES'?[...inquiries,'vet']:inquiries.slice();
  function signature(c){
    return JSON.stringify([c.mainGroup,c.actType,clean(c.project),number(c.count),number(c.land),clean(c.loc),clean(c.landParcel),clean(c.subarea),clean(c.utm),c.utmZone??null,c.technicalBasis??null,
      c.technicalFacts??c.regulatoryProfile?.technicalFacts??null]);
  }
  function reviewOk(x,allowNA=false){return ['OK',...(allowNA?['NA']:[])].includes(x?.status)&&!!clean(x?.ref);}
  const utilityTemplate=key=>key==='elec'?'ELECTRIC':key==='gas'?'GAS':null;
  const utilityFields={
    sentNo:'شماره نامهٔ ارسالی', sentDate:'تاریخ ارسال نامه', followDate:'آخرین پیگیری در روبیکا',
    nextDate:'تاریخ یادآوری پیشنهادی دفتر', replyDate:'تاریخ پاسخ کتبی'
  };
  function validUtilityInquiry(key,row,legacy=false){
    if(!utilityTemplate(key))return true;
    if(!row)return false;
    if(row.status==='NA')return !!clean(row.ref);
    if(!['OK','REJ'].includes(row.status))return true;
    if(legacy&&!Object.hasOwn(row,'evidence'))return !!clean(row.ref);
    return row.evidence==='written'&&!!clean(row.ref)&&!!clean(row.replyDate);
  }
  function evaluate(c,s=state(c)){
    const keys=reviewKeys(c);
    const fresh=!s.basis||s.basis===signature(c);
    const docs=documentKeys.filter(k=>!fresh||!reviewOk(s.docs?.[k]));
    const unresolved=keys.filter(k=>!fresh||!reviewOk(s.inquiries?.[k],true)||!validUtilityInquiry(k,s.inquiries?.[k],true));
    const status={
      'sub-info':!!clean(c?.nid)&&!!clean(c?.name)&&c.name!=='متقاضی جدید'&&!!clean(c?.project)&&!!clean(c?.actType)
        &&!!clean(c?.loc)&&(number(c.count)>0||number(c.land)>0||number(c.technicalFacts?.land)>0),
      'sub-docs':docs.length===0,'sub-visit':fresh&&reviewOk(s.visit),'sub-guide':fresh&&reviewOk(s.technical),'sub-matrix':unresolved.length===0
    };
    const first=steps.find(id=>status[id]===false)||steps.at(-1);
    return {docs,keys,unresolved,status,first,ready:first===steps.at(-1),fresh,
      marked:first===steps.at(-1)&&!!s.readyAt&&s.readyBasis===signature(c)};
  }
  function aggregateWater(rows){
    const a=rows.waterSupply,b=rows.waterSetback;
    if(a?.status==='REJ'||b?.status==='REJ')return 'REJ';
    if(reviewOk(a,true)&&reviewOk(b,true))return a.status==='OK'||b.status==='OK'?'OK':'NONE';
    return [a,b].some(x=>x?.status&&x.status!=='NONE')?'WAIT':'NONE';
  }
  function block(c,id){
    if(!isApplicable(c)||!steps.includes(id))return false;
    return steps.indexOf(id)>steps.indexOf(evaluate(c).first);
  }
  const groupCodes={
    GREENHOUSE:{land:'GH_LAND_RIGHT',water:'GH_WATER',map:'GH_SITE_PLAN',technical:'GH_DESIGN',visit:'WF_VISIT'},
    MUSHROOM:{land:'MU_LAND_RIGHT',water:'WF_WATER',map:'MU_SITE_PLAN',technical:'MU_DESIGN',visit:'WF_VISIT'},
    LIVESTOCK:{land:'LS_LAND_RIGHT',water:'WF_WATER',map:'WF_MAP',technical:'LS_DESIGN',visit:'LS_VISIT'},
    POULTRY:{land:'PO_LAND',water:'WF_WATER',map:'WF_MAP',technical:'PO_DESIGN',visit:'PO_VISIT'},
    FISHERIES:{land:'FI_LAND_RIGHT',water:'FI_WATER',map:'WF_MAP',technical:'FI_PLAN',visit:'FI_VISIT'}
  };
  function codes(c){
    const act=String(c.actType||'');
    const key=c.mainGroup==='GREENHOUSE_MUSHROOM'?(/^mushroom_/.test(act)?'MUSHROOM':'GREENHOUSE'):
      /^poultry_/.test(act)?'POULTRY':/^fish_/.test(act)?'FISHERIES':'LIVESTOCK';
    return groupCodes[key];
  }
  function extraDocs(c){
    if(!isApplicable(c))return [];
    const k=codes(c);
    return Object.entries(k).filter(([,code])=>code.startsWith('WF_')).map(([key,code])=>({
      code,title:labels[key]||'گزارش بازدید اولیه و مستندات محل',mandatory:false,
      stage:key==='visit'?'بازدید اولیه':'تأسیس',legalRef:'عنوان بایگانی در مسیر داخلی پرونده، نه اعلام الزام قانونی'
    }));
  }
  const api={isApplicable,evaluate,reviewKeys,signature,aggregateWater,block,codes,extraDocs,steps,utilityTemplate,validUtilityInquiry};
  root.NezamEstablishmentFlow=api;
  if(typeof document==='undefined')return;
  const titles={docs:'تطبیق مدارک اولیه',visit:'نتیجهٔ بازدید اولیه',technical:'بررسی طرح فنی و برآورد آب',inquiries:'استعلام‌های همین پرونده',
    final:'بازبینی نهایی پرونده'};
  const stepNames=['مشخصات طرح و متقاضی','مدارک اولیه','بازدید','طرح فنی','استعلام‌ها','بازبینی نهایی'];
  const options=[
    ['NONE','هنوز ثبت نشده'],['RECEIVED','دریافت شده، هنوز بررسی نشده'],['WAIT','در حال پیگیری'],
    ['OK','پاسخ مثبت / تأیید‌شده'],['REJ','پاسخ منفی یا نیازمند اصلاح'],['NA','عدم شمول مستند']
  ];
  const allowed={docs:['NONE','RECEIVED','OK','REJ'],visit:['NONE','WAIT','OK','REJ'],technical:['NONE','RECEIVED','OK','REJ'],
    inquiries:['NONE','WAIT','OK','REJ','NA']};
  const $=id=>document.getElementById(id);
  function el(tag,text,cls){
    const e=document.createElement(tag);
    if(text)e.textContent=text;
    if(cls)e.className=cls;
    return e;
  }
  function button(title,cls,click){
    const e=el('button',title,cls);e.type='button';e.addEventListener('click',click);return e;
  }
  const active=()=>typeof root.getActiveCase==='function'?root.getActiveCase():null;
  const toast=(s,bad=true)=>{if(typeof root.showToastMsg==='function')root.showToastMsg(s,bad);};
  let renderedKey='',screenMessage='',docFocusToken=0;
  function openDocs(key){
    const c=active(); if(!isApplicable(c))return;
    const code=codes(c)[key];
    root.switchCaseSubTab('sub-docs');
    const token=++docFocusToken,id=caseId(c);
    function select(tries){
      const picker=$('case-doc-bulk-code');
      if(token!==docFocusToken||caseId(active())!==id||!$('sub-docs')?.classList.contains('active'))return;
      if(picker&&Array.from(picker.options).some(x=>x.value===code)){
        picker.value=code;picker.dispatchEvent(new Event('change',{bubbles:true}));picker.focus();
      }else if(tries<16)setTimeout(()=>select(tries+1),200);
    }
    select(0);
  }
  function readPanel(panel,key){
    const sel=panel.querySelector('[data-wf-status="'+key+'"]');
    const ref=panel.querySelector('[data-wf-ref="'+key+'"]');
    const row={status:sel.value,ref:clean(ref.value)};
    const utility=panel.querySelector('[data-utility-editor="'+key+'"]');
    if(utility){
      for(const input of utility.querySelectorAll('[data-utility-field]'))row[input.dataset.utilityField]=clean(input.value,160);
    }
    return row;
  }
  function persist(expectedId,kind,panel){
    const c=active(), liveState=state(c);
    const turnStep={docs:'sub-docs',visit:'sub-visit',technical:'sub-guide',inquiries:'sub-matrix',final:'sub-establishment-final'}[kind];
    if(caseId(c)!==expectedId||!isApplicable(c)||!turnStep||block(c,turnStep))return toast('پروندهٔ فعال یا مرحله تغییر کرده؛ دوباره بررسی کنید.');
    if(root.__nezamDriveReady===false)return toast('تا تکمیل بازخوانی پرونده، ذخیره انجام نمی‌شود.');
    const fresh=evaluate(c).fresh;
    const next=JSON.parse(JSON.stringify(fresh?liveState:{previousReview:{...liveState,previousReview:undefined}}));
    const timestamp=new Date().toISOString();
    const basis=signature(c);
    next.basis=basis;next.updatedAt=timestamp;
    if(kind==='docs'||kind==='inquiries'){
      const list=kind==='docs'?documentKeys:reviewKeys(c);
      next[kind]=Object.fromEntries(list.map(k=>[k,readPanel(panel,k)]));
    }else if(kind==='visit'||kind==='technical'){
      next[kind]=readPanel(panel,kind);
      if(kind==='visit'){
        next.visit.date=clean(panel.querySelector('#est-flow-date').value,32);
        next.visit.slot=clean(panel.querySelector('#est-flow-slot').value,24);
        if(next.visit.status==='OK'&&!next.visit.date)return toast('برای نتیجهٔ تأییدشده، تاریخ بازدید را وارد کنید.');
      }
    }
    if(kind!=='final'){
      const saved=kind==='docs'||kind==='inquiries'?Object.values(next[kind]):[next[kind]];
      if(kind==='inquiries'&&reviewKeys(c).some(key=>!validUtilityInquiry(key,next.inquiries[key])))
        return toast('برای پاسخ مثبت یا منفی برق و گاز، نوع مدرک «پاسخ کتبی»، شماره و تاریخ پاسخ را وارد کنید. پیام گروه پاسخ رسمی نیست.');
      if(saved.some(x=>!allowed[kind].includes(x.status)||(['OK','NA','REJ'].includes(x.status)&&!x.ref)))
        return toast('برای پاسخ مثبت، منفی یا عدم شمول، مرجع یا شرح مستند وارد کنید.');
      delete next.readyAt;delete next.readyBasis;delete next.permitReference;
    }else{
      if(!evaluate(c,next).ready)return toast('پیش‌نیازها یا پاسخ استعلام‌ها هنوز کامل نیستند.');
      next.readyAt=timestamp;next.readyBasis=basis;
      next.permitReference=clean(panel.querySelector('#est-flow-permit-ref').value,160);
    }
    const updated=Object.assign({},c,{regulatoryProfile:{...c.regulatoryProfile,establishmentFlow:next},history:(c.history||[]).slice()});
    if(kind==='inquiries'){
      updated.inquiries={...c.inquiries};
      for(const k of reviewKeys(c).filter(x=>x!=='waterSupply'&&x!=='waterSetback')){
        const item=next.inquiries[k];
        updated.inquiries[k]=item.status==='NA'?'NONE':item.status;
      }
      updated.inquiries.water=aggregateWater(next.inquiries);
    }
    try{
      if(typeof root.writeObservedCases!=='function'||!Array.isArray(root.casesDB))throw Error('ذخیره پرونده در دسترس نیست.');
      if(typeof root.logCaseAction==='function')root.logCaseAction(updated,'مسیر تأسیس: '+titles[kind]+' ثبت شد (ثبت داخلی دفتر)');
      const list=root.casesDB.map(item=>caseId(item)===expectedId?updated:item);
      root.writeObservedCases(JSON.stringify(list));
      root.casesDB=list;
    }catch(e){return toast(e.message||'ذخیره انجام نشد؛ ورودی‌ها روی صفحه باقی ماند.');}
    screenMessage='ذخیره در همین دستگاه انجام شد؛ این ثبت به معنی ارسال استعلام یا صدور مجوز نیست.';
    toast(screenMessage,false);
    renderedKey='';
    if(typeof root.refreshAllViews==='function')root.refreshAllViews();
    if(typeof root.updateNezamCaseCenter==='function')root.updateNezamCaseCenter();
    else render(updated);
  }
  function field(host,key,kind,value={}){
    const row=el('div','','est-flow-row');
    const name=labels[key]||titles[kind];
    const l=el('label',name,'form-label');
    const select=el('select','','form-select form-select-sm');
    select.dataset.wfStatus=key;select.id='est-flow-'+key+'-status';l.htmlFor=select.id;
    for(const [code,label] of options.filter(o=>allowed[kind].includes(o[0]))){
      const x=el('option',key==='visit'&&code==='WAIT'?'بازدید برنامه‌ریزی شده':label);x.value=code;select.append(x);
    }
    select.value=allowed[kind].includes(value.status)?value.status:'NONE';l.append(select);
    const referenceLabel=el('label',kind==='inquiries'?(utilityTemplate(key)?'شماره پاسخ کتبی یا دلیل عدم شمول':'شماره نامه یا دلیل عدم شمول'):'شناسهٔ مدرک یا شرح نتیجه','form-label');
    const ref=el('input','','form-control form-control-sm');ref.type='text';ref.maxLength=300;
    ref.dataset.wfRef=key;ref.id='est-flow-'+key+'-ref';ref.value=clean(value.ref);
    referenceLabel.htmlFor=ref.id;referenceLabel.append(ref);
    row.append(l,referenceLabel);
    if(kind==='docs'||kind==='visit'||kind==='technical')row.append(button('مدرک در بایگانی','btn btn-sm btn-outline-success',()=>openDocs(key)));
    host.append(row);
    if(kind==='inquiries'&&utilityTemplate(key))utilityEditor(host,key,value);
  }
  function utilityEditor(host,key,value){
    const box=el('details','','border rounded px-2 py-2 mb-2');
    box.dataset.utilityEditor=key;
    box.append(el('summary','مکاتبه و پیگیری '+labels[key],'fw-semibold small'));
    box.append(el('p','ارسال و پیگیری روبیکا را جدا از پاسخ کتبی ثبت کنید. تاریخ یادآوری صرفاً یادداشت داخلی است و پیام خودکار ایجاد نمی‌کند.','small mb-2'));
    if(['OK','REJ'].includes(value.status)&&!Object.hasOwn(value,'evidence'))
      box.append(el('p','این وضعیت از ثبت قدیمی آمده است. برای ذخیرهٔ دوباره، شماره و تاریخ پاسخ کتبی را تطبیق دهید.','small text-warning'));
    const inputs=el('div','','row g-2');
    for(const [field,title] of Object.entries(utilityFields)){
      const label=el('label',title,'col-md-4 small');
      const input=el('input','','form-control form-control-sm');input.type='text';
      input.dataset.utilityField=field;input.value=clean(value[field],160);input.maxLength=160;
      if(field.endsWith('Date'))input.placeholder='۱۴۰۵/۱۰/۰۱';
      label.append(input);inputs.append(label);
    }
    for(const [field,title,choices] of [
      ['channel','کانال ثبت ارسال',[['','انتخاب نشده'],['روبیکا','روبیکا'],['رسمی','مسیر رسمی دیگر']]],
      ['evidence','مبنای پاسخ',[['','هنوز پاسخ کتبی ثبت نشده'],['rubika','پیام یا پیگیری در گروه'],['written','پاسخ کتبی مرجع']]]
    ]){
      const label=el('label',title,'col-md-4 small');
      const select=el('select','','form-select form-select-sm');
      select.dataset.utilityField=field;
      for(const [v,name] of choices){const option=el('option',name);option.value=v;select.append(option);}
      select.value=value[field]||'';label.append(select);inputs.append(label);
    }
    box.append(inputs);
    const id=caseId(active());
    box.append(button('آماده‌سازی پیش‌نویس '+labels[key],'btn btn-sm btn-outline-primary mt-2',()=>{
      if(!id||caseId(active())!==id)return toast('پروندهٔ فعال تغییر کرده است.');
      if(typeof root.selectInquiryTemplate!=='function'||typeof root.switchMainPane!=='function')
        return toast('ویرایشگر مکاتبه در دسترس نیست.');
      if(root.selectInquiryTemplate(utilityTemplate(key))!==true)return;
      const subject=$('l-subject');
      if(subject){subject.value='استعلام '+labels[key];subject.dispatchEvent(new Event('input',{bubbles:true}));}
      root.switchMainPane('pane-letters');
      toast('پیش‌نویس آماده شد. گیرنده، شماره و جدول مختصات را بازبینی کنید. هنوز نامه‌ای ثبت یا ارسال نشده است.',false);
    }));
    host.append(box);
  }
  function panel(c,kind,id,e){
    const host=$(id);
    if(!host)return;
    const enabled=isApplicable(c);host.hidden=!enabled;
    if(!enabled){host.replaceChildren();return;}
    const s=e.fresh?state(c):{};
    const heading=el('h4',titles[kind],'fs-6 fw-bold');
    host.replaceChildren(heading);
    if(!e.fresh)host.append(el('p','مشخصات مؤثر طرح تغییر کرده است؛ بررسی‌های قبلی در سابقه‌اند و برای طرح اصلاح‌شده معتبر شمرده نمی‌شوند.','small text-danger'));
    if(kind==='docs'){
      host.append(el('p','فایل‌ها را پایین همین صفحه در بایگانی اصلی بارگذاری کنید. تحویل فایل با تأیید آن فرق دارد.','small'));
      for(const k of documentKeys)field(host,k,kind,s.docs?.[k]);
    }
    if(kind==='visit'){
      host.append(el('p','بازه و نتیجه را پس از هماهنگی یا دریافت گزارش ثبت کنید. این بخش نوبت یا پیام خودکار ایجاد نمی‌کند.','small'));
      const extra=el('div','','est-flow-row');
      for(const [key,title] of [['date','تاریخ بازدید'],['slot','بازهٔ بازدید (مثلاً صبح)']]){
        const l=el('label',title);const i=el('input','','form-control form-control-sm');i.type='text';i.id='est-flow-'+key;
        i.maxLength=32;i.value=clean(s.visit?.[key],32);l.htmlFor=i.id;l.append(i);extra.append(l);
      }
      host.append(extra);field(host,'visit',kind,s.visit);
    }
    if(kind==='technical')field(host,'technical',kind,s.technical);
    if(kind==='inquiries'){
      host.append(el('p','دو پاسخ آب مستقل‌اند. پاسخ قبلیِ مشترک خودبه‌خود به دو پاسخ مثبت تبدیل نمی‌شود. عدم شمول را فقط با مبنای مستند ثبت کنید.','small'));
      for(const k of e.keys)field(host,k,kind,s.inquiries?.[k]);
      if(c.inquiries?.water==='OK'&&!s.inquiries?.waterSupply&&!s.inquiries?.waterSetback)
        host.append(el('small','در سابقهٔ قدیمی، آب به‌صورت یک ردیف مثبت بوده؛ مستند تأمین و حریم را جدا بررسی کنید.','text-muted'));
    }
    if(kind==='final'){
      const status=e.marked?'آمادگی داخلی پرونده ثبت شده؛ مجوز صادر نشده است.':e.ready?'مدارک، بازدید، طرح و پاسخ‌ها آمادهٔ بازبینی نهایی دفترند.':
        'پرونده ناقص است: '+stepNames[steps.indexOf(e.first)];
      host.append(el('p',status,'fw-bold'));
      if(e.ready){
        const l=el('label','شماره پروانهٔ واقعی (فقط پس از صدور مرجع؛ اختیاری)');
        const i=el('input','','form-control form-control-sm');i.id='est-flow-permit-ref';i.maxLength=160;i.value=clean(s.permitReference,160);l.htmlFor=i.id;
        l.append(i);host.append(l);
      }
    }
    if(!block(c,({docs:'sub-docs',visit:'sub-visit',technical:'sub-guide',inquiries:'sub-matrix',final:'sub-establishment-final'})[kind])&&(kind!=='final'||e.ready))
      host.append(button(kind==='final'?'ثبت آمادگی داخلی':'ذخیرهٔ نتیجهٔ این مرحله','btn btn-sm btn-success mt-2',()=>persist(caseId(c),kind,host)));
    if(screenMessage)host.append(el('p',screenMessage,'small text-muted mt-2 mb-0'));
  }
  function render(c){
    const enabled=isApplicable(c);
    $('case-center-v3')?.classList.toggle('establishment-managed',enabled);
    const key=JSON.stringify([enabled,caseId(c),c?signature(c):'',c?state(c):null,screenMessage]);
    if(key===renderedKey)return;
    renderedKey=key;
    const e=enabled?evaluate(c):{};
    for(const [kind,id] of [['docs','est-flow-docs'],['visit','est-flow-visit'],['technical','est-flow-technical'],['inquiries','est-flow-inquiries'],['final','est-flow-final']])panel(c,kind,id,e);
  }
  api.render=render;api.stepLabel=id=>stepNames[steps.indexOf(id)]||'مرحلهٔ فعلی';
})(typeof window==='undefined'?globalThis:window);
