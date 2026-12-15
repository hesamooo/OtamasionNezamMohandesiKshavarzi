import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const file=new URL('../apps-script/OfficeSmsSend.gs',import.meta.url);
function fixture(){
  const props=new Map(Object.entries({SMS_OUTBOUND_ENABLED:'true',SMS_INBOX_OWNERS:'owner@example.invalid',SMS_INBOX_LINE:'500000000000011',SMS_INBOX_API_KEY:'T'.repeat(30)}));
  const sender={email:'owner@example.invalid',now:Date.parse('2026-12-16T06:30:00Z'),fail:false};
  const archive={task:{id:'T-1',caseId:'C-1',cat:'یادآوری به متقاضی',status:'در حال پیگیری',due:'۱۴۰۵/۰۹/۳۰'},patient:{id:'C-1',caseStatus:'ACTIVE',mobile:'۰۹۰۰۰۰۰۰۰۰۱',nid:'private'},others:[]};
  const calls=[];
  const c=vm.createContext({Date:class extends Date{static now(){return sender.now}},Intl,
    normalizeEmail_:s=>String(s).trim().toLowerCase(),requireDocumentAccess_:p=>{if(p.sessionToken!=='valid')throw Error();return sender.email;},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    readMasterSyncState_:()=>({record:{storage:{nezam636_tasks:JSON.stringify([archive.task]),nezam636_unified_cases:JSON.stringify([archive.patient,...archive.others])}}}),
    hashText_:s=>createHash('sha256').update(s).digest('hex'),
    UrlFetchApp:{fetch(url,options){calls.push({url,options});if(sender.fail)throw Error();return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({status:1,data:{messageIds:[301]}})};}}});
  if(existsSync(file))vm.runInContext(readFileSync(file,'utf8'),c);
  assert.equal(typeof c.officeSmsSend_,'function','the outbound route must exist');
  const act=(op,extra={})=>JSON.parse(JSON.stringify(c.officeSmsSend_({action:'sync',healthCheck:true,sessionToken:'valid',officeSmsSend:op,taskId:'T-1',...extra})));
  return {act,archive,calls,props,sender};
}
test('preview reads the matched server task and masks recipient without sending',()=>{
  const f=fixture(), r=f.act('preview');
  assert.equal(r.last4,'0001');assert.match(r.text,/۱۴۰۵\/۰۹\/۳۰/);
  assert.doesNotMatch(JSON.stringify(r),/09000000001|private/);assert.equal(f.calls.length,0);
});
test('outbound verifies operator, explicit enable flag, and rejects arbitrary destinations',()=>{
  const f=fixture();
  assert.throws(()=>f.act('preview',{sessionToken:''})); f.sender.email='staff@example.invalid';
  assert.throws(()=>f.act('preview')); f.sender.email='owner@example.invalid';
  assert.throws(()=>f.act('preview',{mobile:'09000000003'}));f.props.set('SMS_OUTBOUND_ENABLED','false');
  assert.throws(()=>f.act('preview')); assert.equal(f.calls.length,0);
});
test('stale preview and shared recipient both stop before sending',()=>{
  const f=fixture(), r=f.act('preview');
  f.archive.patient.mobile='09000000003';
  assert.throws(()=>f.act('send',{quote:r.quote}));
  f.archive.others.push({id:'C-2',caseStatus:'ACTIVE',mobile:'09000000003'});
  assert.throws(()=>f.act('preview'));assert.equal(f.calls.length,0);
});
test('approved case sends one fixed message once and exposes accepted, not delivered',()=>{
  const f=fixture(), r=f.act('preview');
  assert.deepEqual(f.act('send',{quote:r.quote}),{state:'accepted'});
  assert.equal(f.act('preview').state,'accepted');
  assert.throws(()=>f.act('send',{quote:r.quote}));
  assert.equal(f.calls.length,1);
  const call=f.calls[0];assert.equal(call.url,'https://api.sms.ir/v1/send/bulk');
  assert.equal(call.options.followRedirects,false);
  assert.deepEqual(JSON.parse(call.options.payload),{lineNumber:500000000000011,mobiles:['09000000001'],messageText:r.text});
});
test('uncertain transport leaves a durable reservation and blocks retries',()=>{
  const f=fixture(), r=f.act('preview');
  f.sender.fail=true;assert.deepEqual(f.act('send',{quote:r.quote}),{state:'uncertain'});
  f.sender.fail=false;assert.throws(()=>f.act('send',{quote:r.quote}));assert.equal(f.calls.length,1);
});
test('night, closed records, and completed tasks do not send',()=>{
  const f=fixture(), r=f.act('preview');
  f.sender.now=Date.parse('2026-12-16T19:30:00Z');
  assert.throws(()=>f.act('send',{quote:r.quote}));
  f.archive.patient.caseStatus='CLOSED';assert.throws(()=>f.act('preview'));
  f.archive.patient.caseStatus='ACTIVE';f.archive.task.status='انجام شده';assert.throws(()=>f.act('preview'));
  assert.equal(f.calls.length,0);
});
test('duplicate calendar entries for a case and day cannot send twice',()=>{
  const f=fixture(), q=f.act('preview');
  f.act('send',{quote:q.quote});
  f.archive.task.id='T-2';
  assert.equal(f.act('preview',{taskId:'T-2'}).state,'accepted');
  assert.equal(f.calls.length,1);
});
test('six-attempt quota and invalid dates stop before contacting the provider',()=>{
  const f=fixture(), q=f.act('preview');
  f.props.set('OFFICE_SMS_DAILY_QUOTA',JSON.stringify({day:'2026-12-16',count:6}));
  assert.throws(()=>f.act('send',{quote:q.quote}));
  f.archive.task.due='۱۴۰۵/۰۹/۳۱';assert.throws(()=>f.act('preview'));
  assert.equal(f.calls.length,0);
});
