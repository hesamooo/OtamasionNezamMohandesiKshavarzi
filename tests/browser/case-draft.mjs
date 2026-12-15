// Run from repository root with playwright-core installed and CHROMIUM_PATH set.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const requests = [];
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost:6360') {
      requests.push(route.request().postData() || '');
      return route.abort();
    }
    const name = url.pathname.slice(1) || 'index.html';
    if (!/^[\w.-]+$/.test(name)) return route.abort();
    try {
      await route.fulfill({ body: await readFile(name), contentType:
        name.endsWith('.html') ? 'text/html; charset=utf-8' : name.endsWith('.js') ? 'text/javascript' : 'text/css' });
    } catch { await route.abort(); }
  });
  page.on('dialog', dialog => dialog.accept());
  await page.goto('http://localhost:6360');
  const click = selector => page.locator(selector).first().evaluate(el => el.click());
  const rows = () => page.evaluate(() => JSON.parse(JSON.stringify(casesDB)));
  await click('#nav-btn-cases');
  const create = '[data-cc-new="GREENHOUSE_MUSHROOM"]';
  const save = 'button[onclick="saveActiveCaseChanges(false)"]';
  const set = (selector, value) => page.locator(selector).evaluate((el, v) => { el.value = v; }, value);
  const key = 'nezam636_unified_cases';
  const before = await page.evaluate(k => localStorage.getItem(k), key);
  await click(create);
  assert.equal(await page.locator('#sub-info').evaluate(el => el.classList.contains('active')), true);
  await click(save);
  assert.equal((await rows()).length, 0);
  await click('#cancel-case-draft');
  assert.equal(await page.evaluate(k => localStorage.getItem(k), key), before);
  assert.equal(requests.some(body => body.includes('saveApplicant')), false);
  await click(create);
  await set('#c-name', 'متقاضی آزمایشی');
  await set('#c-nid', '1234567890');
  await set('#c-code', 'گ-۱۰۱/۶۳۶');
  await click(save);
  const [created] = await rows();
  assert.ok(created);
  assert.equal(created.utm, '');
  assert.deepEqual(created.croquisMaps, []);
  await set('#c-name', 'ویرایش آزمایشی');
  await click(save);
  assert.deepEqual((await rows()).map(c => [c.id, c.name]), [[created.id, 'ویرایش آزمایشی']]);
  await click('button[onclick="loadSample10HectareGreenhouseMap()"]');
  assert.equal(await page.locator('#educational-map-preview[open] svg').count(), 1);
  assert.deepEqual((await rows())[0].croquisMaps, []);
  await click('#educational-map-preview button');
  await click(create);
  await set('#c-name', 'متقاضی دوم');
  await set('#c-nid', '1234567891');
  await set('#c-code', 'گ-101/636');
  await click(save);
  assert.equal((await rows()).length, 1);
  await click('#cancel-case-draft');
  await page.evaluate(() => {
    casesDB.push({ ...casesDB[0], id: 'synthetic-legacy' });
    selectActiveCase(casesDB[0].id);
  });
  assert.equal(await page.locator('#c-code').evaluate(el => el.readOnly), true);
  assert.equal(await page.locator('#case-code-warning').evaluate(el => el.hidden), false);
  console.log('Case Center draft, cancellation, creation, editing, educational preview and duplicate checks passed.');
} finally { await browser.close(); }
