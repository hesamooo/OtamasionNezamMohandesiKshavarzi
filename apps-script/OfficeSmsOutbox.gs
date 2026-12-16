// Production SMS.ir channel. The manager's test line and its credentials are never used.
function officeSmsConfig_(props) {
  const mode=props.getProperty("SMS_OUTBOX_ENABLED");
  const shared=mode==="inbox" && props.getProperty("SMS_INBOX_ENABLED")==="true";
  if (!shared && mode!=="true") throw new Error("SMS channel is disabled");
  const setting=k=>props.getProperty((shared?"SMS_INBOX_":"SMS_OUTBOX_")+k)||"";
  const owners=setting("OWNERS").split(",").map(normalizeEmail_).filter(Boolean);
  const line=setting("LINE"), key=setting("API_KEY");
  if (!owners.length || !/^[1-9]\d{3,14}$/.test(line) || !/^[a-zA-Z0-9_-]{16,128}$/.test(key))
    throw new Error("SMS configuration incomplete");
  return {owners,line,key};
}

// Run by a project editor to check the persistent read endpoint. No SMS, PII or secrets in logs.
function verifyOfficeSmsPanel() {
  const {owners,key}=officeSmsConfig_(PropertiesService.getScriptProperties());
  if (!owners.some(email=>getAllowedEmails_().includes(email))) throw new Error("No authorised operator");
  const response=UrlFetchApp.fetch("https://api.sms.ir/v1/receive/live?pageNumber=1&pageSize=1&sortByNewest=true",
    {method:"get",headers:{"x-api-key":key},followRedirects:false,muteHttpExceptions:true,validateHttpsCertificates:true});
  if (response.getResponseCode()!==200) throw new Error("Provider unavailable");
  const data=JSON.parse(response.getContentText());
  if (data.status!==1 || !Array.isArray(data.data)) throw new Error("Provider rejected read");
  console.log("Office SMS configuration and read access verified. No message sent.");
}

function officeSmsOutbox_(p) {
  const op = p.officeSmsOutbox;
  if (!["history","send","delivery"].includes(op)) throw new Error();
  const fields = ["action","sessionToken","healthCheck","officeSmsOutbox","caseId","mobile"];
  if (op !== "history") fields.push("requestId");
  if (op === "send") fields.push("text");
  if (Object.keys(p).some(k => !fields.includes(k))) throw new Error();
  const email = normalizeEmail_(requireDocumentAccess_(p));
  const props = PropertiesService.getScriptProperties();
  const {owners,line,key}=officeSmsConfig_(props);
  if (!email || !owners.includes(email)) throw new Error();
  if (typeof p.caseId !== "string" || !p.caseId || p.caseId.length > 150 ||
      typeof p.mobile !== "string" || !/^09\d{9}$/.test(p.mobile)) throw new Error();
  if (op !== "history" && (typeof p.requestId !== "string" || !/^[a-f0-9]{32}$/.test(p.requestId))) throw new Error();
  if (op === "send" && (typeof p.text !== "string" || !p.text.trim() || p.text.length > 480 ||
      /[\x00-\x09\x0b-\x1f\u202a-\u202e\u2066-\u2069]/.test(p.text))) throw new Error();

  function phone(raw) {
    let n = String(raw || "").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[\s()-]/g,"");
    if (/^9\d{9}$/.test(n)) n="0"+n;
    return n.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,"0");
  }
  function provider(path, body) {
    const options = {method:body?"post":"get", headers:{"x-api-key":key},
      muteHttpExceptions:true, followRedirects:false, validateHttpsCertificates:true};
    if (body) { options.contentType="application/json"; options.payload=JSON.stringify(body); }
    const response=UrlFetchApp.fetch("https://api.sms.ir/v1/"+path, options);
    if (response.getResponseCode() !== 200) throw new Error();
    const result=JSON.parse(response.getContentText());
    if (!result || result.status !== 1 || !result.data) throw new Error();
    return result.data;
  }

  // Serialise with the case synchroniser. Keep a bounded, text-free receipt journal.
  const lock=LockService.getScriptLock();
  if (!lock.tryLock(5000)) throw new Error();
  try {
    const master=findMasterSyncRecord_(readDatabaseSnapshot_());
    const rows=JSON.parse(master.storage.nezam636_unified_cases);
    const matches=rows.filter(c => c && String(c.id)===p.caseId);
    const c=matches[0];
    if (matches.length!==1 || c.isDraft || c.caseStatus!=="ACTIVE" || phone(c.mobile)!==p.mobile ||
        rows.filter(r=>r && phone(r.mobile)===p.mobile).length!==1) throw new Error();
    const recipient=hashText_([line,p.caseId,p.mobile].join("|")).slice(0,32);
    const journalKey="SMS_OUTBOX_LOG";
    const log=JSON.parse(props.getProperty(journalKey)||"[]");
    function save() { props.setProperty(journalKey,JSON.stringify(log)); }
    function result(state) {
      return {state, entries:log.filter(r=>r.to===recipient).map(r=>({
        requestId:r.ref, time:r.time, accepted:!!r.id, delivery:r.delivery
      }))};
    }
    if (op==="history") return result("ready");
    const prior=log.find(r=>r.ref===p.requestId);
    if (op==="delivery") {
      if (!prior || prior.to!==recipient || !Number.isSafeInteger(prior.id) || prior.id<=0) throw new Error();
      const row=provider("send/"+prior.id);
      if (row.messageId!==prior.id || String(row.lineNumber)!==line || phone(row.mobile)!==p.mobile ||
          (row.deliveryState!==null && !Number.isSafeInteger(row.deliveryState))) throw new Error();
      prior.delivery=row.deliveryState;
      save();
      return result("checked");
    }
    const now=Date.now(), digest=hashText_(p.text.trim()).slice(0,32);
    if (prior || log.some(r=>r.to===recipient && r.digest===digest && now-r.time<600000)) return result("duplicate");
    if (log.filter(r=>now-r.time<3600000).length>=25 ||
        log.filter(r=>r.to===recipient && now-r.time<3600000).length>=4) return result("limit");
    const receipt={ref:p.requestId,time:now,to:recipient,digest,by:hashText_(email).slice(0,16)};
    log.unshift(receipt);
    log.splice(32);
    save(); // A timeout after this point must never trigger automatic resubmission.
    try {
      const ids=provider("send/bulk",{lineNumber:Number(line),mobiles:[phone(c.mobile)],messageText:p.text.trim()}).messageIds;
      if (!Array.isArray(ids) || ids.length!==1 || !Number.isSafeInteger(ids[0]) || ids[0]<=0) throw new Error();
      receipt.id=ids[0];
      save();
      return result("accepted");
    } catch (error) {
      delete receipt.id;
      return result("unknown");
    }
  } finally { lock.releaseLock(); }
}
