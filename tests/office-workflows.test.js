import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const html = read('index.html');
const print = read('nezam-beneficiary-information.js');

function extract(source, start, end) {
  const pos = source.indexOf(start);
  assert.notEqual(pos, -1, start);
  const stop = source.indexOf(end, pos + start.length);
  assert.notEqual(stop, -1, end);
  return source.slice(pos, stop);
}

test('beneficiary print uses a flowing first-page letterhead and end-of-document footer', () => {
  assert.doesNotMatch(print, /<table role="presentation" class="nbi-sheet">/);
  assert.match(print, /nbi-header[^\n]*officialHeader/);
  assert.match(print, /officialHeader[^\n]*<\/header>[^\n]*\+ content/);
  assert.match(print, /nbi-footer[^\n]*officialFooter/);
});

test('dashboard search supports Persian digits, Arabic spelling and zero-width spacing', () => {
  const source = extract(html, '  function normalize(value)', '\n  let rows');
  const normalize = new Function(source + '\nreturn normalize;')();
  assert.equal(normalize('علي‌ آباد ۱۲٣ / خَفر'), 'علی آباد 123 / خفر');
  assert.equal(normalize('علی‌آباد'), 'علی آباد');
  assert.equal(normalize(null), '');
  assert.match(html, /id="office-inquiry-filter"/);
});

test('Drive does not report restored records if the displayed case IDs or loaded letter IDs differ', () => {
  const source = extract(html, '    function verifyRestoredOfficeView(', '\n    // ۵.');
  const verify = new Function(source + '\nreturn verifyRestoredOfficeView;')();
  const data = (ids) => ids.map(id => ({id}));
  const cases = data(['case-A','case-B']);
  const letters = data(['letter-1']);
  assert.deepEqual(verify(cases, letters, cases, letters, ['case-B','case-A']), {caseCount:2,letterCount:1});
  assert.throws(() => verify(cases, letters, cases, letters, ['case-A','case-A']), /نمایش/);
  assert.throws(() => verify(cases, letters, cases, data(['other']), ['case-A','case-B']), /نامه/);
  assert.deepEqual(verify([], [], [], [], []), {caseCount:0,letterCount:0});
});
