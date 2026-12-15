import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import vm from 'node:vm';
const script=new URL('../apps-script/ApplicantUploadPortal.gs',import.meta.url), code=new URL('../apps-script/Code.gs',import.meta.url);
const valid=Buffer.from('%PDF-1.4\nmock\n%%EOF').toString('base64');
function fixture(){
  const properties=new Map(Object.entries({APPLICANT_PORTAL_ENABLED:'true',APPLICANT_PORTAL_OWNERS:'owner@example.invalid',APPLICANT_PORTAL_ROOT:'mockroot123456789'}));
  const s={email:'owner@example.invalid',now:Date.parse('2026-12-16T07:00:00Z'),shared:false};
  const fileBag=new Map(),folds=new Map(),owner={getEmail:()=>s.email==='staff@example.invalid'?'owner@example.invalid':s.email};
  function fold(id,parent=null) {
    const files=new Map(); const api={
      getId:()=>id,getSharingAccess:()=>s.shared?'ANYONE':'PRIVATE',getOwner:()=>owner,getEditors:()=>[],getViewers:()=>[],
      getParents:()=>{let n=!!parent;return {hasNext:()=>n,next:()=>{n=false;return parent}};},
      createFolder(){return fold('mock-'+randomUUID(),api);},
      getFiles(){const it=Array.from(files.values());let n=0;return {hasNext:()=>n<it.length,next:()=>it[n++]};},
      getFilesByName(name){return {hasNext:()=>files.has(name)};},
      createFile(blob){const fid="mock-"+randomUUID();const f={getName:()=>blob.name,getId:()=>fid};files.set(blob.name,f);fileBag.set(id,files);return f;}
    };folds.set(id,api);return api;
  }
  const mydrive=fold('MOCKMYDRIVE');fold('mockroot123456789',mydrive);
  const archive=[{id:'A',caseStatus:'ACTIVE',mobile:'09000002345',name:'Not Public',nid:'notpublicnid'},{id:'B',caseStatus:'ACTIVE',mobile:'09000009876'}];
  const cx=vm.createContext({
    Date:class extends Date{static now(){return s.now}},DriveApp:{Access:{PRIVATE:'PRIVATE'},getRootFolder:()=>mydrive,getFolderById:id=>{if(!folds.has(id))throw Error();return folds.get(id);}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>properties.get(k)||null,setProperty:(k,v)=>properties.set(k,v),deleteProperty:k=>properties.delete(k)})},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    Utilities:{getUuid:randomUUID,base64Decode:b64=>Array.from(Buffer.from(b64,'base64')),newBlob:(bytes,type,name)=>({bytes,type,name}),DigestAlgorithm:{SHA_256:'SHA_256'},computeDigest:(_,b)=>Array.from(createHash('sha256').update(Buffer.from(b)).digest())},
  });
  vm.runInContext(readFileSync(code,'utf8')+(existsSync(script)?'\n'+readFileSync(script,'utf8'):''),cx);
  cx.normalizeEmail_=x=>String(x||'').trim().toLowerCase();cx.hashText_=x=>createHash('sha256').update(x).digest('hex');
  cx.requireDocumentAccess_=p=>{if(p.sessionToken!=='valid')throw Error();return s.email;};
  cx.readMasterSyncState_=()=>({record:{storage:{nezam636_unified_cases:JSON.stringify(archive)}}});
  cx.createJsonOutput=x=>JSON.parse(JSON.stringify(x));
  assert.equal(typeof cx.applicantPortalGuest_,'function','applicant upload route exists');
  const post=p=>cx.doPost({postData:{contents:JSON.stringify(p)}});
  const office=(op,x={})=>post({action:'sync',healthCheck:true,applicantPortalOffice:op,caseId:'A',sessionToken:'valid',...x});
  const guest=(op,token,pin,x={})=>post({action:'applicantPortal',applicantPortal:op,token,pin,...x});
  return {office,guest,s,properties,fileBag,archive};
}
test('two case capabilities are isolated and disclose only fixed slots, not personal data',()=>{
  const f=fixture();const a=f.office('issue',{slots:['lease','map']}).data,b=f.office('issue',{caseId:'B',slots:['permit']}).data;
  assert.match(a.token,/^[a-f0-9]{64}$/);
  assert.notEqual(a.token,b.token);
  const ra=f.guest('view',a.token,'2345'),rb=f.guest('view',b.token,'9876');
  assert.deepEqual(ra.data.slots.map(x=>x.id),['lease','map']);
  assert.deepEqual(rb.data.slots.map(x=>x.id),['permit']);
  assert.doesNotMatch(JSON.stringify(ra),/Not Public|notpublicnid|mockroot|09000002345/);
  assert.equal(f.guest('view',a.token,'9876').status,'error');
  assert.equal(f.guest('upload',a.token,'2345',{slot:'permit',base64:valid}).status,'error');
  assert.equal(f.guest('view',a.token,'2345',{caseId:'B'}).status,'error');
});
test('two uploads in different slots retain independent receipts and same content can be retried without duplicates',()=>{
  const f=fixture(),a=f.office('issue',{slots:['lease','map']}).data;
  assert.equal(f.guest('upload',a.token,'2345',{slot:'lease',base64:valid}).data.count,1);
  assert.equal(f.guest('upload',a.token,'2345',{slot:'map',base64:valid}).data.count,1);
  assert.equal(f.guest('upload',a.token,'2345',{slot:'lease',base64:valid}).data.count,1);
  assert.deepEqual(f.guest('view',a.token,'2345').data.slots.map(x=>x.count),[1,1]);
  assert.equal([...f.fileBag.values()][0].size,2);
  assert.ok(f.office('status').data.reviewUrl.startsWith('https://drive.google.com/drive/folders/'));
});
test('rejects executable content, expired or revoked links and a shared Drive location',()=>{
  const f=fixture(),a=f.office('issue',{slots:['lease']}).data;
  assert.equal(f.guest('upload',a.token,'2345',{slot:'lease',base64:Buffer.from('<script>bad</script>').toString('base64')}).status,'error');
  f.s.shared=true;assert.equal(f.guest('upload',a.token,'2345',{slot:'lease',base64:valid}).status,'error');
  f.s.shared=false;f.s.now+=73*3600000;assert.equal(f.guest('view',a.token,'2345').status,'error');
  f.s.now-=73*3600000;assert.equal(f.office('close').status,'success');
  assert.equal(f.guest('view',a.token,'2345').status,'error');
});
test('no staff or disabled capability, no outgoing SMS, no second active link by default',()=>{
  const f=fixture(); assert.equal(f.office('issue',{slots:['lease'],sessionToken:''}).status,'error');
  f.s.email='staff@example.invalid';assert.equal(f.office('issue',{slots:['lease']}).status,'error');
  f.s.email='owner@example.invalid';const a=f.office('issue',{slots:['lease']});
  assert.equal(a.status,'success');assert.equal(f.office('issue',{slots:['map']}).status,'error');
  f.properties.set('APPLICANT_PORTAL_ENABLED','false');assert.equal(f.guest('view',a.data.token,'2345').status,'error');
});

test('office records screening without calling it issuer verification or exposing it to the applicant',()=>{
 const f=fixture(), a=f.office('issue',{slots:['lease']}).data;
 f.guest('upload',a.token,'2345',{slot:'lease',base64:valid});
 const file=f.office('status').data.files[0];
 assert.equal(file.review.state,'pending');
 assert.equal(f.office('review',{fileId:file.id,decision:'replace',reason:'wrong_person'}).status,'success');
 assert.deepEqual(f.office('status').data.files[0].review.state,'replace');
 assert.equal(f.office('review',{fileId:file.id,decision:'verified',reason:'issuer'}).status,'error');
 const b=f.office('issue',{caseId:'B',slots:['map']}).data;
 assert.ok(b.token);
 assert.equal(f.office('review',{caseId:'B',fileId:file.id,decision:'visual_ok'}).status,'error');
 assert.doesNotMatch(JSON.stringify(f.guest('view',a.token,'2345').data),/wrong_person|mock-/);
});
test('clearly blank photos are identified but a faint marking is not automatically rejected',()=>{
 const f=new URL('../applicant-image-check.js',import.meta.url);
 assert.ok(existsSync(f),'local photo checker exists');
 const w={};
 vm.runInNewContext(readFileSync(f,'utf8'),{window:w});
 const canvas=new Uint8ClampedArray(64*64*4).fill(255);
 assert.equal(w.NezamUploadImageCheck.isClearlyBlank(canvas),true);
 canvas[9*4]=238;canvas[9*4+1]=238;canvas[9*4+2]=238;
 assert.equal(w.NezamUploadImageCheck.isClearlyBlank(canvas),false);
});
