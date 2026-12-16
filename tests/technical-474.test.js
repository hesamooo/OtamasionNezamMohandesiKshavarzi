import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const env=vm.createContext({});
const source=fs.readFileSync('nezam-technical-474.js','utf8');
vm.runInContext(source,env);
const {run,models,numeric}=env.NezamTechnical474;
const values=(key, x)=>Array.from(run(key,x),y=>y.value);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6, a+' vs '+b);
test('localized numbers, no guessed data and blocked equations are not executable',()=>{
  assert.equal(numeric('۱٬۲۰۰٫۵'),1200.5);
  assert.ok(Number.isNaN(numeric('1,23')));
  assert.throws(()=>run('verify-26',{}),/فعال نیست/);
  assert.throws(()=>run('footprint',{land:1000,foot:1100}),/بیشتر/);
  assert.throws(()=>run('cycle-water',{crop:600,phases:'۳۱؛۳؛۰٫۸؛۱۰\n۱۱؛۲؛۰٫۷'}),/ردیف 2/);
  assert.throws(()=>run('gross-efficiency',{net:100,eta:0}),/دامنه/);
  assert.ok(models.length>=40&&new Set(models.map(r=>r.id)).size===models.length);
  assert.doesNotMatch(source,/fetch\(|localStorage|saveAllDB|postMessage/);
});
test('treatment of cycle days is weighted and exact, never uses gross land or converts to flow',()=>{
  assert.deepEqual(values('cycle-water',{crop:'۶۰۰',phases:'۳۰؛۳؛۰٫۸؛۱۰\n۱۰؛۴؛۱؛۱۰'}).map(x=>Math.round(x)),[40,67200,73920,1848]);
  near(values('monthly-water',{pet:3,kc:.8,days:30,loss:10,crop:600})[1],47520);
  near(values('runtime',{g:1200,n:100,q:4})[0],3);
  near(values('interval',{dx:12,dt:3})[0],4);
});
test('verified worked examples: fan sizing, heating, geometric volume, pressure and lights',()=>{
  assert.equal(values('flow-fan',{floor:1000,rate:170})[0],170000);
  near(values('span-volume',{n:3,l:40,w:8,h1:4,h2:1.5})[0],4800.48);
  near(values('heating',{cover:1500,floor:1000,k:7,inside:12,outside:-14})[0],273000);
  near(values('heat-air-example',{area:7584,u:.7,air:51100,dt:23})[2],145608.4);
  near(values('lateral',{head:9,loss:4,rise:-2})[0],11);
  near(values('pump',{head:10,pipe:5,other:2,static:4})[0],22);
  near(values('lighting',{solar:0,tr:.7,target:10,hours:10,net:100,fixture:1000,loss:1})[3],28);
});
test('mushroom production uses explicitly entered productive bed rather than plot area',()=>{
  assert.deepEqual(values('beds',{rooms:2,racks:3,tiers:4,l:5,w:1.2}),[144]);
  assert.deepEqual(values('mushroom-yield',{bed:144,yield:25,cycles:4}),[3600,14.4]);
  assert.throws(()=>run('mushroom-yield',{land:1000,yield:25,cycles:4}),/سطح مفید بستر/);
});
test('separate calculators work in every group with no preset legal threshold',()=>{
  assert.equal(values('livestock-adg',{start:300,end:330,days:30})[0],1);
  assert.equal(values('poultry-hen-day',{eggs:90,henDays:100})[0],90);
  assert.throws(()=>run('poultry-hen-day',{eggs:110,henDays:100}),/بیشتر/);
  assert.deepEqual(values('fish-biomass',{live:2000,g:250,rate:2}),[500,10]);
  assert.equal(values('bee-honey',{n:20,yield:15})[0],300);
  assert.deepEqual(values('wild-enclosure',{length:20,width:10,usable:150,n:5}),[200,30]);
});

test('quick greenhouse: one land value computes footprint and remainder, with no fictional water',()=>{
  const q=env.NezamTechnical474.quickGreenhouse('۱٬۰۰۰');
  assert.equal(q.land,1000); assert.equal(q.cover,60);
  assert.equal(q.footprint,600); assert.equal(q.remainder,400);
  assert.equal(q.crop,null); assert.equal(q.daily,null); assert.equal(q.total,null);
  assert.throws(()=>env.NezamTechnical474.quickGreenhouse('۰'),/زمین/);
  assert.throws(()=>env.NezamTechnical474.quickGreenhouse('۱۰۰۰',{cover:'۱۰۱'}),/سازه/);
  assert.equal(env.NezamTechnical474.quickGreenhouse('1000',{cover:'50'}).footprint,500);
});
test('quick greenhouse: explicit plan inputs are chained and never treat footprint as cultivated area',()=>{
  const q=env.NezamTechnical474.quickGreenhouse('۱۰۰۰',{cropShare:'۸۰',waterRate:'۳٫۵',waterUnit:'daily-area',days:'۱۲۰'});
  assert.equal(q.crop,480); assert.equal(q.daily,1680); assert.equal(q.total,201600);
  assert.equal(env.NezamTechnical474.quickGreenhouse('1000',{waterRate:'3.5',waterUnit:'daily-area'}).daily,null);
  assert.equal(env.NezamTechnical474.quickGreenhouse('1000',{cropShare:'80',days:'120'}).total,null);
  assert.throws(()=>env.NezamTechnical474.quickGreenhouse('1000',{cropShare:'80',waterRate:'3.5',waterUnit:'daily-area',days:'1.5'}),/روز/);
});

test('guided crop water distinguishes a sourced peak from the locally weighted average',()=>{
  const {cropIrrigation}=env.NezamTechnical474;
  assert.equal(cropIrrigation({crop:'tomato',basis:600,mode:'reference'}).litres,6300);
  assert.throws(()=>cropIrrigation({crop:'cucumber',basis:600,mode:'reference'}),/مرجع/);
  assert.throws(()=>cropIrrigation({crop:'tomato',basis:null,mode:'reference'}),/سطح/);
  const local=cropIrrigation({crop:'tomato',basis:600,mode:'cycle',phases:'۳۰؛۳؛۰٫۸؛۱۰\n۱۰؛۴؛۱؛۱۰'});
  assert.equal(local.days,40);
  near(local.litres,73920); near(local.daily,1848);
  assert.equal(local.stages.length,2);
  assert.throws(()=>cropIrrigation({crop:'tomato',basis:600,mode:'cycle',phases:''}),/مرحله/);
});

test('0.7 is never accepted as daily use without a declared unit or used as a daily rate when a flow unit is chosen',()=>{
  const {quickGreenhouse}=env.NezamTechnical474;
  assert.throws(()=>quickGreenhouse('۱۰۰۰',{cropShare:'۱۰۰',waterRate:'۰٫۷'}),/واحد/);
  const a=quickGreenhouse('۱۰۰۰',{waterRate:'۰٫۷',waterUnit:'flow-ha',days:'۱۲۰'});
  near(a.flow,.042);
  assert.equal(a.crop,null); assert.equal(a.daily,null); assert.equal(a.total,null);
  const b=quickGreenhouse('۱۰۰۰',{cropShare:'۸۰',waterRate:'۰٫۷',waterUnit:'flow-total'});
  near(b.flow,.7); assert.equal(b.daily,null); assert.equal(b.total,null);
  const perThousand=quickGreenhouse('۱۰۰۰',{cropShare:'۸۰',waterRate:'۰٫۷',waterUnit:'flow-1000'});
  near(perThousand.flow,.42);
  const c=quickGreenhouse('۱۰۰۰',{cropShare:'۱۰۰',waterRate:'۰٫۷',waterUnit:'daily-area'});
  assert.equal(c.flow,null); assert.equal(c.daily,420);
});

test('office land scenario distinguishes crop area from roof and flow from volume over time',()=>{
  const {quickGreenhouse}=env.NezamTechnical474;
  const q=quickGreenhouse('۲۰۰۰',{cover:'۷۰',cropShare:'۶۰',cropBasis:'land',waterRate:'۰٫۷',waterUnit:'flow-total',hours:'۸'});
  assert.equal(q.footprint,1400);
  assert.equal(q.crop,1200);
  near(q.flow,.7); near(q.hourlyM3,2.52); near(q.operatingM3,20.16);
  assert.equal(q.daily,null);
  assert.equal(quickGreenhouse(2000,{waterRate:.7,waterUnit:'flow-total'}).operatingM3,null);
  assert.throws(()=>quickGreenhouse(2000,{cover:50,cropShare:60,cropBasis:'land'}),/سازه/);
  assert.throws(()=>quickGreenhouse(2000,{waterRate:.7,waterUnit:'flow-total',hours:25}),/ساعت/);
  assert.equal(quickGreenhouse(2000,{cropShare:60,cropBasis:'land',waterRate:3,waterUnit:'daily-area',hours:8}).hourlyM3,null);
});

test('greenhouse: land and crop activate the office crop-area scenario but never infer average water or flow from an old peak',()=>{
  const {quickFromProduct}=env.NezamTechnical474;
  const q=quickFromProduct('۲٬۰۰۰','tomato');
  assert.equal(q.footprint,1200);assert.equal(q.crop,1200);
  assert.equal(q.cropBasis,'land');assert.equal(q.usingOfficeCrop,true);
  assert.equal(q.comparison.litres,12600);
  assert.equal(q.daily,null);assert.equal(q.flow,null);
  assert.equal(quickFromProduct('2000','cucumber').comparison,null);
  assert.equal(quickFromProduct('2000','').crop,null);
  assert.equal(quickFromProduct('2000','tomato',{cropShare:'80',cropBasis:'footprint'}).crop,960);
  assert.equal(quickFromProduct('2000','tomato',{cover:50}).crop,null);
});
