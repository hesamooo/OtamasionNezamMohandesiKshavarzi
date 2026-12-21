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

test('Rubika follow-up is not written clearance and each utility uses its own draft',()=>{
 const w=get();
 assert.equal(w.utilityTemplate('elec'),'ELECTRIC');
 assert.equal(w.utilityTemplate('gas'),'GAS');
 assert.equal(w.utilityTemplate('waterSetback'),null);
 const follow={status:'WAIT',ref:'',sentNo:'OUT-1',sentDate:'1405/10/01',channel:'روبیکا',followDate:'1405/10/02',nextDate:'1405/10/07'};
 assert.equal(w.validUtilityInquiry('gas',follow),true);
 assert.equal(w.validUtilityInquiry('gas',{...follow,status:'OK',ref:'پیام گروه'}),false);
 assert.equal(w.validUtilityInquiry('gas',{...follow,status:'REJ',ref:'IN-1',replyDate:'1405/10/03',evidence:'rubika'}),false);
 assert.equal(w.validUtilityInquiry('gas',{...follow,status:'OK',ref:'IN-1',replyDate:'1405/10/03',evidence:'written'}),true);
 assert.equal(w.validUtilityInquiry('elec',{status:'NA',ref:'مبنای مستند'}),true);
});
test('structured utility row without written evidence does not complete final review',()=>{
 const w=get(), record=c();
 const docs={land:check(),water:check(),map:check()};
 const all=Object.fromEntries(Array.from(w.reviewKeys(record),k=>[k,check()]));
 const run=(gas)=>w.evaluate(record,{docs,visit:check(),technical:check(),inquiries:{...all,gas}});
 assert.equal(run({status:'OK',ref:'پیام گروه',evidence:'rubika'}).ready,false);
 assert.equal(run({status:'OK',ref:'IN-2',evidence:'written',replyDate:'1405/10/03'}).ready,true);
});

test('default utility letters separate the authority and request a written reply without exposing national ID by default',()=>{
 const src=fs.readFileSync('nezam-customizer.js','utf8');
 const electric=src.match(/  ELECTRIC: \{([\s\S]*?)\n  \},/)?.[1]||'';
 const gas=src.match(/  GAS: \{([\s\S]*?)\n  \},/)?.[1]||'';
 assert.match(electric,/حقوقی برق منطقه‌ای فارس/);
 assert.match(gas,/منطقه ۵ عملیات انتقال گاز/);
 assert.match(electric,/حریم شبکه و خطوط برق/);
 assert.match(gas,/حریم خطوط انتقال گاز/);
 for(const letter of [electric,gas]){
  assert.match(letter,/کتباً/);
  assert.doesNotMatch(letter,/کد ملی|کدملی/);
 }
});
