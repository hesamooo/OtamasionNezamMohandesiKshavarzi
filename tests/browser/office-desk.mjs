import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try {
  const page = await browser.newPage({viewport:{width:1366,height:850},serviceWorkers:'block'});
  const operations=[];
  let accept=false,legacy=true;
  const shot=async n=>{if(process.env.DESK_SHOTS)await page.screenshot({path:process.env.DESK_SHOTS+'/'+n+'.png'});};
  await page.route('**/*', async route => {
    const u = new URL(route.request().url());
    if(u.origin !== 'http://localhost:6360') {
      if(route.request().method()!=='POST')return route.abort();
      const p=route.request().postDataJSON();
      if(!p.officeSmsOutbox)return route.fulfill({json:{status:'success',data:{},apiVersion:2}});
      operations.push(p);
      if(legacy)return route.fulfill({json:{status:'success',apiVersion:2}});
      const state={send:'accepted',history:'ready',delivery:'checked'}[p.officeSmsOutbox];
      const entries=state==='ready'?[]:[{requestId:p.requestId,time:Date.now(),accepted:true,delivery:state==='checked'?1:null}];
      return route.fulfill({json:{status:'success',officeSmsOutbox:{state,entries}}});
    }
    const name=u.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name)) return route.abort();
    try {
      await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});
    } catch {await route.abort();}
  });
  let validation='';
  page.on('dialog', async d=>{ if(d.type()==='alert') validation=d.message(); if(accept||d.type()!=='confirm')await d.accept();else await d.dismiss(); });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-session'));
  await page.goto('http://localhost:6360');
  const click=sel=>page.locator(sel).first().evaluate(e=>e.click());
  const field=(id,value)=>page.locator('#'+id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},value);
  const rows=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('nezam636_unified_cases')||'[]'));
  const save='button[onclick="saveActiveCaseChanges(false)"]';
  await shot('dashboard');
  await click('#nav-btn-cases');
  const select = (id, value) => page.locator('#' + id).evaluate((el, v) => {
    el.value = v;
    if (el.value !== v) throw new Error(el.id + ' missing ' + v);
    el.dispatchEvent(new Event('change', { bubbles:true }));
  }, value);
  const value = id => page.locator('#' + id).inputValue();

  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await click('[data-cc-new="LIVESTOCK_POULTRY_FISHERIES"]');
  await field('c-name','آزمون جدول دام');
  await field('c-nid','1234567890');
  await field('c-mobile','09000000001');
  await select('c-act-type','cow');
  await field('c-count','99');
  assert.equal(await value('c-water'),'۱۳،۸۶۰');
  accept=true;
  await click(save);
  assert.equal((await rows()).length,1,validation);
  const saved=(await rows())[0];
  await click('#nav-btn-ai');
  await click('#dots-build');
  const prompt=await value('dots-prompt');
  assert.match(prompt,/۱۳۹۶/);
  assert.doesNotMatch(prompt,/09000000001|1234567890|آزمون جدول دام/);
  assert.ok(await page.locator('#dots-answer').isVisible());
  await shot('dots');
  await field('dots-answer','نام متقاضی: جایگزین\nمساحت زمین: ۲۴۵۰ مترمربع\nظرفیت: ۱۰۰ رأس');
  await click('#dots-preview');
  assert.equal(await page.locator('#dots-options input:enabled').count(),1);
  assert.equal(await value('c-actual-land'),'');
  await page.locator('#dots-options input:enabled').check();
  await click('#dots-apply');
  assert.match(await value('c-actual-land'),/2450|۲۴۵۰/);
  assert.equal(await value('c-land'),'۱۰،۰۰۰');
  assert.equal(await value('c-name'),'آزمون جدول دام');
  assert.deepEqual((await rows())[0],saved);
  await click('#nav-btn-ai');
  await field('dots-answer','پیگیری آزمایشی');
  await click('#dots-task');
  assert.equal(await value('tsk-title'),'پیگیری آزمایشی');
  await click('#nav-btn-ai');
  await click('#dots-sms');
  assert.equal(await value('sms-case'),String(saved.id));
  assert.equal(await value('sms-text'),'پیگیری آزمایشی');
  assert.equal(operations.length,0);
  await click('#sms-docs');
  assert.ok(await page.locator('#sms-checklist input').count()>0);
  await page.locator('#sms-checklist input').first().check();
  await click('#sms-checklist button');
  assert.match(await value('sms-text'),/آماده کنید/);
  const wait=async phrase=>page.waitForFunction(s=>document.getElementById('sms-status').textContent.includes(s),phrase,{timeout:3500});
  await click('#sms-check');
  await wait('تأیید نشد');
  assert.ok(await page.locator('#sms-send').isDisabled());
  legacy=false;
  await click('#sms-check');
  await wait('تطبیق گیرنده');
  await shot('sms');
  assert.ok(await page.locator('#sms-send').isEnabled());
  accept=false;
  await click('#sms-send');
  assert.equal(operations.length,2);
  accept=true;
  await page.locator('#sms-send').evaluate(e=>{e.click();e.click();});
  await wait('پذیرفته شد');
  assert.equal(await value('sms-text'),'');
  await click('#sms-history button');
  await wait('نتیجه استعلام');
  assert.deepEqual(operations.map(r=>r.officeSmsOutbox),['history','history','send','delivery']);
  assert.equal(operations[2].mobile,'09000000001');
  assert.equal(operations[3].requestId,operations[2].requestId);
  await page.setViewportSize({width:390,height:844});
  await click('#nav-btn-ai');
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.waitForTimeout(400);
  await shot('dots-small');
  for(const name of ['ai','office','dashboard','cases','letters','guide']){
    await click('#nav-btn-'+name);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+3),name+' mobile overflow');
  }
  await page.evaluate(()=>window.NezamDriveDocuments.clearAccessKey());
  assert.equal(await value('dots-answer'),'');
  assert.equal(await value('sms-case'),'');
  assert.deepEqual(errors,[]);
  console.log('Dots, form preview, task draft, SMS checks, delivery, mobile and logout passed. All external traffic intercepted.');
} finally { await browser.close(); }
