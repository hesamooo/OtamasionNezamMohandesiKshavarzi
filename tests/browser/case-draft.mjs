// Run from repository root with playwright-core installed and CHROMIUM_PATH set.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true });
try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const page = await context.newPage();
  const requests = [];
  let acceptSyntheticSync = false;
  let remoteSnapshot;
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost:6360') {
      const body = route.request().postData() || '';
      requests.push(body);
      if (acceptSyntheticSync && body.startsWith('{')) {
        const payload = JSON.parse(body);
        if (payload.action === 'sync') {
          assert.equal(payload.expectedUpdatedAt, remoteSnapshot.updatedAt);
          remoteSnapshot = payload.fullDatabase;
          return route.fulfill({ json: { success: true } });
        }
      }
      return route.abort();
    }
    const name = url.pathname.slice(1) || 'index.html';
    if (!/^[\w.-]+$/.test(name)) return route.abort();
    try {
      let body = await readFile(name);
      if (name === 'nezam-drive-documents.js') {
        body = body.toString() + '\nwindow.NezamDriveDocuments.readDatabase = async () => { throw new Error("synthetic offline"); };';
      }
      await route.fulfill({ body, contentType:
        name.endsWith('.html') ? 'text/html; charset=utf-8' : name.endsWith('.js') ? 'text/javascript' : 'text/css' });
    } catch { await route.abort(); }
  });
  let allowDiscard = true;
  let lastAlert = '';
  let confirms = 0;
  page.on('dialog', dialog => {
    if (dialog.type() === 'alert') lastAlert = dialog.message();
    if (dialog.type() === 'confirm') confirms++;
    return dialog.type() === 'confirm' && !allowDiscard ? dialog.dismiss() : dialog.accept();
  });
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
  allowDiscard = false;
  await click('[data-cc-step="sub-list"]');
  assert.ok(confirms > 0);
  assert.equal(await page.locator('#sub-info').evaluate(el => el.classList.contains('active')), true);
  assert.equal(await page.locator('#c-name').inputValue(), 'متقاضی آزمایشی');
  await click(create);
  assert.equal(await page.locator('#c-name').inputValue(), 'متقاضی آزمایشی');
  allowDiscard = true;

  // Simulate a slow old-server read while the operator is saving offline.
  await page.evaluate(() => {
    window.NezamDriveDocuments = { ...window.NezamDriveDocuments,
      readDatabase: () => new Promise(resolve => { window.finishSyntheticRead = resolve; }) };
    window.pendingSyntheticRead = loadFromDriveOnStartup();
  });
  await page.waitForFunction(() => typeof window.finishSyntheticRead === 'function');
  const storageBefore = await page.evaluate(() => ({ ...localStorage }));
  for (const failingKey of ['__gdrive_local_change_ts', key]) {
    await page.evaluate(fail => {
      const original = Storage.prototype.setItem;
      window.restoreStorageWriter = () => { Storage.prototype.setItem = original; };
      Storage.prototype.setItem = function(k, value) {
        if (k === fail) throw new DOMException('Synthetic quota failure', 'QuotaExceededError');
        return original.call(this, k, value);
      };
    }, failingKey);
    await click(save);
    await page.evaluate(() => window.restoreStorageWriter());
    assert.deepEqual(await rows(), []);
    assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), storageBefore);
    assert.equal(await page.locator('#cancel-case-draft').evaluate(el => !el.hidden), true);
    assert.equal(await page.locator('#c-name').inputValue(), 'متقاضی آزمایشی');
    assert.equal(requests.some(body => body.includes('saveApplicant')), false);
  }
  await click(save);
  const [created] = await rows();
  await page.evaluate(async () => {
    window.finishSyntheticRead([]);
    await window.pendingSyntheticRead;
  });
  assert.ok(await page.evaluate(() => Number(localStorage.getItem('__gdrive_local_change_ts')) > 0));
  assert.deepEqual(await page.evaluate(k => JSON.parse(localStorage.getItem(k)).map(row => row.id), key), [created.id]);
  // A newer remote baseline must stay untouched. Reconnecting to the matching
  // baseline then sends the offline row and verifies it by reading it back.
  remoteSnapshot = { _type: 'FULL_STORAGE_SYNC', updatedAt: 200, storage: {
    nezam636_unified_cases: '[]', nezam636_letters: '[]',
    nezam636_deletion_manifest_v1: '{"cases":[],"letters":[]}' } };
  await page.exposeFunction('readSyntheticSnapshot', () => [remoteSnapshot]);
  await page.evaluate(() => {
    localStorage.setItem('__gdrive_sync_ts', '100');
    window.NezamDriveDocuments.readDatabase = window.readSyntheticSnapshot;
    window.NezamDriveDocuments.ensureReady = async () => true;
    window.NezamDriveDocuments.getAccessKey = () => 'synthetic';
  });
  acceptSyntheticSync = true;
  await page.evaluate(() => loadFromDriveOnStartup(false));
  assert.equal(await page.evaluate(() => syncAllDataToDrive(false)), false);
  assert.equal(remoteSnapshot.updatedAt, 200);
  assert.equal((await rows()).length, 1);
  remoteSnapshot.updatedAt = 100;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForFunction(() => localStorage.getItem('__gdrive_local_change_ts') === null);
  assert.deepEqual(JSON.parse(remoteSnapshot.storage.nezam636_unified_cases).map(r => r.id), [created.id]);
  acceptSyntheticSync = false;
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
  const otherTab = await page.context().newPage();
  await otherTab.route('**/*', route => route.fulfill({ contentType: 'text/html', body: '<title>Synthetic second tab</title>' }));
  await otherTab.goto('http://localhost:6360/other-tab');
  const oldRow = { id: 'legacy', name: 'Synthetic legacy', code: 'LEGACY-1' };
  const seed = JSON.stringify([oldRow]);
  for (const [timing, change] of [
    ['after', JSON.stringify([{ ...oldRow, name: 'Edited in the second tab' }])],
    ['after', '[]'],
    ['before', JSON.stringify([{ ...oldRow, name: 'Already newer when the draft opened' }])],
    ['after', null]
  ]) {
    await otherTab.evaluate(([k, raw]) => localStorage.setItem(k, raw), [key, seed]);
    await page.reload();
    await click('#nav-btn-cases');
    const changeDirectory = () => otherTab.evaluate(([k, raw]) => {
      if (raw === null) localStorage.removeItem(k);
      else localStorage.setItem(k, raw);
    }, [key, change]);
    if (timing === 'before') await changeDirectory();
    await click(create);
    await set('#c-name', 'پیش‌نویس آزمایشی');
    await set('#c-nid', '9876543210');
    if (timing === 'after') await changeDirectory();
    const beforeSave = await otherTab.evaluate(() => ({ ...localStorage }));
    lastAlert = '';
    await click(save);
    assert.match(lastAlert, /کپی کنید، صفحه را تازه‌سازی کنید/);
    assert.deepEqual(await otherTab.evaluate(() => ({ ...localStorage })), beforeSave);
    assert.equal(await otherTab.evaluate(k => localStorage.getItem(k), key), change);
    assert.equal(await page.locator('#c-name').inputValue(), 'پیش‌نویس آزمایشی');
    assert.equal(await page.locator('#cancel-case-draft').evaluate(el => !el.hidden), true);
    assert.equal((await rows()).length, 1);
    await click('#cancel-case-draft');
  }
  // A loaded legacy row receives defaults in memory. Its unchanged raw storage
  // remains a valid baseline even though JSON.stringify(casesDB) differs.
  await otherTab.evaluate(([k, raw]) => localStorage.setItem(k, raw), [key, seed]);
  await page.reload();
  assert.notEqual(JSON.stringify(await rows()), seed);
  await click('#nav-btn-cases');
  await click(create);
  await set('#c-name', 'متقاضی بعد از بازخوانی');
  await set('#c-nid', '9876543210');
  await click(save);
  assert.deepEqual((await rows()).map(c => c.name), ['متقاضی بعد از بازخوانی', oldRow.name]);
  await otherTab.evaluate(k => localStorage.removeItem(k), key);
  await page.reload();
  await click('#nav-btn-cases');
  await click(create);
  await set('#c-name', 'شروع با حافظه خالی');
  await set('#c-nid', '1234567890');
  assert.equal(await otherTab.evaluate(k => localStorage.getItem(k), key), null);
  await click(save);
  assert.deepEqual((await rows()).map(c => c.name), ['شروع با حافظه خالی']);
  // The permit stage in a fresh livestock draft must survive rendering and saving.
  await click('[data-cc-new="LIVESTOCK_POULTRY_FISHERIES"]');
  const stage = page.locator('#nrc-permit-stage');
  const action = page.locator('#nrc-request-type');
  await stage.selectOption('existing_operation');
  assert.equal(await stage.inputValue(), 'existing_operation');
  assert.deepEqual(await action.locator('option').evaluateAll(options => options.map(o => o.value)), ['issue']);
  await page.evaluate(() => window.renderNezamRegulatoryCasePanel(window.caseDraft));
  assert.equal(await stage.inputValue(), 'existing_operation');
  await click('#cancel-case-draft');
  assert.equal((await rows()).length, 1);
  await click('[data-cc-new="LIVESTOCK_POULTRY_FISHERIES"]');
  assert.equal(await stage.inputValue(), 'establishment');
  await stage.selectOption('existing_operation');
  await set('#c-name', 'پرونده آزمایشی بهره‌برداری');
  await set('#c-nid', '9876543210');
  await click(save);
  const existing = (await rows()).find(row => row.name === 'پرونده آزمایشی بهره‌برداری');
  assert.ok(existing);
  const storedGuide = await page.evaluate(([k, id]) => JSON.parse(localStorage.getItem(k))
    .find(row => row.id === id).regulatoryProfile.permitGuide, [key, existing.id]);
  assert.equal(storedGuide.permitStage, 'existing_operation');
  assert.equal(storedGuide.requestType, 'issue');
  assert.equal(storedGuide.isExistingOperation, true);
  await page.reload();
  await click('#nav-btn-cases');
  await page.evaluate(id => selectActiveCase(id), existing.id);
  assert.equal(await stage.inputValue(), 'existing_operation');
  await otherTab.close();
  console.log('Two-tab edit, deletion, removed key, stale opening, retained draft and normalized legacy retry passed.');
  console.log('Case Center draft, cancellation, creation, editing, educational preview and duplicate checks passed.');
} finally { await browser.close(); }
