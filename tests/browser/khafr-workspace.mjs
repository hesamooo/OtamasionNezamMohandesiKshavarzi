import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH, headless:true });
try {
  const page = await browser.newPage({ serviceWorkers:'block', viewport:{width:1440,height:960} });
  page.setDefaultTimeout(5500);
  const errors=[];
  const origin='http://localhost:6360';
  let writes=0, uploads=0, remote=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin===origin){
      const name=u.pathname.slice(1)||'index.html';
      if(!/^[\w.-]+$/.test(name))return route.abort();
      const body=await readFile(name);
      return route.fulfill({body,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html; charset=utf-8'});
    }
    if(route.request().method()!=='POST')return route.abort();
    const p=route.request().postDataJSON();
    if(p.action==='sync'&&!p.healthCheck)writes++;
    if(p.action==='uploadVersionedCaseDocument'){uploads++;return route.abort();}
    const documents=uploads?[{id:'test-file',fileName:'test.txt',docCode:'X',caseId:'case-1',sha256:createHash('sha256').update('test').digest('hex')}]:[];
    return route.fulfill({json:{apiVersion:2,status:'success',caseId:p.caseId,documents,data:remote}});
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-session'));
  await page.goto(origin);
  await page.waitForFunction(()=>window.__nezamDriveReady&&document.body.classList.contains('kh-ready'));
  remote=[{updatedAt:12,_type:'FULL_STORAGE_SYNC',storage:{nezam636_unified_cases:'[]',nezam636_letters:'[]',nezam636_tasks:'[]',nezam636_deletion_manifest_v1:'{"cases":[],"letters":[]}'}}];
  await page.evaluate(()=>{
    casesDB=[{id:'case-1',code:'ت-۱',name:'آزمایشی',mainGroup:'GREENHOUSE_MUSHROOM',actType:'greenhouse_veg',history:[],inquiries:{},project:'گلخانه'}];
    activeCaseId='case-1';
    lettersDB=[{id:'L1',caseId:'case-1',registryNo:'636/۱۴۰۵/۰۰۰۱',subject:'استعلام آزمایشی',type:'IN',assignee:'کارشناس الف',deadline:'۱۴۰۵/۱۰/۰۵',status:'در حال اقدام'}];
    saveAllDB();
  });
  await page.click('#nav-btn-office');
  await page.fill('#tsk-title','بررسی مدارک');
  await page.fill('#tsk-owner','کارشناس ب');
  await page.fill('#tsk-due','۱۴۰۵/۱۰/۰۲');
  await page.click('button[onclick="addOfficeTask()"]');
  await page.click('#nav-btn-dashboard');
  await page.getByText('مسئول کارشناس ب',{exact:true}).first().waitFor({state:'attached'});
  await page.click('button.kh-item');
  assert.equal(await page.inputValue('#sec-search-q'),'636/۱۴۰۵/۰۰۰۱');
  await page.click('#nav-btn-cases');
  const detail=await page.locator('.kh-case-actions').innerText();
  for(const word of ['کارشناس الف','کارشناس ب','تأمین آب','حریم آب'])assert.ok(detail.includes(word),word);
  assert.equal(await page.evaluate(()=>syncAllDataToDrive(false)),false);
  assert.equal(await page.evaluate(()=>syncAllDataToDrive(true)),false);
  assert.equal(writes,0);
  await page.evaluate(()=>{
    const msgs=[];window.messages=msgs;window.showToastMsg=t=>msgs.push(t);
    const file=new File(['test'],'test.txt',{type:'text/plain'});
    uploadCaseDocFile({target:{files:[file]}},'X','آزمایشی','previous');
  });
  await page.waitForFunction(()=>window.messages.some(m=>m.includes('ذخیرهٔ فایل تأیید نشد')));
  assert.ok(!await page.evaluate(()=>messages.some(m=>m.includes('نسخه جدید در Google Drive ذخیره شد'))));
  assert.match(await page.evaluate(async()=>{try{await NezamDriveDocuments.retryFailed();return '';}catch(e){return e.message;}}),/مشابه/);
  assert.equal(uploads,1);
  const downloaded=page.waitForEvent('download',{timeout:20000});
  await page.click('.nezam-windows-export-btn');
  const data=await readFile(await (await downloaded).path(),'utf8');
  assert.ok(data.includes('id="embedded-db-snapshot"'));
  assert.ok(!data.includes('id="kh-cover"'));
  const copy=await browser.newPage({serviceWorkers:'block'});
  await copy.route('**/*',route=>route.request().url()===origin+'/windows.html'?
    route.fulfill({body:data,contentType:'text/html; charset=utf-8'}):route.abort());
  await copy.goto(origin+'/windows.html');
  assert.deepEqual(await copy.evaluate(()=>[document.querySelectorAll('#kh-cover').length,casesDB.length,lettersDB.length,tasksDB.length]),[1,1,1,1]);
  await copy.close();
  assert.ok(await page.evaluate(()=>{
    const key='nezam636_unified_cases', other='[{"id":"case-1","code":"new"}]';
    localStorage.setItem(key,other);
    return !persistLetterAndCaseData()&&localStorage.getItem(key)===other;
  }));
  await page.evaluate(()=>NezamDriveDocuments.clearAccessKey());
  assert.equal(await page.locator('.kh-case-actions').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('OK: owner, letter lookup, both water entries, stale tab, conflict, interrupted upload, retry and session clearing.');
}finally{await browser.close()}
