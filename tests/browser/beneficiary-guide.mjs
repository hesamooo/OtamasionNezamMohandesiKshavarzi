import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH,headless:true });
try {
  const page = await browser.newPage({ acceptDownloads:true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const remote = [];
  const files = ['index.html','nezam-core.js','nezam-case-file-access.js','nezam-beneficiary-information.js'];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    const name = url.pathname.substring(1) || 'index.html';
    if (url.origin !== 'http://office.test') { remote.push(url.origin); return route.abort(); }
    if (!/^[\w.-]+$/.test(name)) return route.abort();
    try {
      const body = await readFile(name);
      return route.fulfill({body,contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'application/javascript; charset=utf-8':'text/css'});
    } catch { return route.abort(); }
  });
  page.setDefaultTimeout(7500);
  await page.goto('http://office.test');
  await page.waitForFunction(() => window.NezamCaseFileAccess && document.getElementById('nbi-preview'));
  await page.evaluate(() => {
    window.__sample = {id:'synthetic-131', code:'آزمایش-۱۳۱', name:'متقاضی نمونه', project:'موافقت اصولی واگذاری زمین از اراضی ملی برای گوسفند داشتی؛ ظرفیت کل ۲۰۰ رأس، شامل ۱۰۰ رأس مولد',technicalFacts:{land:1100}};
    window.getActiveCase = () => window.__sample;
    window.__notify = '';
    window.showToastMsg = msg => { window.__notify=msg; };
    window.__writes=0;
    window.saveAllDB = () => { window.__writes++; return true; };
    window.Nezaam636BeneficiaryInformation.render();
  });
  const click = id => page.evaluate(id => document.getElementById(id).click(),id);
  const titles = () => page.locator('#nbi-items [data-nbi-title]').evaluateAll(nodes=>nodes.map(n=>n.value));
  await click('nbi-load-guide');
  const list = await titles();
  assert.equal(list.length,4);
  assert.match(list[0],/دوره آموزشی/);
  assert.match(list[1],/ثبت‌نام موافقت اصولی/);
  assert.match(list[2],/نظریه مشاور/);
  assert.match(list[3],/اهلیت اعتباری/);
  assert.match(await page.locator('#nbi-summary').inputValue(),/۱۰۰ رأس مولد/);
  assert.match(await page.locator('#nbi-summary').inputValue(),/۱۱۰۰ مترمربع/);
  assert.match(await page.locator('#nbi-notes').inputValue(),/وظایف دفتر/);
  await click('nbi-load-guide');
  assert.deepEqual(await titles(),list);
  await click('nbi-save');
  assert.equal(await page.evaluate(()=>window.__writes),0);
  await click('nbi-preview');
  const preview = page.frameLocator('#case-file-local-preview iframe');
  await preview.getByText('پیش‌نویس راهنما، تحویل‌نشده', {exact:true}).waitFor();
  assert.equal(await preview.getByRole('heading',{level:3}).count(),4);
  await page.locator('#case-file-local-preview').getByRole('button',{name:'بستن',exact:true}).click();
  await page.evaluate(() => {
    window.__sample = {id:'synthetic-2',code:'آزمایش-۲',name:'متقاضی دیگر',project:'تمدید پروانه گلخانه'};
    window.Nezaam636BeneficiaryInformation.render();
  });
  assert.doesNotMatch(await page.locator('#nbi-summary').inputValue(),/گوسفند/);
  await click('nbi-load-guide');
  assert.ok((await titles()).every(title=>!title.includes('اهلیت اعتباری')&&!title.includes('موافقت اصولی')));
  await page.evaluate(()=>{document.getElementById('nbi-delivery-confirmed').checked=true;document.getElementById('nbi-date').value='۱۴۰۵/۰۹/۲۹';document.getElementById('nbi-method').selectedIndex=1;});
  await click('nbi-save');
  assert.equal(await page.evaluate(()=>window.__writes),1);
  assert.equal(await page.evaluate(()=>window.__sample.beneficiaryInformationRecords.length),1);
  assert.deepEqual(errors,[]);
  console.log('Guidance profiles, case isolation, draft preview, and explicit delivery save verified.');
} finally {
  await browser.close();
}
