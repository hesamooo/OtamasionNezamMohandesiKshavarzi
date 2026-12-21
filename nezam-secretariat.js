/* Nezam636 professional secretariat workflow.
 * Additive extension: keeps lettersDB, the existing editor, Drive attachments and print engine.
 * Historical records are never silently renumbered.
 */
(function () {
  "use strict";
  var original = {};
  var saveInProgress = false;
  var IN_STATUS = ["ثبت اولیه", "ارجاع‌شده", "در حال اقدام", "پاسخ دریافت شد", "مختومه"];
  var OUT_STATUS = ["ثبت‌شده", "آماده امضا", "صادرشده", "ارسال‌شده", "مختومه"];
  var PRIORITIES = ["عادی", "مهم", "فوری"];
  var FINAL_STATUS = ["پاسخ دریافت شد", "مختومه"];

  function byId(id) { return document.getElementById(id); }
  function letters() { return Array.isArray(window.lettersDB) ? window.lettersDB : []; }
  function cases() { return Array.isArray(window.casesDB) ? window.casesDB : []; }
  function editId() { return String(window.editingLetterId || ""); }
  function findLetter(id) { return letters().find(function (x) { return x && String(x.id) === String(id); }) || null; }
  function esc(v) {
    if (typeof window.escapeHtmlCore === "function") return window.escapeHtmlCore(v == null ? "" : String(v));
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fa(v) { return typeof window.toFa === "function" ? window.toFa(String(v == null ? "" : v)) : String(v == null ? "" : v); }
  function en(v) {
    var s = String(v == null ? "" : v);
    if (typeof window.toEn === "function") s = window.toEn(s);
    return s.replace(/[۰-۹]/g, function (d) { return String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String("٠١٢٣٤٥٦٧٨٩".indexOf(d)); });
  }
  function norm(v) {
    return en(v).replace(/[يى]/g, "ی").replace(/ك/g, "ک")
      .replace(/[\u200c\u200f\u0640]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  }
  function val(id) { return String((byId(id) || {}).value || "").trim(); }
  function set(id, v) { var n = byId(id); if (n) n.value = v == null ? "" : String(v); }
  function notify(s, error) {
    if (typeof window.showToastMsg === "function") window.showToastMsg(s, !!error);
    else if (error) window.alert(s);
  }
  function today() {
    try { if (typeof window.todayShamsi === "function") return String(window.todayShamsi()); } catch (e) {}
    try {
      var p = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      return o.year + "/" + o.month + "/" + o.day;
    } catch (e2) { return ""; }
  }
  function yearOf(date) { var m = en(date || today()).match(/\d{4}/); return m ? m[0] : "1405"; }
  function officeName() { return String((window.brandCfg || {}).officeName || "مرکز خدمات کشاورزی غیردولتی شماره ۶۳۶ خفر"); }
  function isOffice() { return window.__nezamOfficeLetterDraftMode === true; }
  function incoming() { return !!(byId("l-direction") && byId("l-direction").value === "IN"); }
  function statusList(type) { return type === "IN" ? IN_STATUS : OUT_STATUS; }
  function saveState() {
    try {
      if (typeof window.saveAllDB === "function") return window.saveAllDB() !== false;
      if (typeof window.persistLetterAndCaseData === "function") return window.persistLetterAndCaseData() !== false;
      localStorage.setItem("nezam636_letters", JSON.stringify(letters()));
      localStorage.setItem("nezam636_unified_cases", JSON.stringify(cases()));
      if (typeof window.refreshAllViews === "function") window.refreshAllViews();
      return true;
    } catch (e) { console.error("Secretariat save failed", e); return false; }
  }
  function digitDate(v) { return en(v).replace(/\D/g, ""); }
  function nextRegistryNo() {
    var year = yearOf(today()), max = 0;
    letters().forEach(function (r) {
      var p = String(r && r.registryNo || "").split("/");
      if (p.length !== 3 || en(p[1]) !== year) return;
      var n = parseInt(en(p[2]).replace(/\D/g, ""), 10);
      if (Number.isFinite(n) && n > max) max = n;
    });
    return "636/" + fa(year) + "/" + fa(String(max + 1).padStart(4, "0"));
  }
  function nextAfter(value) {
    var p = String(value || "").split("/");
    var y = p[1] ? en(p[1]) : yearOf(today());
    var n = parseInt(en(p[2] || "0").replace(/\D/g, ""), 10) || 0;
    return "636/" + fa(y) + "/" + fa(String(n + 1).padStart(4, "0"));
  }
  function registryAvailable(value, ignoreId) {
    var key = norm(value).replace(/\D/g, "");
    return !!key && !letters().some(function (r) {
      return r && (!ignoreId || String(r.id) !== String(ignoreId)) &&
        norm(r.registryNo || "").replace(/\D/g, "") === key;
    });
  }
  function setStatusOptions(type, chosen) {
    var n = byId("l-status");
    if (!n) return;
    var list = statusList(type);
    n.innerHTML = list.map(function (s) { return '<option value="' + esc(s) + '">' + esc(s) + "</option>"; }).join("");
    n.value = list.indexOf(chosen) >= 0 ? chosen : (type === "IN" ? "ثبت اولیه" : "ثبت‌شده");
  }
  function labelDirection() {
    var n = document.querySelector('label[for="l-number"]');
    var r = document.querySelector('label[for="l-recipient"]');
    if (n) n.textContent = incoming() ? "شماره مرجع نامه وارده (در صورت وجود):" : "شماره رسمی نامه صادره:";
    if (r) r.textContent = incoming() ? "گیرنده / واحد دریافت‌کننده:" : "گیرنده نامه / سازمان مقصد:";
    if (isOffice() && byId("l-direction")) byId("l-direction").disabled = false;
  }
  function resetMetadata(type, record) {
    var r = record || {};
    set("l-registry-no", r.registryNo || (r.id ? "" : nextRegistryNo()));
    set("l-subject", r.subject || "");
    set("l-sender", r.sender || (type === "OUT" ? officeName() : ""));
    set("l-assignee", r.assignee || "");
    set("l-deadline", r.deadline || "");
    set("l-method", r.method || "حضوری");
    set("l-classification", r.classification || "عادی");
    if (byId("l-priority")) byId("l-priority").value = PRIORITIES.indexOf(r.priority) >= 0 ? r.priority : "عادی";
    setStatusOptions(type, r.status || (type === "IN" ? "ثبت اولیه" : "ثبت‌شده"));
    labelDirection();
  }
  function injectMetadata() {
    if (byId("secretariat-metadata-panel")) return;
    var recipient = byId("l-recipient");
    if (!recipient || !recipient.parentElement) return;
    var html = [
      '<section id="secretariat-metadata-panel" class="secretariat-metadata mb-3">',
      '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2"><div><strong>اطلاعات ثبتی و گردش مکاتبه</strong><small class="d-block text-muted">شماره اندیکاتور داخلی از شماره مرجع نامه تفکیک شده است.</small></div><span class="badge bg-success">دفتر اندیکاتور</span></div>',
      '<div class="row g-2">',
      '<div class="col-md-6"><label for="l-subject">موضوع نامه <span class="text-danger">*</span></label><input id="l-subject" class="form-control form-control-sm" maxlength="240" placeholder="موضوع دقیق مکاتبه"></div>',
      '<div class="col-md-6"><label for="l-sender">فرستنده / سازمان مبدأ <span class="text-danger">*</span></label><input id="l-sender" class="form-control form-control-sm" maxlength="180" placeholder="نام شخص یا سازمان فرستنده"></div>',
      '<div class="col-md-4"><label for="l-registry-no">شماره ثبت اندیکاتور</label><input id="l-registry-no" class="form-control form-control-sm fw-bold" readonly aria-readonly="true"></div>',
      '<div class="col-md-4"><label for="l-status">وضعیت گردش</label><select id="l-status" class="form-select form-select-sm"></select></div>',
      '<div class="col-md-4"><label for="l-priority">اولویت</label><select id="l-priority" class="form-select form-select-sm"><option>عادی</option><option>مهم</option><option>فوری</option></select></div>',
      '<div class="col-md-4"><label for="l-assignee">مسئول اقدام / پیگیری</label><input id="l-assignee" class="form-control form-control-sm" maxlength="120" placeholder="نام مسئول"></div>',
      '<div class="col-md-4"><label for="l-deadline">مهلت اقدام / پاسخ</label><input id="l-deadline" class="form-control form-control-sm" inputmode="numeric" placeholder="۱۴۰۵/۰۹/۲۱"></div>',
      '<div class="col-md-4"><label for="l-method">روش دریافت / ارسال</label><select id="l-method" class="form-select form-select-sm"><option>حضوری</option><option>پست</option><option>پست الکترونیکی</option><option>سامانه اتوماسیون</option><option>روبیکا</option><option>سایر</option></select></div>',
      '<div class="col-md-4"><label for="l-classification">طبقه‌بندی</label><select id="l-classification" class="form-select form-select-sm"><option>عادی</option><option>محرمانه</option></select></div>',
      '</div></section>'
    ].join("");
    recipient.parentElement.insertAdjacentHTML("afterend", html);
    ["l-subject", "l-sender", "l-status", "l-priority", "l-assignee", "l-deadline", "l-method", "l-classification"].forEach(function (id) {
      var n = byId(id);
      if (!n) return;
      n.addEventListener("input", function () { window.letterDraftDirty = true; });
      n.addEventListener("change", function () { window.letterDraftDirty = true; });
    });
    var dir = byId("l-direction");
    if (dir && dir.dataset.secretariatBound !== "1") {
      dir.dataset.secretariatBound = "1";
      dir.addEventListener("change", function () {
        setStatusOptions(incoming() ? "IN" : "OUT", val("l-status"));
        if (!incoming() && !val("l-sender")) set("l-sender", officeName());
        labelDirection();
        window.letterDraftDirty = true;
      });
    }
  }
  function injectArchive() {
    var search = byId("sec-search-q");
    if (!search || byId("secretariat-kpis")) return;
    var card = search.closest(".card-clean");
    if (!card) return;
    var header = card.querySelector(".border-bottom");
    if (header) header.insertAdjacentHTML("afterend",
      '<div id="secretariat-kpis" class="secretariat-kpis mb-3">' +
      '<div><b id="sec-kpi-total">۰</b><span>کل ثبت‌ها</span></div><div><b id="sec-kpi-in">۰</b><span>وارده</span></div>' +
      '<div><b id="sec-kpi-out">۰</b><span>صادره</span></div><div><b id="sec-kpi-open">۰</b><span>در جریان اقدام</span></div>' +
      '<div><b id="sec-kpi-overdue">۰</b><span>مهلت گذشته</span></div></div>' +
      '<div id="secretariat-filters" class="secretariat-filters mb-3">' +
      '<select id="sec-filter-status" class="form-select form-select-sm"><option value="ALL">همه وضعیت‌ها</option>' +
      IN_STATUS.concat(OUT_STATUS).filter(function (x, i, a) { return a.indexOf(x) === i; }).map(function (x) { return "<option>" + esc(x) + "</option>"; }).join("") + '</select>' +
      '<select id="sec-filter-priority" class="form-select form-select-sm"><option value="ALL">همه اولویت‌ها</option><option>عادی</option><option>مهم</option><option>فوری</option></select>' +
      '<input id="sec-filter-from" class="form-control form-control-sm" placeholder="از تاریخ شمسی">' +
      '<input id="sec-filter-to" class="form-control form-control-sm" placeholder="تا تاریخ شمسی">' +
      '<button type="button" class="btn btn-sm btn-outline-secondary" id="sec-clear-filters">پاک‌کردن فیلترها</button>' +
      '<button type="button" class="btn btn-sm btn-outline-success" id="sec-export-csv">خروجی Excel / CSV</button></div>');
    var tbody = byId("secretariat-tbody");
    if (tbody) {
      var head = tbody.closest("table").querySelector("thead");
      if (head) head.innerHTML = "<tr><th>اندیکاتور / مرجع</th><th>نوع و وضعیت</th><th>موضوع</th><th>فرستنده ← گیرنده</th><th>تاریخ / مهلت</th><th>پرونده</th><th>عملیات</th></tr>";
    }
    var mode = byId("letter-scope-switch");
    var actions = mode && mode.querySelector(".d-flex.flex-wrap.gap-2");
    if (actions && !byId("btn-new-incoming-letter")) {
      actions.insertAdjacentHTML("beforeend", '<button type="button" id="btn-new-incoming-letter" class="btn btn-sm btn-outline-primary" onclick="startIncomingSecretariatLetter()">📥 نامه وارده جدید</button>');
    }
    search.placeholder = "جستجو: اندیکاتور، موضوع، فرستنده، گیرنده، پرونده...";
    var filters = byId("secretariat-filters");
    if (filters && filters.dataset.bound !== "1") {
      filters.dataset.bound = "1";
      ["sec-filter-status", "sec-filter-priority", "sec-filter-from", "sec-filter-to"].forEach(function (id) {
        var n = byId(id);
        if (n) { n.addEventListener("input", render); n.addEventListener("change", render); }
      });
      byId("sec-clear-filters").addEventListener("click", function () {
        ["sec-filter-status", "sec-filter-priority", "sec-filter-from", "sec-filter-to", "sec-search-q", "sec-filter-dir"].forEach(function (id) {
          var n = byId(id);
          if (n) n.value = (id === "sec-filter-dir" || id === "sec-filter-status" || id === "sec-filter-priority") ? "ALL" : "";
        });
        render();
      });
      byId("sec-export-csv").addEventListener("click", exportCsv);
    }
  }
  function overdue(r) {
    if (!r || !r.deadline || FINAL_STATUS.indexOf(r.status) >= 0) return false;
    var d = digitDate(r.deadline), t = digitDate(today());
    return d.length >= 8 && t.length >= 8 && d.slice(0, 8) < t.slice(0, 8);
  }
  function openRecord(r) { return !!r && FINAL_STATUS.indexOf(r.status) < 0; }
  function updateKpis() {
    var all = letters();
    var values = {
      "sec-kpi-total": all.length,
      "sec-kpi-in": all.filter(function (r) { return r && r.type === "IN"; }).length,
      "sec-kpi-out": all.filter(function (r) { return r && r.type !== "IN"; }).length,
      "sec-kpi-open": all.filter(openRecord).length,
      "sec-kpi-overdue": all.filter(overdue).length
    };
    Object.keys(values).forEach(function (id) { if (byId(id)) byId(id).textContent = fa(values[id]); });
  }
  function render() {
    var tbody = byId("secretariat-tbody");
    if (!tbody) return;
    var q = norm(val("sec-search-q"));
    var dir = val("sec-filter-dir") || "ALL";
    var status = val("sec-filter-status") || "ALL";
    var priority = val("sec-filter-priority") || "ALL";
    var from = digitDate(val("sec-filter-from")), to = digitDate(val("sec-filter-to"));
    var rows = letters().filter(function (r) {
      if (!r) return false;
      if (dir !== "ALL" && r.type !== dir) return false;
      if (status !== "ALL" && String(r.status || (r.type === "IN" ? "ثبت اولیه" : "ثبت‌شده")) !== status) return false;
      if (priority !== "ALL" && String(r.priority || "عادی") !== priority) return false;
      var date = digitDate(r.registeredDate || r.date);
      if (from && date.slice(0, 8) < from.slice(0, 8)) return false;
      if (to && date.slice(0, 8) > to.slice(0, 8)) return false;
      if (q) {
        var c = cases().find(function (x) { return x && String(x.id) === String(r.caseId || ""); }) || {};
        var hay = norm([r.registryNo, r.number, r.date, r.registeredDate, r.subject, r.sender, r.recipient,
          r.appName, r.appNid, r.caseCode, r.project, r.cap, r.land, r.landParcel, r.loc, r.body,
          r.assignee, r.status, r.deadline, c.name, c.nid, c.code].join(" "));
        if (!q.split(/\s+/).every(function(term) { return hay.indexOf(term) !== -1; })) return false;
      }
      return true;
    });
    rows.sort(function (a, b) {
      var aa = Number(a.registeredAt || 0) || digitDate(a.registeredDate || a.date);
      var bb = Number(b.registeredAt || 0) || digitDate(b.registeredDate || b.date);
      return bb > aa ? 1 : (bb < aa ? -1 : 0);
    });
    tbody.innerHTML = rows.map(function (r) {
      var type = r.type === "IN" ? "وارده" : "صادره";
      var statusText = r.status || (r.type === "IN" ? "ثبت اولیه" : "ثبت‌شده");
      var linked = cases().find(function (c) { return c && String(c.id) === String(r.caseId || ""); });
      var due = r.deadline ? '<span class="' + (overdue(r) ? "text-danger fw-bold" : "text-muted") + '">مهلت: ' + esc(r.deadline) + '</span>' : '<span class="text-muted">بدون مهلت</span>';
      var registry = r.registryNo ? '<b class="secretariat-registry">' + esc(r.registryNo) + '</b>' : '<span class="badge bg-light text-secondary border">ثبت قدیمی</span>';
      var ref = r.number ? '<small class="d-block text-muted">مرجع: ' + esc(r.number) + '</small>' : "";
      var caseLabel = linked ? '<b>' + esc(linked.name || r.appName || "پرونده") + '</b><small class="d-block text-muted">' + esc(linked.code || r.caseCode || "") + '</small>'
        : (r.officeLetter ? '<span class="text-primary">مکاتبه مستقل دفتر</span>' : '<span class="text-muted">پرونده نامشخص / قدیمی</span>');
      var p = r.priority || "عادی";
      var pClass = p === "فوری" ? "danger" : (p === "مهم" ? "warning" : "secondary");
      return '<tr class="' + (overdue(r) ? "overdue" : "") + '">' +
        '<td>' + registry + ref + '<small class="d-block text-muted">' + esc(r.registeredDate || r.date || "") + '</small></td>' +
        '<td><span class="badge ' + (r.type === "IN" ? "bg-primary" : "bg-success") + '">' + type + '</span>' +
        '<span class="badge bg-light text-dark border d-block mt-1">' + esc(statusText) + '</span><span class="badge bg-' + pClass + ' mt-1">' + esc(p) + '</span></td>' +
        '<td><b>' + esc(r.subject || "بدون موضوع ثبت‌شده") + '</b></td>' +
        '<td><small class="d-block"><b>از:</b> ' + esc(r.sender || (r.type === "OUT" ? officeName() : "—")) + '</small>' +
        '<small class="d-block"><b>به:</b> ' + esc(r.recipient || "—") + '</small></td>' +
        '<td>' + esc(r.registeredDate || r.date || "—") + '<small class="d-block">' + due + '</small></td>' +
        '<td>' + caseLabel + '</td>' +
        '<td><div class="secretariat-actions">' +
        '<button type="button" class="btn btn-sm btn-outline-primary" data-sec-action="follow" data-id="' + esc(r.id) + '">پیگیری</button>' +
        '<button type="button" class="btn btn-sm btn-warning" data-sec-action="history" data-id="' + esc(r.id) + '">سوابق</button>' +
        '<button type="button" class="btn btn-sm btn-outline-secondary" data-sec-action="edit" data-id="' + esc(r.id) + '">ویرایش</button>' +
        '<button type="button" class="btn btn-sm btn-outline-success" data-sec-action="preview" data-id="' + esc(r.id) + '">چاپ</button>' +
        '<button type="button" class="btn btn-sm btn-outline-danger" data-sec-action="delete" data-id="' + esc(r.id) + '">حذف</button></div></td></tr>';
    }).join("") || '<tr><td colspan="7" class="text-center text-muted py-4">با این فیلترها مکاتبه‌ای یافت نشد.</td></tr>';
    updateKpis();
    bindTableActions(tbody);
  }
  function bindTableActions(tbody) {
    if (tbody.dataset.secretariatActionsBound === "1") return;
    tbody.dataset.secretariatActionsBound = "1";
    tbody.addEventListener("click", function (event) {
      var button = event.target && event.target.closest ? event.target.closest("button[data-sec-action]") : null;
      if (!button || !tbody.contains(button)) return;
      var record = findLetter(button.getAttribute("data-id"));
      if (!record) { notify("نامه انتخاب‌شده پیدا نشد؛ فهرست را تازه‌سازی کنید.", true); return; }
      var action = button.getAttribute("data-sec-action");
      if (action === "follow") openFollowModal(record);
      else if (action === "history") openHistoryModal(record);
      else if (action === "edit" && typeof window.editLetterFromSecretariat === "function") window.editLetterFromSecretariat(record.id);
      else if (action === "preview" && typeof window.previewSavedLetter === "function") window.previewSavedLetter(record.id);
      else if (action === "delete") deleteLetter(record);
    });
  }
  function deleteLetter(r) {
    if (window.__nezamDriveReady === false) { notify("تا پایان بازیابی اطلاعات، حذف مکاتبه غیرفعال است.", true); return; }
    if (!window.confirm("حذف از دفتر اندیکاتور؟\nشماره ثبت: " + (r.registryNo || "قدیمی") + "\nموضوع: " + (r.subject || r.recipient || "بدون موضوع"))) return;
    if (typeof window.recordNezamDeletions !== "function" || !window.recordNezamDeletions([], [r])) {
      notify("ثبت سابقه حذف ناموفق بود؛ نامه حذف نشد.", true); return;
    }
    var i = letters().findIndex(function (x) { return x && String(x.id) === String(r.id); });
    if (i >= 0) letters().splice(i, 1);
    var ok = saveState();
    if (typeof window.syncDeletionToDrive === "function") window.syncDeletionToDrive();
    notify(ok ? "مکاتبه حذف و در فهرست حذف دائمی ثبت شد." : "ثبت حذف انجام شد؛ ذخیره فهرست را بررسی کنید.", !ok);
    render();
  }
  function modal(id, title, body, footer) {
    var old = byId(id); if (old) old.remove();
    var n = document.createElement("div");
    n.id = id; n.className = "secretariat-modal";
    n.innerHTML = '<div class="secretariat-modal-card"><div class="secretariat-modal-head"><b>' + esc(title) +
      '</b><button type="button" class="btn btn-sm btn-outline-secondary" data-modal-close>بستن</button></div>' +
      '<div class="secretariat-modal-body">' + body + '</div>' + (footer ? '<div class="secretariat-modal-foot">' + footer + '</div>' : "") + '</div>';
    n.addEventListener("click", function (e) {
      if (e.target === n || (e.target.closest && e.target.closest("[data-modal-close]"))) n.remove();
    });
    document.body.appendChild(n);
    return n;
  }
  function addLog(r, action, note, previous) {
    if (!Array.isArray(r.activityLog)) r.activityLog = [];
    r.activityLog.push({
      id: "SA-" + Date.now() + "-" + Math.random().toString(36).slice(2, 6),
      at: Date.now(), action: String(action || "ثبت اقدام"), previousStatus: String(previous || ""),
      status: String(r.status || ""), assignee: String(r.assignee || ""),
      deadline: String(r.deadline || ""), note: String(note || "")
    });
    if (r.activityLog.length > 300) r.activityLog = r.activityLog.slice(-300);
    r.lastActionAt = Date.now();
  }
  function openFollowModal(r) {
    var choices = statusList(r.type), current = choices.indexOf(r.status) >= 0 ? r.status : choices[0];
    var body = '<div class="row g-2"><div class="col-md-6"><label>وضعیت جدید</label><select id="sec-modal-status" class="form-select">' +
      choices.map(function (x) { return '<option' + (x === current ? " selected" : "") + '>' + esc(x) + '</option>'; }).join("") +
      '</select></div><div class="col-md-6"><label>اولویت</label><select id="sec-modal-priority" class="form-select">' +
      PRIORITIES.map(function (x) { return '<option' + (x === (r.priority || "عادی") ? " selected" : "") + '>' + x + '</option>'; }).join("") +
      '</select></div><div class="col-md-6"><label>مسئول اقدام</label><input id="sec-modal-assignee" class="form-control" value="' + esc(r.assignee || "") + '"></div>' +
      '<div class="col-md-6"><label>مهلت اقدام / پاسخ</label><input id="sec-modal-deadline" class="form-control" value="' + esc(r.deadline || "") + '" placeholder="۱۴۰۵/۰۹/۲۱"></div>' +
      '<div class="col-12"><label>شرح اقدام / یادداشت</label><textarea id="sec-modal-note" class="form-control" rows="3" placeholder="نتیجه پیگیری، ارجاع، پاسخ یا علت تأخیر..."></textarea></div></div>' +
      '<small class="text-muted d-block mt-2">هر اقدام با زمان ثبت و وضعیت قبلی در سوابق این مکاتبه نگهداری می‌شود.</small>';
    var m = modal("secretariat-follow-modal", "ثبت اقدام و ارجاع مکاتبه", body, '<button id="sec-modal-save" type="button" class="btn btn-success">ثبت اقدام</button>');
    m.querySelector("#sec-modal-save").addEventListener("click", function () {
      var old = String(r.status || "");
      r.status = m.querySelector("#sec-modal-status").value;
      r.priority = m.querySelector("#sec-modal-priority").value;
      r.assignee = m.querySelector("#sec-modal-assignee").value.trim();
      r.deadline = m.querySelector("#sec-modal-deadline").value.trim();
      addLog(r, old === r.status ? "ثبت یادداشت / پیگیری" : "تغییر وضعیت", m.querySelector("#sec-modal-note").value.trim(), old);
      if (!saveState()) { notify("ذخیره اقدام ناموفق بود؛ اطلاعات را بررسی کنید.", true); return; }
      m.remove(); render(); notify("اقدام دبیرخانه ثبت شد.");
    });
  }
  function openHistoryModal(r) {
    var log = Array.isArray(r.activityLog) ? r.activityLog.slice().reverse() : [];
    var body = log.length ? log.map(function (x) {
      var time = x.at ? new Date(Number(x.at)).toLocaleString("fa-IR") : "تاریخ نامشخص";
      return '<article class="secretariat-log-item"><div class="d-flex justify-content-between flex-wrap gap-2"><b>' + esc(x.action || "ثبت اقدام") +
        '</b><small class="text-muted">' + esc(time) + '</small></div><small class="d-block mt-1">وضعیت: ' +
        esc(x.previousStatus || "—") + ' ← ' + esc(x.status || r.status || "—") + ' | مسئول: ' +
        esc(x.assignee || "تعیین نشده") + ' | مهلت: ' + esc(x.deadline || "—") + '</small>' +
        (x.note ? '<p class="mb-0 mt-2">' + esc(x.note) + '</p>' : '') + '</article>';
    }).join("") : '<p class="text-muted">برای این نامه هنوز اقدام ثبت‌شده‌ای وجود ندارد.</p>';
    modal("secretariat-history-modal", "سوابق گردش مکاتبه · " + (r.registryNo || "ثبت قدیمی"), '<div class="secretariat-log-list">' + body + '</div>', "");
  }
  function exportCsv() {
    var headers = ["شماره اندیکاتور", "نوع", "شماره مرجع", "تاریخ نامه", "تاریخ ثبت", "موضوع", "فرستنده", "گیرنده", "وضعیت", "اولویت", "مسئول اقدام", "مهلت", "روش", "طبقه‌بندی", "متقاضی", "کد ملی", "کلاسه پرونده", "پیوست", "شناسه"];
    var data = letters().map(function (r) { return [
      r.registryNo || "", r.type === "IN" ? "وارده" : "صادره", r.number || "", r.date || "", r.registeredDate || "",
      r.subject || "", r.sender || "", r.recipient || "", r.status || "", r.priority || "عادی", r.assignee || "",
      r.deadline || "", r.method || "", r.classification || "", r.appName || "", r.appNid || "",
      r.caseCode || "", r.attach || "", r.id || ""
    ]; });
    function cell(x) { return '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"'; }
    var csv = "\uFEFF" + [headers].concat(data).map(function (row) { return row.map(cell).join(","); }).join("\r\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    var a = document.createElement("a"); a.href = url;
    a.download = "دفتر_اندیکاتور_مرکز_۶۳۶_" + today().replace(/[\/\\]/g, "-") + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function installWrappers() {
    // Use the shared case revision guard for both letter editors. No document
    // content or session data is included in the warning.
    if (window.officeStorageMatches && window.writeObservedCases && window.rememberOfficeWrite) {
      window.persistLetterAndCaseData = function () {
        var key = "nezam636_letters";
        var before, next;
        try {
          if (!window.officeStorageMatches()) {
            notify("اطلاعات دفتر تغییر کرده است. متن نامه را نگه دارید و پس از بازخوانی دوباره بررسی کنید.", true);
            return false;
          }
          before = localStorage.getItem(key);
          next = JSON.stringify(letters());
          localStorage.setItem(key, next);
          window.writeObservedCases(JSON.stringify(cases()));
          window.rememberOfficeWrite(key, next);
        } catch (error) {
          try {
            if (next !== undefined && localStorage.getItem(key) === next) {
              if (before === null) localStorage.removeItem(key);
              else localStorage.setItem(key, before);
            }
          } catch (rollbackError) {
            notify("بازگردانی محلی نامه کامل نشد. پیش از تکرار، سوابق را بررسی کنید.", true);
          }
          return false;
        }
        try { window.refreshAllViews(); } catch (error) { notify("فهرست را دوباره بررسی کنید.", true); }
        return true;
      };
    }
    original.updateUI = window.updateLetterScopeUI;
    if (typeof original.updateUI === "function") {
      window.updateLetterScopeUI = function () {
        var selected = byId("l-direction") ? byId("l-direction").value : "OUT";
        var result = original.updateUI.apply(this, arguments);
        if (isOffice() && byId("l-direction")) {
          byId("l-direction").value = selected === "IN" ? "IN" : "OUT";
          byId("l-direction").disabled = false;
        }
        labelDirection();
        return result;
      };
    }
    original.startOffice = window.startIndependentOfficeLetter;
    if (typeof original.startOffice === "function") {
      window.startIndependentOfficeLetter = function () {
        var result = original.startOffice.apply(this, arguments);
        if (result !== false) resetMetadata("OUT", null);
        return result;
      };
    }
    original.syncCase = window.syncLetterEditorWithActiveCase;
    if (typeof original.syncCase === "function") {
      window.syncLetterEditorWithActiveCase = function () {
        var result = original.syncCase.apply(this, arguments);
        if (result && !editId()) resetMetadata("OUT", null);
        return result;
      };
    }
    original.edit = window.editLetterFromSecretariat;
    if (typeof original.edit === "function") {
      window.editLetterFromSecretariat = function (id) {
        var result = original.edit.apply(this, arguments);
        if (!result) return result;
        var r = findLetter(id);
        if (r) {
          set("l-direction", r.type === "IN" ? "IN" : "OUT");
          resetMetadata(r.type === "IN" ? "IN" : "OUT", r);
          if (isOffice() && byId("l-direction")) byId("l-direction").disabled = false;
        }
        labelDirection();
        return result;
      };
    }
    original.getDraft = window.getLetterDraftFromEditor;
    if (typeof original.getDraft === "function") {
      window.getLetterDraftFromEditor = function () {
        var isIn = incoming(), editor = byId("l-body-rich"), textarea = byId("l-body");
        var oldHtml = editor ? editor.innerHTML : "", oldValue = textarea ? textarea.value : "";
        var bodyText = editor ? String(editor.innerText || editor.textContent || "").trim() : oldValue.trim();
        if (!val("l-subject")) { notify("ثبت دبیرخانه بدون موضوع نامه امکان‌پذیر نیست.", true); if (byId("l-subject")) byId("l-subject").focus(); return null; }
        if (isIn && !val("l-sender")) { notify("برای نامه وارده، فرستنده یا سازمان مبدأ را مشخص کنید.", true); if (byId("l-sender")) byId("l-sender").focus(); return null; }
        if (!isIn && !val("l-sender")) set("l-sender", officeName());
        if (isIn && !bodyText && !saveInProgress) {
          notify("برای پیش‌نمایش نامه وارده، متن نامه را وارد کنید. برای ثبت اولیه بدون متن، از دکمه «ثبت در دبیرخانه» استفاده کنید.", true);
          return null;
        }
        if (isIn && !bodyText && saveInProgress) {
          if (editor) editor.innerHTML = "<p>نامه وارده هنگام ثبت اولیه فاقد متن تایپ‌شده بوده است.</p>";
          if (textarea) textarea.value = "نامه وارده هنگام ثبت اولیه فاقد متن تایپ‌شده بوده است.";
        }
        var result;
        try { result = original.getDraft.apply(this, arguments); }
        finally {
          if (isIn && !bodyText && saveInProgress) {
            if (editor) editor.innerHTML = oldHtml;
            if (textarea) textarea.value = oldValue;
          }
        }
        if (!result) return result;
        var existing = findLetter(editId()), meta = {
          registryNo: val("l-registry-no"), subject: val("l-subject"), sender: val("l-sender"),
          status: val("l-status"), priority: val("l-priority") || "عادی", assignee: val("l-assignee"),
          deadline: val("l-deadline"), method: val("l-method") || "حضوری", classification: val("l-classification") || "عادی"
        };
        result.type = isIn ? "IN" : "OUT";
        if (isIn) result.number = val("l-number");
        result.registryNo = meta.registryNo || (editId() ? (existing && existing.registryNo || "") : nextRegistryNo());
        result.subject = meta.subject; result.sender = meta.sender || (isIn ? "" : officeName());
        result.status = meta.status || (isIn ? "ثبت اولیه" : "ثبت‌شده");
        result.priority = meta.priority; result.assignee = meta.assignee; result.deadline = meta.deadline;
        result.method = meta.method; result.classification = meta.classification;
        result.registeredAt = existing && existing.registeredAt ? existing.registeredAt : null;
        result.registeredDate = existing ? (existing.registeredDate || "") : today();
        result.activityLog = existing && Array.isArray(existing.activityLog) ? existing.activityLog.slice() : [];
        result.lastActionAt = existing && existing.lastActionAt ? existing.lastActionAt : null;
        if (isIn && !bodyText) result.body = "";
        return result;
      };
    }
    original.numberCheck = window.isSecretariatNumberAvailable;
    if (typeof original.numberCheck === "function") {
      window.isSecretariatNumberAvailable = function (number, ignoreId) {
        return incoming() ? true : original.numberCheck.call(this, number, ignoreId);
      };
    }
    original.save = window.saveLetterToSecretariat || window.saveCurrentLetter;
    if (typeof original.save === "function") {
      window.saveLetterToSecretariat = function (goToPrint, forcedPaperSize) {
        var oldId = editId(), before = oldId ? findLetter(oldId) : null;
        var oldMeta = before ? JSON.stringify([before.subject, before.sender, before.recipient, before.status, before.assignee, before.deadline, before.priority]) : "";
        if (!oldId) {
          var candidate = val("l-registry-no");
          if (!candidate || !registryAvailable(candidate, "")) {
            candidate = nextRegistryNo();
            while (!registryAvailable(candidate, "")) candidate = nextAfter(candidate);
            set("l-registry-no", candidate);
          }
        }
        saveInProgress = true; window.__nezamSecretariatSaveInProgress = true;
        var result = false;
        try { result = original.save.call(this, goToPrint, forcedPaperSize); }
        finally { saveInProgress = false; window.__nezamSecretariatSaveInProgress = false; }
        if (!result) return result;
        var saved = findLetter(String(window.currentPreviewLetterId || oldId || ""));
        if (!saved) return result;
        if (!oldId && !saved.registryNo) saved.registryNo = val("l-registry-no") || nextRegistryNo();
        if (!oldId) {
          if (!saved.registeredAt) saved.registeredAt = Date.now();
          if (!saved.registeredDate) saved.registeredDate = today();
        }
        if (!Array.isArray(saved.activityLog)) saved.activityLog = [];
        if (!oldId && !saved.activityLog.length) addLog(saved, "ثبت اولیه در دفتر اندیکاتور", "مکاتبه در دبیرخانه ثبت شد.", "");
        else if (oldId) {
          var newMeta = JSON.stringify([saved.subject, saved.sender, saved.recipient, saved.status, saved.assignee, saved.deadline, saved.priority]);
          if (oldMeta !== newMeta) addLog(saved, "ویرایش مشخصات مکاتبه", "اطلاعات نامه ویرایش شد.", before && before.status);
        }
        if (!saveState()) notify("نامه ثبت شد، اما ذخیره اطلاعات تکمیلی دبیرخانه نیازمند بررسی است.", true);
        render();
        return result;
      };
      window.saveCurrentLetter = window.saveLetterToSecretariat;
    }
  }

  window.startIncomingSecretariatLetter = function () {
    if (typeof window.startIndependentOfficeLetter !== "function") { notify("فرم نامه مستقل دفتر در دسترس نیست.", true); return false; }
    var result = window.startIndependentOfficeLetter();
    if (result === false) return false;
    set("l-direction", "IN"); set("l-number", ""); set("l-recipient", officeName());
    set("l-subject", ""); set("l-sender", ""); set("l-assignee", ""); set("l-deadline", "");
    set("l-registry-no", nextRegistryNo()); setStatusOptions("IN", "ثبت اولیه"); labelDirection();
    if (byId("l-direction")) byId("l-direction").disabled = false;
    if (byId("l-sender")) byId("l-sender").focus();
    notify("فرم نامه وارده آماده است؛ فرستنده، موضوع و در صورت وجود شماره مرجع را وارد کنید.");
    return true;
  };

  function init() {
    injectMetadata(); injectArchive(); installWrappers();
    window.renderSecretariatTable = render;
    if (!val("l-registry-no")) resetMetadata("OUT", null);
    render();
    if (typeof window.updateLetterScopeUI === "function") window.updateLetterScopeUI();
  }

  function exportCsv() {
    var headers = ["شماره اندیکاتور", "نوع", "شماره مرجع", "تاریخ نامه", "تاریخ ثبت", "موضوع", "فرستنده", "گیرنده", "وضعیت", "اولویت", "مسئول اقدام", "مهلت", "روش", "طبقه‌بندی", "متقاضی", "کد ملی", "کلاسه پرونده", "پیوست", "شناسه"];
    var rows = letters().map(function (r) { return [
      r.registryNo || "", r.type === "IN" ? "وارده" : "صادره", r.number || "", r.date || "", r.registeredDate || "",
      r.subject || "", r.sender || "", r.recipient || "", r.status || "", r.priority || "عادی", r.assignee || "",
      r.deadline || "", r.method || "", r.classification || "", r.appName || "", r.appNid || "", r.caseCode || "", r.attach || "", r.id || ""
    ]; });
    function csvCell(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
    var csv = "\uFEFF" + [headers].concat(rows).map(function (r) { return r.map(csvCell).join(","); }).join("\r\n");
    var url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    var a = document.createElement("a"); a.href = url; a.download = "دفتر_اندیکاتور_۶۳۶_" + today().replace(/[\/\\]/g, "-") + ".csv";
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  var style = document.createElement("style");
  style.textContent = [
    ".secretariat-metadata{padding:14px;border:1px solid #dce8df;border-right:4px solid #4d9565;border-radius:13px;background:linear-gradient(130deg,#f6faf7,#fff)}",
    ".secretariat-metadata label{display:block;font-size:.78rem;margin-bottom:4px;color:#496052}",
    ".secretariat-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}",
    ".secretariat-kpis>div{border:1px solid #e0e9e3;border-radius:11px;background:#fff;padding:9px 10px;display:flex;flex-direction:column;gap:2px}",
    ".secretariat-kpis b{font-size:1.15rem;color:#285d40;font-variant-numeric:tabular-nums}.secretariat-kpis span{font-size:.72rem;color:#65766b}",
    ".secretariat-filters{display:grid;grid-template-columns:1.2fr 1fr 1fr 1fr auto auto;gap:7px;align-items:center}",
    ".secretariat-registry{color:#245d3e;direction:ltr;display:inline-block}.secretariat-actions{display:flex;flex-wrap:wrap;gap:4px;min-width:190px}",
    ".secretariat-actions .btn{font-size:.72rem;min-height:29px!important;padding:.2rem .42rem!important}#secretariat-tbody tr.overdue{background:#fff8f4!important}",
    ".secretariat-modal{position:fixed;inset:0;z-index:5000;background:rgba(12,31,21,.58);display:flex;align-items:center;justify-content:center;padding:16px}",
    ".secretariat-modal-card{width:min(720px,96vw);max-height:88vh;overflow:auto;background:#fff;border:1px solid #dfe9e2;border-radius:16px;box-shadow:0 20px 70px rgba(0,0,0,.24)}",
    ".secretariat-modal-head,.secretariat-modal-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 16px;border-bottom:1px solid #edf2ee}",
    ".secretariat-modal-foot{justify-content:flex-end;border-bottom:0;border-top:1px solid #edf2ee}.secretariat-modal-body{padding:16px}.secretariat-modal-body label{display:block;font-size:.8rem;margin-bottom:4px}",
    ".secretariat-log-list{display:flex;flex-direction:column;gap:9px}.secretariat-log-item{padding:11px;border:1px solid #e4ece6;border-radius:11px;background:#fbfdfb}",
    "@media(max-width:900px){.secretariat-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.secretariat-filters{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    "@media(max-width:560px){.secretariat-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.secretariat-filters{grid-template-columns:1fr}.secretariat-actions{min-width:150px}}"
  ].join("\n");
  document.head.appendChild(style);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
