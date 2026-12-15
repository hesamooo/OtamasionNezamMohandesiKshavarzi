import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
const functions = source.slice(source.indexOf('function validateMasterSyncRecord_'), source.indexOf('function doPost('));
function snapshot(cases) {
  return { storage: { nezam636_unified_cases: JSON.stringify(cases), nezam636_letters: '[]',
    nezam636_deletion_manifest_v1: '{"cases":[],"letters":[]}' } };
}
function drive(cases, initial = snapshot(cases)) {
  let record = initial;
  const context = vm.createContext({
    LEGACY_DB_FILE: 'mirror', saveOrUpdateFile() {},
    readMasterSyncState_: () => ({ record, updatedAt: record.updatedAt || 0, revision: record.serverRevision || 0 }),
    writeVerifiedMasterSnapshot_(_, data) {
      [record] = JSON.parse(data);
      return { getId: () => 'synthetic' };
    }
  });
  vm.runInContext(functions, context);
  return (expectedUpdatedAt, cases) => context.writeMasterSyncRecord_({ expectedUpdatedAt }, snapshot(cases), {});
}
test('offline snapshots reject stale writes and new duplicate codes after rebasing', () => {
  const save = drive([]);
  const first = { id: 'one', code: 'گ-۱۰۱/۶۳۶' };
  const second = { id: 'two', code: 'گ-101/636' };
  const version = save(0, [first]).updatedAt;
  assert.ok(version);
  assert.equal(save(0, [second]).code, 'SYNC_CONFLICT');
  assert.equal(save(version, [first, second]).code, 'CASE_CODE_CONFLICT');
  assert.equal(save(version, [first, { ...second, code: 'گ-102/636' }]).success, true);
});
test('historical duplicate membership survives unrelated edits without allowing replacement or growth', () => {
  const rows = [{ id: 'one', code: 'A۱' }, { id: 'two', code: 'a١' }];
  const save = drive(rows);
  assert.equal(save(0, [rows[0], { id: 'three', code: 'A1' }]).code, 'CASE_CODE_CONFLICT');
  assert.equal(save(0, [...rows, rows[1]]).code, 'CASE_CODE_CONFLICT');
  assert.equal(save(0, [{ ...rows[0], name: 'synthetic' }, rows[1]]).success, true);
});

test('unreadable current snapshots refuse replacement even by valid incoming data', () => {
  for (const raw of ['null', '{}', '[null]', '[{}]', '[{"id":"one","code":{}}]', '{']) {
    const current = snapshot([]);
    current.storage.nezam636_unified_cases = raw;
    const save = drive([], current);
    assert.throws(() => save(0, []));
    assert.throws(() => save(0, []));
  }
});

test('frontend refuses a new collision before sending to a revision-only Apps Script', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const guard = html.slice(html.indexOf('function readDriveRecordList('), html.indexOf('async function syncAllDataToDrive('));
  const core = readFileSync(new URL('../nezam-core.js', import.meta.url), 'utf8');
  const extract = (start, end) => core.slice(core.indexOf(start), core.indexOf(end, core.indexOf(start)));
  const check = vm.runInNewContext(extract('function toEn(', 'function moneyFa(') +
    extract('function caseCodeKey(', 'function setCaseControlHidden(') + guard + '\nrequireCompleteDriveSnapshot');
  const old = [{ id: 'one', code: 'الف-۱۰۱' }];
  const other = { id: 'two', code: 'الف-101' };
  assert.throws(() => check(snapshot(old), snapshot([...old, other]).storage), /تکراری/);
  assert.doesNotThrow(() => check(snapshot([...old, other]), snapshot([...old, other]).storage));
  assert.doesNotThrow(() => check(snapshot(old), snapshot([...old, { ...other, code: 'الف-102' }]).storage));
  assert.throws(() => check(null, snapshot(old).storage));
});
