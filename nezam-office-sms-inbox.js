(function (root) {
  'use strict';
  const prefix = 'دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\n';
  const fa = str => String(str).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  function mobile(value) {
    let n=String(value||'').replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s()-]/g,'');
    if (/^9\d{9}$/.test(n)) n='0'+n;
    n=n.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,'0');
    return /^09\d{9}$/.test(n)?n:'';
  }
  function intent(text) {
    const s=String(text||'').normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک')
      .replace(/[\u200C\u200D]/g,' ').replace(/\s+/g,' ');
    const noTime=/(وقت|فرصت)([ ‌]*(ش|رو|را)){0,2} ندارم|وقت نمی ?کنم|نمی ?تونم (بیام|مراجعه کنم)|نمی ?توانم (بیایم|مراجعه کنم)|تغییر (وقت|نوبت)|جابه ?جایی نوبت/.test(s);
    const noDoc=/(مدرک|مدارک)([ ‌]*(ش|رو|را)){0,2} ندارم|مدرک(م)? آماده نیست|چطور (مدرک|گواهی) رو بگیرم/.test(s);
    return noTime&&noDoc?'both':noTime?'schedule':noDoc?'document':'review';
  }
  function match(number,cases) {
    const n=mobile(number);
    if(!n)return {state:'new'};
    const found=(Array.isArray(cases)?cases:[]).filter(c=>c&&mobile(c.mobile)===n);
    if(found.length!==1)return {state:found.length?'ambiguous':'new'};
    const c=found[0];
    if(!c.id||c.isDraft||c.caseStatus!=='ACTIVE')return {state:'inactive'};
    return {state:'matched',id:String(c.id),code:String(c.code||'')};
  }
  function candidateDays(now, calendar, tasks, letters) {
    if (!calendar || !calendar.keyAt || !calendar.events) return [];
    const occupied=new Set(calendar.events(tasks,letters).filter(r=>!r.done).map(r=>r.day));
    const days=[];
    const weekday=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tehran',weekday:'short'});
    for(let n=1;n<=14 && days.length<3;n++) {
      const date=now+n*86400000, key=calendar.keyAt(date);
      if(key && weekday.format(new Date(date))!=='Fri' && !occupied.has(key))days.push(key);
    }
    return days;
  }
  function draft(kind,day) {
    const doc='لطفاً فقط نام مدرکی را که در اختیار ندارید اعلام کنید تا راه دریافت یا جایگزین احتمالی آن بررسی شود. کد ملی یا تصویر مدرک نفرستید.';
    const timing=day?'آیا تاریخ '+fa(day)+' برای مراجعه مناسب است؟ این پیشنهاد به معنی ثبت نوبت نیست.':'لطفاً روزهای مناسب برای مراجعه را اعلام کنید تا نوبت بررسی شود.';
    return prefix+(kind==='both'?doc+' '+timing:kind==='document'?doc:kind==='schedule'?timing:
      'لطفاً موضوع درخواست خود را کوتاه توضیح دهید. کد ملی یا تصویر مدرک نفرستید.');
  }
  // The current read-only provider projection exposes no message ID. Hash its
  // exact deduplicated tuple in the browser and retain only the deterministic
  // existing-schema task ID, not the sender, SMS body, or a second inbox.
  async function followupId(m) {
    if (!m || !mobile(m.mobile) || typeof m.text!=='string' || !m.text.trim() ||
        !Number.isSafeInteger(m.receivedAt) || m.receivedAt<946684800 || m.receivedAt>4102444800)
      throw new Error('invalid SMS');
    const bytes=new TextEncoder().encode(JSON.stringify(['sms.ir','office636',mobile(m.mobile),m.receivedAt,m.text]));
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return 'T-SMS-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  }
  function checkedAssociation(m,expectedId) {
    const current=match(m.mobile,root.casesDB);
    if(current.state!=='matched'||current.id!==expectedId)return 'mismatch';
    try {
      const raw=root.localStorage.getItem('nezam636_deletion_manifest_v1');
      const manifest=raw===null?{cases:[],letters:[]}:JSON.parse(raw);
      if(!manifest||![manifest.cases,manifest.letters].every(rows=>Array.isArray(rows)&&
        rows.every(t=>t&&['string','number'].includes(typeof t.id)&&String(t.id).trim())))return 'unknown';
      const c=root.casesDB.find(t=>t&&String(t.id)===current.id);
      if(manifest.cases.some(t=>String(t.id)===current.id||
        (current.id.startsWith('CASE-DRV-')&&t.nid&&String(t.nid)===String(c.nid||''))))return 'mismatch';
      return 'matched';
    }catch(_){return 'unknown';}
  }
  function persistedState(id,expectedId) {
    try{
      const raw=root.localStorage.getItem('nezam636_tasks');
      const rows=raw===null?[]:JSON.parse(raw);
      if(!Array.isArray(rows))return 'unknown';
      const same=rows.filter(t=>t&&t.id===id);
      if(same.length>1||same.length===1&&String(same[0].caseId)!==expectedId)return 'mismatch';
      return same.length===1?'duplicate':'absent';
    }catch(_){return 'unknown';}
  }
  function followupState(m,id,expectedId) {
    const association=checkedAssociation(m,expectedId);
    if(association!=='matched')return association;
    const saved=persistedState(id,expectedId);
    if(saved!=='absent')return saved;
    if((Array.isArray(root.tasksDB)?root.tasksDB:[]).some(t=>t&&t.id===id))return 'unknown';
    return 'absent';
  }
  async function registerFollowup(m,expectedId,token,isCurrent=()=>true) {
    const ready=()=>token && root.NezamDriveDocuments?.getAccessKey()===token &&
      root.__nezamDriveReady!==false && isCurrent();
    if(!ready())return 'mismatch';
    let id;
    try{id=await followupId(m);}catch(_){return 'failed';}
    if(!ready())return 'mismatch';
    const state=followupState(m,id,expectedId);
    if(state!=='absent')return state;
    const tasks=root.tasksDB;
    if(!Array.isArray(tasks)||typeof root.saveAllDB!=='function'||!root.NezamOfficeCalendar?.keyAt)return 'failed';
    const today=root.NezamOfficeCalendar.keyAt(Date.now());
    if(!/^1[34]\d\d\/\d{2}\/\d{2}$/.test(today))return 'failed';
    const titles={schedule:'پیگیری پیامک: هماهنگی زمان مراجعه',document:'پیگیری پیامک: بررسی مدرک مورد نیاز',
      both:'پیگیری پیامک: بررسی مدرک و هماهنگی زمان مراجعه',review:'پیگیری پیامک: بررسی درخواست و تعیین گام بعد'};
    const task={id,assignee:'دفتر ۶۳۶',caseId:expectedId,title:titles[intent(m.text)],
      cat:'یادآوری به متقاضی',due:today,status:'در حال پیگیری'};
    tasks.unshift(task);
    let ok=false;
    try{ok=root.saveAllDB()===true;}catch(_){}
    let persisted=persistedState(id,expectedId);
    // An absent durable row proves that only our own in-memory insertion can
    // be removed, even after session loss. Never mutate persisted/unknown
    // state on logout, and never refresh a now-inactive view.
    if(persisted==='absent'){
      const at=tasks.indexOf(task);if(at>=0)tasks.splice(at,1);
      if(!ready())return 'unknown';
      if(root.tasksDB===tasks&&typeof root.refreshAllViews==='function')root.refreshAllViews();
      const current=checkedAssociation(m,expectedId);
      return current==='mismatch'?'mismatch':current==='unknown'?'unknown':'failed';
    }
    if(!ready())return 'unknown';
    const current=checkedAssociation(m,expectedId);
    if(current==='matched'&&ok&&persisted==='duplicate')return 'saved';
    // The core may apply the deletion manifest during save. Compensate only
    // this newly created task, and never claim a commit or rollback if unverified.
    if(current==='mismatch'&&persisted==='duplicate'&&root.tasksDB===tasks){
      const at=tasks.indexOf(task);
      if(at>=0){
        tasks.splice(at,1);
        let rollback=false;
        try{rollback=root.saveAllDB()===true;}catch(_){}
        persisted=persistedState(id,expectedId);
        if(rollback&&persisted==='absent')return 'mismatch';
        if(persisted!=='absent'&&!tasks.some(t=>t&&t.id===id))tasks.splice(at,0,task);
      }
    }
    return 'unknown';
  }
  function followupBadge(state) {
    if(state==='duplicate'||state==='saved')return 'پیگیری محلی ثبت شده';
    if(state==='failed'||state==='absent')return 'ثبت پیگیری در کارتابل دفتر';
    return 'پیگیری نیازمند بررسی';
  }
  root.NezamOfficeSmsInbox={mobile,intent,match,draft,candidateDays,followupId,followupState,followupBadge,registerFollowup};
  const doc=root.document;
  if(!doc)return;
  function init() {
    const panel=doc.getElementById('office-sms-inbox'), nav=doc.getElementById('nav-btn-office');
    const docs=root.NezamDriveDocuments;
    if(!panel||!nav||!docs)return;
    function el(tag,text,css) {
      const x=doc.createElement(tag); if(text)x.textContent=text;if(css)x.className=css;return x;
    }
    function btn(text,fn) {
      const b=el('button',text,'btn btn-sm btn-outline-secondary');b.type='button';b.addEventListener('click',fn);return b;
    }
    const status=el('p','','small text-muted mt-2'), list=el('ul','','list-group');
    status.setAttribute('role','status');
    let generation=0;
    const reload=btn('خواندن پیامک‌های دریافتی',load);
    panel.append(el('h3','صندوق پیامک دفتر','h5'),el('p',
      '۲۵ پیام اخیر پنل • برای پاسخ، ابتدا پیش‌نویس را بررسی کنید. تاریخ پیشنهادی نوبت ثبت‌شده نیست.','small text-muted'),reload,status,list);
    function reset() {
      generation++;list.replaceChildren();status.textContent='';reload.disabled=false;
      panel.hidden=!docs.getAccessKey();
    }
    root.addEventListener('nezam-session-cleared',reset);
    root.addEventListener('nezam-office-data-ready',()=>{panel.hidden=!docs.getAccessKey();});
    nav.addEventListener('click',()=>{panel.hidden=!docs.getAccessKey();});
    reset();
    function row(m,token,version) {
      const item=el('li','','list-group-item');
      const summary=el('strong','فرستنده: …'+fa(m.mobile.slice(-4))+' · '+new Intl.DateTimeFormat('fa-IR',{
        timeZone:'Asia/Tehran',dateStyle:'short',timeStyle:'short'
      }).format(m.receivedAt*1000));
      const message=el('p',m.text,'mt-2 mb-2');
      message.dir='auto';message.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;unicode-bidi:plaintext';
      const association=match(m.mobile,root.casesDB), type=intent(m.text);
      const open=association.state==='matched';
      const associationLabel=open?'پروندهٔ پیشنهادی: '+(association.code||'بدون کلاسه'):
        association.state==='ambiguous'?'چند پرونده با این شماره؛ نیاز به تطبیق':
        association.state==='inactive'?'پروندهٔ فعال یافت نشد؛ نیاز به بررسی':'درخواست جدید؛ پرونده‌ای تطبیق داده نشد';
      const kindLabel={schedule:'درخواست تغییر زمان',document:'مدرک در دسترس نیست',both:'بررسی مدرک و زمان مراجعه',review:'نیاز به بررسی'};
      item.append(summary,message,el('p',associationLabel+' · '+kindLabel[type],'small mb-2'));
      const buttons=el('div','','d-flex flex-wrap gap-2');
      const box=el('textarea','','form-control mt-2');box.hidden=true;box.readOnly=true;
      box.rows=4;box.setAttribute('aria-label','پیش‌نویس پاسخ پیامکی');
      const select=el('select','','form-select form-select-sm mt-2');
      select.hidden=true;select.setAttribute('aria-label','روز پیشنهادی مراجعه');
      const description=el('p','','small text-muted mt-2');
      if(open && typeof root.selectActiveCase==='function' && typeof root.switchMainPane==='function') {
        buttons.append(btn('باز کردن پروندهٔ پیشنهادی',()=>{
          const current=match(m.mobile,root.casesDB);
          if(current.state!=='matched'||current.id!==association.id){description.textContent='تطبیق تغییر کرده است؛ پیام‌ها را دوباره بخوانید.';return;}
          root.selectActiveCase(current.id);root.switchMainPane('pane-cases');
        }));
      }
      if(open) {
        const stillCurrent=()=>generation===version && docs.getAccessKey()===token;
        const follow=btn('ثبت پیگیری در کارتابل دفتر',async()=>{
          follow.disabled=true;
          const result=await registerFollowup(m,association.id,token,stillCurrent);
          if(!stillCurrent())return;
          description.textContent={
            saved:'پیگیری در حافظه دفتر تأیید شد؛ وضعیت همگام‌سازی Drive هنوز تأیید نشده است.',
            duplicate:'ثبت محلی پیگیری برای همین پرونده تأیید شد؛ وضعیت Drive مستقل است.',
            mismatch:'پرونده یا نشست تغییر کرده است؛ پیش از هر اقدام، کارتابل را دستی بررسی کنید.',
            failed:'ثبت پیگیری تأیید نشد؛ ذخیره اطلاعات دفتر را بررسی کنید.',
            unknown:'نتیجه ثبت یا جبران روشن نیست؛ پیگیری نیازمند بررسی دستی است. ثبت دوباره انجام ندهید.'
          }[result];
          follow.textContent=followupBadge(result);
          if(result==='failed')follow.disabled=false;
        });
        follow.disabled=true;
        followupId(m).then(id=>{
          if(!stillCurrent())return;
          const state=followupState(m,id,association.id);
          follow.textContent=followupBadge(state);
          if(state==='duplicate'){description.textContent='ثبت محلی پیگیری برای همین پرونده تأیید شد؛ وضعیت Drive مستقل است.';return;}
          if(state==='absent')follow.disabled=false;
          else {
            description.textContent='تطبیق یا ثبت محلی قابل تأیید نیست؛ پیش از اقدام کارتابل را بررسی کنید.';
          }
        }).catch(()=>{if(stillCurrent())description.textContent='شناسه امن پیام ایجاد نشد؛ پیگیری ثبت نمی‌شود.';});
        buttons.append(follow);
      }
      buttons.append(btn('پیش‌نویس پاسخ',()=>{
        select.replaceChildren();select.hidden=true;
        const enableDays=open&&(type==='schedule'||type==='both');
        const ds=enableDays?candidateDays(Date.now(),root.NezamOfficeCalendar,root.tasksDB,root.lettersDB):[];
        const first=el('option','بدون تعیین تاریخ');first.value='';select.append(first);
        if(ds.length){select.hidden=false;ds.forEach(d=>{const o=el('option',fa(d));o.value=d;select.append(o);});}
        description.textContent=(ds.length?'تاریخ‌ها روزهای بدون کار بازِ ثبت‌شده‌اند؛ ساعت کاری و نوبت هنوز باید تأیید شود. ':'')+
          ((type==='document'||type==='both')?'راهنمای قانونی فقط پس از مشخص شدن مدرک و بررسی منبع معتبر آماده شود.':'');
        box.value=draft(type,'');box.hidden=false;box.focus();
      }));
      select.addEventListener('change',()=>{box.value=draft(type,select.value);});
      if(open) buttons.append(btn('انتقال به بخش ارسال',()=>{
        const current=match(m.mobile,root.casesDB);
        if(current.state!=='matched'||current.id!==association.id){description.textContent='تطبیق تغییر کرده است. صندوق را تازه کنید.';return;}
        if(root.NezamSms)root.NezamSms.open(current.id,box.value||draft(type,''));
      }));
      item.append(buttons,description,select,box);
      return item;
    }
    async function load() {
      const token=docs.getAccessKey(), version=++generation;
      if(!token){reset();return;}
      reload.disabled=true;list.replaceChildren();status.textContent='در حال خواندن از پنل پیامکی…';
      try {
        const rows=await docs.readSmsInbox();
        if(version!==generation||docs.getAccessKey()!==token)return;
        const valid=rows.slice(0,25).filter(m=>m&&/^09\d{9}$/.test(m.mobile)&&typeof m.text==='string'&&
          Number.isSafeInteger(m.receivedAt)&&m.receivedAt>=946684800&&m.receivedAt<=4102444800);
        valid.forEach(m=>list.append(row(m,token,version)));
        status.textContent=valid.length?fa(valid.length)+' پیام دریافتی از خط دفتر':'در آخرین دستهٔ پیام‌های پنل، پیامی برای این خط پیدا نشد.';
      } catch (_) {
        if(version===generation&&docs.getAccessKey()===token)
          status.textContent='دریافت از پنل تأیید نشد؛ دسترسی یا اتصال صندوق را بررسی کنید.';
      } finally {
        if(version===generation&&docs.getAccessKey()===token)reload.disabled=false;
      }
    }
  }
  doc.addEventListener('DOMContentLoaded',init);
})(window);
