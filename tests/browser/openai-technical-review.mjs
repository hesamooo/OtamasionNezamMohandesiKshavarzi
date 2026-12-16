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
  await page.evaluate(()=>{window.Nezaam636Knowledge.search=async()=>[{id:'test',chunk:1,source:'سند آزمایشی',text:'حداکثر سطح اشغال سازه ۶۰ درصد کل زمین است.'}]});
  const click=id=>page.locator(id).first().evaluate(e=>e.click());
  const field=(id,value)=>page.locator(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));},value);
  await click('#nav-btn-cases');
  await click('[data-cc-new="GREENHOUSE_MUSHROOM"]');
  await field('#c-name','Do not transfer this name');
  await field('#c-nid','1234567890');
  await field('#c-actual-land','۱۰۰۰');
  await click('#technical-ai-panel summary');
  await click('#technical-ai-search');
  await page.locator('#technical-ai-sources input').waitFor();
  await click('#technical-ai-sources input');
  await click('#technical-ai-build');
  const prompt=await page.locator('#technical-ai-prompt').inputValue();
  assert.match(prompt,/1000/);assert.doesNotMatch(prompt,/1234567890|Do not transfer/);
  const payload=JSON.stringify({suggestions:[{kind:'structure_percent_of_land',coefficient:60,source:'S1',quote:'حداکثر سطح اشغال سازه ۶۰ درصد کل زمین'}]});
  await field('#technical-ai-reply',payload);
  await click('#technical-ai-check');
  assert.match(await page.locator('#technical-ai-result').textContent(),/۶۰۰ مترمربع/);
  assert.equal(await page.locator('#c-actual-footprint').inputValue(),'');
  await field('#c-actual-land','۱۲۰۰');
  assert.equal(await page.locator('#technical-ai-result').textContent(),'');
  assert.equal(await page.locator('#technical-ai-copy').isDisabled(),true);
  assert.deepEqual(error,[]);
  assert.equal(outgoing.some(host=>/openai|chatgpt/.test(host)),false);
  console.log('Mobile: source selected explicitly, ChatGPT payload redacted, result checked locally, no case write or network request.');
} finally{await browser.close();}
