import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8');

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, 'missing source marker: ' + startMarker);
  const end = source.indexOf(endMarker, start);
  assert.notEqual(end, -1, 'missing end marker: ' + endMarker);
  return source.slice(start, end);
}

test('all local scripts loaded by the main page and Apps Script parse cleanly', () => {
  const html = read('index.html');
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  let checked = 0;

  for (const [, attrs, inlineSource] of scripts) {
    const sourceRef = attrs.match(/\bsrc=["']([^"']+)["']/i);
    if (sourceRef) {
      const ref = sourceRef[1].split('?')[0];
      if (!ref.startsWith('./')) continue;
      const file = ref.slice(2);
      assert.ok(fs.existsSync(path.join(root, file)), 'missing active script: ' + file);
      assert.doesNotThrow(() => new Function(read(file)), file + ' contains a syntax error');
      checked++;
    } else if (inlineSource.trim()) {
      assert.doesNotThrow(() => new Function(inlineSource), 'inline script contains a syntax error');
      checked++;
    }
  }

  assert.ok(checked >= 15, 'the active application script inventory was not checked');
  assert.doesNotThrow(() => new Function(read('apps-script/Code.gs')), 'Apps Script contains a syntax error');
});

test('Drive case folders never attach a second case to a tagged folder', () => {
  const code = read('apps-script/Code.gs');
  const source = extractBetween(
    code,
    'function getCaseFolder_(payload, createIfMissing) {',
    '\nfunction getDocMeta_'
  );

  function folder(name, description = '', hasDirectFile = false, childFolders = []) {
    return {
      getName: () => name,
      getDescription: () => description,
      setDescription(value) { description = String(value); },
      getFiles: () => ({ hasNext: () => hasDirectFile, next: () => ({}) }),
      getFolders() {
        let index = 0;
        return { hasNext: () => index < childFolders.length, next: () => childFolders[index++] };
      },
      isTrashed: () => false
    };
  }

  function createDriveRoot(initialFolders = []) {
    const folders = initialFolders.slice();
    const iterator = (items) => {
      let index = 0;
      return { hasNext: () => index < items.length, next: () => items[index++] };
    };
    return {
      folders,
      getFolders: () => iterator(folders.slice()),
      getFoldersByName: (name) => iterator(folders.filter((item) => item.getName() === name)),
      createFolder(name) {
        const created = folder(name);
        folders.push(created);
        return created;
      }
    };
  }

  const safeName = (value, fallback) => String(value || fallback || 'document')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ').trim().slice(0, 180) || String(fallback || 'document');
  const hash = (value) => String(value).split('').reduce((sum, char) => sum + char.charCodeAt(0).toString(16), '').slice(0, 12).padEnd(12, '0');
  const makeLookup = (root) => new Function(
    'getOrCreateRootFolder', 'safeDriveName_', 'hashText_', 'CASE_FOLDER_TAG',
    source + '\nreturn getCaseFolder_;'
  )(() => root, safeName, hash, 'NEZAM636_CASE_ID:');

  const legacy = folder('متقاضی_1234567890');
  const root = createDriveRoot([legacy]);
  const getCaseFolder = makeLookup(root);

  const first = getCaseFolder({ caseId: 'case-A', fullName: 'متقاضی', nationalCode: '1234567890' }, true);
  assert.equal(first, legacy, 'a single untagged legacy folder remains attached to its original case');
  assert.ok(first.getDescription().split(/\r?\n/).includes('NEZAM636_CASE_ID:case-A'));

  const second = getCaseFolder({ caseId: 'case-B', fullName: 'متقاضی', nationalCode: '1234567890' }, true);
  assert.notEqual(second, first, 'a second case must receive a separate folder');
  assert.ok(second.getName().includes('CASE_'), 'the new folder name should be case-specific');
  assert.ok(second.getDescription().split(/\r?\n/).includes('NEZAM636_CASE_ID:case-B'));
  assert.equal(getCaseFolder({ caseId: 'case-B', fullName: 'متقاضی', nationalCode: '1234567890' }, false), second);

  const occupiedLegacy = folder('متقاضی_1234567890', '', true);
  assert.throws(
    () => makeLookup(createDriveRoot([occupiedLegacy]))(
      { caseId: 'case-C', fullName: 'متقاضی', nationalCode: '1234567890' }, true
    ),
    /پوشه قدیمیِ بدون شناسه/
  );

  const shared = folder('متقاضی_1234567890',
    'NEZAM636_CASE_ID:case-A\nNEZAM636_CASE_ID:case-B');
  const sharedLookup = makeLookup(createDriveRoot([shared]));
  assert.throws(
    () => sharedLookup({ caseId: 'case-A', fullName: 'متقاضی', nationalCode: '1234567890' }, false),
    /چند شناسه پرونده/
  );
});

test('case ID matching uses an exact tag line rather than a string prefix', () => {
  const code = read('apps-script/Code.gs');
  const source = extractBetween(
    code,
    'function getCaseFolder_(payload, createIfMissing) {',
    '\nfunction getDocMeta_'
  );
  function folder(name, description = '') {
    return {
      getName: () => name,
      getDescription: () => description,
      setDescription(value) { description = String(value); },
      isTrashed: () => false
    };
  }
  const original = folder('متقاضی_1234567890', 'NEZAM636_CASE_ID:case-AB');
  const root = {
    getFolders() {
      let pending = [original], index = 0;
      return { hasNext: () => index < pending.length, next: () => pending[index++] };
    },
    getFoldersByName() {
      let pending = [], index = 0;
      return { hasNext: () => index < pending.length, next: () => pending[index++] };
    },
    createFolder(name) { return folder(name); }
  };
  const safeName = (value, fallback) => String(value || fallback || 'document').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim().slice(0, 180);
  const lookup = new Function('getOrCreateRootFolder', 'safeDriveName_', 'hashText_', 'CASE_FOLDER_TAG',
    source + '\nreturn getCaseFolder_;')(() => root, safeName, (value) => String(value), 'NEZAM636_CASE_ID:');

  const result = lookup({ caseId: 'case-A', fullName: 'متقاضی', nationalCode: '1234567890' }, true);
  assert.notEqual(result, original, 'case-A must not match the existing case-AB tag');
});

test('OTP code requests take and release the same script lock used for verification', () => {
  const code = read('apps-script/Code.gs');
  const source = extractBetween(
    code,
    'function doPost(e) {',
    '\nfunction readDatabaseSnapshot_'
  );
  let acquireTimeout = 0;
  let released = 0;
  let invoked = 0;
  const handler = new Function(
    'LockService', 'jsonError_', 'createJsonOutput', 'requestLoginCode_',
    source + '\nreturn doPost;'
  )({
    getScriptLock: () => ({
      tryLock(timeout) { acquireTimeout = timeout; return true; },
      releaseLock() { released++; }
    })
  }, (message, code) => ({ error: message, code }),
  (value) => value,
  () => { invoked++; return { status: 'success' }; });

  assert.deepEqual(handler({ postData: { contents: JSON.stringify({ action: 'requestLoginCode' }) } }), { status: 'success' });
  assert.equal(acquireTimeout, 5000);
  assert.equal(released, 1);
  assert.equal(invoked, 1);

  const blocked = new Function(
    'LockService', 'jsonError_', 'createJsonOutput', 'requestLoginCode_',
    source + '\nreturn doPost;'
  )({
    getScriptLock: () => ({ tryLock: () => false, releaseLock() {} })
  }, (message, code) => ({ error: message, code }), (value) => value,
  () => { throw new Error('must not send when lock is unavailable'); });

  assert.equal(blocked({ postData: { contents: JSON.stringify({ action: 'requestLoginCode' }) } }).code, 'BUSY');
});

test('existing-operation navigation follows land use, inquiries, documents, then history', () => {
  const center = read('nezam-case-center.js');
  const suggestedSource = extractBetween(
    center,
    'function suggestedStep(c) {',
    '\n  function getExistingOperationNavigationBlock'
  );
  const navigationSource = extractBetween(
    center,
    'function getExistingOperationNavigationBlock(c, targetId) {',
    '\n  function buildShell'
  );

  const infoComplete = () => true;
  const guideComplete = (c) => c.guideComplete;
  const isExistingOperationCase = (c) => c.existing;
  const existingOperationLandUseReady = (c) => c.landUseChangeStatus === 'OK';
  const existingOperationInquiryStatus = (c) => ({ allApproved: c.allApproved });
  const documentsComplete = (c) => c.docsComplete;
  const inquiryProgress = () => 7;

  const suggestedStep = new Function(
    'infoComplete', 'guideComplete', 'isExistingOperationCase', 'existingOperationLandUseReady',
    'existingOperationInquiryStatus', 'documentsComplete', 'inquiryProgress',
    suggestedSource + '\nreturn suggestedStep;'
  )(infoComplete, guideComplete, isExistingOperationCase, existingOperationLandUseReady,
    existingOperationInquiryStatus, documentsComplete, inquiryProgress);

  const navigationBlock = new Function(
    'isExistingOperationCase', 'guideComplete', 'existingOperationLandUseReady',
    'existingOperationInquiryStatus', 'documentsComplete',
    navigationSource + '\nreturn getExistingOperationNavigationBlock;'
  )(isExistingOperationCase, guideComplete, existingOperationLandUseReady,
    existingOperationInquiryStatus, documentsComplete);

  const initial = {
    existing: true, guideComplete: true, landUseChangeStatus: 'PENDING',
    allApproved: false, docsComplete: false
  };
  assert.equal(suggestedStep(initial), 'sub-guide');
  assert.equal(navigationBlock(initial, 'sub-matrix').target, 'sub-guide');

  const landApproved = { ...initial, landUseChangeStatus: 'OK' };
  assert.equal(suggestedStep(landApproved), 'sub-matrix', 'inquiries precede document completion');
  assert.equal(navigationBlock(landApproved, 'sub-docs').target, 'sub-matrix');

  const inquiriesApproved = { ...landApproved, allApproved: true };
  assert.equal(suggestedStep(inquiriesApproved), 'sub-docs');
  assert.equal(navigationBlock(inquiriesApproved, 'sub-history').target, 'sub-docs');

  const documentsReady = { ...inquiriesApproved, docsComplete: true };
  assert.equal(suggestedStep(documentsReady), 'sub-history');
  assert.equal(navigationBlock(documentsReady, 'sub-history'), null);
});

test('the obsolete standalone Drive form is removed while legacy backup recovery remains available', () => {
  const html = read('index.html');
  const legacyFormPath = path.join(root, 'driveForm');
  assert.equal(fs.existsSync(legacyFormPath), false, 'the standalone API v1 form must be removed');
  assert.doesNotMatch(html, /<form\\b[^>]*\\bid=["']driveForm["']/i);
  assert.match(html, /function parseCloudResponse\\(rawResponse\\)/, 'legacy Drive backups must remain recoverable');
  assert.doesNotMatch(read('apps-script/Code.gs'), /apiVersion: 1/);
});
