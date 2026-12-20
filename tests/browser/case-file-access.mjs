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
  const allScripts = await page.locator('script[src]').evaluateAll(scripts => scripts.map(s => s.getAttribute('src').split('?')[0].replace(/^\.\//,'')));
  for (const script of files.slice(1)) assert.ok(allScripts.includes(script));
  // Use only fake data; abort all requests outside the synthetic origin.
  await page.evaluate(() => {
    const sample = {id:'sample-case', code:'آزمون-۱/۶۳۶', name:'متقاضی نمونه', nid:'', branch:'livestock'};
    window.getActiveCase = () => sample;
    window.Nezaam636BeneficiaryInformation.render();
    window.__caseId = 'sample-case';
    document.getElementById('nezam636-otp-login-overlay')?.remove(); // Synthetic browser harness only.
    window.__calls = [];
    window.__toast = '';
    window.showToastMsg = msg => { window.__toast=msg; };
    window.NezamDriveDocuments.getCaseContext = () => ({caseId:window.__caseId,fullName:'متقاضی نمونه',nationalCode:''});
    window.NezamDriveDocuments.getFileContent = async (id,ctx) => {
      window.__calls.push({id,caseId:ctx.caseId});
      if (window.__failFile) throw new Error('آزمایش خطای درایو');
      if (window.__switchCase) window.__caseId = 'other-case';
      return {id,name:'نمونه.pdf',mimeType:'application/pdf',data:btoa('%PDF-1.4\n%%EOF')};
    };
    const controls = document.createElement('div');
    controls.style.cssText = 'position:fixed;top:10px;right:10px;z-index:2147483647;background:white;padding:8px';
    controls.innerHTML = window.NezamCaseFileAccess.buttons({id:'sample-file',name:'نمونه.pdf'},'sample-case','مشاهدهٔ نمونه','دانلود نمونه');
    document.body.appendChild(controls);
  });
  await page.getByRole('button',{name:'مشاهدهٔ نمونه',exact:true}).click();
  const dialog = page.locator('#case-file-local-preview');
  await dialog.waitFor();
  assert.match(await dialog.locator('iframe').getAttribute('src'), /^blob:/);
  assert.deepEqual(await page.evaluate(() => window.__calls), [{id:'sample-file',caseId:'sample-case'}]);
  const download = page.waitForEvent('download');
  await dialog.getByRole('button',{name:'دانلود فایل',exact:true}).click();
  assert.equal((await download).suggestedFilename(), 'نمونه.pdf');
  await dialog.getByRole('button',{name:'بستن',exact:true}).click();
  await dialog.waitFor({state:'detached'});
  const direct = page.waitForEvent('download');
  await page.getByRole('button',{name:'دانلود نمونه',exact:true}).click();
  assert.equal((await direct).suggestedFilename(), 'نمونه.pdf');
  await page.evaluate(() => {window.__switchCase=true;});
  await page.getByRole('button',{name:'مشاهدهٔ نمونه',exact:true}).click();
  await page.waitForFunction(() => window.__toast.includes('در زمان دریافت عوض شد'));
  assert.equal(await dialog.count(), 0);
  await page.evaluate(() => {window.__switchCase=false;window.__caseId='sample-case';window.__failFile=true;});
  await page.getByRole('button',{name:'مشاهدهٔ نمونه',exact:true}).click();
  await page.waitForFunction(() => window.__toast.includes('آزمایش خطای درایو'));
  assert.equal(await dialog.count(), 0);
  await page.evaluate(() => {
    document.getElementById('nbi-title').value = 'فرم آموزشی نمونه';
    document.getElementById('nbi-summary').value = 'نمونه مستقل برای کنترل چاپ';
    document.getElementById('nbi-preview').click();
  });
  await dialog.waitFor();
  const print = dialog.getByRole('button',{name:'چاپ / ذخیره PDF',exact:true});
  await page.waitForFunction(() => [...document.querySelectorAll('#case-file-local-preview button')].some(b=>b.textContent.includes('ذخیره PDF')&&!b.disabled));
  await page.frameLocator('#case-file-local-preview iframe').getByRole('heading',{name:'فرم آموزشی نمونه'}).waitFor();
  assert.ok(await print.isEnabled());
  assert.equal(page.context().pages().length,1);
  assert.equal(remote.filter(url => url.includes('drive.google.com')).length,0);
  assert.deepEqual(errors,[]);
  console.log('Case attachment access and beneficiary preview verified.');
} finally {
  await browser.close();
}
