import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
try {
  const page=await browser.newPage({serviceWorkers:'block',viewport:{width:375,height:850}});
  const error=[];page.on('pageerror',e=>error.push(e.message));
  const outgoing=[];
  await page.route('**/*',async r=>{
    const url=new URL(r.request().url()), name=url.pathname.slice(1)||'index.html';
    if(url.origin!=='http://localhost:6360'||!/^[\w.-]+$/.test(name)){outgoing.push(url.host);return r.abort();}
    try{await r.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{await r.abort();}
  });
  await page.goto('http://localhost:6360');
  assert.equal(await page.locator('#technical-ai-panel, #dots-mode, #nav-btn-ai').count(),0);
  assert.ok(await page.locator('#nav-btn-technical').isVisible());
  assert.equal(await page.evaluate(()=>Boolean(window.NezamOpenAITechnicalReview)),false);
  assert.deepEqual(error,[]);
  assert.equal(outgoing.some(host=>/openai|chatgpt/.test(host)),false);
  console.log('Legacy assistant UI and automatic loading retired; no outbound calls.');
} finally{await browser.close();}
