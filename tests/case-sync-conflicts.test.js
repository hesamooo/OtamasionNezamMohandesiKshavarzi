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
function drive(cases) {
  let record = snapshot(cases);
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
