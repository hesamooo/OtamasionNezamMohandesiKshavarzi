import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try {
  const page=await b.newPage({serviceWorkers:'block',viewport:{width:375,height:860}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async r=>{
    const u=new URL(r.request().url()), filename=u.pathname.slice(1)||'index.html';
    if(u.origin!=='http://localhost:6360'||!/^[\w.-]+$/.test(filename))return r.abort();
    try {await r.fulfill({body:await readFile(filename),contentType:filename.endsWith('.html')?'text/html; charset=utf-8':filename.endsWith('.js')?'text/javascript':'text/css'});}
    catch {await r.abort();}
  });
  await page.addInitScript(()=>{ if(!localStorage.getItem("nezam636_unified_cases")) { const make=(id,mainGroup,actType,extra={})=>({id,code:id,name:"کاربر آزمون "+id,nid:"0000000000",project:"گلخانه آزمایشی",mainGroup,actType,loc:"مکان آزمون",land:"۳۷۰۰",history:[],...extra}); localStorage.setItem("nezam636_unified_cases",JSON.stringify([make("SYN-GH","GREENHOUSE_MUSHROOM","greenhouse_veg"),make("SYN-LS","LIVESTOCK_POULTRY_FISHERIES","sheep_high"),make("SYN-PO","LIVESTOCK_POULTRY_FISHERIES","poultry_broiler"),make("SYN-FI","LIVESTOCK_POULTRY_FISHERIES","fish_trout"),make("SYN-REN","GREENHOUSE_MUSHROOM","greenhouse_veg",{regulatoryProfile:{permitGuide:{permitStage:"operation",requestType:"renewal"}}})])); } });
  await page.goto('http://localhost:6360');
  const active=()=>page.locator('#cc3-content .case-subpane.active').getAttribute('id');
  const go=(id)=>page.evaluate(id=>window.switchCaseSubTab(id),id);
  const use=sel=>page.locator(sel).first().evaluate(e=>e.click());
  const choose=id=>page.evaluate(id=>{ window.__nezamDriveReady=true;window.selectActiveCase(id);window.switchMainPane('pane-cases');window.switchCaseSubTab('sub-info'); },id);
  const enter=async (key,status='OK')=>{
    await page.locator('#est-flow-'+key+'-status').selectOption(status);
    if(status==='OK'||status==='NA')await page.locator('#est-flow-'+key+'-ref').fill('آزمون');
  };
  await choose('SYN-GH');
  assert.equal(await page.locator('#est-intake-request #nrc-request-type').count(),1);
  assert.equal(await page.evaluate(()=>['c-main-group','nrc-request-type','c-name'].every((id,i,ids)=>i===0||Boolean(document.getElementById(ids[i-1]).compareDocumentPosition(document.getElementById(id))&Node.DOCUMENT_POSITION_FOLLOWING))),true);
  const route=await page.locator('#cc3-nav [data-cc-step]:visible').evaluateAll(els=>els.map(e=>e.dataset.ccStep));
  assert.deepEqual(route,['sub-list','sub-info','sub-docs','sub-visit','sub-guide','sub-matrix','sub-establishment-final','sub-history']);
  await go('sub-establishment-final');assert.equal(await active(),'sub-docs');
  assert.equal(await page.locator('#case-doc-bulk-files:visible').count(),1);
  await use('#est-flow-docs button.btn-outline-success');
  await page.waitForFunction(()=>document.querySelector('#case-doc-bulk-code').value==='GH_LAND_RIGHT');
  for(const key of ['land','water','map'])await enter(key);
  await use('#est-flow-docs button.btn-success');
  await go('sub-visit');assert.equal(await active(),'sub-visit');
  await enter('visit');
  await page.locator('#est-flow-date').fill('۱۴۰۵/۰۹/۲۶');
  await use('#est-flow-visit button.btn-success');
  await go('sub-guide');assert.equal(await active(),'sub-guide');
  await enter('technical');await use('#est-flow-technical button.btn-success');
  await go('sub-matrix');assert.equal(await active(),'sub-matrix');
  assert.equal(await page.locator('#est-legacy-matrix').isVisible(),false);
  for(const key of ['waterSupply','elec','gas','env','natres','road'])await enter(key,key==='gas'?'NA':'OK');
  await use('#est-flow-inquiries button.btn-success');
  await go('sub-establishment-final');assert.equal(await active(),'sub-matrix');
  await enter('waterSetback');await use('#est-flow-inquiries button.btn-success');
  await go('sub-establishment-final');assert.equal(await active(),'sub-establishment-final');
  await use('#est-flow-final button.btn-success');
  assert.match(await page.locator('#est-flow-final').innerText(),/مجوز صادر نشده/);
  await page.reload();await choose('SYN-GH');await go('sub-establishment-final');
  assert.match(await page.locator('#est-flow-final').innerText(),/آمادگی داخلی پرونده ثبت شده/);
  for(const id of ['SYN-LS','SYN-PO','SYN-FI']) {
    await choose(id);await go('sub-matrix');assert.equal(await active(),'sub-docs');
  }
  await choose('SYN-REN');
  assert.equal(await page.locator('#est-intake-request #nrc-request-type').inputValue(),'renewal');
  await go('sub-guide');assert.equal(await active(),'sub-guide');
  assert.equal(await page.locator('#est-flow-technical').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log('Linear establishment, one archive, separate water checks, final readiness and reload verified.');
} finally { await b.close(); }
