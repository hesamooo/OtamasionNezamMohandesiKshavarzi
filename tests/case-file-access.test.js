import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const file = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
test('archive uses the office session for PDF and raster files, but preserves links for unsupported file types', () => {
  const box = {window:{}, document:{addEventListener(){}}};
  vm.runInNewContext(file('nezam-case-file-access.js'), box);
  const api = box.window.NezamCaseFileAccess;
  assert.equal(api.inlineType({name:'فرم.PDF', mimeType:'application/octet-stream'}), 'application/pdf');
  assert.equal(api.inlineType({name:'photo.png', mimeType:'image/png'}), 'image/png');
  assert.equal(api.inlineType({name:'unsafe.svg', mimeType:'image/svg+xml'}), '');
  assert.equal(api.inlineType({name:'report.docx'}), '');
  assert.equal(api.inlineType({name:'contract.pdf', mimeType:'text/html'}), '');
  const markup = api.buttons({id:'doc-1',name:'<file>.pdf',mimeType:'application/pdf'}, 'case-1', 'مشاهده', 'دانلود');
  assert.match(markup,/data-case-file-action="view"/);
  assert.match(markup,/data-case-file-action="download"/);
  assert.match(markup,/data-case-id="case-1"/);
  assert.doesNotMatch(markup, /drive\.google\.com|<file>/);
  assert.equal((file('nezam-core.js').match(/officeFileButtons\(file, "/g) || []).length, 4);
});
test('beneficiary form opens a same-page preview without popup or automatic print', () => {
  const script = file('nezam-beneficiary-information.js');
  const printer = script.slice(script.indexOf('function printRecord'),script.indexOf('function renderRecords'));
  assert.match(printer,/NezamCaseFileAccess\.showPrint/);
  assert.doesNotMatch(script,/window\.open\(|window\.print\(/);
});
