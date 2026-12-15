import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
const files = file => new URL('../'+file,import.meta.url);
const read = file => readFileSync(files(file),'utf8');
const key='K'.repeat(32), owner='owner@example.invalid', staff='staff@example.invalid', token='a'.repeat(64), line=30000000001111;
const hash = v => createHash('sha256').update(v).digest('hex');
const message={receiveReturnId:1,number:line,mobile:9000000001,receivedDateTime:1797350000,messageText:'مدرک ندارم',privateExtra:'must not leak'};
function fixture(data=[message]) {
  let email=owner, hits=0;
  const props={NEZAM636_ALLOWED_EMAILS:owner+','+staff,SMS_INBOX_OWNERS:owner,SMS_INBOX_ENABLED:'true',SMS_INBOX_LINE:String(line),SMS_INBOX_API_KEY:key};
  const ctx=vm.createContext({
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]})},
    CacheService:{getScriptCache:()=>({get:k=>k==='NEZAM636_SESSION_'+hash(token)?email:null})},
    UrlFetchApp:{fetch(url,o) {
      hits++;
      assert.equal(url,'https://api.sms.ir/v1/receive/latest?count=25');
      assert.equal(o.method,'get');assert.equal(o.headers['x-api-key'],key);assert.equal(o.followRedirects,false);
      return {getResponseCode:()=>200,getContentText:()=>JSON.stringify({status:1,data})};
    }},
  });
  vm.runInContext(read('apps-script/Code.gs')+(existsSync(files('apps-script/OfficeSmsInbox.gs'))?'\n'+read('apps-script/OfficeSmsInbox.gs'):''),ctx);
  ctx.hashText_=hash;ctx.createJsonOutput=x=>JSON.parse(JSON.stringify(x));
  return {props,setEmail(v){email=v},hits:()=>hits,request:(extra={})=>ctx.doPost({postData:{contents:JSON.stringify({
    action:'sync',healthCheck:true,officeSmsInbox:'latest',sessionToken:token,...extra})}})};
}
test('the route reads one bounded batch for an authenticated allowlisted owner and discloses only projected office-line rows',()=>{
  const f=fixture([message,{...message,receiveReturnId:2,number:line+1},{...message},null]);
  assert.deepEqual(f.request().officeSmsInbox?.messages,[{id:'1',mobile:'09000000001',receivedAt:1797350000,text:'مدرک ندارم'}]);
  assert.equal(f.hits(),1);
});
test('no provider call for staff, missing token, disabled config or unsupported inputs',()=>{
  const f=fixture();
  assert.equal(f.request({sessionToken:''}).status,'error');
  f.setEmail(staff);assert.equal(f.request().status,'error');
  f.setEmail(owner);assert.equal(f.request({to:'09000000001'}).status,'error');
  assert.equal(f.request({officeSmsInbox:'send'}).status,'error');
  f.props.SMS_INBOX_ENABLED='false';assert.equal(f.request().status,'error');
  assert.equal(f.hits(),0);
});
test('non-array SMS.ir response is an error, not an empty inbox',()=>{
  assert.equal(fixture({}).request().status,'error');
});
function client() {
  const w={}; const ctx=vm.createContext({window:w,Date,Set});
  if(existsSync(files('nezam-office-sms-inbox.js'))) vm.runInContext(read('nezam-office-sms-inbox.js'),ctx);
  assert.ok(w.NezamOfficeSmsInbox,'inbox exposes pure suggestion functions');
  return w.NezamOfficeSmsInbox;
}
test('missing document takes priority, changing time is only a proposal and unclear text stays in review',()=>{
  const s=client();
  assert.equal(s.intent('وقت دارم اما مدرک رو ندارم'),'document');
  assert.equal(s.intent('هم مدرک ندارم هم وقت ندارم'),'both');
  assert.equal(s.intent('وقت‌ش رو ندارم'),'schedule');
  assert.equal(s.intent('سلام، درخواست دارم'),'review');
  assert.match(s.draft('document'),/^دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶\.\n/);
});
test('case suggestions require a unique matching number and an active case',()=>{
  const s=client(), row={id:'1',mobile:'۰۹۰۰۰۰۰۰۰۰۱',caseStatus:'ACTIVE'};
  assert.equal(s.match('989000000001',[row]).state,'matched');
  assert.equal(s.match('09000000001',[row,{...row,id:'2'}]).state,'ambiguous');
  assert.equal(s.match('09000000002',[row]).state,'new');
  assert.equal(s.match('09000000001',[{...row,caseStatus:'ARCHIVED'}]).state,'inactive');
});
