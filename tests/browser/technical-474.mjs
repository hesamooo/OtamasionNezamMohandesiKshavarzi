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
  await page.goto('http://localhost:6360');
  const use=sel=>page.locator(sel).first().evaluate(e=>e.click());
  const select=(id,val)=>page.locator('#technical474-'+id).selectOption(val);
  const fields=()=>page.locator('#technical474-fields :is(input,textarea)');
  const run=()=>use('#technical474-calculate');
  const result=()=>page.locator('#technical474-result').innerText();
  assert.equal(await page.locator('#nav-btn-ai, #dots-mode, #technical-ai-panel').count(),0);
  await use('#nav-btn-technical');
  assert.ok(await page.locator('#pane-technical').isVisible());
  assert.match(await page.locator('#technical474-progress').innerText(),/گام/);
  assert.ok(await page.locator('#technical474-quick').isVisible());
  assert.match(await page.locator('#technical474-quick-land-guide').innerText(),/UTM/);
  assert.match(await page.locator('#technical474-quick-land').getAttribute('aria-describedby'),/quick-land-guide/);
  await use('#technical474-quick-formulas summary');
  assert.match(await page.locator('#technical474-quick-formulas').innerText(),/دبی کل/);

  assert.equal(await page.locator('#technical474-quick input:visible').count(),1);
  await page.locator('#technical474-quick-land').fill('۱۰۰۰');
  const quick=()=>page.locator('#technical474-quick-result').innerText();
  assert.match(await quick(),/۱٬۰۰۰ × ۶۰ ÷ ۱۰۰ = ۶۰۰/);
  assert.match(await quick(),/۱٬۰۰۰ − ۶۰۰ = ۴۰۰/);
  assert.match(await page.locator('#technical474-crop-hint').innerText(),/محصول را انتخاب/);
  const water=()=>page.locator('#technical474-crop-result').innerText();
  await page.locator('#technical474-crop-product').selectOption('tomato');
  assert.match(await quick(),/از کل زمین[^\n]*۱٬۰۰۰ × ۶۰ ÷ ۱۰۰ = ۶۰۰/);
  assert.match(await page.locator('#technical474-quick-preview').innerText(),/۶۰۰ × ۱۰٫۵ = ۶٬۳۰۰/);
  assert.match(await page.locator('#technical474-crop-hint').innerText(),/میانگین معتبر خفر/);
  await page.locator('#technical474-quick-crop').fill('۸۰');
  assert.equal(await water(),'');
  await page.locator('#technical474-crop-mode').selectOption('reference');
  assert.match(await water(),/۴۸۰ × ۱۰٫۵ = ۵٬۰۴۰/);
  assert.match(await page.locator('#technical474-crop-hint').innerText(),/میانگین دوره/);
  await page.locator('#technical474-crop-mode').selectOption('cycle');
  const inputs=page.locator('#technical474-crop-phases input');
  for(const [i,n] of ['۳۰','۳','۰٫۸','۱۰'].entries())await inputs.nth(i).fill(n);
  await use('#technical474-crop-add');
  assert.equal(await water(),'');
  for(const [i,n] of ['۱۰','۴','۱','۱۰'].entries())await inputs.nth(i+4).fill(n);
  assert.match(await water(),/۵۹٬۱۳۶ ÷ ۴۰ = ۱٬۴۷۸٫۴/);
  await page.locator('#technical474-crop-mode').selectOption('measured');
  assert.match(await page.locator('#technical474-quick-rate-guide').innerText(),/لیتر بر ثانیه/);
  assert.match(await page.locator('#technical474-quick-water-unit-guide').innerText(),/مخرج/);

  const unit=page.locator('#technical474-quick-water-unit'), supplied=page.locator('#technical474-quick-rate');
  assert.equal(await supplied.isDisabled(),true);
  assert.equal(await water(),'');
  await unit.selectOption('flow-ha');
  await supplied.fill('۰٫۷');
  assert.match(await water(),/۰٫۷ × ۶۰۰ ÷ ۱۰٬۰۰۰ = ۰٫۰۴۲ لیتر بر ثانیه/);
  assert.doesNotMatch(await water(),/۴۲۰|لیتر در روز/);
  assert.equal(await page.locator('#technical474-quick-days').isVisible(),false);
  await unit.selectOption('flow-total');
  assert.equal(await supplied.inputValue(),'');
  assert.equal(await water(),'');
  await supplied.fill('۰٫۷');
  assert.match(await water(),/۰٫۷ لیتر بر ثانیه/);
  assert.match(await water(),/۰٫۷ × ۳٫۶ = ۲٫۵۲ مترمکعب در ساعت/);
  const hours=page.locator('#technical474-quick-hours');
  await hours.fill('۸');
  assert.match(await water(),/۰٫۷ × ۸ × ۳٫۶ = ۲۰٫۱۶ مترمکعب در روز/);
  await use('#technical474-crop-land60');
  assert.match(await quick(),/از کل زمین[^\n]*۱٬۰۰۰ × ۶۰ ÷ ۱۰۰ = ۶۰۰/);
  await page.locator('#technical474-quick-crop-basis').selectOption('footprint');
  await page.locator('#technical474-quick-crop').fill('۸۰');
  await unit.selectOption('daily-area');
  assert.equal(await hours.isVisible(),false);
  assert.equal(await hours.inputValue(),'');
  assert.equal(await supplied.inputValue(),'');
  assert.equal(await water(),'');
  await supplied.fill('۳٫۵');
  await page.locator('#technical474-quick-days').fill('۱۲۰');
  assert.match(await water(),/۴۸۰ × ۳٫۵ = ۱٬۶۸۰/);
  assert.match(await water(),/۱٬۶۸۰ × ۱۲۰ = ۲۰۱٬۶۰۰/);
  await use('#technical474-quick-cover-settings summary');
  await page.locator('#technical474-quick-cover').fill('۵۰');
  assert.match(await quick(),/۱٬۰۰۰ × ۵۰ ÷ ۱۰۰ = ۵۰۰/);
  assert.match(await water(),/۴۰۰ × ۳٫۵ = ۱٬۴۰۰/);
  await page.locator('#technical474-quick-cover').fill('۱۰۱');
  assert.equal(await quick(),'');
  await use('#technical474-quick-reset');
  assert.equal(await page.locator('#technical474-quick-land').inputValue(),'');
  const chosen=await page.evaluate(()=>String(window.NezamTechnical474.models.filter(x=>x.group==='water').findIndex(x=>x.id==='cycle-water')));
  await select('jump',chosen);
  assert.match(await page.locator('#technical474-value-crop-guide').innerText(),/بسترهای واقعاً زیر کشت/);
  assert.match(await page.locator('#technical474-value-phases-guide').innerText(),/PET/);

  await fields().nth(0).fill('۶۰۰');
  await fields().nth(1).fill('۳۰؛۳؛۰٫۸؛۱۰\n۱۰؛۴؛۱؛۱۰');
  await run();
  assert.match(await result(),/۱٬۸۴۸ لیتر در روز/);
  assert.equal(await page.locator('#c-actual-water').inputValue(),'');
  await use('#technical474-next');
  assert.match(await page.locator('#technical474-title').innerText(),/راندمان/);
  await use('#technical474-back');
  assert.equal(await fields().nth(0).inputValue(),'۶۰۰');
  await select('category','review');
  assert.equal(await page.locator('#technical474-calculate').isDisabled(),true);
  await select('kind','mushroom');
  assert.equal(await page.locator('#technical474-quick').isVisible(),false);
  assert.equal(await page.locator('#technical474-category').inputValue(),'mushroom');
  await select('jump','3');
  await fields().nth(0).fill('۱۴۴');
  await fields().nth(1).fill('۲۵');
  await fields().nth(2).fill('۴');
  await run();
  assert.match(await result(),/۱۴٫۴ تن در سال/);
  for (const [kind,index,inputs,needle] of [
    ['livestock',0,['300','330','30'],/۱ کیلوگرم/],
    ['poultry',1,['۹۰','۱۰۰'],/۹۰ ٪/],
    ['fish',0,['۲٬۰۰۰','۲۵۰','۲'],/۵۰۰ کیلوگرم/],
    ['bee',0,['۲۰','۱۵'],/۳۰۰ کیلوگرم/],
    ['wildlife',0,['۲۰','۱۰','۱۵۰','۵'],/۳۰ مترمربع/]
  ]) {
    await select('kind',kind);await select('jump',String(index));
    for(let i=0;i<inputs.length;i++)await fields().nth(i).fill(inputs[i]);
    await run();assert.match(await result(),needle);
  }
  const capacityResult=()=>page.locator('#capacity-results').innerText();
  await select('kind','livestock');
  await page.locator('#capacity-profile').selectOption('sheep_high:ewe');
  assert.match(await page.locator('#capacity-count-guide').innerText(),/تعداد مولد/);
  await use('#capacity-formulas summary');
  assert.match(await page.locator('#capacity-formulas').innerText(),/سقف هندسی/);

  await page.locator('#capacity-count').fill('۲۰۰');
  assert.match(await capacityResult(),/۲۰۰ × ۱۰ = ۲٬۰۰۰/);
  assert.match(await capacityResult(),/۲۰۰ × ۲٫۳ = ۴۶۰/);
  assert.match(await capacityResult(),/زمین در جدول[^\n]*۱٬۱۰۰/);
  await page.locator('#capacity-mode').selectOption('land');
  assert.match(await page.locator('#capacity-count-guide').innerText(),/UTM/);

  assert.equal(await page.locator('#capacity-count').inputValue(),'');
  await page.locator('#capacity-count').fill('۲٬۰۰۰');
  assert.match(await capacityResult(),/⌊۲٬۰۰۰ ÷ \(۲٫۳ \+ ۲٫۶۵\)⌋ = ۴۰۴/);
  assert.match(await capacityResult(),/۴۰۴ × ۱۰ = ۴٬۰۴۰/);
  await page.locator('#capacity-count').fill('۱۰۰۰');
  assert.doesNotMatch(await capacityResult(),/سقف فرضی/);
  await select('kind','poultry');
  assert.equal(await page.locator('#capacity-count').inputValue(),'');
  await page.locator('#capacity-profile').selectOption('ross35');
  await page.locator('#capacity-count').fill('۱۰۰۰');
  await page.locator('#capacity-house').selectOption('hot');
  assert.match(await page.locator('#capacity-house-guide').innerText(),/تهویه/);
  assert.match(await page.locator('#capacity-rate-land-guide').innerText(),/خطی/);

  assert.match(await capacityResult(),/۲٬۲۹۶ ÷ ۱۶ = ۱۴۳٫۵/);
  await page.locator('#capacity-rate-land').fill('۰٫۴');
  assert.match(await capacityResult(),/زمین برآوردی[^\n]*۴۰۰/);
  await page.locator('#capacity-mode').selectOption('land');
  await page.locator('#capacity-count').fill('۱۰۰۰');
  assert.match(await capacityResult(),/۲٬۵۰۰ قطعه/);
  await select('kind','bee');
  await page.locator('#capacity-profile').selectOption('khafr');
  await page.locator('#capacity-count').fill('۱۰۰');
  assert.match(await capacityResult(),/۳۲۰٬۶۱۰ ÷ ۳۶٬۷۵۳/);
  assert.match(await page.locator('#capacity-sources').innerText(),/ردیف خفر/);
  await select('kind','fish');
  assert.equal(await page.locator('#capacity-quick').isVisible(),false);
  await use('#nav-btn-cases');
  await use('[data-cc-new="GREENHOUSE_MUSHROOM"]');
  await page.locator('#c-actual-land').fill('۱۰۰۰');
  await use('#case-open-technical');
  assert.equal(await page.locator('#technical474-quick-land').inputValue(),'۱۰۰۰');
  assert.match(await quick(),/۱٬۰۰۰ × ۶۰ ÷ ۱۰۰ = ۶۰۰/);
  assert.ok(await page.locator('#pane-technical').isVisible());
  await use('#nav-btn-cases');
  assert.equal(await page.locator('#c-actual-land').inputValue(),'۱۰۰۰');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('nezam636_unified_cases')||'[]').length),0);
  assert.deepEqual(errors,[]);
  console.log('Mobile: period average, step navigation and persistence, blocked formula, separate mushroom calculation and zero case saves.');
} finally { await b.close(); }
