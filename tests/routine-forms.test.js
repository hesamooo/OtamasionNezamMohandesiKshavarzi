import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('../nezam-beneficiary-information.js', import.meta.url), 'utf8');
function boot() {
  const box = { window:{}, document:{readyState:'loading', addEventListener(){}}, Date };
  vm.runInNewContext(source, box);
  return box.window.NezamRoutineForms;
}
test('request drafts use saved action, stage and case details without modifying the record', () => {
  const api=boot();
  const c={id:'a',code:'TEST-A',name:'متقاضی نمونه',project:'گلخانه سبزی و صیفی',mobile:'09000000000',loc:'محل نمونه',regulatoryProfile:{permitGuide:{permitStage:'establishment',requestType:'renewal'}}};
  const before=JSON.stringify(c);
  const draft=api.buildRequestDraft(c);
  assert.match(draft.title,/تمدید.*تأسیس/);
  assert.match(draft.body,/متقاضی نمونه/);
  assert.match(draft.body,/TEST-A/);
  assert.match(draft.body,/گلخانه سبزی و صیفی/);
  assert.match(draft.body,/محل نمونه/);
  assert.match(draft.body,/09000000000/);
  assert.equal(JSON.stringify(c),before);
  assert.doesNotMatch(draft.body,/تأیید شده|صادر شده/);
});
test('allocation selection and renewal guides are contextual; unknown case is not invented',()=>{
  const api=boot();
  assert.equal(api.suggestedGuide({project:'واگذاری زمین از اراضی ملی برای گاو'}),'national-land');
  assert.equal(api.suggestedGuide({project:'تمدید پروانه گلخانه'}),'renewal');
  assert.equal(api.suggestedGuide({project:'فعالیت نمونه'}),'general');
  assert.equal(api.buildRequestDraft(null),null);
  const draft=api.buildRequestDraft({id:'B',project:'فعالیت نمونه'});
  assert.match(draft.title,/درخواست کتبی/);
  assert.doesNotMatch(draft.title,/صدور|تمدید/);
  assert.doesNotMatch(draft.body,/TEST-A|متقاضی نمونه/);
});
test('routine controls and print use native letterhead and explicit RTL',()=>{
  assert.match(source,/id="nbi-request-preview"/);
  assert.match(source,/value="renewal"/);
  assert.match(source,/window\.buildSingleA4HTML/);
  assert.match(source,/class="nbi-print-content" dir="rtl"/);
  assert.match(source,/text-align:right;line-height:1\.75/);
  assert.match(source,/font-family:Tahoma/);
});
