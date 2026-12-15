// Scoped upload-only intake for Office 636. This must remain disabled until a private
// standalone My Drive folder is provisioned and verified with two fictional cases.
const APPLICANT_PORTAL_SLOTS_ = Object.freeze({
  lease: "اجاره‌نامهٔ محل فعالیت", ownership: "مدرک مالکیت", map: "نقشه یا کروکی محل",
  permit: "مجوز یا پروانه", inquiry: "پاسخ استعلام", receipt: "رسید پرداخت",
  identity: "مدرک هویتی درخواستی", other: "مدرک تکمیلی درخواستی"
});
const APPLICANT_PORTAL_REVIEW_REASONS_ = [
  "blank","unreadable","wrong_person","wrong_document","incomplete","expired","suspect"
];
const APPLICANT_PORTAL_FILE_LIMIT_ = 10 * 1024 * 1024;
const APPLICANT_PORTAL_MAX_PER_SLOT_ = 4;
const APPLICANT_PORTAL_MAX_TOTAL_ = 16;
const APPLICANT_PORTAL_TTL_ = 72 * 3600000;

function applicantPortalSettings_() {
  const props = PropertiesService.getScriptProperties();
  const rootId = props.getProperty("APPLICANT_PORTAL_ROOT");
  if (props.getProperty("APPLICANT_PORTAL_ENABLED") !== "true" || !/^[\w-]{10,150}$/.test(rootId || "")) throw new Error();
  return {props, rootId};
}
function applicantPortalLocked_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(2500)) throw new Error();
  try { return fn(); } finally { lock.releaseLock(); }
}
function applicantPortalFields_(p, fields) {
  if (!p || Object.keys(p).some(k=>!fields.includes(k))) throw new Error();
}
function applicantPortalPrivate_(folder) {
  const owner = folder.getOwner();
  const email = owner && normalizeEmail_(owner.getEmail());
  if (folder.getSharingAccess() !== DriveApp.Access.PRIVATE || !email ||
      folder.getEditors().concat(folder.getViewers()).some(u=>normalizeEmail_(u.getEmail())!==email)) throw new Error();
}
function applicantPortalChildOf_(folder, id) {
  const parents=folder.getParents();
  return parents.hasNext() && parents.next().getId()===id && !parents.hasNext();
}
function applicantPortalRoot_(settings) {
  const root=DriveApp.getFolderById(settings.rootId);
  applicantPortalPrivate_(root);
  if (!applicantPortalChildOf_(root,DriveApp.getRootFolder().getId())) throw new Error();
  return root;
}
function applicantPortalFolder_(settings,grant) {
  const root=applicantPortalRoot_(settings), folder=DriveApp.getFolderById(grant.folderId);
  if (!applicantPortalChildOf_(folder,root.getId())) throw new Error();
  applicantPortalPrivate_(folder);
  return folder;
}
function applicantPortalDigits_(v) {
  return String(v == null ? "" : v).replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632)));
}
function applicantPortalMobile_(value) {
  let n=applicantPortalDigits_(value).replace(/[\s()-]/g,"");
  if (/^9\d{9}$/.test(n)) n="0"+n;
  n=n.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,"0");
  return /^09\d{9}$/.test(n)?n:"";
}
function applicantPortalCase_(caseId) {
  const master=readMasterSyncState_();
  const raw=master.record && master.record.storage && master.record.storage.nezam636_unified_cases;
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows))throw new Error();
  const matches=rows.filter(r=>r&&String(r.id)===caseId);
  if(matches.length!==1||matches[0].isDraft||matches[0].caseStatus!=="ACTIVE")throw new Error();
  const mobile=applicantPortalMobile_(matches[0].mobile);
  if(!mobile||rows.filter(r=>r&&applicantPortalMobile_(r.mobile)===mobile).length!==1)throw new Error();
  return mobile;
}
function applicantPortalCounts_(folder,slots) {
  const counts=Object.create(null);
  slots.forEach(k=>{counts[k]=0;});
  let total=0;
  const it=folder.getFiles();
  while (it.hasNext()) {
    const m=/^DOC-([a-z]+)-[a-f0-9]{64}\.(pdf|jpg|png|webp)$/.exec(it.next().getName());
    if(!m || !Object.prototype.hasOwnProperty.call(counts,m[1]))throw new Error();
    counts[m[1]]++;total++;
    if(total>APPLICANT_PORTAL_MAX_TOTAL_ || counts[m[1]]>APPLICANT_PORTAL_MAX_PER_SLOT_)throw new Error();
  }
  return {slots:slots.map(id=>({id,label:APPLICANT_PORTAL_SLOTS_[id],count:counts[id]})),total};
}

function applicantPortalReviewFiles_(folder,grantKey,props) {
  const files=[],it=folder.getFiles();
  while(it.hasNext()) {
    const file=it.next(),m=/^DOC-([a-z]+)-[a-f0-9]{64}\.(pdf|jpg|png|webp)$/.exec(file.getName());
    const id=file.getId();
    if(!m||!/^[\w-]{10,150}$/.test(id)||files.length>=APPLICANT_PORTAL_MAX_TOTAL_)throw new Error();
    const key="APPLPORT_REVIEW_"+hashText_(grantKey+":"+id);
    const review=JSON.parse(props.getProperty(key)||'{"state":"pending"}');
    if(!review||!["pending","visual_ok","replace"].includes(review.state))throw new Error();
    files.push({id,slot:m[1],kind:m[2],review,key});
  }
  return files;
}

function applicantPortalOffice_(p) {
  const email=normalizeEmail_(requireDocumentAccess_(p)), op=p.applicantPortalOffice;
  const fields=["action","healthCheck","sessionToken","applicantPortalOffice","caseId"].concat(op==="issue"?["slots"]:op==="review"?["fileId","decision","reason"]:[]);
  applicantPortalFields_(p,fields);
  if(!["issue","status","close","review"].includes(op)||typeof p.caseId!=="string"||!/^[-\w]{1,100}$/.test(p.caseId))throw new Error();
  const cfg=applicantPortalSettings_(), owners=(cfg.props.getProperty("APPLICANT_PORTAL_OWNERS")||"").split(",").map(normalizeEmail_);
  if(!email||!owners.includes(email))throw new Error();
  const index="APPLPORT_CASE_"+hashText_(p.caseId);
  return applicantPortalLocked_(()=>{
    const oldKey=cfg.props.getProperty(index);
    const old=oldKey?JSON.parse(cfg.props.getProperty(oldKey)||"null"):null;
    if(oldKey && (!/^APPLPORT_GRANT_[a-f0-9]{64}$/.test(oldKey)||!old||old.caseId!==p.caseId))throw new Error();
    if(op==="close"){
      if(!old)throw new Error();
      old.closed=true;
      cfg.props.setProperty(oldKey,JSON.stringify(old));
      if(!JSON.parse(cfg.props.getProperty(oldKey)).closed)throw new Error();
    }
    if(op!=="issue"){
      if(!old){if(op==="review")throw new Error();return {state:"none"};}
      const folder=applicantPortalFolder_(cfg,old);
      let files=applicantPortalReviewFiles_(folder,oldKey,cfg.props);
      if(op==="review"){
        if(typeof p.fileId!=="string"||!/^[\w-]{10,150}$/.test(p.fileId)||
          !["visual_ok","replace"].includes(p.decision)||
          (p.decision==="replace"?!APPLICANT_PORTAL_REVIEW_REASONS_.includes(p.reason):p.reason!=null))throw new Error();
        const targeted=files.filter(f=>f.id===p.fileId);
        if(targeted.length!==1)throw new Error();
        const value=JSON.stringify({state:p.decision,reason:p.reason||null,checkedAt:Date.now()});
        cfg.props.setProperty(targeted[0].key,value);
        if(cfg.props.getProperty(targeted[0].key)!==value)throw new Error();
        files=applicantPortalReviewFiles_(folder,oldKey,cfg.props);
      }
      const reviewFiles=files.map(f=>({id:f.id,slot:f.slot,kind:f.kind,review:f.review}));
      return Object.assign({files:reviewFiles,state:old.closed?"closed":old.until<=Date.now()?"expired":"open",
        expiresAt:old.until,reviewUrl:"https://drive.google.com/drive/folders/"+folder.getId()},applicantPortalCounts_(folder,old.slots));
    }
    if(old && !old.closed && old.until>Date.now())throw new Error();
    if(!Array.isArray(p.slots)||!p.slots.length||p.slots.length>8||
        p.slots.some(s=>typeof s!=="string"||!Object.prototype.hasOwnProperty.call(APPLICANT_PORTAL_SLOTS_,s))||
        new Set(p.slots).size!==p.slots.length)throw new Error();
    const mobile=applicantPortalCase_(p.caseId), root=applicantPortalRoot_(cfg);
    const token=(Utilities.getUuid()+Utilities.getUuid()).replace(/-/g,"").toLowerCase();
    if(!/^[a-f0-9]{64}$/.test(token))throw new Error();
    const key="APPLPORT_GRANT_"+hashText_(token);
    if(cfg.props.getProperty(key))throw new Error();
    const folder=root.createFolder("درخواست مدارک "+p.caseId+" "+Utilities.getUuid());
    applicantPortalPrivate_(folder);
    if(!applicantPortalChildOf_(folder,root.getId()))throw new Error();
    const expiresAt=Date.now()+APPLICANT_PORTAL_TTL_;
    const stored=JSON.stringify({caseId:p.caseId,folderId:folder.getId(),until:expiresAt,
      mobileHash:hashText_(token+mobile),pinHash:hashText_(token+mobile.slice(-4)),slots:p.slots,closed:false});
    cfg.props.setProperty(key,stored);
    cfg.props.setProperty(index,key);
    if(cfg.props.getProperty(key)!==stored || cfg.props.getProperty(index)!==key)throw new Error();
    return {state:"open",token,expiresAt,last4:mobile.slice(-4),reviewUrl:"https://drive.google.com/drive/folders/"+folder.getId()};
  });
}

function applicantPortalType_(bytes) {
  function has(offset,seq){return seq.every((n,i)=>(bytes[offset+i]&255)===n);}
  if(bytes.length<8)throw new Error();
  if(has(0,[37,80,68,70,45]))return ["pdf","application/pdf"];
  if(has(0,[255,216,255]))return ["jpg","image/jpeg"];
  if(has(0,[137,80,78,71,13,10,26,10]))return ["png","image/png"];
  if(bytes.length>=12&&has(0,[82,73,70,70])&&has(8,[87,69,66,80]))return ["webp","image/webp"];
  throw new Error();
}

function applicantPortalGuest_(p) {
  const op=p.applicantPortal;
  applicantPortalFields_(p,["action","applicantPortal","token","pin"].concat(op==="upload"?["slot","base64"]:[]));
  if(!["view","upload"].includes(op)||typeof p.token!=="string"||!/^[a-f0-9]{64}$/.test(p.token)||
      typeof p.pin!=="string"||!/^\d{4}$/.test(p.pin))throw new Error();
  if(op==="upload"&&(typeof p.base64!=="string"||p.base64.length<12||
     p.base64.length>Math.ceil(APPLICANT_PORTAL_FILE_LIMIT_/3)*4||p.base64.length%4!==0||
     !/^[A-Za-z0-9+/]+={0,2}$/.test(p.base64)))throw new Error();
  const cfg=applicantPortalSettings_(), key="APPLPORT_GRANT_"+hashText_(p.token), now=Date.now();
  const unsafeLockout=now-30*60*1000;
  return applicantPortalLocked_(()=>{
    const g=JSON.parse(cfg.props.getProperty(key)||"null");
    if(!g||g.closed||g.until<=now)throw new Error();
    const fails=g.failFrom>=unsafeLockout?Number(g.failCount)||0:0;
    if(fails>=8)throw new Error();
    if(g.pinHash!==hashText_(p.token+p.pin)){
      g.failCount=fails+1;g.failFrom=fails?g.failFrom:now;
      cfg.props.setProperty(key,JSON.stringify(g));
      throw new Error();
    }
    if(g.mobileHash!==hashText_(p.token+applicantPortalCase_(g.caseId)))throw new Error();
    const folder=applicantPortalFolder_(cfg,g);
    let stats=applicantPortalCounts_(folder,g.slots);
    if(op==="view")return Object.assign({expiresAt:g.until},stats);
    if(!g.slots.includes(p.slot))throw new Error();
    const bytes=Utilities.base64Decode(p.base64);
    if(bytes.length>APPLICANT_PORTAL_FILE_LIMIT_)throw new Error();
    const type=applicantPortalType_(bytes);
    const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,bytes).map(n=>(n&255).toString(16).padStart(2,"0")).join("");
    const filename="DOC-"+p.slot+"-"+hash+"."+type[0];
    const existing=folder.getFilesByName(filename).hasNext();
    if(!existing){
      const selected=stats.slots.find(x=>x.id===p.slot);
      if(selected.count>=APPLICANT_PORTAL_MAX_PER_SLOT_||stats.total>=APPLICANT_PORTAL_MAX_TOTAL_)throw new Error();
      const file=folder.createFile(Utilities.newBlob(bytes,type[1],filename));
      if(!file||!folder.getFilesByName(filename).hasNext())throw new Error();
      stats=applicantPortalCounts_(folder,g.slots);
    }
    return {count:stats.slots.find(x=>x.id===p.slot).count,total:stats.total,duplicate:existing};
  });
}
