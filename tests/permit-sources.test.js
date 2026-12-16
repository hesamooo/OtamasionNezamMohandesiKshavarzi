import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const core = fs.readFileSync('nezam-core.js', 'utf8');
const source = fs.readFileSync('nezam-regulatory-case.js', 'utf8');
const specs = vm.runInNewContext(core.slice(core.indexOf('var DEFAULT_ACT_SPECS'), core.indexOf('var ACT_SPECS =')) + '\nDEFAULT_ACT_SPECS');
function preview(actType, count, livestockRow) {
  const window = { ACT_SPECS: specs };
  const document = { readyState:'loading', addEventListener(){}, getElementById(){return null;} };
  vm.runInNewContext(source, {window, document});
  const c = {actType, count, mainGroup:specs[actType].mainGroup,
    regulatoryProfile:{permitGuide:{livestockRow}}, technicalFacts:{land:500, water:1, waterUnit:'lps'}};
  const result = window.calculateNezamRegulatoryBaseMetrics(c);
  assert.deepEqual(c.technicalFacts,{land:500,water:1,waterUnit:'lps'});
  return JSON.parse(JSON.stringify(result));
}

test('total area floors are not per-head coefficients and small requests are flagged without increasing the count', () => {
  const dairy = preview('cow', '۹۹');
  assert.deepEqual(dairy.values,{land:10000,water:13860,covered:1881,open:2440.35});
  assert.match(dairy.reference,/۱۳۹۶.*گاو شیری.*کمتر/);
  assert.doesNotMatch(preview('cow',100).reference,/کمتر/);
  assert.deepEqual(preview('cow',0).values,{land:0,water:0,covered:0,open:0});
  assert.deepEqual(preview('goat',50).values,{land:430,water:475,covered:77.5,open:115.5});
  assert.deepEqual(preview('lamb',200).values,{land:1300,water:2000,covered:280,open:320});
});

test('mixed activities require a matching row and stale choices cannot affect another activity', () => {
  assert.deepEqual(preview('calf',50,'cross').values,{land:1200,water:3300,covered:150,open:210});
  assert.deepEqual(preview('calf',50,'pure').values,{land:1200,water:3500,covered:225,open:315});
  assert.equal(preview('calf',50,'cross').minimumLand,800);
  assert.match(preview('calf',50,'ewe').basis.water,/داخلی/);
  assert.match(preview('camel',20,'breeding').reference,/داشتی ماده/);
  assert.match(preview('sheep_high',100,'ewe').reference,/میش مادر/);
  assert.doesNotMatch(preview('sheep_high',100,'cross').reference,/آمیخته/);
});

test('small greenhouse scope prompt excludes mushrooms and the 300 m² boundary', () => {
  assert.match(preview('greenhouse_veg',299).reference,/کوچک‌مقیاس/);
  assert.doesNotMatch(preview('greenhouse_veg',300).reference,/کوچک‌مقیاس/);
  assert.doesNotMatch(preview('mushroom_button',20).reference,/کوچک‌مقیاس/);
});
