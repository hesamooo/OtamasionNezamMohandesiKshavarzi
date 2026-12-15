// Single explicit send, default off. No background trigger, dynamic recipient or user-supplied text.
function officeSmsSend_(p) {
  const op = p.officeSmsSend;
  if (op !== "preview" && op !== "send") throw new Error();
  const fields = ["action","healthCheck","sessionToken","officeSmsSend","taskId"].concat(op === "send" ? ["quote"] : []);
  if (Object.keys(p).some(k => !fields.includes(k)) || typeof p.taskId !== "string" ||
      !/^[A-Za-z0-9_-]{1,100}$/.test(p.taskId)) throw new Error();

  const email = normalizeEmail_(requireDocumentAccess_(p));
  const props = PropertiesService.getScriptProperties();
  const owners = (props.getProperty("SMS_INBOX_OWNERS") || "").split(",").map(normalizeEmail_);
  const line = props.getProperty("SMS_INBOX_LINE"), key = props.getProperty("SMS_INBOX_API_KEY");
  if (!email || !owners.includes(email) || props.getProperty("SMS_OUTBOUND_ENABLED") !== "true" ||
      !/^[1-9]\d{3,14}$/.test(line || "") || !/^[a-zA-Z0-9_-]{16,128}$/.test(key || "")) throw new Error();

  function getPreview() {
    const master = readMasterSyncState_();
    const storage = master.record && master.record.storage;
    if (!storage || typeof storage.nezam636_unified_cases !== "string" ||
        typeof storage.nezam636_tasks !== "string") throw new Error();
    const tasks = JSON.parse(storage.nezam636_tasks), cases = JSON.parse(storage.nezam636_unified_cases);
    if (!Array.isArray(tasks) || !Array.isArray(cases)) throw new Error();
    const matches = tasks.filter(t => t && t.id === p.taskId);
    if (matches.length !== 1) throw new Error();
    const t = matches[0];
    if (t.cat !== "یادآوری به متقاضی" || t.status !== "در حال پیگیری" || !t.caseId) throw new Error();
    const associated = cases.filter(c => c && c.id === t.caseId);
    if (associated.length !== 1 || associated[0].caseStatus !== "ACTIVE" || associated[0].isDraft) throw new Error();
    const mobile = officeSmsNumber_(associated[0].mobile);
    if (!mobile || cases.filter(c => c && officeSmsNumber_(c.mobile) === mobile).length !== 1) throw new Error();
    const due = officeSmsDue_(t.due);
    const text = "دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\n" +
      "موعد پیگیری پروندهٔ شما " + due.replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]) +
      " است. لطفاً برای پیگیری با دفتر در ارتباط باشید.";
    const quote = hashText_(JSON.stringify([email,line,p.taskId,t.caseId,mobile,due,text]));
    return { mobile, text, due, quote,
      taskKey: "OFFICE_SMS_T_" + hashText_(p.taskId),
      caseKey: "OFFICE_SMS_D_" + hashText_(JSON.stringify([t.caseId,due])) };
  }
  function record(key) {
    const raw = props.getProperty(key);
    if (raw == null) return null;
    const value = JSON.parse(raw);
    if (!value || !["uncertain","accepted"].includes(value.state)) throw new Error();
    return value;
  }
  if (op === "preview") {
    const q = getPreview();
    const previous = record(q.taskKey) || record(q.caseKey);
    if (previous) return { state: previous.state };
    return { state: "ready", quote: q.quote, last4: q.mobile.slice(-4), text: q.text };
  }

  if (!/^[a-f0-9]{64}$/.test(p.quote || "")) throw new Error();
  const local = new Intl.DateTimeFormat("en-GB", {
    timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"
  }).formatToParts(new Date(Date.now()));
  const get = name => local.find(x => x.type === name).value;
  const hour = Number(get("hour")), day = [get("year"),get("month"),get("day")].join("-");
  if (hour < 8 || hour >= 20) throw new Error("ارسال تکی در بازه ۰۸ تا ۲۰ به وقت ایران انجام می‌شود.");
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1800)) throw new Error();
  try {
    const q = getPreview();
    if (q.quote !== p.quote || props.getProperty("SMS_OUTBOUND_ENABLED") !== "true" ||
        record(q.taskKey) || record(q.caseKey)) throw new Error();
    const capKey = "OFFICE_SMS_DAILY_QUOTA";
    const cap = JSON.parse(props.getProperty(capKey) || "{}");
    const count = cap.day === day ? cap.count : 0;
    if (!Number.isSafeInteger(count) || count < 0 || count >= 6) throw new Error("سقف ارسال روزانه دفتر تکمیل شده است.");
    const pending = JSON.stringify({state:"uncertain",day});
    props.setProperty(q.taskKey,pending);
    props.setProperty(q.caseKey,pending);
    props.setProperty(capKey,JSON.stringify({day,count:count+1}));
    if (props.getProperty(q.taskKey) !== pending || props.getProperty(q.caseKey) !== pending) throw new Error();

    try {
      const response = UrlFetchApp.fetch("https://api.sms.ir/v1/send/bulk",{
        method:"post",headers:{"x-api-key":key},contentType:"application/json",followRedirects:false,
        muteHttpExceptions:true,validateHttpsCertificates:true,
        payload:JSON.stringify({lineNumber:Number(line),mobiles:[q.mobile],messageText:q.text})
      });
      if (response.getResponseCode() !== 200) return {state:"uncertain"};
      const data = JSON.parse(response.getContentText());
      const ids = data && data.status === 1 && data.data && data.data.messageIds;
      if (!Array.isArray(ids) || ids.length !== 1 || !Number.isSafeInteger(ids[0]) || ids[0] <= 0) return {state:"uncertain"};
      const accepted = JSON.stringify({state:"accepted",day,id:ids[0]});
      props.setProperty(q.taskKey,accepted);
      props.setProperty(q.caseKey,accepted);
      return {state:"accepted"};
    } catch (_) { return {state:"uncertain"}; }
  } finally { lock.releaseLock(); }
}

function officeSmsNumber_(value) {
  let v=officeSmsDigits_(value).trim();
  if (/^9\d{9}$/.test(v)) v="0"+v;
  v=v.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/,"0");
  return /^09\d{9}$/.test(v)?v:"";
}
function officeSmsDigits_(v) {
  return String(v == null ? "" : v).replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>=1776?1776:1632)));
}
function officeSmsDue_(v) {
  const hit=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(officeSmsDigits_(v).trim());
  if (!hit) throw new Error();
  const y=+hit[1], m=+hit[2], d=+hit[3], day=86400000;
  if (y<1300 || y>2121 || m<1 || m>12 || d<1 || d>31) throw new Error();
  const f=new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-latn",{timeZone:"Asia/Tehran",year:"numeric",month:"2-digit",day:"2-digit"});
  function at(ms) {
    const fields=f.formatToParts(new Date(ms));
    return ["year","month","day"].map(k=>fields.find(x=>x.type===k).value).join("/");
  }
  const now=Date.now(), validFrom=at(now), validTo=at(now+120*day);
  if (y>=1921) {
    const dt=new Date(Date.UTC(y,m-1,d,12));
    if (dt.getUTCFullYear()!==y || dt.getUTCMonth()!==m-1 || dt.getUTCDate()!==d) throw new Error();
    const k=at(dt.getTime());
    if (k<validFrom || k>validTo) throw new Error();
    return k;
  }
  if (y>1499) throw new Error();
  const pad=n=>String(n).padStart(2,"0"), k=y+"/"+pad(m)+"/"+pad(d);
  if (k<validFrom || k>validTo) throw new Error();
  let lo=0,hi=120;
  while (lo<hi) {
    const mid=Math.floor((lo+hi)/2);
    if (at(now+mid*day)<k) lo=mid+1;else hi=mid;
  }
  if (at(now+lo*day)!==k) throw new Error();
  return k;
}
