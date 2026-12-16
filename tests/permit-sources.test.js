import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const core = fs.readFileSync('nezam-core.js', 'utf8');
const source = fs.readFileSync('nezam-regulatory-case.js', 'utf8');
const specs = vm.runInNewContext(core.slice(core.indexOf('var DEFAULT_ACT_SPECS'), core.indexOf('var ACT_SPECS =')) + '\nDEFAULT_ACT_SPECS');
function preview(actType, opts = {}, elements = {}) {
  const window = { ACT_SPECS: specs };
  const document = { readyState:'loading', addEventListener(){}, getElementById(id){return elements[id] || null;} };
  vm.runInNewContext(source, {window, document});
  const c = {actType, count:opts.count, mainGroup:specs[actType].mainGroup, technicalBasis:opts.mode,
    regulatoryProfile:{permitGuide:{livestockRow:opts.row,metricOverrides:{water:999999}}},
    technicalFacts:opts.facts || {}};
  const before = JSON.stringify(c);
  const result = window.calculateNezamRegulatoryBaseMetrics(c);
  assert.equal(JSON.stringify(c),before);
  return JSON.parse(JSON.stringify(result));
}
const unknown = {land:null,water:null,covered:null,open:null};

test('fixed source minimum is separate from site land; documented water and space use exact headcount', () => {
  const dairy = preview('cow',{count:'۹۹',facts:{land:500}});
  assert.deepEqual(dairy.values,{land:10000,water:13860,covered:1881,open:2440.35});
  assert.equal(dairy.facts.land,500);
  assert.match(dairy.reference,/۱۳۹۶.*گاو شیری.*کمتر/);
  assert.doesNotMatch(preview('cow',{count:100}).reference,/کمتر/);
  assert.deepEqual(preview('cow').values,unknown);
  assert.deepEqual(preview('goat',{count:50}).values,{land:430,water:475,covered:77.5,open:115.5});
  assert.deepEqual(preview('lamb',{count:200}).values,{land:1300,water:2000,covered:280,open:320});
});

test('matching livestock rows are required; old overrides and active form cannot alter saved results', () => {
  const otherForm = {'c-act-type':{value:'cow'},'c-count':{value:'200'}};
  assert.deepEqual(preview('calf',{count:50,row:'cross'},otherForm).values,{land:800,water:3300,covered:150,open:210});
  assert.deepEqual(preview('calf',{count:50,row:'pure'}).values,{land:1200,water:3500,covered:225,open:315});
  assert.deepEqual(preview('calf',{count:50,row:'ewe'}).values,unknown);
  assert.match(preview('camel',{count:20,row:'breeding'}).reference,/داشتی ماده/);
  assert.deepEqual(preview('poultry_broiler',{count:1000}).values,{...unknown,water:600});
  assert.match(preview('poultry_broiler',{count:1000.5}).error,/عدد صحیح/);
});

test('gross parcel area never silently becomes covered area, capacity, flow, or a zero estimate', () => {
  const facts={land:299,water:0.7,waterUnit:'lps'};
  for (const key of ['greenhouse_veg','mushroom_button','fish_trout','poultry_turkey','calf']) {
    const r=preview(key,{mode:'land',count:50,facts});
    assert.equal(r.capacity,null);
    assert.deepEqual(r.values,unknown);
    assert.equal(r.facts.waterUnit,'lps');
    assert.doesNotMatch(r.reference,/کوچک‌مقیاس/);
  }
  assert.match(preview('greenhouse_veg',{facts:{land:1000,footprint:299}}).reference,/کوچک‌مقیاس/);
  assert.doesNotMatch(preview('greenhouse_veg',{facts:{land:1000,footprint:300}}).reference,/کوچک‌مقیاس/);
  const landOnly=preview('calf',{mode:'land',count:51,row:'cross',facts:{land:750}});
  assert.deepEqual(landOnly.values,{...unknown,land:800});
  assert.equal(landOnly.capacity,null);
});

test('UI has one technical input area and no editable estimate or guide transfer', () => {
  const index=fs.readFileSync('index.html','utf8');
  assert.equal((index.match(/id="case-technical-calculator"/g)||[]).length,1);
  assert.match(source,/<output[^\n]*data-nrc-metric/);
  assert.doesNotMatch(source,/nrc-apply-metrics|metricOverrides/);
});
