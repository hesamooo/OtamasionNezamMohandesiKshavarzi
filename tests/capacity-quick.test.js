import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const env=vm.createContext({document:{readyState:'loading',addEventListener(){}},window:{}});
for(const p of ['nezam-regulatory-case.js','nezam-technical-474.js','nezam-capacity-quick.js']){
  const src=fs.existsSync(p)?fs.readFileSync(p,'utf8'):'';
  vm.runInContext(src,env);
}
const get=(...args)=>env.window.NezamCapacityQuick.calculate(...args);
const value=(q,key)=>q.rows.find(x=>x.key===key)?.value;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('200 breeding ewes: applies the existing archived row to capacity, not to total land',()=>{
  const q=get('livestock','sheep_high:ewe','۲۰۰');
  assert.equal(value(q,'water'),2000);
  near(value(q,'roof'),460);
  assert.equal(value(q,'open'),530);
  assert.equal(value(q,'minLand'),1100);
  assert.match(q.sources[0].text,/۱۳۹۶/);
});
test('poultry: dated technical assumptions and archive water stay separate from total land',()=>{
  const q=get('poultry','ross35','۱٬۰۰۰',{house:'hot'});
  assert.equal(value(q,'weight'),2296);
  assert.equal(value(q,'feedCycle'),3211);
  assert.equal(value(q,'water'),600);
  near(value(q,'floor'),2296/16);
  assert.equal(value(q,'land'),undefined);
  assert.equal(value(get('poultry','ross35',1000),'floor'),undefined);
  assert.equal(value(get('poultry','other',1000,{water:'۰٫۳',land:'۰٫۴',floor:'۰٫۱'}),'land'),400);
  const p=get('poultry','other',1000,{roof:'۰٫۱۲',open:'۰٫۲۵'});
  assert.equal(value(p,'roof'),120);assert.equal(value(p,'open'),250);
  assert.equal(value(p,'land'),undefined);
  assert.equal(value(get('poultry','other',1000),'water'),undefined);
});
test('beekeeping: district census comparison and local custom yield use correct distinct bases',()=>{
  near(value(get('bee','khafr',100),'honey'),100*320610/36753);
  assert.equal(value(get('bee','other',100,{honey:12}),'honey'),1200);
  assert.equal(value(get('bee','other',100),'honey'),undefined);
  assert.throws(()=>get('bee','khafr','۴٫۵'),/صحیح/);
  assert.throws(()=>get('bee','ross35',100),/نوع/);
});

test('from gross land, historical fixed minimum is not a per-head rate',()=>{
  const plan=env.window.NezamCapacityQuick.calculatePlan;
  const q=plan('livestock','sheep_high:ewe','land','۲٬۰۰۰');
  assert.equal(value(q,'capBound'),404);
  assert.equal(value(q,'minLand'),1100);
  assert.equal(value(q,'water'),4040);
  assert.equal(value(plan('livestock','sheep_high:ewe','land',1000),'capBound'),undefined);
  assert.equal(value(plan('livestock','other','land',2000),'capBound'),undefined);
  assert.equal(value(plan('livestock','other','land',2000,{land:8,water:10}),'capBound'),250);
  assert.equal(value(plan('livestock','sheep_high:ewe','count',200),'occupied'),990);
});
test('poultry land-based model only estimates geometrical capacity; manual floor rate alone is not total land',()=>{
  const plan=env.window.NezamCapacityQuick.calculatePlan;
  const q=plan('poultry','ross35','land',1000);
  assert.equal(value(q,'capBound'),6968);
  assert.match(q.missing.join(' '),/کنترل ضعیف/);
  assert.equal(value(plan('poultry','other','land',1000,{floor:0.1}),'capBound'),undefined);
  assert.equal(value(plan('poultry','other','land',1000,{land:0.4}),'capBound'),2500);
});
