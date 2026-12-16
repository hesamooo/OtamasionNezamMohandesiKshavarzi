import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const js=fs.readFileSync('nezam-openai-technical-review.js','utf8');
const env=vm.createContext({});
vm.runInContext(js,env);
const {projectInfo,makePrompt,previewReply}=env.NezamOpenAITechnicalReview;
const payload=projectInfo({activity:'گلخانه آزمایشی',mode:'land',land:1000,footprint:600,caseId:'PRIVATE-ID',name:'PRIVATE-NAME',mobile:'PRIVATE-PHONE'});
const sources=[{ref:'S1',title:'سند ساختگی صرفاً برای آزمون',excerpt:'حداکثر سطح اشغال سازه ۶۰ درصد کل زمین و آب پیشنهادی ۳٫۵ لیتر در روز به ازای هر مترمربع سازه است.'}];
const result=o=>JSON.parse(JSON.stringify(previewReply(JSON.stringify({suggestions:o}),payload,sources)));
test('handoff excludes case ID, name, phone, keys and automated network operations',()=>{
  const text=makePrompt(payload,sources);
  assert.doesNotMatch(text,/PRIVATE/);
  assert.match(text,/1000/);
  assert.doesNotMatch(js,/\bfetch\(|localStorage|c-actual|saveAllDB|api\.openai\.com/);
});
test('linked excerpt is required and math is local',()=>{
  const quote='آب پیشنهادی ۳٫۵ لیتر در روز به ازای هر مترمربع سازه است.';
  const [r]=result([{kind:'water_lpd_per_footprint_m2',coefficient:3.5,source:'S1',quote,answer:1}]).found;
  assert.equal(r.result,2100);
  assert.equal(r.unit,'لیتر در شبانه‌روز');
  assert.equal(result([{kind:'water_lpd_per_footprint_m2',coefficient:4,source:'S1',quote}]).found.length,0);
  assert.equal(result([{kind:'water_lpd_per_footprint_m2',coefficient:3.5,source:'S2',quote}]).found.length,0);
  assert.equal(result([{kind:'water_lpd_per_footprint_m2',coefficient:3.5,source:'S1',quote:'ساختگی: 3.5 لیتر به ازای هر مترمربع'}]).found.length,0);
});
test('unknown capacity and invented conversions are not applied',()=>{
  const quote='حداکثر سطح اشغال سازه ۶۰ درصد کل زمین';
  const review=result([{kind:'structure_percent_of_land',coefficient:60,source:'S1',quote},
    {kind:'water_lpd_per_capacity',coefficient:60,source:'S1',quote},{kind:'m3d_to_lps',coefficient:60,source:'S1',quote}]);
  assert.equal(review.found.length,1);
  assert.equal(review.found[0].result,600);
  assert.equal(review.rejected.length,2);
});
