import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:375,height:780},serviceWorkers:'block'});
  const dataSent=[];let firstMap=true;
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost:6360'){
      if(req.method()!=='POST')return route.abort();
      const body=JSON.parse(req.postData());
      dataSent.push(body);
      if(body.applicantPortal==='view')return route.fulfill({json:{status:'success',data:{slots:[
        {id:'lease',label:'اجاره‌نامهٔ محل فعالیت',count:0},{id:'map',label:'نقشه یا کروکی محل',count:0}
      ],total:0,expiresAt:Date.now()+3600000}}});
      if(body.slot==='map'&&firstMap){firstMap=false;return route.fulfill({json:{status:'error'}});}
      return route.fulfill({json:{status:'success',data:{count:1,total:body.slot==='map'?2:1}}});
    }
    const name=u.pathname.slice(1);
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.goto('http://localhost:6360/applicant-upload.html#'+ 'a'.repeat(64));
  await page.getByLabel('چهار رقم آخر شماره همراه').fill('۲۳۴۵');
  await page.getByRole('button',{name:'نمایش مدارک درخواستی',exact:true}).click();
  const a=page.getByRole('region',{name:'اجاره‌نامهٔ محل فعالیت'}), b=page.getByRole('region',{name:'نقشه یا کروکی محل'});
  for(const el of [a,b]) {
    const camera=el.getByLabel('عکس گرفتن',{exact:true});
    assert.equal(await camera.getAttribute('capture'),'environment');
    const picker=el.getByLabel('انتخاب فایل',{exact:true});
    assert.notEqual(await picker.getAttribute('multiple'),null);
    await picker.setInputFiles({name:'document.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nsynthetic test\n%%EOF')});
  }
  const send=page.getByRole('button',{name:'ارسال همهٔ فایل‌های انتخاب‌شده'});
  await send.click();
  await a.getByText('رسید دریافت شد',{exact:true}).waitFor();
  await b.getByText('دریافت تأیید نشد؛ دوباره امتحان کن',{exact:true}).waitFor();
  await send.click();
  await b.getByText('رسید دریافت شد',{exact:true}).waitFor();
  assert.deepEqual(dataSent.map(k=>[k.applicantPortal,k.slot||null]),[['view',null],['upload','lease'],['upload','map'],['upload','map']]);
  assert.equal(dataSent[0].pin,'2345');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).length+Object.keys(sessionStorage).length),0);
}finally{await browser.close();}
