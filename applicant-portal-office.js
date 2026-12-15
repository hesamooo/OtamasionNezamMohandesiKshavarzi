(function (root) {
  'use strict';
  const labels={lease:"اجاره‌نامهٔ محل فعالیت",ownership:"مدرک مالکیت",map:"نقشه یا کروکی محل",
    permit:"مجوز یا پروانه",inquiry:"پاسخ استعلام",receipt:"رسید پرداخت",
    identity:"مدرک هویتی درخواستی",other:"مدرک تکمیلی درخواستی"};
  const reasons={blank:"برگه سفید یا بدون محتوا",unreadable:"تصویر ناخوانا",
    wrong_person:"متعلق به شخص یا پروندهٔ دیگر",wrong_document:"نوع مدرک اشتباه",
    incomplete:"ناقص یا صفحه جاافتاده",expired:"نامعتبر از نظر تاریخ",suspect:"نیازمند بررسی بیشتر یا استعلام"};
  function e(tag,text,cls) {
    const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;
  }
  function button(text,fn){
    const b=e('button',text,'btn btn-sm btn-outline-success');b.type='button';b.addEventListener('click',fn);return b;
  }
  function init(){
    const pane=document.getElementById('applicant-portal-office'),
      nav=document.getElementById('nav-btn-cases'), docs=root.NezamDriveDocuments;
    if(!pane||!nav||!docs)return;
    let generation=0;
    const detail=e('div',null,'mt-2'),title=e('h3','درخواست مدارک از متقاضی','h5');
    const current=()=>typeof root.getActiveCase==='function'?root.getActiveCase():null;
    const open=button('باز کردن درخواست مدارک',()=>{const c=current();if(c)read('status',c);});
    pane.append(title,open,detail);
    function clear(){
      generation++;detail.replaceChildren();open.disabled=false;
      pane.hidden=!docs.getAccessKey();
    }
    root.addEventListener('nezam-session-cleared',clear);
    root.addEventListener('nezam-office-data-ready',clear);
    root.addEventListener('nezam-applicant-portal-case-change',clear);
    nav.addEventListener('click',clear);
    pane.addEventListener('focusin',()=>{
      if(!current()&&detail.childElementCount===0)detail.append(e('p','اول پروندهٔ متقاضی را باز کنید.','small'));
    });
    function validReview(url){return typeof url==='string'&&/^https:\/\/drive\.google\.com\/drive\/folders\/[\w-]{10,150}$/.test(url);}
    function display(result,c,g,token){
      const active=()=>g===generation&&docs.getAccessKey()===token&&current()&&String(current().id)===String(c.id);
      if(!active())return;
      detail.replaceChildren(e('p','پروندهٔ انتخابی: '+String(c.code||'بدون کلاسه'),'small fw-bold'));
      if(validReview(result.reviewUrl)){
        const link=e('a','باز کردن بایگانی خصوصی برای بررسی مدارک','btn btn-sm btn-outline-secondary mb-2');
        link.href=result.reviewUrl;link.target='_blank';link.rel='noopener noreferrer';detail.append(link);
      }
      if(Array.isArray(result.slots)&&result.slots.length){
        const list=e('ul',null,'small');
        result.slots.forEach(s=>{if(Object.hasOwn(labels,s.id)&&Number.isInteger(s.count))list.append(e('li',labels[s.id]+'؛ '+s.count+' فایل دریافت‌شده'));});
        detail.append(list);
      }
      if(Array.isArray(result.files)&&result.files.length){
        const list=e('ul',null,'list-group mb-3');
        detail.append(e('h4','مدارک رسیده برای بررسی','h6'),
          e('p','اول فایل را باز کنید. خوانایی، کامل بودن، نوع مدرک و تطابق با پرونده را بررسی کنید. این بخش اصالت رسمی مدرک را تأیید نمی‌کند.','small text-muted'),list);
        result.files.forEach((f,index)=>{
          if(!f||!/^[\w-]{10,150}$/.test(f.id||'')||!Object.hasOwn(labels,f.slot))return;
          const state=f.review&&f.review.state||'pending', item=e('li',null,'list-group-item');
          const preview=e('a','باز کردن فایل در Drive','btn btn-sm btn-outline-secondary');
          preview.href='https://drive.google.com/open?id='+encodeURIComponent(f.id);
          preview.target='_blank';preview.rel='noopener noreferrer';
          const desc=state==='visual_ok'?'بررسی اولیه: قابل قبول؛ اصالت رسمی تأیید نشده':
            state==='replace'?'نیازمند اصلاح: '+(reasons[f.review.reason]||'نیاز به بررسی'):'در انتظار بررسی';
          const label=labels[f.slot]+' · فایل '+String(index+1);
          item.append(e('strong',label),e('p',desc,'small mt-1 mb-2'),preview);
          const actions=e('div',null,'d-flex flex-wrap align-items-center gap-2 mt-2');
          const choice=e('select',null,'form-select form-select-sm w-auto');
          choice.setAttribute('aria-label','علت اصلاح '+label);
          const first=e('option','علت اصلاح را انتخاب کنید');first.value='';choice.append(first);
          Object.entries(reasons).forEach(([id,value])=>{const o=e('option',value);o.value=id;choice.append(o);});
          const missing=e('p',null,'small text-danger');
          actions.append(button('ثبت بررسی اولیه',()=>{
            if(active()&&root.confirm('خوانایی، نوع مدرک، کامل بودن و تطابق آن با پرونده را بررسی کرده‌اید؟ این تأیید اصالت رسمی نیست.'))
              read('review',c,{fileId:f.id,decision:'visual_ok'});
          }),choice,button('ثبت نیاز به اصلاح',()=>{
            if(!active())return;
            if(!choice.value){missing.textContent='علت اصلاح را مشخص کنید.';return;}
            read('review',c,{fileId:f.id,decision:'replace',reason:choice.value});
          }));
          item.append(actions,missing);list.append(item);
        });
      }
      if(result.state==='open'){
        const expires=Number.isSafeInteger(result.expiresAt)?new Intl.DateTimeFormat('fa-IR',
          {timeZone:'Asia/Tehran',dateStyle:'medium',timeStyle:'short'}).format(result.expiresAt):'';
        detail.append(e('p','لینک فعال است. '+(expires?'اعتبار تا '+expires+'. ':'')+'فایل‌های دریافتی هنوز تأیید نشده‌اند.','small'));
        if(/^[a-f0-9]{64}$/.test(result.token||'')&&/^\d{4}$/.test(result.last4||'')){
          const url=new URL('./applicant-upload.html',root.location.href);
          url.hash=result.token;
          const box=e('textarea',null,'form-control mb-2');box.readOnly=true;box.rows=4;
          box.setAttribute('aria-label','متن آمادهٔ پیامک');
          box.value='دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\nبرای ارسال مدارک درخواستی، لینک اختصاصی زیر را باز کنید:\n'+url.href+'\nلطفاً این لینک را برای دیگران نفرستید.';
          detail.append(e('p','گیرندهٔ پرونده: …'+String(result.last4).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d])+'. این لینک فقط همین بار نمایش داده می‌شود.','small'),box,
            button('کپی متن پیامک',async()=>{
              if(!active())return;
              try{await root.navigator.clipboard.writeText(box.value);}catch(_){box.select();}
            }));
        }
        detail.append(button('غیرفعال کردن لینک',()=>{
          if(active()&&root.confirm('از این به بعد با این لینک فایلی پذیرفته نمی‌شود. مدارک دریافتی باقی می‌مانند. لینک غیرفعال شود؟'))read('close',c);
        }));
        return;
      }
      if(!['none','expired','closed'].includes(result.state))return;
      if(result.state!=='none')detail.append(e('p','لینک قبلی دیگر فعال نیست. مدارک قبلی در بایگانی باقی می‌مانند.','small'));
      const choices=e('fieldset',null,'mb-2');
      choices.append(e('legend','مدارک موردنیاز','small fw-bold'));
      Object.entries(labels).forEach(([id,label])=>{
        const wrapper=e('label',null,'me-3 mb-2');
        const input=e('input');input.type='checkbox';input.value=id;input.className='me-1';
        wrapper.append(input,document.createTextNode(label));choices.append(wrapper);
      });
      detail.append(choices,button('ساخت لینک اختصاصی',()=>{
        if(!active())return;
        const selected=Array.from(choices.querySelectorAll('input:checked')).map(x=>x.value);
        if(!selected.length){detail.append(e('p','دست‌کم یک مدرک انتخاب کنید.','small text-danger'));return;}
        read('issue',c,selected);
      }));
    }
    async function read(op,c,slots){
      const token=docs.getAccessKey(),g=++generation;
      if(!token||!c||!c.id)return;
      open.disabled=true;
      detail.replaceChildren(e('p','در حال بررسی نسخهٔ ذخیره‌شدهٔ پرونده…','small'));
      try{
        const r=await docs.applicantPortalOffice(op,String(c.id),slots);
        display(r,c,g,token);
      }catch(_){
        if(g===generation&&docs.getAccessKey()===token)detail.replaceChildren(e('p',
          'لینک آماده نشد. فعال بودن درگاه، شمارهٔ یکتای پرونده یا لینک فعال قبلی را بررسی کنید.','small text-danger'));
      }finally{if(g===generation)open.disabled=false;}
    }
    clear();
  }
  document.addEventListener('DOMContentLoaded',init);
})(window);
