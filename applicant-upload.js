/* The token stays in the fragment and API body; nothing is saved to browser storage. */
(function () {
  "use strict";
  const endpoint="https://script.google.com/macros/s/AKfycbyd7lrIZfKVUm09OzBQewj8_XRWJfMpd8vCm6DV-tAUXEkA33LgqL10UKe8Yz17TwM2/exec";
  const token=location.hash.slice(1);
  const by=id=>document.getElementById(id);
  const sizeLimit=10*1024*1024,fileTypes=/\.(pdf|jpe?g|png|webp)$/i;
  const fa=s=>String(s).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]);
  const digits=s=>s.replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632)));
  let pin="",busy=false,receivedTotal=0;
  const state=new Map();
  function element(tag,text,cls){
    const e=document.createElement(tag);
    if(text!=null)e.textContent=String(text);
    if(cls)e.className=cls;return e;
  }
  async function call(op,extra){
    const signal=AbortSignal.timeout(60000);
    const res=await fetch(endpoint,{method:"POST",cache:"no-store",referrerPolicy:"no-referrer",
      headers:{"Content-Type":"text/plain;charset=UTF-8"},
      body:JSON.stringify(Object.assign({action:"applicantPortal",applicantPortal:op,token,pin},extra||{})),signal});
    const result=await res.json();
    if(!res.ok||result.status!=="success"||!result.data)throw new Error();
    return result.data;
  }
  function updateSend(){
    for(const slot of state.values()) for(const job of slot.jobs){
      if(!job.edit)continue;
      const locked=busy||job.state==="checking"||job.state==="done"||job.state==="error";
      job.edit.disabled=job.restore.disabled=locked;
      job.edit.hidden=job.state==="done";
      job.restore.hidden=job.state==="done"||job.file===job.original;
    }
    by("batch-send").disabled=busy||![...state.values()].some(s=>s.jobs.some(j=>j.state==="pending"||j.state==="error"));
  }
  function renderCount(slot){
    slot.countText.textContent=fa(slot.confirmed)+" فایل دریافت شده";
  }
  function removeJob(slot,job){
    if(busy||job.state==="done")return;
    slot.jobs=slot.jobs.filter(x=>x!==job);
    if(job.url)URL.revokeObjectURL(job.url);
    job.row.remove();
    updateSend();
  }
  function previewPhoto(job,file){
    if(job.url)URL.revokeObjectURL(job.url);
    if(job.img)job.img.remove();
    if(job.quality){job.quality.remove();job.quality=null;}
    const img=element("img");job.img=img;
    img.alt="پیش‌نمایش عکس انتخاب‌شده";
    job.file=file;
    job.name.textContent=file.name;
    job.url=URL.createObjectURL(file);
    job.state="checking";job.mark.className="";
    job.mark.textContent="در حال بررسی خوانایی عکس…";
    img.addEventListener("load",()=>{
      if(job.img!==img)return;
      let clearlyBlank=false;
      try{
        const canvas=document.createElement("canvas");
        canvas.width=128;canvas.height=128;
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        ctx.fillStyle="#fff";ctx.fillRect(0,0,128,128);ctx.drawImage(img,0,0,128,128);
        clearlyBlank=window.NezamUploadImageCheck.isClearlyBlank(ctx.getImageData(0,0,128,128).data);
      }catch(_){/* If local preview cannot be read, leave the file for office review. */}
      job.state=clearlyBlank?"blank":"pending";
      job.mark.textContent=clearlyBlank?"این عکس تقریباً یکدست و خالی است؛ عکس تازه بگیر یا عکس اصلی را برگردان.":"آمادهٔ ارسال";
      if(clearlyBlank)job.mark.className="error";
      if(Math.min(img.naturalWidth,img.naturalHeight)<650){
        job.quality=element("small","عکس کم‌وضوح به نظر می‌رسد؛ قبل از ارسال خوانایی نوشته‌ها را بررسی کن.","error");
        job.row.append(job.quality);
      }
      updateSend();
    },{once:true});
    img.addEventListener("error",()=>{if(job.img!==img)return;img.hidden=true;job.state="blank";
      job.mark.textContent="این عکس باز نمی‌شود؛ یک عکس تازه یا فایل PDF انتخاب کن.";job.mark.className="error";updateSend();
    },{once:true});
    img.src=job.url;job.row.append(img);
    updateSend();
  }
  function addFiles(slot,items){
    if(busy)return;
    const problems=[];
    for(const file of items){
      if(!fileTypes.test(file.name)||file.size<1||file.size>sizeLimit){
        problems.push(file.name+" : نوع فایل یا اندازه قابل قبول نیست.");continue;
      }
      if(slot.confirmed+slot.jobs.filter(j=>j.state!=="done").length>=4){
        problems.push("حداکثر ۴ فایل برای این مدرک می‌تونی بفرستی.");break;
      }
      const pending=[...state.values()].reduce((n,s)=>n+s.jobs.filter(j=>j.state!=="done").length,0);
      if(receivedTotal+pending>=16){problems.push("تعداد فایل‌ها به سقف این درخواست رسیده است.");break;}
      if(slot.jobs.some(j=>j.original.name===file.name&&j.original.size===file.size&&j.original.lastModified===file.lastModified))continue;
      const row=element("li",null,"file"), name=element("strong",file.name),mark=element("small","آمادهٔ ارسال");
      const actions=element("div",null,"file-actions"), del=element("button","برداشتن فایل");del.type="button";
      const job={file,original:file,row,name,mark,del,state:"pending",url:""};
      del.addEventListener("click",()=>removeJob(slot,job));
      actions.append(del);row.append(name,actions,mark);
      if(/\.(jpe?g|png|webp)$/i.test(file.name)){
        if(window.NezamPhotoEditor){
          job.edit=element("button","ویرایش عکس");job.edit.type="button";
          job.restore=element("button","بازگرداندن عکس اصلی");job.restore.type="button";
          job.edit.addEventListener("click",()=>{
            if(job.edit.disabled)return;
            window.NezamPhotoEditor.open(job.original,blob=>{
              if(!slot.jobs.includes(job)||busy||job.state==="done"||job.state==="error")return;
              const basename=job.original.name.replace(/\.[^.]+$/,"");
              previewPhoto(job,new File([blob],basename+"-edited.jpg",{type:"image/jpeg"}));
            });
          });
          job.restore.addEventListener("click",()=>{if(!job.restore.disabled)previewPhoto(job,job.original);});
          actions.prepend(job.edit,job.restore);
        }
        previewPhoto(job,file);
      }
      slot.jobs.push(job);slot.list.append(row);
    }
    slot.error.textContent=problems.join(" ");
    updateSend();
  }
  function picker(slot,label,camera){
    const x=element("label",label,"pick"),f=element("input");
    f.type="file";f.setAttribute("aria-label",label);
    f.accept=camera?"image/jpeg,image/png,image/webp":"image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf";
    if(camera)f.setAttribute("capture","environment");else f.multiple=true;
    f.addEventListener("change",()=>{addFiles(slot,Array.from(f.files||[]));f.value="";});
    x.append(f);return x;
  }
  function addSlot(input){
    const section=element("section",null,"card");
    section.setAttribute("aria-label",input.label);
    const slot={id:input.id,confirmed:input.count,jobs:[],countText:element("p",null,"hint"),
      error:element("p",null,"error"),list:element("ul",null,"files")};
    slot.error.setAttribute("role","status");
    state.set(slot.id,slot);
    const picks=element("div",null,"picks");
    picks.append(picker(slot,"عکس گرفتن",true),picker(slot,"انتخاب فایل",false));
    renderCount(slot);
    section.append(element("h2",input.label),slot.countText,picks,slot.error,slot.list);
    by("slots").append(section);
  }
  function encode(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>{
        const raw=String(reader.result||"");
        const i=raw.indexOf(",");if(i<0)return reject(new Error());
        resolve(raw.slice(i+1));
      };
      reader.onerror=reject;reader.onabort=reject;
      reader.readAsDataURL(file);
    });
  }
  by("access-form").addEventListener("submit",async e=>{
    e.preventDefault();
    pin=digits(by("pin").value).trim();
    if(!/^[a-f0-9]{64}$/.test(token)||!/^\d{4}$/.test(pin)){
      by("gate-status").textContent="لینک را از پیامک دفتر باز کن و چهار رقم آخر شمارهٔ همراه را وارد کن.";return;
    }
    by("view-btn").disabled=true;by("gate-status").textContent="در حال بررسی لینک…";
    try{
      const result=await call("view");
      if(!Array.isArray(result.slots)||result.slots.length>8||!result.slots.length||
        result.slots.some(s=>!/^[a-z]+$/.test(s.id)||typeof s.label!=="string"||
        !Number.isInteger(s.count)||s.count<0||s.count>4)||!Number.isSafeInteger(result.expiresAt)||
        !Number.isInteger(result.total)||result.total<0||result.total>16)throw new Error();
      receivedTotal=result.total;result.slots.forEach(addSlot);
      by("deadline").textContent="اعتبار لینک تا "+new Intl.DateTimeFormat("fa-IR",
        {timeZone:"Asia/Tehran",dateStyle:"medium",timeStyle:"short"}).format(result.expiresAt);
      by("pin").value="";by("gate").hidden=true;by("workspace").hidden=false;
    }catch(_){by("gate-status").textContent="لینک یا شماره تأیید نشد، یا سامانه پاسخ نداد. دوباره چک کن؛ اگر لینک منقضی شده از دفتر لینک تازه بگیر.";}
    finally{by("view-btn").disabled=false;}
  });
  by("batch-send").addEventListener("click",async()=>{
    if(busy)return;
    const batch=[...state.values()].flatMap(slot=>slot.jobs.filter(j=>j.state==="pending"||j.state==="error").map(job=>({slot,job})));
    if(!batch.length)return;
    busy=true;updateSend();
    try{
      for(let i=0;i<batch.length;i++){
        const {slot,job}=batch[i];
        by("batch-status").textContent="در حال ارسال فایل "+fa(i+1)+" از "+fa(batch.length)+"…";
        job.mark.textContent="در حال ارسال…";job.mark.className="";
        try{
          const result=await call("upload",{slot:slot.id,base64:await encode(job.file)});
          if(!Number.isInteger(result.count)||result.count<1||result.count>4||
            !Number.isInteger(result.total)||result.total<1||result.total>16)throw new Error();
          job.state="done";job.mark.textContent="رسید دریافت شد";job.mark.className="ok";job.del.hidden=true;
          slot.confirmed=result.count;receivedTotal=result.total;renderCount(slot);
        }catch(_){
          job.state="error";job.mark.textContent="دریافت تأیید نشد؛ دوباره امتحان کن";job.mark.className="error";
        }
      }
      const complete=batch.filter(x=>x.job.state==="done").length;
      by("batch-status").textContent=fa(complete)+" از "+fa(batch.length)+" فایل رسید گرفت.";
    }finally{busy=false;updateSend();}
  });
  window.addEventListener("pagehide",()=>{for(const s of state.values())for(const j of s.jobs)if(j.url)URL.revokeObjectURL(j.url);});
  if(!/^[a-f0-9]{64}$/.test(token)){
    by("view-btn").disabled=true;
    by("gate-status").textContent="این صفحه باید از لینک اختصاصی ارسال‌شده توسط دفتر باز شود.";
  }
})();
