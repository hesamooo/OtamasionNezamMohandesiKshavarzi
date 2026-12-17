import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
try {
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width:1440,height:960}});
  page.setDefaultTimeout(5000);
  const errors=[], writes=[], url='http://localhost:6360';
  const storage={
    nezam636_unified_cases:JSON.stringify([{id:'C1',name:'آزمایشی',code:'TEST-۱'}]),
    nezam636_letters:'[]',nezam636_tasks:'[]',
    nezam636_deletion_manifest_v1:JSON.stringify({cases:[{id:'DELETED'}],letters:[]})
  };
  let remote=[{_type:'FULL_STORAGE_SYNC',updatedAt:100,storage}];
  let approve=false;
  page.on('pageerror',error=>errors.push(error.message));
  page.on('dialog',d=>approve ? d.accept() : d.dismiss());
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin===url){
      const name=u.pathname.slice(1)||'index.html';
      if(!/^[\w.-]+$/.test(name))return route.abort();
      return route.fulfill({body:await readFile(name),contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html; charset=utf-8'});
    }
    if(route.request().method()!=='POST')return route.abort();
    const p=route.request().postDataJSON();
    if(p.action==='sync'&&!p.healthCheck){writes.push(p.fullDatabase);remote=[p.fullDatabase];}
    return route.fulfill({json:{apiVersion:2,success:true,status:'success',data:remote}});
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-session'));
  await page.goto(url);
  await page.waitForFunction(()=>window.__nezamDriveReady && document.body.classList.contains('kh-ready'));
  const count=()=>page.evaluate(()=>[casesDB.length,lettersDB.length,tasksDB.length]);
  assert.deepEqual(await count(),[1,0,0]);
  assert.equal(await page.evaluate(()=>canRecoverOfficeRecords()),true);
  // Fail after several successful writes, then check all old bytes and the dirty marker.
  assert.deepEqual(await page.evaluate(()=>{
    const check=()=>JSON.stringify(Object.entries(localStorage).sort());
    const before=check(), orig=Storage.prototype.setItem;
    let hits=0;
    Storage.prototype.setItem=function(k,v){
      if(k==='nezam636_tasks'){hits++;throw new DOMException('full','QuotaExceededError');}
      orig.call(this,k,v);
    };
    casesDB.push({id:'TEMP',name:'test'});
    lettersDB.push({id:'L1'});tasksDB.push({id:'T1'});
    const results=[saveAllDB(),before===check(),officeStorageMatches(),flushInMemoryStateToLocalStorage(),before===check(),hits];
    casesDB.pop();lettersDB.pop();tasksDB.pop();
    Storage.prototype.setItem=orig;
    return results;
  }),[false,true,true,false,true,2]);
  await page.click('#office-recovery-open');
  const send=async data=>page.setInputFiles('#office-import',{name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
  const wait=word=>page.waitForFunction(w=>document.getElementById('office-review').textContent.includes(w),word);
  const file={version:'636-PRO-V3',casesDB:[
    {id:'C1',name:'never replace'}, {id:'C2',name:'test 2',code:'B2'},
    {id:'DELETED',name:'deleted'}, {id:'C3',name:'collision',code:'test-1'},
    {id:'C4',name:'<img src=x>'}
  ],lettersDB:[{id:'L1',caseId:'C2',type:'IN',registryNo:'L-1'}],tasksDB:[{id:'T1',caseId:'C2',title:'test task'}]};
  for(const invalid of [{casesDB:[]},{...file,tasksDB:{}},{...file,lettersDB:[{id:'1'},{id:1}]}]){
    await send(invalid);
    await wait('نامعتبر');
    assert.equal(await page.isVisible('#office-apply'),false);
  }
  await send(file);
  await page.click('#office-apply');
  assert.deepEqual(await count(),[1,0,0]);
  assert.equal(writes.length,0);
  approve=true;
  const snapshot=[{...remote[0],storage:{...storage,nezam636_unified_cases:JSON.stringify(file.casesDB),
    nezam636_tasks:JSON.stringify(file.tasksDB),nezam636_letters:JSON.stringify(file.lettersDB)}}];
  await send(snapshot);
  await wait('کنار گذاشته');
  const downloaded=page.waitForEvent('download');
  await page.click('#office-apply');
  const before=JSON.parse(await readFile(await (await downloaded).path(),'utf8'));
  assert.equal(before.casesDB.length,1);
  assert.deepEqual(await count(),[2,1,1]);
  assert.equal(await page.evaluate(()=>casesDB[0].name),'آزمایشی');
  await page.waitForFunction(()=>Number(localStorage.getItem('__gdrive_sync_ts'))>100 && !localStorage.getItem('__gdrive_local_change_ts'));
  assert.equal(writes.length,1);
  const current=remote[0];
  const local=()=>page.evaluate(()=>['nezam636_unified_cases','nezam636_letters','nezam636_tasks','__gdrive_sync_ts'].map(k=>localStorage.getItem(k)));
  const original=await local();
  for(const bad of [{nezam636_tasks:'{}'},{nezam636_letters:'[{"id":"A"},{"id":"A"}]'},{nezam636_deletion_manifest_v1:'{}'}]){
    remote=[{...current,updatedAt:current.updatedAt+1,storage:{...current.storage,...bad}}];
    await page.evaluate(()=>loadFromDriveOnStartup(true));
    assert.deepEqual(await local(),original);
  }
  assert.deepEqual(errors,[]);
  console.log('OK: rollback, quota, preview, cancel, deletions, duplicate IDs, safe additions, download, verified sync and corrupt remote.');
} finally { await browser.close(); }
