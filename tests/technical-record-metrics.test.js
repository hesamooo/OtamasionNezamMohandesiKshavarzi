import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('index.html', 'utf8');
const src = fs.readFileSync('nezam-regulatory-case.js', 'utf8');
const core = fs.readFileSync('nezam-core.js', 'utf8');
function load() {
  const window = {};
  vm.runInNewContext(src, {window, document:{readyState:'loading',addEventListener(){},getElementById(){return null;}}});
  return window.NezamTechnicalFacts;
}
const flat = x => JSON.parse(JSON.stringify(x));
test('parses real project data without confusing water flow with daily volume', () => {
  assert.deepEqual(flat(load().parse({land:'۱٬۰۰۰', footprint:'۶۰۰', water:'۰٫۷',waterUnit:'lps'})), {
    land:1000,footprint:600,water:0.7,waterUnit:'lps'
  });
  assert.match(load().summary({land:1000,footprint:600,water:0.7,waterUnit:'lps'}),/۶۰٪.*۰٫۷ لیتر بر ثانیه/);
});
test('rejects malformed numbers, impossible footprint and unspecified water units in all activity groups', () => {
  const api=load();
  assert.throws(()=>api.parse({land:'۱۰۰۰',footprint:'۱۰۰۱'}), /مساحت/);
  assert.throws(()=>api.parse({water:'۰٫۷',waterUnit:''}), /واحد/);
  assert.throws(()=>api.parse({water:'۰٫۷ یا ۱',waterUnit:'lps'}), /عدد/);
  assert.throws(()=>api.parse({land:'10,00'}), /عدد/);
  assert.deepEqual(flat(api.parse({})),{land:null,footprint:null,water:null,waterUnit:''});
});
test('uses clearly named case facts, never guesses from saved estimates, and honors explicit blanks', () => {
  const api=load();
  const legacy={land:'۲۵۰۰',water:'۱۰۰۰۰',customFields:[
    {label:'مساحت واقعی کل زمین (مترمربع)',value:'۱۰۰۰'},
    {label:'مساحت واقعی سازه گلخانه (مترمربع)',value:'۶۰۰ مترمربع (۶۰ درصد مساحت واقعی زمین)'},
    {label:'نیاز آبی طرح براساس مساحت سازه (لیتر بر ثانیه)',value:'۰٫۷ لیتر بر ثانیه برای ۶۰۰ مترمربع سازه؛ ساعات کارکرد مشخص نشده است.'}
  ]};
  assert.deepEqual(flat(api.read(legacy)),{land:1000,footprint:600,water:0.7,waterUnit:'lps'});
  assert.equal(api.read({land:'۲۵۰۰',water:'۱۰۰۰۰'}).water,null);
  assert.equal(api.read({...legacy,technicalFacts:api.parse({})}).land,null);
});
test('both case views and the printable guide use the same technical facts', () => {
  assert.match(html,/id="c-actual-land"/);
  assert.match(core,/readNezamTechnicalFactsIntoForm\(c\)/);
  assert.match(core,/c\.technicalFacts\s*=\s*technicalFacts/);
  assert.match(src,/id="nrc-actual-facts"/);
  assert.match(src,/recordedTechnicalFactsHtml\(c\)/);
  const apply=src.slice(src.indexOf('async function applyMetricsToCase'),src.indexOf('function setFormReady'));
  assert.doesNotMatch(apply,/c\.project\s*=/);
});
