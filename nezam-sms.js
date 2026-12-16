// Office messaging. A draft belongs to one case and one normalised phone number.
(function (root) {
  'use strict';
  const $ = id=>document.getElementById('sms-'+id);
  const api=root.NezamDriveDocuments, inbox=root.NezamOfficeSmsInbox;
  const text=$('text'), pick=$('case'), status=$('status'), list=$('history');
  const prefix='دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\n';
  let generation=0, busy=false, verified='', target='', checkedToken='';
  const cases=()=>Array.isArray(root.casesDB)?root.casesDB:[];
  const active=()=>String(root.getActiveCase()?.id||'');
  function recipient(id) {
    const rows=cases().filter(c=>c && String(c.id)===id);
    const c=rows[0], mobile=inbox.mobile(c?.mobile);
    if(!mobile||rows.length!==1||inbox.match(mobile,cases()).state!=='matched')return null;
    return {caseId:id,mobile};
  }
  function message(value) { status.textContent=value; }
  function controls(){
    $('counter').textContent=text.value.length.toLocaleString('fa-IR')+' از ۴۸۰ نویسه • پیام بلند ممکن است چندبخشی و مشمول هزینه باشد.';
    const current=recipient(pick.value);
    const ok=current && JSON.stringify(current)===target && api.getAccessKey();
    $('check').disabled=busy||!ok;
    $('send').disabled=busy||!ok||target!==verified||checkedToken!==api.getAccessKey()||!text.value.trim()||text.value.length>480;
    for(const id of ['case','text','clear','remind','visit','docs'])$(id).disabled=busy;
    $('login').hidden=!!api.getAccessKey();
  }
  function reset(id) {
    ++generation; busy=false; verified=''; checkedToken=''; list.replaceChildren();
    $('checklist').replaceChildren(); $('checklist').hidden=true;
    const r=recipient(id);
    target=JSON.stringify(r); text.value='';
    $('recipient').textContent=r?'تلفن همراه گیرنده • '+r.mobile:'فقط پروندهٔ فعال با شمارهٔ همراه معتبر و یکتا قابل انتخاب است.';
    message(!r?'پرونده را انتخاب کنید.':api.getAccessKey()?'برای تطبیق با نسخهٔ Drive گزینهٔ «اتصال و سوابق» را بزنید.':'برای ارسال نیاز به ورود دارید.');
    controls();
  }
  function refresh(id) {
    const numbers=new Map(), ids=new Set();
    for(const c of cases()){
      const n=inbox.mobile(c?.mobile);
      if(n)numbers.set(n,(numbers.get(n)||0)+1);
    }
    pick.replaceChildren(new Option('انتخاب متقاضی',''));
    for(const c of cases()){
      const n=inbox.mobile(c?.mobile);
      if(!n||!c.id||c.isDraft||c.caseStatus!=='ACTIVE'||numbers.get(n)!==1||ids.has(String(c.id))) continue;
      ids.add(String(c.id));
      pick.add(new Option([c.code,c.name,'…'+n.slice(-4)].filter(Boolean).join(' • '),String(c.id)));
    }
    pick.value=ids.has(id)?id:'';
    if(target!==JSON.stringify(recipient(pick.value))||checkedToken && checkedToken!==api.getAccessKey())reset(pick.value);
    else controls();
  }
  function replace(next) {
    if(next.length>480){message('متن بیش از ۴۸۰ نویسه است. ابتدا آن را کوتاه کنید.');return false;}
    if(text.value.trim() && text.value!==next && !confirm('پیش‌نویس فعلی پیامک جایگزین شود؟'))return false;
    text.value=next;controls();text.focus();return true;
  }
  function open(id, draft) {
    if(busy)return false;
    id=String(id||active());
    if(draft && (!recipient(id)||draft.length>480)){alert('شمارهٔ پرونده باید یکتا و متن حداکثر ۴۸۰ نویسه باشد.');return false;}
    if(text.value.trim() && (pick.value!==id || draft) && !confirm('پیش‌نویس فعلی پیامک جایگزین شود؟'))return false;
    if(root.switchMainPane('pane-office')===false)return false;
    refresh(id);
    if(draft && pick.value===id) {text.value=draft;controls();}
    $('composer').scrollIntoView({block:'start'});
    (pick.value?text:pick).focus({preventScroll:true});
    return true;
  }
  root.NezamSms={open};
  pick.onchange=()=>{
    if(text.value.trim()&&!confirm('با تغییر گیرنده پیش‌نویس پاک می‌شود. ادامه می‌دهید؟')){
      pick.value=JSON.parse(target)?.caseId||''; return;
    }
    reset(pick.value);
  };
  text.oninput=controls;
  $('clear').onclick=()=>replace('');
  $('copy').onclick=async()=>{
    if(!text.value.trim())return;
    try{await navigator.clipboard.writeText(text.value);message('متن کپی شد.');}
    catch{ text.select();message('برای کپی Ctrl+C بزنید.'); }
  };
  $('visit').onclick=()=>replace(prefix+'لطفاً روز و ساعت پیشنهادی خود را برای هماهنگی بازدید اعلام کنید. زمان قطعی پس از تأیید دفتر اعلام می‌شود.');
  $('remind').onclick=()=>replace(prefix+'لطفاً برای پیگیری وضعیت درخواست مجوز خود با دفتر تماس بگیرید. از ارسال کد ملی و تصویر مدارک با پیامک خودداری کنید.');
  $('docs').onclick=()=>{
    const s=root.NezamRegulatoryRules.activeSummary();
    if(!s||s.id!==pick.value||!s.documents.length){
      message('برای استفاده از چک‌لیست، همین پرونده را در بخش پرونده‌ها باز و مرحله مجوز را انتخاب کنید.');return;
    }
    const box=$('checklist');
    box.replaceChildren('مرحله '+s.request+' • فقط مدارک مورد نیاز را علامت بزنید.');
    box.hidden=false;
    for(const d of s.documents){
      const label=document.createElement('label'), check=document.createElement('input');
      check.type='checkbox';check.value=d.title;
      label.append(check,' '+d.title+(d.optional?' (حسب مورد)':''));
      box.append(label);
    }
    const use=document.createElement('button');
    use.className='btn btn-sm btn-outline-success';use.textContent='ساخت متن از انتخاب‌ها';
    use.onclick=()=>{
      if(busy)return;
      const live=root.NezamRegulatoryRules.activeSummary();
      if(!live||live.id!==pick.value||JSON.stringify(live.documents)!==JSON.stringify(s.documents)||live.request!==s.request){
        box.hidden=true;message('پرونده یا مرحله تغییر کرده است. فهرست را دوباره باز کنید.');return;
      }
      const titles=Array.from(box.querySelectorAll(':checked'),c=>c.value);
      if(titles.length&&replace(prefix+'لطفاً برای بررسی '+s.request+' این موارد را آماده کنید.\n'+titles.join('\n')))box.hidden=true;
    };
    box.append(use);
  };
  function render(entries){
    list.replaceChildren();
    for(const r of entries){
      const row=document.createElement('div');
      row.className='desk-links';
      row.append(new Date(r.time).toLocaleString('fa-IR')+' • '+(!r.accepted?'نتیجه نامشخص، پنل را بررسی کنید':
        r.delivery==null?'پذیرفته‌شده در پنل، تحویل تأیید نشده':'کد وضعیت تحویل در پنل '+r.delivery));
      if(r.accepted){
        const button=document.createElement('button');
        button.className='btn btn-sm btn-outline-secondary';button.textContent='استعلام تحویل';
        button.onclick=()=>request('delivery',r.requestId);row.append(button);
      }
      list.append(row);
    }
  }
  async function request(op, ref){
    if(busy)return;
    const token=api.getAccessKey(), data=recipient(pick.value);
    if(!token || !data || JSON.stringify(data)!==target){refresh(pick.value);message('شماره یا نشست تغییر کرده است. اتصال را بررسی کنید.');return;}
    if(op==='send'){
      controls();
      if($('send').disabled)return;
      data.text=text.value.trim();
      if(!confirm('ارسال هزینه‌دار به '+pick.selectedOptions[0].text+' ('+data.mobile+')؟\n\n'+data.text))return;
      data.requestId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
    } else if(op==='delivery') data.requestId=ref;
    const version=++generation;
    busy=true;controls();message('در حال بررسی پنل…');
    try{
      const answer=await api.smsOutbox(op,data);
      if(version!==generation||token!==api.getAccessKey())return;
      if(JSON.stringify(recipient(pick.value))!==target){refresh(pick.value);return;}
      const states={ready:'اتصال و تطبیق گیرنده تأیید شد.',accepted:'پیام در پنل پذیرفته شد. تحویل را جداگانه استعلام کنید.',
        unknown:'نتیجه نامشخص است. پیش از هر اقدام پنل را بررسی کنید.',duplicate:'پیام تکراری بود و دوباره ارسال نشد.',
        limit:'سقف ارسال ساعتی پر شده است.',checked:'نتیجه استعلام در سوابق نمایش داده می‌شود.'};
      if(!Object.hasOwn(states,answer.state))throw new Error();
      if(op==='history'&&answer.state==='ready'){verified=target;checkedToken=token;}
      if(answer.state==='accepted')text.value='';
      if(answer.state==='unknown')verified='';
      render(answer.entries);message(states[answer.state]);
    }catch{
      if(version!==generation||token!==api.getAccessKey())return;
      verified='';message(op==='send'?'نتیجه ارسال روشن نیست. پیش از تکرار، پنل و سوابق را بررسی کنید.':
        'اتصال تأیید نشد. همگام‌سازی پرونده، نسخهٔ سرویس و دسترسی ارسال را بررسی کنید.');
    }finally{if(version===generation){busy=false;controls();}}
  }
  $('check').onclick=()=>request('history');
  $('send').onclick=()=>request('send');
  root.addEventListener('nezam-pane-changed',e=>{
    if(e.detail==='pane-office')refresh(text.value.trim()||busy?pick.value:active());
  });
  root.addEventListener('nezam-office-data-ready',()=>refresh(pick.value||active()));
  root.addEventListener('nezam-session-cleared',()=>{pick.replaceChildren();reset('');});
  reset('');
})(window);
