// CHROMIUM_PATH=/path/to/chrome node tests/browser/owner-sms.mjs
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ serviceWorkers: 'block' });
  const commands = [];
  let authorized = false;
  let confirmSend = false;
  let sent = false;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin === 'http://localhost:6360') {
      const name = url.pathname.slice(1) || 'index.html';
      if (!/^[\w.-]+$/.test(name)) return route.abort();
      try { return await route.fulfill({ body: await readFile(name), contentType: name.endsWith('.html') ? 'text/html; charset=utf-8' : name.endsWith('.js') ? 'text/javascript' : 'text/css' }); }
      catch { return route.abort(); }
    }
    let data;
    try { data = JSON.parse(route.request().postData() || '{}'); } catch { return route.abort(); }
    if (!data.ownerSmsTest) return route.abort();
    commands.push(data.ownerSmsTest);
    assert.deepEqual(Object.keys(data).sort(), ['action','healthCheck','ownerSmsTest','sessionToken']);
    if (!authorized) return route.fulfill({ json: { status: 'success', apiVersion: 2 } }); // previous server
    if (data.ownerSmsTest === 'send') sent = true;
    return route.fulfill({ json: { status: 'success', smsTest: { panel: { canSend: !sent }, send: { accepted: true },
      delivery: { delivery: 10 }, inbound: { acknowledged: true } }[data.ownerSmsTest] } });
  });
  page.on('dialog', d => confirmSend ? d.accept() : d.dismiss());
  await page.goto('http://localhost:6360');
  const office = () => page.locator('#nav-btn-office').evaluate(el => el.click());
  const button = op => page.locator('#pane-office [data-op="' + op + '"]');
  await office();
  assert.deepEqual(commands, []);
  await page.evaluate(() => sessionStorage.setItem('__nezam636_docs_session_v2', 'synthetic-local-session'));
  await office();
  await page.waitForLoadState('networkidle');
  assert.equal(await button('send').count(), 0);
  authorized = true;
  await office();
  await button('send').waitFor({ state: 'attached' });
  await button('send').evaluate(el => el.click());
  assert.equal(sent, false);
  confirmSend = true;
  await button('send').evaluate(el => { el.click(); el.click(); });
  await page.getByText('ارسال توسط سرویس پذیرفته شد.').waitFor({ state: 'attached' });
  for (const [op, expected] of [['delivery','کد وضعیت تحویل: 10'],['inbound','پاسخ آزمایشی دریافت شد.']]) {
    await button(op).evaluate(el => el.click());
    await page.getByText(expected).waitFor({ state: 'attached' });
  }
  assert.deepEqual(commands, ['panel','panel','send','delivery','inbound']);
  await page.evaluate(() => window.NezamDriveDocuments.clearAccessKey());
  assert.equal(await button('send').count(), 0);
  console.log('Office tab: anonymous, old deployment, owner, cancellation, double-click, delivery, reply and logout passed; external requests intercepted.');
} finally { await browser.close(); }
