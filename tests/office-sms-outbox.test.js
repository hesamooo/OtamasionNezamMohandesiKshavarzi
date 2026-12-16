import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=readFileSync('apps-script/OfficeSmsOutbox.gs','utf8');
const mobile='09000000001';
function setup(){
  const props={SMS_OUTBOX_ENABLED:'true',SMS_OUTBOX_OWNERS:'demo@example.invalid',SMS_OUTBOX_LINE:'123456',
    SMS_OUTBOX_API_KEY:'X'.repeat(32)};
  const cases=[{id:'one',caseStatus:'ACTIVE',mobile:'+۹۸۹۰۰۰۰۰۰۰۰۱'}];
  const calls=[];
  let locked=false;
  const sandbox={
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>{props[k]=v;}})},
    LockService:{getScriptLock:()=>({tryLock:()=>locked?false:(locked=true),releaseLock:()=>{locked=false;}})},
    requireDocumentAccess_:p=>{if(p.sessionToken!=='mock')throw Error();return 'demo@example.invalid';},
    normalizeEmail_:s=>s.trim(),hashText_:s=>createHash('sha256').update(s).digest('hex'),
    findMasterSyncRecord_:r=>r,readDatabaseSnapshot_:()=>({storage:{nezam636_unified_cases:JSON.stringify(cases)}}),
    UrlFetchApp:{fetch:(url,opts)=>{
      calls.push({url,opts});
      if(opts.method==='post')assert.match(props.SMS_OUTBOX_LOG,/ref/);
      if(sandbox.timeout)throw Error();
      const data=opts.method==='post'?{messageIds:[42]}:{messageId:42,lineNumber:123456,mobile:sandbox.wrong?'09000000002':mobile,deliveryState:1};
      return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({status:1,data})};
    }}
  };
  vm.runInNewContext(source,sandbox);
  const base={action:'sync',healthCheck:true,sessionToken:'mock',caseId:'one',mobile};
  const send={officeSmsOutbox:'send',text:'آزمون محرمانه',requestId:'a'.repeat(32)};
  const request=p=>sandbox.officeSmsOutbox_({...base,...p});
  return {props,cases,request,calls,send,sandbox};
}
test('outbox limits recipients to one unambiguous synced active record and checks access',()=>{
  const {request,send,props,cases,calls}=setup();
  for(const patch of [{mobile:'09000000002'},{caseId:'two'},{text:''},{text:'x'.repeat(481)},{requestId:'?'},
    {sessionToken:''},{ownerSmsTest:'send'}])assert.throws(()=>request({...send,...patch}));
  for(const k of Object.keys(props)){
    const old=props[k];props[k]='';assert.throws(()=>request(send));props[k]=old;
  }
  cases.push({...cases[0],id:'two'});assert.throws(()=>request(send));cases.pop();
  cases[0].isDraft=true;assert.throws(()=>request(send));
  cases[0].isDraft=false;cases[0].caseStatus='CLOSED';assert.throws(()=>request(send));
  assert.equal(calls.length,0);
});
test('using the inbox requires separate opt-in and an enabled inbox, never pilot settings',()=>{
  const {request,send,props,calls,sandbox}=setup();
  for(const name of ['OWNERS','LINE','API_KEY']) {
    props['SMS_INBOX_'+name]=props['SMS_OUTBOX_'+name]; delete props['SMS_OUTBOX_'+name];
  }
  props.SMS_INBOX_ENABLED='true'; props.SMS_TEST_ENABLED='true';
  assert.throws(()=>request(send));
  props.SMS_OUTBOX_ENABLED='inbox';props.SMS_INBOX_ENABLED='false';
  assert.throws(()=>request(send));
  props.SMS_INBOX_ENABLED='true';
  assert.equal(request({officeSmsOutbox:'history'}).state,'ready');
  assert.equal(calls.length,0);
  sandbox.getAllowedEmails_=()=>['demo@example.invalid'];
  sandbox.UrlFetchApp.fetch=(url,opts)=>{
    assert.match(url,/receive\/live/);assert.equal(opts.method,'get');
    return {getResponseCode:()=>200,getContentText:()=>'{"status":1,"data":[]}'};
  };
  sandbox.verifyOfficeSmsPanel();
});
test('outbox reserves before sending, suppresses replays and verifies delivery identity',()=>{
  const {request,send,props,calls,sandbox}=setup();
  assert.equal(request({officeSmsOutbox:'history'}).state,'ready');
  assert.equal(calls.length,0);
  assert.equal(request(send).state,'accepted');
  assert.equal(request(send).state,'duplicate');
  assert.equal(request({...send,requestId:'b'.repeat(32)}).state,'duplicate');
  assert.equal(calls.length,1);
  assert.equal(calls[0].url,'https://api.sms.ir/v1/send/bulk');
  assert.deepEqual(JSON.parse(calls[0].opts.payload),{lineNumber:123456,mobiles:[mobile],messageText:send.text});
  assert.equal(calls[0].opts.followRedirects,false);
  assert.doesNotMatch(props.SMS_OUTBOX_LOG,/09000000001|محرمانه|demo@|XXXXXXXX/);
  const check={officeSmsOutbox:'delivery',requestId:send.requestId};
  sandbox.wrong=true;assert.throws(()=>request(check));
  sandbox.wrong=false;assert.equal(request(check).entries[0].delivery,1);
  assert.equal(calls.at(-1).url,'https://api.sms.ir/v1/send/42');
});
test('an uncertain response does not trigger a retry, and hourly limits apply',()=>{
  const {request,send,calls,sandbox}=setup();
  sandbox.timeout=true;
  assert.equal(request(send).state,'unknown');
  assert.equal(request(send).state,'duplicate');
  assert.equal(calls.length,1);
  sandbox.timeout=false;
  for(let i=1;i<=4;i++)assert.equal(request({...send,requestId:String(i).repeat(32),text:'پیام '+i}).state,i===4?'limit':'accepted');
  assert.equal(calls.length,4);
});
