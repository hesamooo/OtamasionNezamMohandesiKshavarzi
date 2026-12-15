import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const ops=[];let dialogs=0;
  page.on('dialog',async d=>{if(++dialogs===1)await d.dismiss();else await d.accept();});
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost:6360'){
      if(req.method()!=='POST')return route.abort();
      const v=req.postDataJSON();
      if(v.officeSmsSend){
        ops.push(v);
        const response=v.officeSmsSend==='preview'?{state:'ready',last4:'0001',text:'دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\nیادآوری آزمایشی',quote:'a'.repeat(64)}:{state:'accepted'};
        return route.fulfill({json:{status:'success',officeSmsSend:response}});
      }
      return route.fulfill({json:{status:'success',apiVersion:2,data:{}}});
    }
    const name=u.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-send-session'));
  await page.goto('http://localhost:6360');
  await page.waitForFunction(()=>window.NezamOfficeCalendar&&Array.isArray(window.tasksDB));
  await page.evaluate(()=>{
    window.casesDB=[{id:'C-1',mobile:'09000000001',code:'C-TEST',caseStatus:'ACTIVE'}];
    window.tasksDB=[{id:'T-1',caseId:'C-1',title:'پیگیری آزمایشی',due:NezamOfficeCalendar.keyAt(Date.now()),cat:'یادآوری به متقاضی',status:'در حال پیگیری'}];
  });
  await page.locator('#nav-btn-office').evaluate(el=>el.click());
  const panel=page.locator('#office-management-calendar');
  await panel.getByRole('button',{name:'بررسی ارسال تکی'}).click({timeout:5000});
  const confirm=panel.getByRole('button',{name:'تأیید و ارسال یک پیامک'});
  await confirm.click(); assert.deepEqual(ops.map(o=>o.officeSmsSend),['preview']);
  await confirm.click(); await panel.getByText(/پذیرفت.*تحویل/).waitFor({timeout:5000});
  assert.deepEqual(ops.map(o=>o.officeSmsSend),['preview','send']);
  assert.equal(ops[1].taskId,'T-1');assert.equal(ops[1].quote,'a'.repeat(64));
  assert.equal(await confirm.isEnabled(),false);
}finally{await browser.close();}
