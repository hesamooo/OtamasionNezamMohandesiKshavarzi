import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const inbound=[], writes=[];
  let release;
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost:6360'){
      if(req.method()!=='POST')return route.abort();
      const v=req.postDataJSON();
      if(v.officeSmsInbox==='latest'){
        inbound.push(v);
        if(inbound.length>1)await new Promise(r=>{release=r;});
        return route.fulfill({json:{status:'success',officeSmsInbox:{messages:[
          {id:'9',mobile:'09000000001',receivedAt:1797350000,text:'وقت دارم اما مدرک رو ندارم <img src=x onerror=alert(1)>'},
          {id:'10',mobile:'09000000001',receivedAt:1797350000,text:'وقت ندارم'},
          {id:'11',mobile:'09000000009',receivedAt:1797350000,text:'سلام، درخواست مجوز دارم'}
        ]}}});
      }
      if(!(v.action==='sync'&&v.healthCheck)&&v.action!=='readDatabase')writes.push(v);
      return route.fulfill({json:{status:'success',apiVersion:2,data:{}}});
    }
    const name=u.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-inbox-session'));
  await page.goto('http://localhost:6360');
  await page.evaluate(()=>{window.casesDB=[{id:'fake1',mobile:'09000000001',code:'CASE-TEST',caseStatus:'ACTIVE'}];});
  await page.locator('#nav-btn-office').evaluate(el=>el.click());
  const box=page.getByRole('region',{name:'صندوق پیامک دفتر'}), refresh=box.getByRole('button',{name:'خواندن پیامک‌های دریافتی'});
  await refresh.click();
  await box.getByText(/مدرک رو ندارم/).waitFor();
  assert.equal(await box.locator('img').count(),0);
  assert.equal(await box.getByText(/درخواست جدید؛ پرونده‌ای تطبیق داده نشد/).count(),1);
  const doc=box.locator('li').filter({hasText:'مدرک رو ندارم'});
  assert.match(await doc.innerText(),/CASE-TEST/);
  await doc.getByRole('button',{name:'پیش‌نویس پاسخ'}).click();
  assert.match(await doc.getByRole('textbox').inputValue(),/^دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶\./);
  const time=box.locator('li').filter({hasText:'وقت ندارم'});
  await time.getByRole('button',{name:'پیش‌نویس پاسخ'}).click();
  const select=time.getByRole('combobox');
  await select.selectOption({index:1});
  assert.match(await time.getByRole('textbox').inputValue(),/به معنی ثبت نوبت نیست/);
  await refresh.click();
  await page.waitForFunction(()=>document.querySelector('#office-sms-inbox [role=status]').textContent.includes('در حال'));
  await page.evaluate(()=>window.NezamDriveDocuments.clearAccessKey());
  while(!release)await new Promise(r=>setTimeout(r,10));
  release();
  await box.waitFor({state:'hidden'});
  assert.equal(await page.locator('#office-sms-inbox li').count(),0);
  assert.equal(inbound.length,2);
  assert.equal(writes.length,0);
}finally{await browser.close();}
