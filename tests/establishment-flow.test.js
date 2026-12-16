import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const env=vm.createContext({});
if(fs.existsSync('nezam-establishment-flow.js'))vm.runInContext(fs.readFileSync('nezam-establishment-flow.js','utf8'),env);
const get=()=>env.NezamEstablishmentFlow;
const c=(group='GREENHOUSE_MUSHROOM',act='greenhouse_veg',extra={})=>({id:'SYNTHETIC',name:'نمونه',nid:'0000000000',project:'طرح آزمایشی',mainGroup:group,actType:act,count:2220,loc:'خفر',...extra});
const check=(status='OK',ref='آزمایشی-۱')=>({status,ref});
test('route covers all requested groups but does not replace renewal or existing-operation',()=>{
 const w=get();
 for(const [g,x] of [['GREENHOUSE_MUSHROOM','greenhouse_veg'],['LIVESTOCK_POULTRY_FISHERIES','sheep_high'],['LIVESTOCK_POULTRY_FISHERIES','poultry_broiler'],['LIVESTOCK_POULTRY_FISHERIES','fish_trout']]) assert.equal(w.isApplicable(c(g,x)),true);
 for(const p of [{permitStage:'existing_operation'},{permitStage:'operation',requestType:'renewal'},{permitStage:'establishment',requestType:'correction'}])
  assert.equal(w.isApplicable(c(undefined,undefined,{regulatoryProfile:{permitGuide:p}})),false);
 assert.equal(w.reviewKeys(c('LIVESTOCK_POULTRY_FISHERIES','fish_trout')).includes('vet'),true);
 assert.equal(w.reviewKeys(c()).includes('vet'),false);
});
test('uploaded is not reviewed; water checks are separate; no authority skipped without evidence',()=>{
 const w=get(), record=c(undefined,undefined,{inquiries:{water:'OK',elec:'OK'}});
 const result=(docs,visit,technical,inquiries)=>w.evaluate(record,{docs,visit,technical,inquiries});
 const docs={land:check(),water:check(),map:check()}, visit=check(), technical=check();
 const all=Object.fromEntries(Array.from(w.reviewKeys(record),k=>[k,check()]));
 assert.equal(result({...docs,land:check('RECEIVED')},visit,technical,all).ready,false);
 assert.equal(result(docs,visit,technical,{}).ready,false);
 assert.equal(result(docs,visit,technical,{...all,waterSetback:check('WAIT')}).ready,false);
 assert.equal(result(docs,visit,technical,{...all,gas:check('NA','')}).ready,false);
 assert.equal(result(docs,visit,technical,{...all,gas:check('NA','عدم شمول آزمون')}).ready,true);
 assert.equal(result(docs,visit,technical,all).ready,true);
 assert.equal(w.aggregateWater({waterSupply:check(),waterSetback:check('WAIT')}),'WAIT');
});
test('prepared status becomes stale if the parcel or capacity changes',()=>{
 const w=get(), record=c(), fp=w.signature(record);
 assert.notEqual(w.signature({...record,count:2500}),fp);
 assert.notEqual(w.signature({...record,landParcel:'قطعه دیگر'}),fp);
 assert.equal(w.signature({...record,history:[{action:'آزمون'}]}),fp);
});
