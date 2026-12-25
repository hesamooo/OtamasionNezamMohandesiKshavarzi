import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync('nezam-regulatory-case.js','utf8');
const core=fs.readFileSync('nezam-core.js','utf8');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const specs=vm.runInNewContext(section(core,'var DEFAULT_ACT_SPECS','var ACT_SPECS =')+'\nDEFAULT_ACT_SPECS');
const checklists=vm.runInNewContext(section(core,'var DEFAULT_DOC_CHECKLISTS','var DOC_CHECKLISTS =')+'\nDEFAULT_DOC_CHECKLISTS');
function fixture(activity,stage,action,project='SYNTHETIC',status='ACTIVE'){
 const c={id:'SYNTHETIC',project,actType:activity,mainGroup:specs[activity].mainGroup,
   status,count:200,regulatoryProfile:{permitGuide:{permitStage:stage,requestType:action,formFileId:'OLD-SYN',documents:[{code:'OLD',mandatory:true}]}}};
 const nodes={'nrc-document-list':{innerHTML:''},'nrc-pilot-advisory':{innerHTML:'',hidden:true}};
 let activeCase=c;
 const calls=[];const deny=()=>{calls.push('DENIED');throw Error('NO_NETWORK_OR_WRITE')};
 const window={ACT_SPECS:specs,DOC_CHECKLISTS:checklists,getActiveCase:()=>activeCase,saveAllDB:deny,syncAllDataToDrive:deny,NezamDriveDocuments:{uploadFiles:deny}};
 vm.runInNewContext(source.replace('window.NezamRegulatoryRules = {','window.__test={docListForCase,currentRequest,renderDocuments,render};window.NezamRegulatoryRules = {'),{
  window,document:{readyState:'loading',addEventListener(){},getElementById:id=>nodes[id]||null},fetch:deny,saveAllDB:deny
 });
 return {c,nodes,calls,api:window.__test,deselect(){activeCase=null;window.__test.render(null);return nodes['nrc-pilot-advisory']},render(){window.__test.renderDocuments(c);return nodes['nrc-pilot-advisory']}};
}
test('G3: advisory panel separates water supply from boundary and technical contract from presence for each renewal stage',()=>{
 for(const stage of ['establishment','operation']){
  const f=fixture('greenhouse_veg',stage,'renewal');
  const initial=JSON.stringify(f.c);
  const docs=JSON.stringify(f.api.docListForCase(f.c));
  const panel=f.render();
  assert.equal(panel.hidden,false);assert.match(panel.innerHTML,/تأمین آب/);assert.match(panel.innerHTML,/حریم آب/);
  assert.match(panel.innerHTML,/قرارداد/);assert.match(panel.innerHTML,/حضور/);
  assert.match(panel.innerHTML,/کاربرگ.*تأیید نشده/);
  assert.match(panel.innerHTML,/فاقد اثر/);assert.doesNotMatch(panel.innerHTML,/<(input|button|select|textarea)|data-nrc-doc-check/);
  assert.equal(JSON.stringify(f.api.docListForCase(f.c)),docs);
  assert.equal(JSON.stringify(f.c),initial);assert.deepEqual(f.calls,[]);
 }
});
test('D1/P2 review provides independent facts and uncertainty without creating an official title or changing old record',()=>{
 const rural=fixture('sheep_high','existing_operation','issue','دامداری روستایی یا صنعتی','APPROVED');
 const original=JSON.stringify(rural.c), request=JSON.stringify(rural.api.currentRequest(rural.c)), docs=JSON.stringify(rural.api.docListForCase(rural.c));
 const panel=rural.render();
 assert.equal(panel.hidden,false);assert.match(panel.innerHTML,/تعداد کل/);assert.match(panel.innerHTML,/مولد/);assert.match(panel.innerHTML,/مساحت/);
 assert.match(panel.innerHTML,/عنوان.*احراز نشده/);
 assert.equal(JSON.stringify(rural.api.currentRequest(rural.c)),request);assert.equal(JSON.stringify(rural.api.docListForCase(rural.c)),docs);
 assert.equal(JSON.stringify(rural.c),original);
 for(const [activity,title] of [['pharmacy','داروخانه'],['clinic_plant','کلینیک']]){
  const f=fixture(activity,'operation','renewal');
  const panel=f.render();assert.equal(panel.hidden,false);assert.match(panel.innerHTML,new RegExp(title));
  for(const word of ['صلاحیت','حضور','اعتبار'])assert.ok(panel.innerHTML.includes(word));
  assert.doesNotMatch(panel.innerHTML,/<(input|button|select|textarea)|data-nrc-doc-check/);assert.deepEqual(f.calls,[]);
 }
});
test('legacy paths unaffected, stale panel clears on case change and no ordinary issue receives renewal guidance',()=>{
 const f=fixture('greenhouse_veg','operation','renewal');
 assert.equal(f.render().hidden,false);
 for(const [act,stage,action,project] of [['greenhouse_veg','existing_operation','issue','گلخانه'],['greenhouse_veg','establishment','issue','گلخانه'],['mushroom_button','operation','renewal','قارچ'],['sheep_high','establishment','issue','دامداری صنعتی'],['pharmacy','operation','operation','داروخانه']]){
  const other=fixture(act,stage,action,project);
  Object.assign(f.c,other.c);const before=JSON.stringify(f.c);
  const panel=f.render();assert.equal(panel.hidden,true);assert.equal(panel.innerHTML,'');
  assert.equal(JSON.stringify(f.c),before);assert.deepEqual(f.calls,[]);
 }
});

test('deselection clears prior advisory without writes or network',()=>{
 const f=fixture('greenhouse_veg','operation','renewal');
 assert.equal(f.render().hidden,false);
 const before=JSON.stringify(f.c);const panel=f.deselect();
 assert.equal(panel.hidden,true);assert.equal(panel.innerHTML,'');
 assert.equal(JSON.stringify(f.c),before);assert.deepEqual(f.calls,[]);
});
