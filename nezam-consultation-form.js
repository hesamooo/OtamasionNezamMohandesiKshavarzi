/* Nezam 636 — مشاوره و توجیه مراحل مجوز
 * افزونه مستقل؛ داده هر مشاوره در پرونده همان متقاضی ذخیره می‌شود.
 */
(function () {
  'use strict';
  if (window.__nezam636ConsultationForm) return;
  window.__nezam636ConsultationForm = true;

  var STAGES = [
    { id: 'principle', label: 'موافقت اصولی' },
    { id: 'establishment', label: 'پروانه تأسیس' },
    { id: 'operation', label: 'پروانه بهره‌برداری' }
  ];
  var ACTIONS = [
    { id: 'issue', label: 'صدور' },
    { id: 'renew', label: 'تمدید' },
    { id: 'cancel', label: 'ابطال' },
    { id: 'transfer', label: 'انتقال' },
    { id: 'amend', label: 'اصلاح' }
  ];
  var TOPICS = [
    { id: 'conditions', label: 'شرایط و ضوابط قانونی و فنی' },
    { id: 'documents', label: 'مدارک و مستندات موردنیاز' },
    { id: 'registration', label: 'نحوه ثبت درخواست و تشکیل پرونده' },
    { id: 'inquiries', label: 'استعلام‌ها و پاسخ مراجع ذی‌ربط' },
    { id: 'inspection', label: 'بازدید، بررسی کارشناسی و رفع نواقص' },
    { id: 'issuance', label: 'فرآیند بررسی نهایی و صدور/تحویل مجوز' },
    { id: 'changes', label: 'شرایط تمدید، ابطال، انتقال و اصلاح مجوز' },
    { id: 'obligations', label: 'تعهدات بهره‌بردار و آثار عدم رعایت ضوابط' }
  ];

  var navButton = null;
  var pane = null;
  var currentCaseId = '';
  var lastPrintableRecord = null;

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function toEn(value) {
    return String(value == null ? '' : value)
      .replace(/[۰-۹]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); })
      .replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); });
  }
  function toFa(value) {
    return String(value == null ? '' : value).replace(/[0-9]/g, function (d) {
      return '۰۱۲۳۴۵۶۷۸۹'[Number(d)];
    });
  }
  function today() {
    return typeof window.todayShamsi === 'function'
      ? window.todayShamsi()
      : toFa(new Intl.DateTimeFormat('fa-IR-u-nu-latn').format(new Date()));
  }
  function nowTime() {
    return typeof window.nowTimeFa === 'function' ? window.nowTimeFa() : '';
  }
  function activeCase() {
    return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null;
  }
  function notify(message, isError) {
    if (typeof window.showToastMsg === 'function') window.showToastMsg(message, !!isError);
    else window.alert(message);
  }
  function managerName() {
    return String(window.brandCfg && window.brandCfg.managerName || 'مسئول دفتر');
  }
  function officeName() {
    return String(window.brandCfg && window.brandCfg.officeName || 'دفتر خدمات کشاورزی و منابع طبیعی');
  }
  function getRecords(caseObj) {
    if (!Array.isArray(caseObj.consultationRecords)) caseObj.consultationRecords = [];
    return caseObj.consultationRecords;
  }
  function stageActionMarkup(stage) {
    return '<div class="nc-stage-row">' +
      '<div class="nc-stage-name">' + esc(stage.label) + '</div>' +
      '<div class="nc-action-grid">' + ACTIONS.map(function (action) {
        return '<label class="nc-check"><input type="checkbox" data-nc-stage="' + stage.id +
          '" data-nc-action="' + action.id + '"><span>' + esc(action.label) + '</span></label>';
      }).join('') + '</div></div>';
  }
  function topicMarkup(topic) {
    return '<label class="nc-topic"><input type="checkbox" data-nc-topic="' + topic.id +
      '"><span>' + esc(topic.label) + '</span></label>';
  }
  function buildPaneMarkup() {
    return '' +
      '<div class="nc-toolbar no-print">' +
        '<div><div class="nc-eyebrow">ثبت مستند مشاوره اداری</div><h2>فرم مشاوره و توجیه مراحل صدور مجوز</h2>' +
        '<p>این فرم برای ثبت دقیق موضوعات توضیح‌داده‌شده به متقاضی و دریافت امضای دو طرف است.</p></div>' +
        '<div class="nc-toolbar-actions"><button type="button" class="nc-btn nc-btn-light" id="nc-open-knowledge">📚 جستجو در قوانین</button><button type="button" class="nc-btn nc-btn-light" id="nc-new">＋ فرم جدید</button>' +
        '<button type="button" class="nc-btn nc-btn-primary" id="nc-save">ثبت نهایی با دو امضا</button></div>' +
      '</div>' +
      '<div class="nc-applicant-card" id="nc-applicant-summary"></div>' +
      '<div class="nc-form-card" id="nc-entry-card">' +
        '<div class="nc-section-title"><span>۱</span><div><strong>اطلاعات جلسه مشاوره</strong><small>مشخصات متقاضی از پرونده فعال خوانده می‌شود.</small></div></div>' +
        '<div class="nc-fields-grid">' +
          '<label>تاریخ مشاوره<input id="nc-date" type="text" autocomplete="off"></label>' +
          '<label>ساعت<input id="nc-time" type="text" autocomplete="off"></label>' +
          '<label>نام نماینده/حاضر در جلسه<input id="nc-representative" type="text"></label>' +
          '<label>شماره تماس حاضر در جلسه<input id="nc-mobile" type="text" inputmode="tel"></label>' +
          '<label>مشاور دفتر<input id="nc-advisor" type="text"></label>' +
          '<label>شماره و تاریخ بخشنامه/مستند قانونی (اختیاری)<input id="nc-legal-ref" type="text" placeholder="شماره، عنوان یا تاریخ ابلاغیه"></label>' +
        '</div>' +
        '<div class="nc-divider"></div>' +
        '<div class="nc-section-title"><span>۲</span><div><strong>موضوعات و عملیات مجوز که توضیح داده شد</strong><small>در هر ردیف، فقط مواردی را علامت بزنید که در این جلسه برای متقاضی تشریح شده است.</small></div></div>' +
        '<div class="nc-stage-table">' + STAGES.map(stageActionMarkup).join('') + '</div>' +
        '<div class="nc-divider"></div>' +
        '<div class="nc-section-title"><span>۳</span><div><strong>مراحل و نکات مشاوره ارائه‌شده</strong><small>مواردی را که واقعاً برای متقاضی توضیح داده‌اید انتخاب کنید.</small></div></div>' +
        '<div class="nc-topic-grid">' + TOPICS.map(topicMarkup).join('') + '</div>' +
        '<div class="nc-fields-grid nc-fields-bottom">' +
          '<label class="nc-span-2">شرح تکمیلی مشاوره و پاسخ به پرسش‌های متقاضی<textarea id="nc-notes" rows="3" placeholder="موضوعات خاص، توضیحات تکمیلی یا ابهامات متقاضی..."></textarea></label>' +
          '<label>مدارک/راهنمای تحویل‌شده به متقاضی<textarea id="nc-documents" rows="2" placeholder="فهرست مدارک یا راهنمای تحویل‌شده"></textarea></label>' +
          '<label>اقدام بعدی و مسئول پیگیری<textarea id="nc-next-step" rows="2" placeholder="اقدام بعدی، مسئول و مهلت پیگیری"></textarea></label>' +
          '<label>تاریخ پیشنهادی پیگیری<input id="nc-followup" type="text" placeholder="۱۴۰۵/۰۱/۱۵"></label>' +
        '</div>' +
        '<div class="nc-declaration"><strong>اظهار و تأیید متقاضی</strong><p>اینجانب تأیید می‌کنم توضیحات مربوط به موارد علامت‌گذاری‌شده در این فرم، درباره مراحل، شرایط، مدارک و پیگیری فرایندهای مجوز به اینجانب ارائه شد و فرصت طرح پرسش و دریافت پاسخ را داشته‌ام. امضای این فرم صرفاً تأیید دریافت مشاوره است و به‌منزله صدور یا تضمین صدور مجوز نیست.</p></div>' +
        '<div class="nc-signatures">' +
          '<div class="nc-sign-card"><div class="nc-sign-heading"><strong>امضای متقاضی / نماینده قانونی</strong><small>متقاضی یا نماینده مجاز باید امضا کند.</small></div>' +
            '<label class="nc-sign-name">نام و نام خانوادگی امضاکننده<input id="nc-applicant-signer" type="text"></label>' +
            '<canvas id="nc-sign-applicant" class="nc-sign-pad" aria-label="محل امضای متقاضی"></canvas>' +
            '<div class="nc-sign-actions"><span>با انگشت یا ماوس امضا کنید</span><button type="button" data-nc-clear="applicant">پاک کردن امضا</button></div></div>' +
          '<div class="nc-sign-card"><div class="nc-sign-heading"><strong>امضای مسئول دفتر</strong><small>امضاکننده از تنظیمات سربرگ سامانه گرفته می‌شود.</small></div>' +
            '<label class="nc-sign-name">نام و سمت امضاکننده<input id="nc-office-signer" type="text"></label>' +
            '<canvas id="nc-sign-office" class="nc-sign-pad" aria-label="محل امضای مسئول دفتر"></canvas>' +
            '<div class="nc-sign-actions"><span>با انگشت یا ماوس امضا کنید</span><button type="button" data-nc-clear="office">پاک کردن امضا</button></div></div>' +
        '</div>' +
        '<div class="nc-form-foot"><span>ثبت نهایی فقط پس از تکمیل هر دو امضا امکان‌پذیر است.</span><button type="button" class="nc-btn nc-btn-primary" id="nc-save-bottom">ثبت نهایی با دو امضا</button></div>' +
      '</div>' +
      '<div class="nc-records-card no-print"><div class="nc-section-title"><span>۴</span><div><strong>سوابق مشاوره این پرونده</strong><small>سوابق ثبت‌شده قابل چاپ مجدد هستند.</small></div></div>' +
        '<div class="nc-records-wrap"><table class="nc-records-table"><thead><tr><th>شماره فرم</th><th>تاریخ</th><th>موضوع مشاوره</th><th>ثبت‌کننده</th><th>عملیات</th></tr></thead><tbody id="nc-records-body"></tbody></table></div>' +
      '</div>' +
      '<div id="nc-print-sheet" aria-hidden="true"></div>';
  }

  function ensureUI() {
    var nav = document.querySelector('.app-navbar');
    var main = document.querySelector('main.p-3');
    if (!nav || !main || document.getElementById('pane-consultation')) return;
    navButton = document.createElement('button');
    navButton.type = 'button';
    navButton.id = 'nav-btn-consultation';
    navButton.className = 'nav-link';
    navButton.textContent = '✍️ فرم مشاوره مجوز';
    var insertBefore = document.getElementById('nav-btn-letters') || document.getElementById('nav-btn-print');
    nav.insertBefore(navButton, insertBefore || null);

    pane = document.createElement('section');
    pane.id = 'pane-consultation';
    pane.className = 'sec-pane';
    pane.innerHTML = buildPaneMarkup();
    main.appendChild(pane);

    navButton.addEventListener('click', openPane);
    document.getElementById('nc-new').addEventListener('click', function () { resetForm(activeCase()); });
    document.getElementById('nc-open-knowledge').addEventListener('click', function () {
      if (window.Nezaam636Knowledge && typeof window.Nezaam636Knowledge.open === 'function') {
        window.Nezaam636Knowledge.open();
      } else notify('مخزن دانش بارگذاری نشده است؛ صفحه را با Ctrl+F5 تازه‌سازی کنید.', true);
    });
    document.getElementById('nc-save').addEventListener('click', saveForm);
    document.getElementById('nc-save-bottom').addEventListener('click', saveForm);
    document.getElementById('nc-records-body').addEventListener('click', function (event) {
      var btn = event.target.closest('button[data-nc-print]');
      if (btn) printSavedRecord(btn.getAttribute('data-nc-print'));
    });
    pane.querySelectorAll('button[data-nc-clear]').forEach(function (button) {
      button.addEventListener('click', function () {
        clearSignature(button.getAttribute('data-nc-clear'));
      });
    });
  }

  function openPane() {
    var c = activeCase();
    if (!c) {
      if (typeof window.requireActiveCase === 'function') {
        window.requireActiveCase('ثبت فرم مشاوره و توجیه مراحل مجوز', openPane);
      } else notify('ابتدا یک متقاضی را انتخاب کنید.', true);
      return;
    }
    if (typeof window.switchMainPane === 'function') window.switchMainPane('pane-consultation');
    document.querySelectorAll('.app-navbar .nav-link').forEach(function (item) { item.classList.remove('active'); });
    navButton.classList.add('active');
    renderPane(c);
  }

  function renderPane(c) {
    if (!c) return;
    currentCaseId = String(c.id || '');
    document.getElementById('nc-applicant-summary').innerHTML =
      '<div><small>پرونده فعال</small><strong>' + esc(c.name || '—') + '</strong><span>کلاسه: ' + esc(c.code || '—') + '</span></div>' +
      '<div><small>کد ملی / شناسه ملی</small><strong>' + esc(c.nid || '—') + '</strong></div>' +
      '<div><small>عنوان طرح</small><strong>' + esc(c.project || '—') + '</strong></div>' +
      '<div><small>پلاک ثبتی</small><strong>' + esc(c.landParcel || 'ثبت نشده') + '</strong></div>';
    resetForm(c);
    renderRecords(c);
  }

  function resetForm(c) {
    if (!c) return;
    document.getElementById('nc-date').value = today();
    document.getElementById('nc-time').value = nowTime();
    document.getElementById('nc-representative').value = c.repName || c.name || '';
    document.getElementById('nc-mobile').value = c.mobile || '';
    document.getElementById('nc-advisor').value = managerName();
    document.getElementById('nc-legal-ref').value = '';
    document.getElementById('nc-notes').value = '';
    document.getElementById('nc-documents').value = '';
    document.getElementById('nc-next-step').value = '';
    document.getElementById('nc-followup').value = '';
    document.getElementById('nc-applicant-signer').value = c.repName || c.name || '';
    document.getElementById('nc-office-signer').value = managerName() + ' - ' +
      String(window.brandCfg && window.brandCfg.managerTitle || 'مسئول دفتر');
    pane.querySelectorAll('[data-nc-stage], [data-nc-topic]').forEach(function (input) { input.checked = false; });
    setupSignaturePad('nc-sign-applicant', '');
    setupSignaturePad('nc-sign-office', '');
  }

  function setupSignaturePad(id, imageData) {
    var canvas = document.getElementById(id);
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var width = Math.max(260, Math.floor(rect.width || 360));
    var height = 150;
    var ratio = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.style.height = height + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#172b22';
    canvas.dataset.hasInk = 'false';
    var drawing = false;
    function point(event) {
      var bounds = canvas.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    }
    canvas.onpointerdown = function (event) {
      event.preventDefault();
      drawing = true;
      canvas.setPointerCapture(event.pointerId);
      var p = point(event);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 0.1, p.y + 0.1);
      ctx.stroke();
      canvas.dataset.hasInk = 'true';
    };
    canvas.onpointermove = function (event) {
      if (!drawing) return;
      event.preventDefault();
      var p = point(event);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    };
    function stopDrawing() { drawing = false; }
    canvas.onpointerup = stopDrawing;
    canvas.onpointercancel = stopDrawing;
    canvas.onlostpointercapture = stopDrawing;
    if (imageData) {
      var image = new Image();
      image.onload = function () {
        ctx.drawImage(image, 0, 0, width, height);
        canvas.dataset.hasInk = 'true';
      };
      image.src = imageData;
    }
  }

  function clearSignature(which) {
    var id = which === 'office' ? 'nc-sign-office' : 'nc-sign-applicant';
    var canvas = document.getElementById(id);
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    canvas.dataset.hasInk = 'false';
  }

  function getProcedureSelection() {
    var selection = { principle: {}, establishment: {}, operation: {} };
    pane.querySelectorAll('[data-nc-stage][data-nc-action]').forEach(function (input) {
      if (input.checked) selection[input.getAttribute('data-nc-stage')][input.getAttribute('data-nc-action')] = true;
    });
    return selection;
  }
  function hasProcedure(selection) {
    return STAGES.some(function (stage) {
      return ACTIONS.some(function (action) { return !!selection[stage.id][action.id]; });
    });
  }
  function selectedTopics() {
    return Array.prototype.map.call(pane.querySelectorAll('[data-nc-topic]:checked'), function (input) {
      return input.getAttribute('data-nc-topic');
    });
  }
  function recordNumber(c) {
    var list = getRecords(c);
    var year = toEn(today()).slice(0, 4) || '1405';
    var max = 0;
    list.forEach(function (item) {
      var m = toEn(String(item.recordNo || '')).match(/مش-(\d+)/);
      if (m) max = Math.max(max, Number(m[1]));
    });
    return 'مش-' + toFa(String(max + 1).padStart(4, '0')) + '/' + toFa(year);
  }
  function saveForm() {
    var c = activeCase();
    if (!c || String(c.id) !== currentCaseId) {
      notify('پرونده فعال تغییر کرده است. فرم را دوباره از پرونده موردنظر باز کنید.', true);
      return;
    }
    var procedures = getProcedureSelection();
    if (!hasProcedure(procedures)) {
      notify('حداقل یک موضوع از سه مرحله مجوز و عملیات مربوط را علامت بزنید.', true);
      return;
    }
    var applicantCanvas = document.getElementById('nc-sign-applicant');
    var officeCanvas = document.getElementById('nc-sign-office');
    if (!applicantCanvas || applicantCanvas.dataset.hasInk !== 'true') {
      notify('امضای متقاضی یا نماینده قانونی ثبت نشده است.', true);
      return;
    }
    if (!officeCanvas || officeCanvas.dataset.hasInk !== 'true') {
      notify('امضای مسئول دفتر ثبت نشده است.', true);
      return;
    }
    var signer = document.getElementById('nc-applicant-signer').value.trim();
    if (!signer) {
      notify('نام امضاکننده متقاضی را وارد کنید.', true);
      document.getElementById('nc-applicant-signer').focus();
      return;
    }
    var now = new Date().toISOString();
    var record = {
      id: 'CONS-' + Date.now(),
      recordNo: recordNumber(c),
      date: document.getElementById('nc-date').value.trim() || today(),
      time: document.getElementById('nc-time').value.trim(),
      applicantSnapshot: {
        caseId: String(c.id || ''),
        caseCode: String(c.code || ''),
        name: String(c.name || ''),
        nid: String(c.nid || ''),
        project: String(c.project || ''),
        landParcel: String(c.landParcel || ''),
        mobile: String(c.mobile || ''),
        mainGroup: String(c.mainGroup || '')
      },
      representative: document.getElementById('nc-representative').value.trim(),
      mobile: document.getElementById('nc-mobile').value.trim(),
      advisor: document.getElementById('nc-advisor').value.trim(),
      legalReference: document.getElementById('nc-legal-ref').value.trim(),
      procedures: procedures,
      topics: selectedTopics(),
      notes: document.getElementById('nc-notes').value.trim(),
      documents: document.getElementById('nc-documents').value.trim(),
      nextStep: document.getElementById('nc-next-step').value.trim(),
      followupDate: document.getElementById('nc-followup').value.trim(),
      applicantSigner: signer,
      officeSigner: document.getElementById('nc-office-signer').value.trim() || managerName(),
      applicantSignature: applicantCanvas.toDataURL('image/png'),
      officeSignature: officeCanvas.toDataURL('image/png'),
      officeName: officeName(),
      status: 'ثبت نهایی و امضاشده',
      createdAt: now,
      updatedAt: now
    };
    getRecords(c).push(record);
    if (typeof window.logCaseAction === 'function') {
      window.logCaseAction(c, 'ثبت فرم مشاوره و توجیه مراحل مجوز، شماره ' + record.recordNo);
    }
    var saved = typeof window.saveAllDB === 'function' ? window.saveAllDB() : false;
    if (!saved) {
      getRecords(c).pop();
      notify('ذخیره اطلاعات پرونده در حافظه سامانه موفق نبود؛ فضای ذخیره‌سازی را بررسی کنید.', true);
      return;
    }
    notify('فرم مشاوره با هر دو امضا در پرونده متقاضی ثبت شد. همگام‌سازی ابری طبق سازوکار سامانه انجام می‌شود.');
    renderRecords(c);
    resetForm(c);
  }

  function summarizeProcedures(procedures) {
    var parts = [];
    STAGES.forEach(function (stage) {
      var selected = ACTIONS.filter(function (action) {
        return procedures && procedures[stage.id] && procedures[stage.id][action.id];
      }).map(function (action) { return action.label; });
      if (selected.length) parts.push(stage.label + ': ' + selected.join('، '));
    });
    return parts.join(' | ') || '—';
  }
  function renderRecords(c) {
    var tbody = document.getElementById('nc-records-body');
    if (!tbody) return;
    var rows = getRecords(c).slice().reverse();
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="nc-empty">هنوز برای این پرونده فرم مشاوره‌ای ثبت نشده است.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(function (record) {
      return '<tr><td class="nc-record-number">' + esc(record.recordNo || '') + '</td>' +
        '<td>' + esc(record.date || '') + '</td><td>' + esc(summarizeProcedures(record.procedures)) + '</td>' +
        '<td>' + esc(record.advisor || '') + '</td><td><button type="button" class="nc-btn nc-btn-print" data-nc-print="' +
        esc(record.id) + '">چاپ مجدد</button></td></tr>';
    }).join('');
  }

  function safeSignatureImage(data) {
    var value = String(data || '');
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(value)) return '<div class="nc-print-sign-placeholder"></div>';
    return '<img class="nc-print-signature" alt="امضا" src="' + value + '">';
  }
  function printSavedRecord(recordId) {
    var c = activeCase();
    if (!c) return;
    var record = getRecords(c).find(function (item) { return String(item.id) === String(recordId); });
    if (!record) {
      notify('فرم موردنظر در پرونده فعال پیدا نشد.', true);
      return;
    }
    var savedCase = record.applicantSnapshot || {};
    var brand = window.brandCfg || {};
    var topicText = TOPICS.filter(function (topic) {
      return Array.isArray(record.topics) && record.topics.indexOf(topic.id) !== -1;
    }).map(function (topic) { return topic.label; });
    var procedureRows = STAGES.map(function (stage) {
      return '<tr><th>' + esc(stage.label) + '</th>' + ACTIONS.map(function (action) {
        var checked = !!(record.procedures && record.procedures[stage.id] && record.procedures[stage.id][action.id]);
        return '<td class="nc-print-check">' + (checked ? '✓' : '—') + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var logo = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i.test(String(brand.customLogoData || ''))
      ? '<img class="nc-print-logo" src="' + brand.customLogoData + '" alt="نشان دفتر">' : '';
    var html = '<article class="nc-print-page">' +
      '<header class="nc-print-header">' + logo + '<div><div>' + esc(brand.orgSubtitle || 'سازمان نظام مهندسی کشاورزی و منابع طبیعی') +
      '</div><strong>' + esc(record.officeName || brand.officeName || 'دفتر خدمات کشاورزی') + '</strong>' +
      '<small>' + esc(brand.managerTitle || '') + '</small></div><div class="nc-print-meta"><b>' + esc(record.recordNo || '') +
      '</b><span>تاریخ: ' + esc(record.date || '') + '</span><span>ساعت: ' + esc(record.time || '') + '</span></div></header>' +
      '<h1>فرم ثبت مشاوره و توجیه مراحل صدور مجوز</h1>' +
      '<table class="nc-print-info"><tbody>' +
      '<tr><th>نام متقاضی</th><td>' + esc(savedCase.name || '') + '</td><th>کد ملی/شناسه ملی</th><td>' + esc(savedCase.nid || '') + '</td></tr>' +
      '<tr><th>کلاسه پرونده</th><td>' + esc(savedCase.caseCode || '') + '</td><th>عنوان طرح</th><td>' + esc(savedCase.project || '') + '</td></tr>' +
      '<tr><th>پلاک ثبتی</th><td>' + esc(savedCase.landParcel || '—') + '</td><th>حاضر در جلسه</th><td>' + esc(record.representative || '') + '</td></tr>' +
      '<tr><th>شماره تماس</th><td>' + esc(record.mobile || '') + '</td><th>مشاور دفتر</th><td>' + esc(record.advisor || '') + '</td></tr>' +
      '<tr><th>مستند قانونی/بخشنامه</th><td colspan="3">' + esc(record.legalReference || 'در فرم درج نشده است') + '</td></tr>' +
      '</tbody></table>' +
      '<h2>مراحل و عملیات مجوز توضیح‌داده‌شده</h2>' +
      '<table class="nc-print-procedures"><thead><tr><th>نوع مجوز</th>' + ACTIONS.map(function (a) { return '<th>' + esc(a.label) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + procedureRows + '</tbody></table>' +
      '<h2>سرفصل‌های مشاوره ارائه‌شده</h2><div class="nc-print-topics">' +
      (topicText.length ? topicText.map(function (t) { return '<span>✓ ' + esc(t) + '</span>'; }).join('') : '<span>—</span>') + '</div>' +
      '<h2>شرح و مستندات جلسه</h2><div class="nc-print-text"><b>شرح تکمیلی:</b><p>' + esc(record.notes || '—').replace(/\n/g, '<br>') + '</p>' +
      '<b>مدارک یا راهنمای تحویل‌شده:</b><p>' + esc(record.documents || '—').replace(/\n/g, '<br>') + '</p>' +
      '<b>اقدام بعدی:</b><p>' + esc(record.nextStep || '—').replace(/\n/g, '<br>') + '</p>' +
      '<b>تاریخ پیشنهادی پیگیری:</b> ' + esc(record.followupDate || '—') + '</div>' +
      '<div class="nc-print-declaration">اینجانب تأیید می‌کنم توضیحات مربوط به موارد علامت‌گذاری‌شده در این فرم درباره مراحل، شرایط، مدارک و پیگیری فرایندهای مجوز به اینجانب ارائه شد. امضای این فرم صرفاً تأیید دریافت مشاوره است و به‌منزله صدور یا تضمین صدور مجوز نیست.</div>' +
      '<div class="nc-print-signatures"><section><strong>امضای متقاضی / نماینده قانونی</strong><span>' + esc(record.applicantSigner || '') + '</span>' +
      safeSignatureImage(record.applicantSignature) + '<small>امضا</small></section><section><strong>امضای مسئول دفتر</strong><span>' +
      esc(record.officeSigner || '') + '</span>' + safeSignatureImage(record.officeSignature) + '<small>امضا</small></section></div>' +
      '<footer class="nc-print-footer"><span>' + esc(brand.address || '') + '</span><span>' + esc(brand.phone || '') + '</span>' +
      '<span>این فرم در پرونده الکترونیکی متقاضی ثبت شده است.</span></footer></article>';
    var host = document.getElementById('nc-print-sheet');
    host.innerHTML = html;
    lastPrintableRecord = record.id;
    document.body.classList.add('nc-printing');
    window.setTimeout(function () { window.print(); }, 120);
  }

  window.addEventListener('afterprint', function () {
    document.body.classList.remove('nc-printing');
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ensureUI, { once: true });
  } else ensureUI();
})();