/* =====================================================================
   NEZAM636 | Practical Permit Guide
   جایگزین فرم‌های پراکنده قبلی با راهنمای اجرایی منبع‌محور پرونده
   داده‌های قبلی regulatoryProfile حفظ می‌شوند؛ اطلاعات جدید در permitGuide ذخیره می‌شود.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__nezam636RegulatoryCaseLoaded) return;
  window.__nezam636RegulatoryCaseLoaded = true;

  var PANEL_ID = 'nezam636-regulatory-case-panel';
  var generationNo = 0;
  var renderedCaseId = '';
  var GROUP_LABELS = {
    GREENHOUSE_MUSHROOM: 'گلخانه و قارچ خوراکی',
    LIVESTOCK_POULTRY_FISHERIES: 'دام، طیور و شیلات',
    CLINIC_PHARMACY: 'واحدهای گیاه‌پزشکی'
  };
  var REQUESTS = {
    GREENHOUSE_MUSHROOM: [
      { value: 'new', label: 'احداث واحد جدید', stages: ['بررسی شرایط و زمین', 'موافقت اصولی', 'پروانه تأسیس', 'احداث و تکمیل واحد', 'پروانه بهره‌برداری'] },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری', stages: ['کنترل پروانه تأسیس و نقشه مصوب', 'تکمیل ساخت و تجهیزات', 'بازدید و رفع نقص', 'صدور پروانه بهره‌برداری'] },
      { value: 'renewal', label: 'تمدید پروانه', stages: ['بررسی اعتبار پروانه', 'تکمیل مدارک تمدید', 'بازدید یا بررسی کارشناسی در صورت لزوم', 'تمدید پروانه'] },
      { value: 'change', label: 'تغییر نام، محصول یا مشخصات واحد', stages: ['تعیین نوع تغییر', 'بررسی ضوابط مرتبط', 'ثبت درخواست اصلاح', 'صدور مجوز اصلاحی در صورت تأیید'] },
      { value: 'expansion', label: 'توسعه یا افزایش سطح', stages: ['تعیین سطح فعلی و سطح درخواستی', 'بررسی ضوابط توسعه', 'اصلاح طرح و نقشه', 'اخذ مجوز توسعه'] }
    ],
    LIVESTOCK_POULTRY_FISHERIES: [
      { value: 'new', label: 'احداث واحد جدید', stages: ['بررسی نوع و ظرفیت فعالیت', 'بررسی زمین و محل استقرار', 'موافقت اصولی', 'پروانه تأسیس', 'احداث و تکمیل واحد', 'بازدید و پروانه بهره‌برداری'] },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری', stages: ['کنترل پروانه تأسیس و طرح مصوب', 'تکمیل تأسیسات و تجهیزات', 'درخواست بازدید', 'رفع نواقص احتمالی', 'صدور پروانه بهره‌برداری'] },
      { value: 'renewal', label: 'تمدید پروانه', stages: ['بررسی نوع و اعتبار پروانه', 'تکمیل مدارک تمدید', 'بازدید یا استعلام در صورت شمول', 'تمدید پروانه'] },
      { value: 'expansion', label: 'افزایش ظرفیت یا توسعه واحد', stages: ['ثبت ظرفیت فعلی و ظرفیت درخواستی', 'بررسی ضوابط ظرفیت و استقرار', 'اصلاح طرح و نقشه', 'اخذ مجوز توسعه'] },
      { value: 'transfer', label: 'انتقال یا تغییر مالکیت واحد', stages: ['بررسی وضعیت پروانه موجود', 'بررسی شرایط انتقال', 'تکمیل مدارک طرفین', 'تأیید مرجع صادرکننده و اصلاح پروانه'] },
      { value: 'change', label: 'تغییر نوع فعالیت یا اصلاح مشخصات', stages: ['تعیین دقیق تغییر', 'بررسی ضوابط نوع فعالیت جدید', 'ثبت درخواست اصلاح', 'صدور مجوز اصلاحی در صورت تأیید'] }
    ],
    CLINIC_PHARMACY: [
      { value: 'new', label: 'تأسیس واحد گیاه‌پزشکی', stages: ['تعیین دقیق نوع واحد', 'بررسی شرایط مؤسس، محل و نیروی انسانی', 'درخواست پروانه تأسیس', 'بازدید و تکمیل مدارک', 'پروانه بهره‌برداری'] },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری', stages: ['کنترل پروانه تأسیس', 'تکمیل محل، تجهیزات و نیروی انسانی', 'بازدید کارشناسی', 'رفع نقص و صدور پروانه بهره‌برداری'] },
      { value: 'renewal', label: 'تمدید مجوز یا پروانه', stages: ['بررسی نوع واحد و اعتبار مجوز', 'تکمیل مدارک تمدید', 'بازدید یا ارزیابی در صورت شمول', 'تمدید مجوز'] },
      { value: 'change', label: 'توسعه یا اصلاح فعالیت', stages: ['تعیین نوع واحد و تغییر موردنظر', 'بررسی دامنه شمول ضوابط', 'درخواست اصلاح یا توسعه', 'صدور مجوز اصلاحی در صورت تأیید'] },
      { value: 'cancel', label: 'ابطال یا لغو مجوز', stages: ['بررسی علت و مبنای درخواست', 'تکمیل مستندات', 'رسیدگی مرجع صادرکننده', 'ثبت نتیجه و مختومه‌سازی'] }
    ]
  };

  function byId(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch];
    });
  }
  function getActive() { return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null; }
  function getGroup(c) {
    return String((byId('c-main-group') || {}).value || (c || getActive() || {}).mainGroup || 'GREENHOUSE_MUSHROOM');
  }
  function getActivity(c) {
    c = c || getActive() || {};
    var key = (byId('c-act-type') || {}).value || c.actType || '';
    var spec = (window.ACT_SPECS || {})[key] || {};
    var unit = (byId('rg-ph-unit-type') || {}).value || '';
    return { key: key, title: unit || spec.title || c.project || 'فعالیت ثبت‌شده در پرونده', unit: spec.unit || '' };
  }
  function ensureProfile(c) {
    if (!c) return {};
    if (!c.regulatoryProfile || typeof c.regulatoryProfile !== 'object' || Array.isArray(c.regulatoryProfile)) c.regulatoryProfile = {};
    return c.regulatoryProfile;
  }
  function getRequest(group, value) {
    var list = REQUESTS[group] || REQUESTS.GREENHOUSE_MUSHROOM;
    return list.find(function (x) { return x.value === value; }) || list[0];
  }
  function currentRequest() {
    return getRequest(getGroup(), (byId('nrc-request-type') || {}).value || 'new');
  }
  function ensureStyles() {
    if (byId('nrc-permit-guide-style')) return;
    var style = document.createElement('style');
    style.id = 'nrc-permit-guide-style';
    style.textContent = [
      '#' + PANEL_ID + '{margin:16px 0;border:1px solid #dfe8e1;border-radius:16px;overflow:hidden;background:#fff;color:#24392d}',
      '#' + PANEL_ID + ' *{box-sizing:border-box}',
      '#' + PANEL_ID + ' .nrc-head{padding:18px 20px;background:linear-gradient(115deg,#f1f7f2,#fbfcf8);border-bottom:1px solid #e4ece5}',
      '#' + PANEL_ID + ' .nrc-title{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:900;color:#205436}',
      '#' + PANEL_ID + ' .nrc-subtitle{margin-top:7px;color:#66786b;font-size:11px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-controls{padding:16px 18px;border-bottom:1px solid #edf1ed}',
      '#' + PANEL_ID + ' .nrc-control-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
      '#' + PANEL_ID + ' .nrc-control{display:flex;flex-direction:column;gap:6px;min-width:0;color:#405b49;font-size:11px;font-weight:800}',
      '#' + PANEL_ID + ' .nrc-control select,#' + PANEL_ID + ' .nrc-control textarea{width:100%;border:1px solid #d7e2d9;border-radius:10px;padding:10px;background:#fff;color:#253a2d;font:12px Tahoma,Arial,sans-serif;min-height:42px}',
      '#' + PANEL_ID + ' .nrc-control textarea{min-height:72px;line-height:1.9;resize:vertical}',
      '#' + PANEL_ID + ' .nrc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
      '#' + PANEL_ID + ' .nrc-btn{border:1px solid #cbd9ce;border-radius:9px;padding:9px 13px;background:#fff;color:#315d3e;font:800 11px Tahoma;cursor:pointer}',
      '#' + PANEL_ID + ' .nrc-btn.primary{background:#246441;color:#fff;border-color:#246441}',
      '#' + PANEL_ID + ' .nrc-btn:disabled{opacity:.55;cursor:wait}',
      '#' + PANEL_ID + ' .nrc-status{margin-top:10px;color:#66786b;font-size:11px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-results{padding:16px 18px}',
      '#' + PANEL_ID + ' .nrc-empty{padding:20px;border:1px dashed #cbd9ce;border-radius:12px;background:#fafcf9;color:#6b796e;font-size:12px;line-height:2}',
      '#' + PANEL_ID + ' .nrc-overview{padding:13px 15px;border-right:4px solid #3d8355;background:#f4f8f4;border-radius:10px;font-size:12px;line-height:2;margin-bottom:14px}',
      '#' + PANEL_ID + ' .nrc-section-title{font-size:13px;font-weight:900;color:#2d6542;margin:16px 0 9px}',
      '#' + PANEL_ID + ' .nrc-step{border:1px solid #e2eae4;border-radius:12px;padding:13px;margin:9px 0;background:#fff}',
      '#' + PANEL_ID + ' .nrc-step-top{display:flex;align-items:flex-start;gap:10px}',
      '#' + PANEL_ID + ' .nrc-step-no{flex:0 0 28px;width:28px;height:28px;border-radius:9px;background:#edf5ee;color:#2d6743;display:grid;place-items:center;font-weight:900;font-size:12px}',
      '#' + PANEL_ID + ' .nrc-step-title{font-size:12px;font-weight:900;color:#274d35;line-height:1.8}',
      '#' + PANEL_ID + ' .nrc-step p{font-size:11px;line-height:2;color:#56685b;margin:7px 0 0}',
      '#' + PANEL_ID + ' .nrc-step ul{padding-right:20px;margin:6px 0 0;color:#4f6255;font-size:11px;line-height:2}',
      '#' + PANEL_ID + ' .nrc-step-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:9px;padding-top:9px;border-top:1px solid #eef2ee}',
      '#' + PANEL_ID + ' .nrc-done{display:flex;align-items:center;gap:7px;font-size:11px;color:#3e654a;font-weight:800}',
      '#' + PANEL_ID + ' .nrc-source-ref{font-size:10px;color:#52735b;background:#eff6f0;border-radius:20px;padding:3px 8px}',
      '#' + PANEL_ID + ' .nrc-note{margin:8px 0;padding:10px 12px;border:1px solid #eee6ce;border-radius:9px;background:#fffdf6;color:#76633c;font-size:11px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-message{white-space:pre-wrap;padding:13px;border:1px solid #dfe8e1;border-radius:10px;background:#f9fbf9;color:#334b39;font-size:12px;line-height:2}',
      '#' + PANEL_ID + ' .nrc-source{padding:10px 12px;border:1px solid #e7ede8;border-radius:9px;margin:7px 0;background:#fcfdfc}',
      '#' + PANEL_ID + ' .nrc-source b{font-size:11px;color:#365c40}',
      '#' + PANEL_ID + ' .nrc-source small{display:block;color:#7a877d;font-size:10px;margin-top:3px;line-height:1.8}',
      '#' + PANEL_ID + ' .nrc-source p{font-size:10px;line-height:1.9;color:#58675d;margin:7px 0 0;white-space:pre-wrap}',
      '#' + PANEL_ID + ' [hidden]{display:none!important}',
      '@media(max-width:680px){#' + PANEL_ID + ' .nrc-control-grid{grid-template-columns:1fr}#' + PANEL_ID + ' .nrc-head{padding:15px}#' + PANEL_ID + ' .nrc-results,#' + PANEL_ID + ' .nrc-controls{padding:13px}}'
    ].join('');
    document.head.appendChild(style);
  }
  function markup() {
    return '<section id="' + PANEL_ID + '" class="nrc-card">' +
      '<header class="nrc-head"><div class="nrc-title"><span>🧭</span><span>دستیار اجرایی صدور مجوز</span></div>' +
      '<div class="nrc-subtitle" id="nrc-case-context">مراحل عملی، مدارک لازم، مرجع مراجعه و نواقص پرونده بر اساس اسناد موجود در مخزن قوانین دفتر</div></header>' +
      '<div class="nrc-controls"><div class="nrc-control-grid">' +
      '<label class="nrc-control">نوع درخواست<select id="nrc-request-type"></select></label>' +
      '<label class="nrc-control">وضعیت فعلی یا سؤال متقاضی<textarea id="nrc-case-question" placeholder="مثلاً زمین تهیه شده، هنوز موافقت اصولی نگرفته‌ایم؛ از کجا شروع کنیم؟"></textarea></label>' +
      '</div><div class="nrc-actions"><button type="button" class="nrc-btn primary" id="nrc-generate">ساخت راهنمای مرحله‌به‌مرحله</button>' +
      '<button type="button" class="nrc-btn" id="nrc-save">ذخیره پیشرفت در پرونده</button>' +
      '<button type="button" class="nrc-btn" id="nrc-open-library">بازکردن مخزن قوانین</button></div>' +
      '<div class="nrc-status" id="nrc-status">ابتدا نوع درخواست را انتخاب و سپس راهنما را بسازید.</div></div>' +
      '<div class="nrc-results" id="nrc-results"><div class="nrc-empty">پس از ساخت راهنما، ترتیب اقدامات، مدارک هر مرحله، مرجع مراجعه و متن قابل تحویل به متقاضی در این قسمت نمایش داده می‌شود.</div></div>' +
      '</section>';
  }
  function setStatus(message, busy) {
    var status = byId('nrc-status');
    var button = byId('nrc-generate');
    if (status) status.textContent = message;
    if (button) { button.disabled = Boolean(busy); button.textContent = busy ? 'در حال بررسی اسناد و ساخت راهنما…' : 'ساخت راهنمای مرحله‌به‌مرحله'; }
  }
  function setupRequestOptions(c) {
    var select = byId('nrc-request-type');
    if (!select) return;
    var group = getGroup(c);
    var options = REQUESTS[group] || REQUESTS.GREENHOUSE_MUSHROOM;
    var saved = ensureProfile(c).permitGuide || {};
    var wanted = saved.group === group ? saved.requestType : '';
    select.innerHTML = options.map(function (item) { return '<option value="' + esc(item.value) + '">' + esc(item.label) + '</option>'; }).join('');
    select.value = options.some(function (item) { return item.value === wanted; }) ? wanted : options[0].value;
  }
  function contextLabel(c) {
    var group = getGroup(c);
    var activity = getActivity(c);
    var person = c && c.name && c.name !== 'متقاضی جدید' ? 'متقاضی: ' + c.name : 'پرونده جدید';
    return person + ' | ' + (GROUP_LABELS[group] || 'فعالیت کشاورزی') + ' | فعالیت: ' + activity.title;
  }
  function bind() {
    var generate = byId('nrc-generate');
    if (generate && generate.dataset.bound !== '1') {
      generate.dataset.bound = '1';
      generate.addEventListener('click', generateGuide);
    }
    var save = byId('nrc-save');
    if (save && save.dataset.bound !== '1') {
      save.dataset.bound = '1';
      save.addEventListener('click', function () {
        if (typeof window.saveActiveCaseChanges === 'function') window.saveActiveCaseChanges(false);
        else if (typeof window.saveAllDB === 'function') window.saveAllDB();
      });
    }
    var library = byId('nrc-open-library');
    if (library && library.dataset.bound !== '1') {
      library.dataset.bound = '1';
      library.addEventListener('click', function () {
        if (window.Nezaam636Knowledge && typeof window.Nezaam636Knowledge.open === 'function') window.Nezaam636Knowledge.open();
        else setStatus('مخزن قوانین بارگذاری نشده است. صفحه را تازه‌سازی کنید.', false);
      });
    }
    var results = byId('nrc-results');
    if (results && results.dataset.bound !== '1') {
      results.dataset.bound = '1';
      results.addEventListener('change', function (event) {
        var input = event.target;
        if (!input || input.getAttribute('data-nrc-step') == null) return;
        var c = getActive();
        var profile = ensureProfile(c);
        var state = profile.permitGuide || {};
        state.completed = state.completed || {};
        state.completed[input.getAttribute('data-nrc-step')] = Boolean(input.checked);
        state.updatedAt = new Date().toISOString();
        profile.permitGuide = state;
        updateProgress(state);
      });
      results.addEventListener('click', function (event) {
        var btn = event.target && event.target.closest ? event.target.closest('[data-nrc-copy]') : null;
        if (!btn) return;
        var text = byId('nrc-applicant-message');
        if (text) copyText(text.textContent || text.innerText || '');
      });
    }
    var type = byId('nrc-request-type');
    if (type && type.dataset.bound !== '1') {
      type.dataset.bound = '1';
      type.addEventListener('change', function () {
        var c = getActive();
        var p = ensureProfile(c);
        p.permitGuide = p.permitGuide || {};
        p.permitGuide.group = getGroup(c);
        p.permitGuide.requestType = type.value;
        p.permitGuide.question = byId('nrc-case-question').value || '';
        showSavedGuide(c);
      });
    }
    var question = byId('nrc-case-question');
    if (question && question.dataset.bound !== '1') {
      question.dataset.bound = '1';
      question.addEventListener('input', function () {
        var c = getActive();
        var p = ensureProfile(c);
        p.permitGuide = p.permitGuide || {};
        p.permitGuide.question = question.value;
        p.permitGuide.requestType = (byId('nrc-request-type') || {}).value || 'new';
        p.permitGuide.group = getGroup(c);
      });
    }
    ['c-main-group','c-act-type'].forEach(function (id) {
      var el = byId(id);
      if (el && el.dataset.nrcGuideBound !== '1') {
        el.dataset.nrcGuideBound = '1';
        el.addEventListener('change', function () { render(getActive()); });
      }
    });
  }
  function render(c) {
    c = c || getActive();
    if (!c) return;
    var nextCaseId = String(c.id || '');
    if (renderedCaseId && nextCaseId && renderedCaseId !== nextCaseId) generationNo++;
    renderedCaseId = nextCaseId;
    var host = byId('sub-info');
    if (!host) return;
    var panel = byId(PANEL_ID);
    if (!panel) {
      var anchor = byId('c-legal-extra-fields');
      if (anchor && anchor.parentNode) anchor.insertAdjacentHTML('afterend', markup());
      else host.insertAdjacentHTML('beforeend', markup());
      panel = byId(PANEL_ID);
      if (!panel) return;
    }
    setupRequestOptions(c);
    var ctx = byId('nrc-case-context');
    if (ctx) ctx.textContent = contextLabel(c);
    var saved = ensureProfile(c).permitGuide || {};
    if (byId('nrc-case-question')) byId('nrc-case-question').value = saved.question || '';
    bind();
    showSavedGuide(c);
  }
  function collect() {
    var c = getActive();
    var old = Object.assign({}, ensureProfile(c));
    if (byId('nrc-request-type')) {
      var guide = Object.assign({}, old.permitGuide || {});
      guide.group = getGroup(c);
      guide.requestType = byId('nrc-request-type').value || guide.requestType || 'new';
      guide.question = (byId('nrc-case-question') || {}).value || guide.question || '';
      guide.updatedAt = new Date().toISOString();
      old.permitGuide = guide;
    }
    old.group = getGroup(c);
    old.updatedAt = new Date().toISOString();
    return old;
  }
  function normalizeTextResult(result) {
    var parts = result && result.data && result.data.candidates && result.data.candidates[0] &&
      result.data.candidates[0].content && result.data.candidates[0].content.parts || [];
    return parts.map(function (part) { return part && part.text ? part.text : ''; }).filter(Boolean).join('\n').trim();
  }
  function parseJson(raw) {
    raw = String(raw || '').trim();
    var fence = String.fromCharCode(96).repeat(3);
    if (raw.indexOf(fence) === 0) {
      raw = raw.slice(fence.length).replace(/^json\s*/i, '');
      var endFence = raw.lastIndexOf(fence);
      if (endFence >= 0) raw = raw.slice(0, endFence);
    }
    var start = raw.indexOf('{');
    var end = raw.lastIndexOf('}');
    if (start < 0 || end <= start) throw new Error('ساختار پاسخ هوش مصنوعی معتبر نبود.');
    return JSON.parse(raw.slice(start, end + 1));
  }
  function buildSearchQuery(c, request) {
    var group = getGroup(c);
    var activity = getActivity(c);
    var groupWords = group === 'GREENHOUSE_MUSHROOM' ? 'گلخانه قارچ خوراکی نشاء' :
      group === 'LIVESTOCK_POULTRY_FISHERIES' ? 'دامداری طیور آبزی پروری شیلات' : 'گیاه پزشکی کلینیک داروخانه گیاه پزشکی فروشگاه آفت کش';
    return [groupWords, activity.title, request.label, request.stages.join(' '), 'مراحل صدور مجوز مدارک لازم فرم کاربرگ بازدید مرجع صادرکننده'].join(' ');
  }
  async function retrieveSources(query) {
    var api = window.Nezaam636Knowledge;
    if (!api || typeof api.search !== 'function') throw new Error('مخزن دانش قوانین بارگذاری نشده است.');
    var hits = await api.search(query, 18);
    if (!Array.isArray(hits)) hits = [];
    var sourceMap = {};
    var sources = [];
    var context = [];
    var used = 0;
    hits.forEach(function (hit) {
      var id = String(hit.id || hit.source || 'unknown');
      if (!sourceMap[id]) {
        var ref = 'S' + (sources.length + 1);
        sourceMap[id] = ref;
        sources.push({ ref: ref, id: id, name: hit.source || 'سند بدون عنوان', category: hit.category || '', issuer: hit.issuer || '', effectiveDate: hit.effectiveDate || '', description: hit.description || '', excerpts: [] });
      }
      var refName = sourceMap[id];
      var sourceRecord = sources.find(function (item) { return item.ref === refName; });
      var chunk = String(hit.text || '').trim();
      if (sourceRecord && sourceRecord.excerpts.length < 2 && chunk) sourceRecord.excerpts.push(chunk.slice(0, 1100));
      if (!chunk || used >= 19000) return;
      var label = '[' + refName + ' | ' + (hit.source || 'سند') + (hit.effectiveDate ? ' | تاریخ/شماره: ' + hit.effectiveDate : '') + ']';
      var take = chunk.slice(0, Math.min(2300, 19000 - used));
      context.push(label + '\n' + take);
      used += take.length + label.length + 8;
    });
    return { hits: hits, sources: sources, context: context.join('\n\n---\n\n') };
  }
  function promptForGuide(c, request, retrieved) {
    var activity = getActivity(c);
    var question = (byId('nrc-case-question') || {}).value || '';
    var caseFacts = [
      'نام متقاضی: ' + (c.name || 'درج نشده'),
      'نوع فعالیت: ' + activity.title,
      'ظرفیت: ' + (c.cap || c.count || 'درج نشده'),
      'موقعیت: ' + (c.loc || 'درج نشده'),
      'پلاک/مشخصات زمین: ' + (c.landParcel || 'درج نشده'),
      'نوع درخواست: ' + request.label,
      'سؤال یا وضعیت پرونده: ' + (question || 'ذکر نشده')
    ].join('\n');
    return [
      'نقش: کارشناس ارشد راهنمایی متقاضیان صدور مجوز کشاورزی در دفتر خدمات کشاورزی شهرستان خفر.',
      'وظیفه: برای همین پرونده، راهنمای اجرایی دقیق و قابل تحویل به متقاضی بنویس؛ نه خلاصه عمومی و نه فرم اطلاعاتی.',
      'محدودیت قطعی: فقط از متن اسناد بازیابی‌شده استفاده کن. هر مدرک، مرحله، مرجع، مهلت، هزینه یا شرطی که در منابع حاضر نیست را حدس نزن.',
      'اگر محل تهیه مدرک در منابع ذکر نشده، دقیقاً بنویس «در اسناد بررسی‌شده مشخص نشده؛ قبل از اعلام به متقاضی از مرجع صادرکننده استعلام شود».',
      'اگر سند آموزشی است نه ضابطه صدور مجوز، آن را الزام قانونی تلقی نکن. تاریخ و مرجع هر سند را بررسی و در صورت قدیمی یا نامشخص بودن، هشدار بده که اعتبار جاری باید کنترل شود.',
      'فرم‌ها و مجوزهای نزدیک به هم را یکی نکن؛ به‌خصوص تفاوت نوع واحدهای گیاه‌پزشکی را رعایت کن.',
      'مراحل را به ترتیب واقعی و وابستگی‌ها بنویس. برای هر مرحله: متقاضی چه کار کند، کجا مراجعه کند (فقط اگر منبع مشخص کرده)، چه مدارکی آماده کند، دفتر چه چیزی را کنترل کند، خروجی مرحله چیست و چه چیزی باعث توقف/رفع نقص می‌شود.',
      'هر ادعای مهم را با شناسه منبع مثل [S1] پشتیبانی کن. اگر منبعی پشتیبان ندارد، آن مورد را حذف کن یا نامشخص اعلام کن.',
      'خروجی فقط JSON معتبر فارسی باشد و هیچ متن بیرون JSON ننویس. ساختار دقیق:',
      '{"overview":"...","steps":[{"title":"...","applicantAction":"...","authority":"...","requiredDocuments":[{"name":"...","purpose":"...","whereToGet":"...","sourceRefs":["S1"]}],"officeCheck":"...","expectedOutput":"...","blockers":"...","sourceRefs":["S1"]}],"importantNotes":[{"text":"...","sourceRefs":["S1"]}],"applicantMessage":"متن کامل و محترمانه قابل تحویل به متقاضی با مراحل و مدارک بندبه‌بند","sourcesUsed":["S1"]}',
      'برای مدارک و مراحل فقط داده‌های منبع را بیاور. اگر لازم است، برای بخش نامعلوم یک مرحله «استعلام از مرجع صادرکننده» تعریف کن و روشن بگو منبع جزئیات را مشخص نکرده است.',
      'اطلاعات پرونده:', caseFacts,
      'مراحل پایه انتخاب‌شده (صرفاً جهت تعیین دامنه درخواست، نه اثبات حکم قانونی): ' + request.stages.join(' ← '),
      'فهرست اسناد و متن بازیابی‌شده:', retrieved.context
    ].join('\n\n');
  }
  function fallbackGuide(c, request, retrieved) {
    return {
      overview: 'اسناد مرتبط از مخزن قوانین پیدا شد. برای جلوگیری از اعلام مدرک یا الزامِ تأییدنشده، جزئیات اجرایی هنوز به‌صورت خودکار استخراج نشده است. با فعال بودن کلید Gemini می‌توان همین منابع را به راهنمای بندبه‌بند تبدیل کرد.',
      steps: request.stages.map(function (stage) {
        return {
          title: stage,
          applicantAction: 'متن اسناد مرتبط زیر را برای این مرحله بررسی کنید؛ جزئیات این مرحله در این حالت به‌عنوان الزام قطعی اعلام نمی‌شود.',
          authority: 'در قطعه‌های بازیابی‌شده، مرجع این مرحله به‌طور قطعی احراز نشده است.',
          requiredDocuments: [],
          officeCheck: 'بندهای مربوط به این مرحله در اسناد اصلی تطبیق داده شود.',
          expectedOutput: 'پس از بررسی متن کامل سند و کنترل اعتبار آن تعیین شود.',
          blockers: 'مدارک و مرجع باید قبل از اعلام به متقاضی با متن کامل ضابطه تطبیق داده شود.',
          sourceRefs: retrieved.sources.slice(0, 3).map(function (s) { return s.ref; })
        };
      }),
      importantNotes: [{ text: 'این خروجی فقط فهرست مراحل پایه و منابع مرتبط است؛ فهرست مدارک قطعی محسوب نمی‌شود.', sourceRefs: [] }],
      applicantMessage: 'برای اعلام قطعی مدارک موردنیاز، راهنمای منبع‌محور باید با اتصال Gemini از متن کامل دستورالعمل‌ها استخراج و کنترل شود.',
      sourcesUsed: retrieved.sources.map(function (s) { return s.ref; })
    };
  }
  function safeArray(value) { return Array.isArray(value) ? value : (value ? [value] : []); }
  function refsLabel(value) { return safeArray(value).map(function (x) { return String(x); }).join('، '); }
  function renderList(items, mapper) {
    items = safeArray(items);
    if (!items.length) return '<div class="nrc-status">در منابع بازیابی‌شده برای این مورد، اطلاعات مشخصی پیدا نشد.</div>';
    return '<ul>' + items.map(function (item) { return '<li>' + mapper(item) + '</li>'; }).join('') + '</ul>';
  }
  function renderGuide(result, sources, state) {
    var root = byId('nrc-results');
    if (!root) return;
    result = result || {};
    sources = Array.isArray(sources) ? sources : [];
    state = state || {};
    var html = '<div class="nrc-overview">' + esc(result.overview || 'راهنمای اجرایی بر اساس اسناد بازیابی‌شده') + '</div>';
    var steps = safeArray(result.steps);
    html += '<div class="nrc-section-title">مراحل اقدام و مدارک هر مرحله</div>';
    steps.forEach(function (step, index) {
      step = step || {};
      var key = String(index) + ':' + String(step.title || 'مرحله').slice(0, 80);
      var done = Boolean((state.completed || {})[key]);
      var docs = renderList(step.requiredDocuments, function (doc) {
        if (typeof doc === 'string') return esc(doc);
        doc = doc || {};
        return '<b>' + esc(doc.name || 'مدرک نامشخص') + '</b>' +
          (doc.purpose ? ' — ' + esc(doc.purpose) : '') +
          (doc.whereToGet ? '<br><span>محل تهیه: ' + esc(doc.whereToGet) + '</span>' : '') +
          (safeArray(doc.sourceRefs).length ? '<br><span class="nrc-source-ref">منبع: ' + esc(refsLabel(doc.sourceRefs)) + '</span>' : '');
      });
      html += '<article class="nrc-step"><div class="nrc-step-top"><div class="nrc-step-no">' + (index + 1) + '</div><div style="flex:1;min-width:0"><div class="nrc-step-title">' + esc(step.title || ('مرحله ' + (index + 1))) + '</div>' +
        (step.applicantAction ? '<p><b>اقدام متقاضی:</b> ' + esc(step.applicantAction) + '</p>' : '') +
        (step.authority ? '<p><b>مرجع مراجعه:</b> ' + esc(step.authority) + '</p>' : '') +
        '<div style="margin-top:7px;font-size:11px;font-weight:900;color:#45634d">مدارک موردنیاز</div>' + docs +
        (step.officeCheck ? '<p><b>کنترل دفتر:</b> ' + esc(step.officeCheck) + '</p>' : '') +
        (step.expectedOutput ? '<p><b>خروجی این مرحله:</b> ' + esc(step.expectedOutput) + '</p>' : '') +
        (step.blockers ? '<p><b>موارد توقف یا رفع نقص:</b> ' + esc(step.blockers) + '</p>' : '') +
        '</div></div><div class="nrc-step-foot"><label class="nrc-done"><input type="checkbox" data-nrc-step="' + esc(key) + '" ' + (done ? 'checked' : '') + '> این مرحله انجام شد</label>' +
        (safeArray(step.sourceRefs).length ? '<span class="nrc-source-ref">استناد: ' + esc(refsLabel(step.sourceRefs)) + '</span>' : '') + '</div></article>';
    });
    var notes = safeArray(result.importantNotes);
    if (notes.length) {
      html += '<div class="nrc-section-title">نکات مهم و هشدارهای کارشناسی</div>';
      notes.forEach(function (note) {
        if (typeof note === 'string') html += '<div class="nrc-note">' + esc(note) + '</div>';
        else html += '<div class="nrc-note">' + esc(note.text || '') + (safeArray(note.sourceRefs).length ? ' <b>[' + esc(refsLabel(note.sourceRefs)) + ']</b>' : '') + '</div>';
      });
    }
    html += '<div class="nrc-section-title">متن آماده تحویل به متقاضی</div>' +
      '<div class="nrc-actions" style="margin:0 0 8px"><button type="button" class="nrc-btn" data-nrc-copy="1">کپی متن راهنما</button></div>' +
      '<div class="nrc-message" id="nrc-applicant-message">' + esc(result.applicantMessage || 'برای این راهنما متن جداگانه‌ای تولید نشده است.') + '</div>';
    html += '<div class="nrc-section-title">اسناد و بخش‌های استفاده‌شده</div>';
    if (!sources.length) html += '<div class="nrc-empty">سندی در مخزن دانش پیدا نشد. بسته قوانین دفتر را در مخزن دانش وارد و سپس دوباره راهنما را بسازید.</div>';
    sources.forEach(function (source) {
      html += '<div class="nrc-source"><b>[' + esc(source.ref) + '] ' + esc(source.name) + '</b>' +
        '<small>' + esc([source.category, source.issuer, source.effectiveDate].filter(Boolean).join(' | ')) + '</small>' +
        (source.excerpts || []).map(function (excerpt) { return '<p>' + esc(excerpt) + '</p>'; }).join('') + '</div>';
    });
    root.innerHTML = html;
    updateProgress(state);
  }
  function updateProgress(state) {
    var status = byId('nrc-status');
    if (!status) return;
    var steps = byId('nrc-results') ? byId('nrc-results').querySelectorAll('[data-nrc-step]') : [];
    if (!steps.length) return;
    var done = 0;
    for (var i = 0; i < steps.length; i++) if (steps[i].checked) done++;
    status.textContent = 'پیشرفت این راهنما: ' + done + ' از ' + steps.length + ' مرحله انجام شده است. برای ثبت دائمی، «ذخیره پیشرفت در پرونده» را بزنید.';
  }
  function showSavedGuide(c) {
    var saved = ensureProfile(c).permitGuide || {};
    var request = currentRequest();
    if (saved.result && saved.group === getGroup(c) && saved.requestType === request.value) {
      renderGuide(saved.result, saved.sources || [], saved);
      if (saved.question && byId('nrc-case-question')) byId('nrc-case-question').value = saved.question;
      setStatus('راهنمای ذخیره‌شده این درخواست بارگذاری شد. می‌توانید وضعیت مراحل را به‌روزرسانی کنید.', false);
    } else {
      var root = byId('nrc-results');
      if (root) root.innerHTML = '<div class="nrc-empty">برای «' + esc(request.label) + '» هنوز راهنمایی در این پرونده ساخته نشده است. دکمه ساخت راهنما را بزنید تا اسناد مرتبط بررسی شوند.</div>';
      setStatus('نوع فعالیت و درخواست مشخص است؛ برای استخراج مدارک و مراحل مستند، راهنما را بسازید.', false);
    }
  }
  async function generateGuide() {
    var c = getActive();
    if (!c) { setStatus('ابتدا یک پرونده را انتخاب کنید.', false); return; }
    var request = currentRequest();
    var group = getGroup(c);
    var thisRun = ++generationNo;
    var caseId = String(c.id || '');
    try {
      setStatus('در حال جست‌وجوی دستورالعمل‌های مرتبط در مخزن قوانین…', true);
      var query = buildSearchQuery(c, request);
      var retrieved = await retrieveSources(query);
      if (thisRun !== generationNo || String((getActive() || {}).id || '') !== caseId) return;
      if (!retrieved.hits.length || !retrieved.context) {
        byId('nrc-results').innerHTML = '<div class="nrc-empty">برای این فعالیت و نوع درخواست، سند قابل جست‌وجویی پیدا نشد. وارد مخزن قوانین شوید و بررسی کنید فایل‌های گلخانه، دامداری یا گیاه‌پزشکی وارد و شاخص‌گذاری شده باشند.</div>';
        setStatus('منبع قابل استنادی پیدا نشد؛ هیچ مدرک یا شرطی حدس زده نشد.', false);
        return;
      }
      var key = typeof window.getStoredGeminiApiKey === 'function' ? window.getStoredGeminiApiKey() : '';
      var result;
      if (key && typeof window.fetchDirectGeminiWithFallback === 'function') {
        setStatus('منابع پیدا شد؛ در حال استخراج مراحل، مدارک و محل مراجعه از متن اسناد…', true);
        var model = typeof window.getStoredGeminiModel === 'function' ? window.getStoredGeminiModel() : '';
        var generated = await window.fetchDirectGeminiWithFallback(key, {
          contents: [{ parts: [{ text: promptForGuide(c, request, retrieved) }] }],
          generationConfig: { temperature: 0.1, maxOutputTokens: 7000, responseMimeType: 'application/json' }
        }, model);
        if (thisRun !== generationNo || String((getActive() || {}).id || '') !== caseId) return;
        result = parseJson(normalizeTextResult(generated));
        if (!Array.isArray(result.steps) || !result.steps.length) throw new Error('پاسخ مدل فاقد مراحل اجرایی قابل استفاده بود.');
      } else {
        result = fallbackGuide(c, request, retrieved);
      }
      var profile = ensureProfile(c);
      var previous = profile.permitGuide || {};
      var saved = {
        group: group,
        requestType: request.value,
        question: (byId('nrc-case-question') || {}).value || '',
        activityTitle: getActivity(c).title,
        result: result,
        sources: retrieved.sources,
        completed: {},
        generatedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        generatedWithAI: Boolean(key && typeof window.fetchDirectGeminiWithFallback === 'function')
      };
      if (previous.group === group && previous.requestType === request.value && previous.result) saved.completed = previous.completed || {};
      profile.permitGuide = saved;
      renderGuide(result, retrieved.sources, saved);
      setStatus(saved.generatedWithAI ? 'راهنما از متن اسناد بازیابی‌شده استخراج شد. وضعیت هر مرحله را علامت بزنید و پیشرفت را ذخیره کنید.' : 'منابع مرتبط پیدا شد؛ به‌دلیل آماده نبودن اتصال Gemini، فقط مراحل پایه و اسناد نمایش داده شدند و مدارک قطعی اعلام نشدند.', false);
    } catch (error) {
      if (thisRun !== generationNo || String((getActive() || {}).id || '') !== caseId) return;
      setStatus('ساخت راهنما ناموفق بود: ' + (error && error.message ? error.message : String(error)), false);
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ساخت راهنمای مجوز با خطا روبه‌رو شد؛ وضعیت اتصال و مخزن قوانین را بررسی کنید.', true);
    }
  }
  function copyText(value) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(function () {
        if (typeof window.showToastMsg === 'function') window.showToastMsg('متن راهنمای متقاضی کپی شد.');
      }).catch(function () { legacyCopy(value); });
    } else legacyCopy(value);
  }
  function legacyCopy(value) {
    var temp = document.createElement('textarea');
    temp.value = value;
    temp.style.position = 'fixed'; temp.style.opacity = '0';
    document.body.appendChild(temp); temp.select();
    try { document.execCommand('copy'); if (typeof window.showToastMsg === 'function') window.showToastMsg('متن راهنمای متقاضی کپی شد.'); }
    catch (e) { if (typeof window.showToastMsg === 'function') window.showToastMsg('کپی خودکار انجام نشد؛ متن را دستی انتخاب کنید.', true); }
    temp.remove();
  }
  window.renderNezamRegulatoryCasePanel = function (c) { render(c); };
  window.collectNezamRegulatoryProfileFromForm = collect;
  window.updateNezamRegulatoryCaseEstimate = function () {};

  function init() {
    ensureStyles();
    var c = getActive();
    if (c) render(c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();