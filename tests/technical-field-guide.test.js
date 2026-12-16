import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const env=vm.createContext({});
for(const file of ['nezam-technical-474.js','nezam-field-guides.js'])if(fs.existsSync(file))vm.runInContext(fs.readFileSync(file,'utf8'),env);
const guides=env.NezamFieldGuides;
test('every computational model has a published formula and field-specific provenance',()=>{
  const models=env.NezamTechnical474.models.filter(m=>m.calc);
  assert.ok(models.length>=60);
  for(const m of models){
    assert.ok(m.formula.trim(),m.id);
    for(const f of m.fields)assert.ok(guides.lookup(m.id,f.id)?.length>=24,m.id+':'+f.id);
    assert.deepEqual(Object.keys(guides.catalog[m.id]).sort(),Array.from(m.fields,f=>f.id).sort(),m.id);
  }
  assert.notEqual(guides.lookup('monthly-water','loss'),guides.lookup('lateral','loss'));
  assert.match(guides.lookup('monthly-water','pet'),/داخل (همان )?گلخانه/);
  assert.match(guides.lookup('mushroom-yield','bed'),/طبقه|طبقات/);
  assert.equal(guides.lookup('unknown','water'),null);
});
test('all desk and capacity guidance keys are defined, including distinct daily and flow water units',()=>{
  const index=fs.readFileSync('index.html','utf8');
  for(const [,key] of index.matchAll(/data-tech-guide="([^"]+)"/g))assert.ok(guides.desk[key],key);
  for(const key of ['water','floor','roof','open','land','eggs','honey','count','landInput','house','profile','mode'])
    assert.ok(guides.capacity[key],key);
  assert.match(guides.desk.rate,/لیتر بر ثانیه/);
  assert.match(guides.desk.hours,/۲۴/);
});
