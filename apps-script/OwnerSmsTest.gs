// Script Properties are server-only. A missing or malformed slot never grants a send.
function ownerSmsTest_(payload) {
  const email = normalizeEmail_(requireDocumentAccess_(payload));
  const props = PropertiesService.getScriptProperties();
  const owners = (props.getProperty("SMS_TEST_OWNERS") || "").split(",").map(normalizeEmail_);
  if (!email || !owners.includes(email) || props.getProperty("SMS_TEST_ENABLED") !== "true") throw new Error();
  const command = payload.ownerSmsTest;
  if (Object.keys(payload).some(k => !["action","healthCheck","sessionToken","ownerSmsTest"].includes(k)) ||
      !["panel","send","delivery","inbound"].includes(command)) throw new Error();

  const line = props.getProperty("SMS_TEST_DEDICATED_LINE");
  const mobile = props.getProperty("SMS_TEST_MOBILE");
  const key = props.getProperty("SMS_TEST_API_KEY");
  const name = props.getProperty("SMS_TEST_PROVIDER");
  const isSmsIr = name === "smsir";
  if ((!isSmsIr && name !== "kavenegar") || !/^[1-9]\d{3,14}$/.test(line || "") ||
      !/^09\d{9}$/.test(mobile || "") || !/^[a-zA-Z0-9_-]{16,128}$/.test(key || "")) throw new Error();
  const provider = isSmsIr ? smsIrSmsTest_(key, line, mobile) : kavenegarSmsTest_(key, line, mobile);
  const binding = hashText_(JSON.stringify([name,line,mobile,key]));
  const slotKey = "SMS_TEST_SLOT";
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1500)) throw new Error();
  try {
    const raw = props.getProperty(slotKey);
    const slot = raw === "READY" ? null : JSON.parse(raw);
    if (raw !== "READY" && (!slot || slot.binding !== binding || !Number.isSafeInteger(slot.started))) throw new Error();
    function saveSlot(value) {
      const serialized = JSON.stringify(value);
      props.setProperty(slotKey, serialized);
      if (props.getProperty(slotKey) !== serialized) throw new Error();
    }
    if (command === "panel") return { canSend: raw === "READY" };
    if (command === "send") {
      if (slot) throw new Error();
      const reservation = { binding: binding, started: Math.floor(Date.now() / 1000) };
      saveSlot(reservation);
      // Never release the reservation, including on timeout, provider rejection or lost reply.
      reservation.id = provider.send();
      saveSlot(reservation);
      return { accepted: true };
    }
    if (!slot || !Number.isSafeInteger(slot.id) || slot.id <= 0) throw new Error();
    if (command === "delivery") return { delivery: provider.delivery(slot.id) };
    if (!slot.ack && provider.acknowledged(slot.started)) {
      slot.ack = true;
      saveSlot(slot);
    }
    return { acknowledged: slot.ack === true };
  } finally { lock.releaseLock(); }
}

function kavenegarSmsTest_(key, line, mobile) {
  function call(method, fields) {
    const url = "https://api.kavenegar.com/v1/" + key + "/sms/" + method + ".json";
    const response = UrlFetchApp.fetch(url, { method: "post", payload: fields, followRedirects: false,
      muteHttpExceptions: true, validateHttpsCertificates: true });
    if (response.getResponseCode() !== 200) throw new Error();
    const data = JSON.parse(response.getContentText());
    if (!data.return || data.return.status !== 200 || !Array.isArray(data.entries)) throw new Error();
    return data.entries;
  }
  function isTestMobile(value) {
    return String(value || "").replace(/^(?:\+98|0098|98)(?=9\d{9}$)/, "0") === mobile;
  }
  return {
    send() {
      const rows = call("send", { sender: line, receptor: mobile, message: "آزمایش پیامک دفتر ۶۳۶. برای تأیید فقط 636 را پاسخ دهید." });
      if (rows.length !== 1 || !isTestMobile(rows[0].receptor) || String(rows[0].sender) !== line ||
          !Number.isSafeInteger(rows[0].messageid) || rows[0].messageid <= 0) throw new Error();
      return rows[0].messageid;
    },
    delivery(id) {
      const rows = call("status", { messageid: String(id) });
      if (rows.length !== 1 || rows[0].messageid !== id || !Number.isSafeInteger(rows[0].status)) throw new Error();
      return rows[0].status;
    },
    acknowledged(started) {
      // Receive marks the line's unread batch as read. Only provision a dedicated test line.
      return call("receive", { linenumber: line, isread: "0" }).some(row =>
        isTestMobile(row.sender) && String(row.receptor) === line && Number.isSafeInteger(row.date) &&
        row.date >= started && String(row.message).trim() === "636");
    }
  };
}


// SMS.ir V2. Credentials stay in the HTTPS header; query strings never carry the key.
function smsIrSmsTest_(key, line, mobile) {
  function call(path, body) {
    const options = { method: body ? "post" : "get", headers: { "x-api-key": key },
      followRedirects: false, muteHttpExceptions: true, validateHttpsCertificates: true };
    if (body) {
      options.contentType = "application/json";
      options.payload = JSON.stringify(body);
    }
    const res = UrlFetchApp.fetch("https://api.sms.ir/v1/" + path, options);
    if (res.getResponseCode() !== 200) throw new Error();
    const result = JSON.parse(res.getContentText());
    if (!result || result.status !== 1 || result.data == null) throw new Error();
    return result.data;
  }
  function isTestMobile(value) {
    const number = String(value == null ? "" : value);
    return (number.length === 10 ? "0" + number :
      number.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/, "0")) === mobile;
  }
  return {
    send() {
      const data = call("send/bulk", { lineNumber: Number(line), mobiles: [mobile],
        messageText: "آزمایش پیامک دفتر ۶۳۶. برای تأیید فقط 636 را پاسخ دهید." });
      const ids = data.messageIds;
      if (!Array.isArray(ids) || ids.length !== 1 || !Number.isSafeInteger(ids[0]) || ids[0] <= 0) throw new Error();
      return ids[0];
    },
    delivery(id) {
      const row = call("send/" + id);
      if (row.messageId !== id || String(row.lineNumber) !== line || !isTestMobile(row.mobile) ||
          (row.deliveryState !== null && !Number.isSafeInteger(row.deliveryState))) throw new Error();
      return row.deliveryState;
    },
    acknowledged(started) {
      const rows = call("receive/latest?count=20");
      if (!Array.isArray(rows)) throw new Error();
      return rows.some(row => row && String(row.number) === line && isTestMobile(row.mobile) &&
        Number.isSafeInteger(row.receivedDateTime) && row.receivedDateTime >= started &&
        String(row.messageText).trim() === "636");
    }
  };
}
