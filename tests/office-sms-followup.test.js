import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
const src=readFileSync(new URL('../nezam-office-sms-inbox.js',import.meta.url),'utf8');
const m={mobile:'09000000001',receivedAt:1797350000,text:'مدرک ندارم'};
const active={id:'case-1',mobile:m.mobile,caseStatus:'ACTIVE'};
function fixture(){
  let saved='[]',calls=0,token='session',fail=false,unreadable=false,manifest=null,onSave=null;
  const w={casesDB:[active],tasksDB:[],NezamDriveDocuments:{getAccessKey:()=>token,smsOutbox(){throw new Error('outbound prohibited')}},
    NezamOfficeCalendar:{keyAt:()=> '1405/10/04'},localStorage:{getItem:k=>{if(unreadable)throw new Error('unreadable');return k==='nezam636_tasks'?saved:manifest;}},
    saveAllDB(){calls++;if(onSave){const h=onSave;onSave=null;h();}if(fail)return false;saved=JSON.stringify(w.tasksDB);return true;}};
  vm.runInContext(src,vm.createContext({window:w,crypto:webcrypto,TextEncoder,Date,Set}));
  return {w,api:w.NezamOfficeSmsInbox,calls:()=>calls,fail:()=>{fail=true;},logout:()=>{token='';},setUnreadable:v=>{unreadable=v;},setPersisted:rows=>{saved=JSON.stringify(rows);},tombstone:()=>{manifest=JSON.stringify({cases:[{id:'case-1'}],letters:[]});},onSave:fn=>{onSave=fn;},persisted:()=>JSON.parse(saved)};
}
test('unique active SMS creates only one existing-schema follow-up, even when two requests race or reload',async()=>{
  const f=fixture(), args=[m,'case-1','session'];
  const answers=await Promise.all([f.api.registerFollowup(...args),f.api.registerFollowup(...args)]);
  assert.deepEqual(answers.sort(),['duplicate','saved']);
  assert.equal(f.w.tasksDB.length,1); assert.equal(f.calls(),1);
  const t=f.w.tasksDB[0];
  assert.match(t.id,/^T-SMS-[a-f0-9]{64}$/); assert.equal(t.caseId,'case-1');assert.equal(t.due,'1405/10/04');
  assert.deepEqual(Object.keys(t).sort(),['assignee','caseId','cat','due','id','status','title']);
  assert.ok(!JSON.stringify(t).includes(m.mobile)&&!JSON.stringify(t).includes(m.text));
  f.w.tasksDB=JSON.parse(JSON.stringify(f.w.tasksDB));
  assert.equal(await f.api.registerFollowup(...args),'duplicate');assert.equal(f.calls(),1);
});
test('distinct received time produces distinct tasks',async()=>{
  const f=fixture(); assert.equal(await f.api.registerFollowup(m,'case-1','session'),'saved');
  assert.equal(await f.api.registerFollowup({...m,receivedAt:m.receivedAt+1},'case-1','session'),'saved'); assert.equal(f.w.tasksDB.length,2);
});
test('ambiguous, inactive, mismatched or session-raced associations never create a task',async()=>{
  for(const cases of [[active,{...active,id:'other'}],[{...active,caseStatus:'ARCHIVED'}],[{...active,id:'other'}],[]]){
    const f=fixture(); f.w.casesDB=cases;assert.equal(await f.api.registerFollowup(m,'case-1','session'),'mismatch');assert.equal(f.calls(),0);
  }
  const f=fixture(); const p=f.api.registerFollowup(m,'case-1','session'); f.logout();assert.equal(await p,'mismatch');assert.equal(f.calls(),0);
});
test('failed save rolls back only its own row, returns failed, leaves earlier unrelated tasks',async()=>{
  const f=fixture();const existing={id:'T-existing'};f.w.tasksDB.push(existing);f.fail();
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'failed');assert.equal(f.w.tasksDB.length,1);assert.equal(f.w.tasksDB[0],existing);
});
test('unknown storage never becomes a successful duplicate from memory alone',async()=>{
  const f=fixture();
  f.onSave(()=>{f.setUnreadable(true);f.fail();});
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  f.setUnreadable(false);
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  assert.equal(f.persisted().length,0);
  assert.equal(f.calls(),1);
});
test('duplicate requires same-case persisted task, not just an in-memory task',async()=>{
  const f=fixture();const id=await f.api.followupId(m);
  f.w.tasksDB=[{id,caseId:'case-1'}];
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  f.setPersisted([{id,caseId:'other'}]);
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'mismatch');
  f.setPersisted([{id,caseId:'case-1'}]);
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'duplicate');
  assert.equal(f.calls(),0);
});
test('tombstoned case cannot create a follow-up even if memory still says active',async()=>{
  const f=fixture();f.tombstone();
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'mismatch');
  assert.equal(f.calls(),0);assert.equal(f.persisted().length,0);
});
test('case deleted during save rolls back the new persisted task before reporting mismatch',async()=>{
  const f=fixture(); f.onSave(()=>{f.tombstone();f.w.casesDB=[];});
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'mismatch');
  assert.equal(f.calls(),2);assert.equal(f.persisted().length,0);assert.equal(f.w.tasksDB.length,0);
});
test('logout during failed save cleans up only the known absent newly-created object',async()=>{
  const f=fixture(), other={id:'T-existing'};
  f.w.tasksDB.push(other);f.setPersisted([other]);
  f.onSave(()=>{f.logout();f.fail();});
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  assert.equal(f.w.tasksDB.length,1);assert.equal(f.w.tasksDB[0],other);
  assert.deepEqual(f.persisted(),[other]);
});
test('logout during save with unknown persistence retains the new row for review, never force-deletes',async()=>{
  const f=fixture();
  f.onSave(()=>{f.logout();f.setUnreadable(true);f.fail();});
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  assert.equal(f.w.tasksDB.length,1);
});
test('failed tombstone compensation preserves persisted and unrelated data and requires review',async()=>{
  const f=fixture(), other={id:'T-unrelated'};
  f.w.tasksDB.push(other);f.setPersisted([other]);
  f.onSave(()=>{f.tombstone();f.w.casesDB=[];f.onSave(()=>f.fail());});
  assert.equal(await f.api.registerFollowup(m,'case-1','session'),'unknown');
  assert.equal(f.calls(),2);assert.equal(f.persisted().length,2);assert.equal(f.w.tasksDB.length,2);
  assert.equal(f.api.followupState(m,await f.api.followupId(m),'case-1'),'mismatch');
  for(const state of ['unknown','mismatch']){
    assert.equal(f.api.followupBadge(state),'پیگیری نیازمند بررسی');
  }
  assert.equal(f.api.followupBadge('saved'),'پیگیری محلی ثبت شده');
});

test('actual inbox entry point: manual click only, local confirmation not Drive, reread deduplicates and logout clears', async()=>{
  const f=fixture(), listeners={};
  function node(tag){
    return {tag,children:[],textContent:'',hidden:false,disabled:false,style:{},events:{},
      append(...nodes){this.children.push(...nodes);},replaceChildren(...nodes){this.children=nodes;},
      setAttribute(){},addEventListener(type,fn){this.events[type]=fn;},focus(){},
      click(){if(!this.disabled&&this.events.click)return this.events.click();}};
  }
  const panel=node('section'), nav=node('button');
  f.w.document={getElementById:id=>id==='office-sms-inbox'?panel:id==='nav-btn-office'?nav:null,
    createElement:node,addEventListener:(type,fn)=>{listeners[type]=fn;}};
  f.w.addEventListener=(type,fn)=>{listeners[type]=fn;};
  let reads=0;
  f.w.NezamDriveDocuments.readSmsInbox=async()=>{reads++;return [m];};
  // Actual module installs the same DOMContentLoaded listener as index.html.
  vm.runInContext(src,vm.createContext({window:f.w,crypto:webcrypto,TextEncoder,Date,Set,Intl}));
  listeners.DOMContentLoaded();
  nav.click();
  const nodes=(root)=>[root,...root.children.flatMap(nodes)];
  const button=(label)=>nodes(panel).find(x=>x.tag==='button'&&x.textContent===label);
  const waitFor=async(predicate)=>{for(let i=0;i<100;i++){if(predicate())return;await new Promise(r=>setTimeout(r,5));}assert.fail('UI did not settle');};
  await button('خواندن پیامک‌های دریافتی').click();
  await waitFor(()=>button('ثبت پیگیری در کارتابل دفتر')&&!button('ثبت پیگیری در کارتابل دفتر').disabled);
  assert.equal(reads,1);assert.equal(f.calls(),0);assert.equal(f.persisted().length,0);
  await button('ثبت پیگیری در کارتابل دفتر').click();
  assert.equal(f.calls(),1);assert.equal(f.persisted().length,1);
  assert.ok(button('پیگیری محلی ثبت شده')?.disabled);
  assert.ok(nodes(panel).some(n=>/Drive.*هنوز تأیید نشده/.test(n.textContent)));
  assert.ok(!JSON.stringify(f.persisted()).includes(m.mobile)&&!JSON.stringify(f.persisted()).includes(m.text));
  await button('خواندن پیامک‌های دریافتی').click();
  await waitFor(()=>button('پیگیری محلی ثبت شده'));
  assert.ok(button('پیگیری محلی ثبت شده').disabled);assert.equal(f.calls(),1);
  assert.ok(nodes(panel).some(n=>/Drive مستقل است/.test(n.textContent)));
  f.logout();listeners['nezam-session-cleared']();
  assert.equal(panel.hidden,true);assert.ok(!nodes(panel).some(x=>x.textContent===m.text));
});
