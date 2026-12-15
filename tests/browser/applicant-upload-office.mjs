import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const ops=[];const token='a'.repeat(64);
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost:6360'){
      if(req.method()!=='POST')return route.abort();
      const v=JSON.parse(req.postData());
      if(v.applicantPortalOffice) {
        ops.push(v);
        return route.fulfill({json:{status:'success',data:v.applicantPortalOffice==='status'?{state:'none'}:
          {state:'open',token,expiresAt:Date.now()+86400000,last4:'1234',reviewUrl:'https://drive.google.com/drive/folders/mockroot123456789'}}});
      }
      return route.fulfill({json:{status:'success',apiVersion:2,data:{}}});
    }
    const name=u.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-portal-session'));
  await page.goto('http://localhost:6360');await page.waitForFunction(()=>typeof window.getActiveCase==='function');
  await page.evaluate(()=>{window.casesDB=[{id:'A',name:'متقاضی الف',code:'A',caseStatus:'ACTIVE',mobile:'09000001234'}];window.activeCaseId='A';});
  await page.locator('#nav-btn-cases').evaluate(el=>el.click());
  const p=page.getByRole('region',{name:'درخواست مدارک با لینک اختصاصی'});
  await p.getByRole('button',{name:'باز کردن درخواست مدارک'}).click({timeout:5000});
  await p.getByLabel('اجاره‌نامهٔ محل فعالیت',{exact:true}).check();
  await p.getByLabel('نقشه یا کروکی محل',{exact:true}).check();
  await p.getByRole('button',{name:'ساخت لینک اختصاصی'}).click();
  const draft=p.getByRole('textbox',{name:'متن آمادهٔ پیامک'});
  await draft.waitFor({state:'visible'});
  assert.match(await draft.inputValue(),/#a{64}/);assert.doesNotMatch(await draft.inputValue(),/09000001234|متقاضی الف/);
  assert.deepEqual(ops.map(o=>[o.applicantPortalOffice,o.caseId,o.slots||null]),[['status','A',null],['issue','A',['lease','map']]]);
  await page.evaluate(()=>window.NezamDriveDocuments.clearAccessKey());
  await draft.waitFor({state:'hidden'});
  assert.equal(await p.locator('textarea').count(),0);
}finally{await browser.close();}
