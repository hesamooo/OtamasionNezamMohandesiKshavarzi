/* Office 636: existing task and letter deadlines; explicit single-SMS approval when enabled. */
(function (root) {
  'use strict';
  var DAY = 86400000;
  var SMS_PREFIX = 'دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.';
  var APPLICANT_TASK = 'یادآوری به متقاضی';
  var MONTHS = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
  var WEEK = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنج‌شنبه','جمعه'];
  var format = new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn', {
    timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'
  });
  function digits(s) {
    return String(s == null ? '' : s).replace(/[۰-۹٠-٩]/g,function (c) {
      return String(c.charCodeAt(0) - (c.charCodeAt(0) >= 1776 ? 1776 : 1632));
    });
  }
  function fa(s) { return String(s).replace(/[0-9]/g,function (d) { return '۰۱۲۳۴۵۶۷۸۹'[Number(d)]; }); }
  function pad(n) { return String(n).padStart(2,'0'); }
  function keyAt(ms) {
    if (!Number.isFinite(ms)) return '';
    var t = {};
    format.formatToParts(new Date(ms)).forEach(function(p){t[p.type] = p.value;});
    return t.year + '/' + pad(t.month) + '/' + pad(t.day);
  }
  function startOf(k) {
    if (!/^1[34]\d\d\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/.test(k)) return NaN;
    var y = Number(k.slice(0,4));
    var lo = Math.floor(Date.UTC(y+621,0,1)/DAY), hi = Math.floor(Date.UTC(y+623,0,1)/DAY);
    while (lo < hi) {
      var mid=Math.floor((lo+hi)/2);
      if (keyAt(mid*DAY+DAY/2)<k) lo=mid+1; else hi=mid;
    }
    var result=lo*DAY+DAY/2;
    return keyAt(result)===k ? result : NaN;
  }
  function dayKey(value) {
    var m=/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/.exec(digits(value).trim());
    if (!m) return '';
    var y=Number(m[1]), mo=Number(m[2]), d=Number(m[3]), k=m[1]+'/'+pad(mo)+'/'+pad(d);
    if (y>=1300 && y<=1499) return Number.isFinite(startOf(k)) ? k : '';
    if (y<1921 || y>2121) return '';
    var dt=new Date(Date.UTC(y,mo-1,d,12));
    return dt.getUTCFullYear()===y && dt.getUTCMonth()===mo-1 && dt.getUTCDate()===d ? keyAt(dt.getTime()) : '';
  }
  function shiftMonth(y,m,delta) {
    var x=y*12+m-1+delta;
    return {year:Math.floor(x/12),month:(x%12)+1};
  }
  function month(y,m) {
    if (!Number.isInteger(y)||!Number.isInteger(m)||m<1||m>12) return {days:[],offset:0};
    var pref=y+'/'+pad(m)+'/', ms=startOf(pref+'01'), days=[];
    if (!Number.isFinite(ms)) return {days:days,offset:0};
    for(var i=0;i<31;i++){
      var k=keyAt(ms+i*DAY);
      if(!k.startsWith(pref))break;
      days.push(k);
    }
    return {days:days,offset:(new Date(ms).getUTCDay()+1)%7};
  }
  function events(tasks,letters) {
    var out=[], seen=new Set(), parsed=new Map();
    function append(rows,kind,date,title) {
      (Array.isArray(rows)?rows:[]).forEach(function(r){
        if(!r||!r.id) return;
        var src=r[date], id=kind+':'+String(r.id);
        if(!parsed.has(src))parsed.set(src,dayKey(src));
        var dk=parsed.get(src), status=String(r.status||'').trim();
        if (!dk||seen.has(id)||/^(لغو شده|ابطال شده|باطل شده)$/.test(status))return;
        seen.add(id);
        out.push({id:id,day:dk,kind:kind,title:String(r[title]||'بدون عنوان').slice(0,220),
          caseId:String(r.caseId||''),cat:String(r.cat||''),done:/^(انجام شده|مختومه|بایگانی شده|پاسخ دریافت شد|پاسخ داده شد|پاسخ داده شده|بسته شده)$/.test(status)});
      });
    }
    append(tasks,'task','due','title');
    append(letters,'letter','deadline','subject');
    return out.sort(function(a,b){return a.day.localeCompare(b.day)||Number(a.done)-Number(b.done);});
  }
  function preview(row,c) {
    if(!row||row.kind!=='task'||row.done||row.cat!==APPLICANT_TASK||!row.caseId||!c||String(c.id)!==row.caseId)return null;
    if(/ARCHIV|CLOS|CANCEL|INACTIVE|راکد|بسته|بایگانی|لغو/i.test(String(c.caseStatus||'')))return null;
    if(!/^09\d{9}$/.test(digits(c.mobile).trim())||dayKey(row.day)!==row.day)return null;
    return SMS_PREFIX+'\nموعد پیگیری پروندهٔ شما '+fa(row.day)+' است. لطفاً برای پیگیری با دفتر در ارتباط باشید.';
  }
  root.NezamOfficeCalendar={dayKey:dayKey,keyAt:keyAt,startOf:startOf,shiftMonth:shiftMonth,month:month,events:events,preview:preview,SMS_PREFIX:SMS_PREFIX};
  if(!root.document)return;
  var doc=root.document;
  function dom(tag,klass,text) {
    var el=doc.createElement(tag);
    if(klass)el.className=klass;
    if(text!=null)el.textContent=text;
    return el;
  }
  function button(text,fn,klass) {
    var el=dom('button',klass||'btn btn-sm btn-outline-primary',text);
    el.type='button';
    el.addEventListener('click',fn);
    return el;
  }
  function init() {
    var wrap=doc.getElementById('office-management-calendar');
    var office=doc.getElementById('nav-btn-office');
    var due=doc.getElementById('tsk-due'), title=doc.getElementById('tsk-title'), cat=doc.getElementById('tsk-cat');
    if(!wrap||!office)return;
    var today=keyAt(Date.now()), view={year:Number(today.slice(0,4)),month:Number(today.slice(5,7))}, selected=today, showAll=false, showDone=false;
    var current=[], casesById=new Map();
    var head=dom('h2','h5','تقویم مدیریتی دفتر');
    var info=dom('p','small text-muted','سررسید پیگیری‌های کارتابل و مهلت پاسخ نامه‌ها. ارسال خودکار پیامک فعال نیست.');
    var top=dom('div','office-cal-toolbar'), monthName=dom('strong','office-cal-month');
    var grid=dom('div','office-cal-grid');grid.setAttribute('aria-label','روزهای ماه شمسی');
    var calNotice=dom('div','small text-muted office-cal-notice'); calNotice.setAttribute('aria-live','polite');
    var agenda=dom('div','office-cal-agenda');
    var control=dom('div','office-cal-toolbar');
    var previewBox=dom('textarea','form-control office-cal-preview');
    previewBox.hidden=true;previewBox.readOnly=true;previewBox.rows=3;previewBox.setAttribute('aria-label','متن آمادهٔ کپی پیامک؛ ارسال انجام نمی‌شود');
    function navigate(delta) {
      var nv=shiftMonth(view.year,view.month,delta);
      if(nv.year<1300||nv.year>1499)return;
      view=nv;selected='';showAll=true;render();
    }
    top.append(button('ماه قبل',function(){navigate(-1);}),monthName,button('ماه بعد',function(){navigate(1);}),button('امروز',function(){
      today=keyAt(Date.now());view={year:Number(today.slice(0,4)),month:Number(today.slice(5,7))};selected=today;showAll=false;render();
    }));
    var allBtn=button('همهٔ موعدهای ماه',function(){showAll=!showAll;render();});
    var doneBtn=button('نمایش کارهای انجام‌شده',function(){showDone=!showDone;render();});
    var addBtn=button('ثبت پیگیری برای این روز',function(){
      if(!selected||!due||!title||!cat)return;
      due.value=fa(selected);
      title.scrollIntoView({block:'nearest'});
      title.focus();
      calNotice.textContent='تاریخ در فرم کارتابل وارد شد؛ عنوان، پرونده و دسته را بررسی و ثبت کنید.';
    });
    control.append(allBtn,doneBtn,addBtn);
    wrap.append(head,info,top,grid,control,calNotice,agenda,previewBox);
    function appendSmsAction(entry,r) {
      var docs=root.NezamDriveDocuments;
      if(!docs||typeof docs.officeSmsRequest!=='function')return;
      var note=dom('div','small mt-2');note.setAttribute('role','status');
      var review=button('بررسی ارسال تکی',async function(){
        var token=docs.getAccessKey();if(!token)return;
        var taskId=r.id.slice(5);
        review.disabled=true;note.replaceChildren();note.textContent='در حال تطبیق پرونده با نسخهٔ ذخیره‌شده…';
        function active(){return note.isConnected&&docs.getAccessKey()===token;}
        function outcome(state){
          if(!active())return;
          note.replaceChildren();
          note.textContent=state==='accepted'?'پنل پیام را پذیرفت؛ تحویل به گوشی هنوز تأیید نشده است.':
            'نتیجهٔ ارسال نامشخص است؛ گزارش پنل را بررسی کنید و دوباره نفرستید.';
        }
        try{
          var q=await docs.officeSmsRequest('preview',taskId);
          if(!active())return;
          if(q.state==='accepted'||q.state==='uncertain'){outcome(q.state);return;}
          if(q.state!=='ready'||!/^\d{4}$/.test(q.last4)||!/^[a-f0-9]{64}$/.test(q.quote)||
              typeof q.text!=='string'||!q.text.startsWith(SMS_PREFIX+'\n'))throw new Error();
          var exact=dom('pre','mb-2',q.text);
          exact.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:inherit';
          var send=button('تأیید و ارسال یک پیامک',async function(){
            if(!active()||send.disabled)return;
            if(!root.confirm('همین پیامک به شماره پایان‌یافته به '+fa(q.last4)+' ارسال شود؟'))return;
            send.disabled=true;
            try{
              var result=await docs.officeSmsRequest('send',taskId,q.quote);
              // Keep this completed control disabled while showing the status.
              if(active()){
                var resultText=dom('p','small mt-2',result.state==='accepted'?
                  'پنل پیام را پذیرفت؛ تحویل به گوشی هنوز تأیید نشده است.':
                  'نتیجهٔ ارسال نامشخص است؛ گزارش پنل را بررسی کنید و دوباره نفرستید.');
                note.append(resultText);
              }
            }catch(_){
              if(active())note.append(dom('p','small mt-2','ارسال تأیید نشد؛ پیش از هر اقدام، گزارش پنل را بررسی کنید.'));
            }
          });
          note.replaceChildren(dom('p','small','گیرندهٔ ثبت‌شده در پرونده: …'+fa(q.last4)),exact,send);
        }catch(_){
          if(active())note.textContent='ارسال تکی فعال نیست یا شماره، مهلت و وضعیت پرونده در نسخهٔ ذخیره‌شده تأیید نشد.';
        }finally{if(active())review.disabled=false;}
      });
      entry.append(review,note);
    }
    function draw() {
      var m=month(view.year,view.month), prefix=view.year+'/'+pad(view.month)+'/', byDay=new Map();
      monthName.textContent=MONTHS[view.month-1]+' '+fa(view.year);
      allBtn.setAttribute('aria-pressed',String(showAll));
      doneBtn.setAttribute('aria-pressed',String(showDone));
      addBtn.disabled=!selected||showAll||!due||!title;
      previewBox.hidden=true;previewBox.value='';
      var rows=current.filter(function(r){return r.day.startsWith(prefix)&&(showDone||!r.done);});
      rows.forEach(function(r){if(!byDay.has(r.day))byDay.set(r.day,[]);byDay.get(r.day).push(r);});
      grid.replaceChildren();
      WEEK.forEach(function(d){grid.append(dom('span','office-cal-weekday',d));});
      for(var j=0;j<m.offset;j++){var padEl=dom('span','office-cal-empty');padEl.setAttribute('aria-hidden','true');grid.append(padEl);}
      m.days.forEach(function(k){
        var count=(byDay.get(k)||[]).length;
        var day=button(fa(Number(k.slice(-2))),function(){selected=k;showAll=false;draw();},'office-cal-day');
        day.setAttribute('aria-label',fa(k)+(count?'، '+fa(count)+' موعد':''));
        day.setAttribute('aria-pressed',String(k===selected&&!showAll));
        if(k===today)day.setAttribute('aria-current','date');
        if(count)day.append(dom('span','office-cal-count',fa(count)));
        grid.append(day);
      });
      var shown=showAll?rows:(byDay.get(selected)||[]);
      calNotice.textContent=(showAll?'موعدهای ماه':(selected?fa(selected):'یک روز را انتخاب کنید'))+' · '+fa(shown.length)+' مورد';
      agenda.replaceChildren();
      if(!shown.length){agenda.append(dom('p','small text-muted mb-0','در این بازه موعدی ثبت نشده است.'));return;}
      var list=dom('ul','office-cal-list');
      shown.forEach(function(r){
        var entry=dom('li','office-cal-item');
        var txt=dom('div');
        txt.append(dom('strong',null,r.title),dom('small','text-muted',fa(r.day)+' · '+(r.kind==='letter'?'مهلت نامه':'سررسید کارتابل')+(r.done?' · انجام شده':'')));
        entry.append(txt);
        var c=casesById.get(r.caseId);
        if(c&&typeof root.selectActiveCase==='function'&&typeof root.switchMainPane==='function'){
          entry.append(button('باز کردن پرونده',function(){root.selectActiveCase(r.caseId);root.switchMainPane('pane-cases');}));
        }
        var draft=preview(r,c);
        if(draft) {
          entry.append(button('پیش‌نمایش پیامک',function(){previewBox.value=draft;previewBox.hidden=false;previewBox.focus();previewBox.select();}));
          appendSmsAction(entry,r);
        }
        list.append(entry);
      });
      agenda.append(list);
    }
    function render() {
      var docs=root.NezamDriveDocuments;
      if(!docs||typeof docs.getAccessKey!=='function'||!docs.getAccessKey()){
        wrap.hidden=true; current=[]; casesById.clear(); agenda.replaceChildren(); grid.replaceChildren(); calNotice.textContent=''; previewBox.value=''; previewBox.hidden=true; return;
      }
      wrap.hidden=false;
      today=keyAt(Date.now());
      current=events(root.tasksDB,root.lettersDB);
      casesById=new Map((Array.isArray(root.casesDB)?root.casesDB:[]).filter(Boolean).map(function(x){return [String(x.id),x];}));
      draw();
    }
    office.addEventListener('click',render);
    root.addEventListener('nezam-session-cleared',render);
    root.addEventListener('nezam-office-data-ready',function(){var pane=doc.getElementById('pane-office');if(pane&&pane.classList.contains('active'))render();});
    root.addEventListener('storage',function(e){if(e.key==='nezam636_tasks'||e.key==='nezam636_letters')render();});
    render();
  }
  doc.addEventListener('DOMContentLoaded',init);
})(typeof window==='undefined'?globalThis:window);
