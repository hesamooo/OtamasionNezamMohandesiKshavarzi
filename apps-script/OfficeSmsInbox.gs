// Read-only SMS.ir inbox. Separate enable flag, allowlist and credential from the sending pilot.
function officeSmsInbox_(payload) {
  if (payload.officeSmsInbox !== "latest" ||
      Object.keys(payload).some(k => !["action", "healthCheck", "sessionToken", "officeSmsInbox"].includes(k))) throw new Error();
  const email = normalizeEmail_(requireDocumentAccess_(payload));
  const props = PropertiesService.getScriptProperties();
  const owners = (props.getProperty("SMS_INBOX_OWNERS") || "").split(",").map(normalizeEmail_);
  const line = props.getProperty("SMS_INBOX_LINE");
  const key = props.getProperty("SMS_INBOX_API_KEY");
  if (!email || !owners.includes(email) || props.getProperty("SMS_INBOX_ENABLED") !== "true" ||
      !/^[1-9]\d{3,14}$/.test(line || "") || !/^[a-zA-Z0-9_-]{16,128}$/.test(key || "")) throw new Error();

  const response = UrlFetchApp.fetch("https://api.sms.ir/v1/receive/latest?count=25", {
    method: "get", headers: { "x-api-key": key }, followRedirects: false,
    muteHttpExceptions: true, validateHttpsCertificates: true
  });
  if (response.getResponseCode() !== 200) throw new Error();
  const raw = response.getContentText();
  if (raw.length > 300000) throw new Error();
  const result = JSON.parse(raw);
  if (!result || result.status !== 1 || !Array.isArray(result.data)) throw new Error();
  const seen = new Set(), messages = [];
  result.data.slice(0, 25).forEach(row => {
    if (!row || String(row.number) !== line || !Number.isSafeInteger(row.receiveReturnId) ||
        row.receiveReturnId <= 0 || seen.has(row.receiveReturnId) ||
        !Number.isSafeInteger(row.receivedDateTime) || row.receivedDateTime < 946684800 ||
        row.receivedDateTime > 4102444800 || typeof row.messageText !== "string") return;
    let mobile = String(row.mobile == null ? "" : row.mobile);
    if (/^9\d{9}$/.test(mobile)) mobile = "0" + mobile;
    mobile = mobile.replace(/^(?:\+98|0098|98)(?=9\d{9}$)/, "0");
    if (!/^09\d{9}$/.test(mobile)) return;
    const text = row.messageText.slice(0, 1600).trim();
    if (!text) return;
    seen.add(row.receiveReturnId);
    messages.push({ id: String(row.receiveReturnId), mobile, receivedAt: row.receivedDateTime, text });
  });
  messages.sort((a, b) => b.receivedAt - a.receivedAt);
  return { messages };
}
