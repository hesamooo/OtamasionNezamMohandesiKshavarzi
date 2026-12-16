/* ==========================================================================
   NEZAM636 | Case Center — full workspace rebuild
   UI layer only: preserves the legacy case data model, field IDs and actions.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636CaseCenterLoaded) return;
  window.__nezam636CaseCenterLoaded = true;

  var LEGACY_STEPS = [
    { id: 'sub-list', title: 'فهرست پرونده‌ها', desc: 'جستجو، انتخاب، ادامه یا تشکیل پرونده', action: 'برای شروع یک پرونده را انتخاب کنید یا پرونده جدید بسازید.' },
    { id: 'sub-info', title: 'اطلاعات متقاضی و طرح', desc: 'هویت، شخصیت حقوقی، ظرفیت، زمین، آب و مختصات', action: 'اطلاعات پرونده را تکمیل و با دکمه ذخیره ثبت کنید.' },
    { id: 'sub-guide', title: 'راهنمای مجوز', desc: 'مرحله مجوز، نوع درخواست، مدارک و فرم نهایی', action: 'نوع درخواست را تعیین کنید، راهنما را بسازید و نسخه آن را در پرونده ذخیره کنید.' },
    { id: 'sub-docs', title: 'مدارک و بایگانی', desc: 'چک‌لیست مدارک، بارگذاری و سوابق نسخه‌ها', action: 'مدارک را به نام مدرک درست بارگذاری و وضعیت بایگانی را کنترل کنید.' },
    { id: 'sub-matrix', title: 'استعلام‌ها', desc: 'پیگیری وضعیت هفت مرجع استعلام', action: 'وضعیت هر مرجع را به‌روز کنید و پاسخ‌ها را در سوابق ثبت کنید.' },
    { id: 'sub-history', title: 'سوابق پرونده', desc: 'ثبت پیگیری‌ها، مکاتبات و تغییرات', action: 'هر تماس، مراجعه، دریافت پاسخ و اقدام مهم را ثبت کنید.' }
  ];

  var FLOW_STEPS = [
    LEGACY_STEPS[0], LEGACY_STEPS[1],
    {id:'sub-docs',title:'مدارک و بارگذاری',desc:'دریافت فایل و بررسی مدارک در همین پرونده',action:'فایل‌ها را همین‌جا بارگذاری و نتیجهٔ تطبیق را ثبت کنید.'},
    {id:'sub-visit',title:'بازدید محل',desc:'ثبت زمان و نتیجهٔ بازدید',action:'تاریخ و مستند نتیجهٔ بازدید را ثبت کنید.'},
    {id:'sub-guide',title:'طرح فنی',desc:'بررسی مشخصات، نقشه و نیاز آب',action:'نتیجهٔ بررسی فنی را با مرجع آن ثبت کنید.'},
    {id:'sub-matrix',title:'استعلام‌ها',desc:'پاسخ‌ها و مستندات هر مرجع',action:'تأمین آب و حریم آب را جداگانه تعیین تکلیف کنید.'},
    {id:'sub-establishment-final',title:'بازبینی نهایی',desc:'آمادگی برای اقدام بعدی، نه صدور خودکار',action:'پیش از اقدام رسمی، پرونده و پاسخ‌ها را بازبینی کنید.'},
    LEGACY_STEPS[5]
  ];
  var STEPS = LEGACY_STEPS.concat(FLOW_STEPS.filter(function(s) {
    return !LEGACY_STEPS.some(function(existing) { return existing.id === s.id; });
  }));
  function managed(c) { return !!window.NezamEstablishmentFlow?.isApplicable(c); }
  function orderedSteps(c) { return managed(c) ? FLOW_STEPS : LEGACY_STEPS; }

  var original = {
    switchTab: window.switchCaseSubTab,
    selectCase: window.selectActiveCase,
    newCase: window.startNewCaseWizard,
    saveCase: window.saveActiveCaseChanges,
    deleteCase: window.deleteActiveCase,
    renderDirectory: window.renderApplicantsDirectoryTable,
    renderMatrix: window.renderUnifiedCasesMatrix,
    renderHistory: window.renderActiveCaseHistory,
    renderDocs: window.renderActiveCaseDocsChecklist,
    addHistory: window.addManualHistoryNoteToCase,
    toggleInquiry: window.toggleCaseInquiryStatus
  };
  var state = { current: 'sub-list', mounted: false, directoryBuilt: false, infoDecorated: false, archiveStats: null };
  var refs = {};

  function byId(id) { return document.getElementById(id); }
  function text(value) { return String(value == null ? '' : value); }
  function esc(value) {
    return text(value).replace(/[&<>"']/g, function (ch) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch];
    });
  }
  function normalize(value) {
    return text(value)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
      .replace(/\s+/g, ' ').trim().toLowerCase();
  }
  function fa(value) {
    return text(value).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[Number(d)]; });
  }
  function caseList() {
    return Array.isArray(window.casesDB) ? window.casesDB.filter(Boolean) : [];
  }
  function activeCase() {
    try { return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null; }
    catch (e) { return null; }
  }
  function groupLabel(c) {
    if (!c) return '—';
    if (c.mainGroup === 'GREENHOUSE_MUSHROOM') return 'گلخانه و قارچ';
    if (c.mainGroup === 'CLINIC_PHARMACY') return 'گیاه‌پزشکی';
    return 'دام، طیور و شیلات';
  }
  function entityLabel(c) {
    return c.entityType === 'LEGAL' ? 'شخص حقوقی' :
      c.entityType === 'ORG' ? 'سازمان / نهاد' : 'شخص حقیقی';
  }
  function statusMeta(c) {
    var map = {
      ACTIVE: ['فعال', 'active'],
      IN_PROGRESS: ['در حال پیگیری', 'progress'],
      APPROVED: ['دارای مجوز', 'approved'],
      ARCHIVED: ['راکد / بایگانی', 'archived']
    };
    return map[text(c && c.caseStatus || 'ACTIVE')] || map.ACTIVE;
  }
  function currentStep() {
    var active = document.querySelector('#pane-cases .case-subpane.active');
    return active ? active.id : state.current;
  }
  function infoComplete(c) {
    return !!(c && c.name && c.name !== 'متقاضی جدید' && c.nid &&
      c.project && c.actType && Number(c.count || 0) > 0);
  }
  function guideComplete(c) {
    var guide = c && c.regulatoryProfile && c.regulatoryProfile.permitGuide;
    return !!(guide && guide.formFileId && guide.status === 'generated-and-archived');
  }
  function requiredInquiryKeys() {
    return ['water', 'elec', 'road', 'gas', 'env', 'natres', 'vet'];
  }
  function inquiryProgress(c) {
    var keys = requiredInquiryKeys();
    var data = c && c.inquiries || {};
    return keys.filter(function (key) { return data[key] && data[key] !== 'NONE'; }).length;
  }
  function existingOperationInquiryStatus(c) {
    var keys = requiredInquiryKeys();
    var data = c && c.inquiries || {};
    var approved = keys.filter(function (key) { return data[key] === 'OK'; });
    var rejected = keys.filter(function (key) { return data[key] === 'REJ'; });
    var pending = keys.filter(function (key) { return data[key] !== 'OK' && data[key] !== 'REJ'; });
    return {
      required: keys.length,
      approved: approved.length,
      rejected: rejected.length,
      pending: pending.length,
      allApproved: approved.length === keys.length
    };
  }
  function permitGuideState(c) {
    return c && c.regulatoryProfile && c.regulatoryProfile.permitGuide &&
      typeof c.regulatoryProfile.permitGuide === 'object' ? c.regulatoryProfile.permitGuide : {};
  }
  function isExistingOperationCase(c) {
    var guide = permitGuideState(c);
    return typeof guide.isExistingOperation === 'boolean'
      ? guide.isExistingOperation
      : guide.permitStage === 'existing_operation';
  }
  function existingOperationLandUseReady(c) {
    return permitGuideState(c).landUseChangeStatus === 'OK';
  }
  function getArchiveStats(c) {
    var stats = state.archiveStats;
    return stats && c && String(stats.caseId) === String(c.id) ? stats : null;
  }
  function documentsComplete(c) {
    var stats = getArchiveStats(c);
    return !!(stats && !stats.cloudError && Number(stats.done || 0) >= Number(stats.required || 0));
  }
  function nextCaseStep(c) {
    if (managed(c)) return window.NezamEstablishmentFlow.evaluate(c).first;
    return suggestedStep(c);
  }
  function suggestedStep(c) {
    if (!c) return 'sub-list';
    if (!infoComplete(c)) return 'sub-info';
    if (!guideComplete(c)) return 'sub-guide';

    // بهره‌برداری موجود: تغییر کاربری ← هفت استعلام مثبت ← مدارک معمول بهره‌برداری.
    if (isExistingOperationCase(c)) {
      if (!existingOperationLandUseReady(c)) return 'sub-guide';
      if (!existingOperationInquiryStatus(c).allApproved) return 'sub-matrix';
    }

    if (!documentsComplete(c)) return 'sub-docs';
    if (!isExistingOperationCase(c) && inquiryProgress(c) < 7) return 'sub-matrix';
    return 'sub-history';
  }

  function getExistingOperationNavigationBlock(c, targetId) {
    if (!c || !isExistingOperationCase(c)) return null;

    if (['sub-docs', 'sub-matrix', 'sub-history'].indexOf(targetId) !== -1 &&
        (!guideComplete(c) || !existingOperationLandUseReady(c))) {
      return {
        target: 'sub-guide',
        message: 'ابتدا راهنمای بهره‌برداری موجود را تکمیل و نتیجه مثبت تغییر کاربری را ثبت کنید.'
      };
    }

    if (['sub-docs', 'sub-history'].indexOf(targetId) !== -1 &&
        !existingOperationInquiryStatus(c).allApproved) {
      return {
        target: 'sub-matrix',
        message: 'تا دریافت پاسخ مثبت هر هفت استعلام مرحله تأسیس، ورود به مدارک و مراحل معمول بهره‌برداری مجاز نیست.'
      };
    }

    if (targetId === 'sub-history' && !documentsComplete(c)) {
      return {
        target: 'sub-docs',
        message: 'پس از تأیید هفت استعلام، ابتدا مدارک معمول مرحله بهره‌برداری را تکمیل کنید.'
      };
    }

    return null;
  }

  function buildShell() {
    var pane = byId('pane-cases');
    if (!pane || byId('case-center-v3')) return;
    refs.pane = pane;
    refs.oldDashboard = byId('case-workflow-dashboard');

    var shell = document.createElement('div');
    shell.id = 'case-center-v3';
    shell.innerHTML =
      '<header class="cc3-header">' +
        '<div class="cc3-brand"><span class="cc3-eyebrow">سامانه مدیریت پرونده · مرکز خدمات کشاورزی ۶۳۶ خفر</span>' +
          '<h2>پرونده‌های متقاضیان</h2><p>ثبت، بررسی، پیگیری و بایگانی پرونده در یک مسیر منظم</p></div>' +
        '<div class="cc3-create"><span>پرونده جدید</span>' +
          '<button type="button" data-cc-new="GREENHOUSE_MUSHROOM">گلخانه و قارچ</button>' +
          '<button type="button" data-cc-new="LIVESTOCK_POULTRY_FISHERIES">دام، طیور و شیلات</button>' +
          '<button type="button" data-cc-new="CLINIC_PHARMACY">گیاه‌پزشکی</button></div>' +
      '</header>' +
      '<section class="cc3-active" id="cc3-active-case"></section>' +
      '<div class="cc3-layout">' +
        '<aside class="cc3-rail"><div class="cc3-rail-title">مراحل رسیدگی</div>' +
          '<nav class="cc3-nav" id="cc3-nav" aria-label="مراحل پرونده"></nav>' +
          '<div class="cc3-rail-help"><b>روش کار</b><p>ابتدا پرونده را انتخاب کنید. سپس اطلاعات، راهنمای مجوز، مدارک، استعلام‌ها و سوابق را به‌ترتیب بررسی کنید. هر زمان لازم باشد می‌توانید به مرحله قبل برگردید.</p></div></aside>' +
        '<main class="cc3-main">' +
          '<div class="cc3-main-heading"><div><span id="cc3-step-index"></span><h3 id="cc3-step-title"></h3><p id="cc3-step-desc"></p></div>' +
            '<div class="cc3-guidance" id="cc3-guidance"></div></div>' +
          '<div class="cc3-content" id="cc3-content"></div>' +
          '<footer class="cc3-footer"><button type="button" id="cc3-prev">مرحله قبل</button><span id="cc3-footer-note">امکان بازگشت و اصلاح اطلاعات وجود دارد.</span><button type="button" id="cc3-next">مرحله بعد</button></footer>' +
        '</main>' +
      '</div>';

    if (refs.oldDashboard) refs.oldDashboard.style.display = 'none';
    pane.insertBefore(shell, pane.firstChild);
    refs.shell = shell;
    refs.nav = byId('cc3-nav');
    refs.content = byId('cc3-content');
    refs.active = byId('cc3-active-case');

    STEPS.forEach(function (step, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'cc3-nav-item';
      button.dataset.ccStep = step.id;
      button.innerHTML =
        '<span class="cc3-step-number">' + fa(index + 1) + '</span>' +
        '<span class="cc3-step-copy"><b>' + esc(step.title) + '</b><small>' + esc(step.desc) + '</small></span>' +
        '<span class="cc3-step-state"></span>';
      refs.nav.appendChild(button);
    });

    // Keep every original pane and field ID: the legacy business functions continue to operate on the same DOM.
    STEPS.forEach(function (step) {
      var section = byId(step.id);
      if (section) {
        section.classList.remove('active');
        refs.content.appendChild(section);
      }
    });
    state.current = 'sub-list';
    decorateInfoForm();
    buildDirectory();
    state.mounted = true;
  }

  function buildDirectory() {
    if (state.directoryBuilt) return;
    var listPane = byId('sub-list');
    var card = listPane && listPane.querySelector('.card-clean');
    var tbody = byId('applicants-directory-tbody');
    if (!card || !tbody) return;

    var filterRow = byId('adv-search-q') && byId('adv-search-q').closest('.row');
    var oldTitle = card.querySelector('.d-flex.flex-wrap.justify-content-between');
    var tableWrap = tbody.closest('.table-responsive');
    if (oldTitle) oldTitle.style.display = 'none';
    if (tableWrap) tableWrap.style.display = 'none';

    var view = document.createElement('section');
    view.id = 'cc3-directory';
    view.className = 'cc3-directory';
    view.innerHTML =
      '<div class="cc3-directory-head"><div><h4>فهرست پرونده‌ها</h4><p>برای یافتن پرونده، بخشی از نام، کد ملی، شماره پرونده، نوع فعالیت یا روستا را جستجو کنید.</p></div>' +
        '<button type="button" class="cc3-clear" id="cc3-clear-filters">پاک‌کردن فیلترها</button></div>' +
      '<div class="cc3-stats" id="cc3-stats"></div>' +
      '<div class="cc3-filter-label">جستجو و فیلتر پرونده‌ها</div>' +
      '<div class="cc3-filter-host" id="cc3-filter-host"></div>' +
      '<div class="cc3-results-head"><b>نتایج جستجو</b><span id="cc3-result-count"></span></div>' +
      '<div class="cc3-cards" id="cc3-cards"></div>';
    if (filterRow) {
      filterRow.classList.add('cc3-filter-row');
      // These controls are now managed by the case-center event delegation; remove legacy inline handlers to avoid duplicate rendering.
      filterRow.querySelectorAll('input,select').forEach(function (control) {
        control.removeAttribute('oninput');
        control.removeAttribute('onchange');
      });
      view.querySelector('#cc3-filter-host').appendChild(filterRow);
    }
    if (tableWrap) card.insertBefore(view, tableWrap);
    else card.appendChild(view);
    state.directoryBuilt = true;
  }

  function decorateInfoForm() {
    if (state.infoDecorated) return;
    var pane = byId('sub-info');
    var card = pane && pane.querySelector('.card-clean');
    if (!card) return;
    function heading(id, anchor, title, description) {
      if (!anchor || byId(id)) return;
      var h = document.createElement('div');
      h.id = id;
      h.className = 'cc3-form-section';
      h.innerHTML = '<b>' + esc(title) + '</b><small>' + esc(description) + '</small>';
      anchor.parentNode.insertBefore(h, anchor);
    }
    var rows = Array.prototype.slice.call(card.children).filter(function (node) {
      return node.classList && node.classList.contains('row');
    });
    if (rows[0]) heading('cc3-info-identity', rows[0], '۳. مشخصات متقاضی', 'گروه تخصصی، نوع فعالیت، نوع شخصیت و اطلاعات شناسایی متقاضی را ثبت کنید.');
    var legal = byId('c-legal-extra-fields');
    if (legal) heading('cc3-info-legal', legal, '۲. اطلاعات ثبتی شرکت یا سازمان', 'این بخش برای اشخاص حقوقی و سازمان‌ها تکمیل می‌شود.');
    var calculator = byId('case-technical-calculator');
    var technical = calculator && calculator.closest ? calculator.closest('.row') : null;
    if (technical) heading('cc3-info-technical', technical, '۳. مشخصات فنی و محل اجرای طرح', 'نوع فعالیت و یک مبنای اصلی کافی است؛ نتیجهٔ مستند جدا از اطلاعات واقعی نمایش داده می‌شود.');
    var points = byId('case-segmented-points-tbody');
    var coordinates = points && points.closest ? points.closest('.row') : null;
    if (coordinates) heading('cc3-info-coordinates', coordinates, '۴. مختصات و موقعیت زمین', 'نقاط UTM یا مختصات جغرافیایی را وارد کنید؛ اطلاعات نقشه باید با محل واقعی تطبیق داشته باشد.');
    var custom = byId('c-custom-fields-summary');
    if (custom) heading('cc3-info-custom', custom, '۵. اطلاعات تکمیلی پرونده', 'فیلدهای اختصاصی موردنیاز این پرونده در این بخش نمایش داده می‌شوند.');
    state.infoDecorated = true;
  }

  function renderStats() {
    var list = caseList();
    var count = list.length;
    var active = list.filter(function (c) { return (c.caseStatus || 'ACTIVE') === 'ACTIVE'; }).length;
    var progress = list.filter(function (c) { return c.caseStatus === 'IN_PROGRESS'; }).length;
    var approved = list.filter(function (c) { return c.caseStatus === 'APPROVED'; }).length;
    var stats = byId('cc3-stats');
    if (!stats) return;
    stats.innerHTML = [
      ['کل پرونده‌ها', count, 'total'],
      ['فعال', active, 'active'],
      ['در حال پیگیری', progress, 'progress'],
      ['دارای مجوز', approved, 'approved']
    ].map(function (item) {
      return '<div class="cc3-stat cc3-stat-' + item[2] + '"><span>' + esc(item[0]) + '</span><b>' + esc(fa(item[1])) + '</b></div>';
    }).join('');
  }

  function renderDirectory() {
    if (!state.directoryBuilt) buildDirectory();
    var grid = byId('cc3-cards');
    if (!grid) return;
    var all = caseList();
    var query = normalize((byId('adv-search-q') || {}).value || '');
    var group = (byId('adv-filter-group') || {}).value || 'ALL';
    var entity = (byId('adv-filter-entity') || {}).value || 'ALL';
    var status = (byId('adv-filter-status') || {}).value || 'ALL';
    var date = normalize((byId('adv-filter-date') || {}).value || '');
    var sort = (byId('cc3-sort') || {}).value || 'newest';

    renderStats();
    var matches = all.filter(function (c) {
      if (group !== 'ALL' && c.mainGroup !== group) return false;
      if (entity !== 'ALL' && (c.entityType || 'INDIVIDUAL') !== entity) return false;
      if (status !== 'ALL' && (c.caseStatus || 'ACTIVE') !== status) return false;
      if (date && normalize(c.issueDate || '').indexOf(date) < 0) return false;
      var hay = normalize([c.code,c.name,c.nid,c.mobile,c.project,c.loc,c.landParcel,c.repName,c.regNo].join(' '));
      return !query || hay.indexOf(query) !== -1;
    });
    if (sort === 'oldest') matches.reverse();
    if (sort === 'name') matches.sort(function (a,b) { return text(a.name).localeCompare(text(b.name), 'fa'); });

    var count = byId('cc3-result-count');
    if (count) count.textContent = fa(matches.length) + ' از ' + fa(all.length) + ' پرونده';
    var queryText = query || group !== 'ALL' || entity !== 'ALL' || status !== 'ALL' || date;
    if (!matches.length) {
      grid.innerHTML = '<div class="cc3-empty"><b>' + (queryText ? 'پرونده‌ای با این مشخصات پیدا نشد.' : 'هنوز پرونده‌ای ثبت نشده است.') + '</b><span>' +
        (queryText ? 'فیلترها را تغییر دهید یا آن‌ها را پاک کنید.' : 'از دکمه‌های بالای صفحه برای تشکیل نخستین پرونده استفاده کنید.') + '</span></div>';
      return;
    }
    var codeCounts = new Map();
    all.forEach(function(c) {
      var key = window.caseCodeKey(c.code);
      if (key) codeCounts.set(key, (codeCounts.get(key) || 0) + 1);
    });
    grid.innerHTML = matches.map(function (c) {
      var selected = String(c.id) === String(window.activeCaseId || '');
      var st = statusMeta(c);
      var next = nextCaseStep(c);
      var nextName = (orderedSteps(c).find(function (s) { return s.id === next; }) || STEPS[1]).title;
      return '<article class="cc3-case-card ' + (selected ? 'is-selected' : '') + '" data-case-card="' + esc(c.id) + '">' +
        '<div class="cc3-card-top"><div class="cc3-card-name"><span class="cc3-case-code">کلاسه ' + esc(fa(c.code || '—')) + (codeCounts.get(window.caseCodeKey(c.code)) > 1 ? ' · کلاسه تکراری' : '') + '</span><h5>' + esc(c.name || 'متقاضی جدید') + '</h5>' +
          '<small>' + esc(entityLabel(c)) + ' · شناسه ' + esc(fa(c.nid || 'ثبت نشده')) + '</small></div>' +
          '<span class="cc3-status cc3-status-' + st[1] + '">' + esc(st[0]) + '</span></div>' +
        '<div class="cc3-card-data">' +
          '<div><small>گروه فعالیت</small><b>' + esc(groupLabel(c)) + '</b></div>' +
          '<div><small>نوع طرح</small><b>' + esc(c.project || 'ثبت نشده') + '</b></div>' +
          '<div><small>ظرفیت</small><b>' + esc(fa(c.cap || 'ثبت نشده')) + '</b></div>' +
          '<div><small>مساحت زمین</small><b>' + esc(c.land ? fa(c.land) + ' مترمربع' : 'ثبت نشده') + '</b></div>' +
          '<div><small>موقعیت</small><b>' + esc(c.loc || 'ثبت نشده') + '</b></div>' +
          '<div><small>تاریخ تشکیل</small><b>' + esc(fa(c.issueDate || 'ثبت نشده')) + '</b></div>' +
        '</div>' +
        '<div class="cc3-card-footer"><span>پیشنهاد ادامه: <b>' + esc(nextName) + '</b></span>' +
          '<div class="cc3-card-actions">' +
            '<button type="button" class="primary" data-case-action="open" data-case-id="' + esc(c.id) + '">بازکردن پرونده</button>' +
            '<button type="button" data-case-action="continue" data-case-id="' + esc(c.id) + '">ادامه رسیدگی</button>' +
            '<button type="button" data-case-action="map" data-case-id="' + esc(c.id) + '">کروکی</button>' +
            '<button type="button" data-case-action="letter" data-case-id="' + esc(c.id) + '">مکاتبات</button>' +
          '</div></div></article>';
    }).join('');
  }

  function renderActiveCase() {
    var c = activeCase();
    if (!refs.active) return;
    if (!c) {
      refs.active.innerHTML = '<div class="cc3-no-active"><span class="cc3-no-active-icon">!</span><div><b>پرونده‌ای انتخاب نشده است</b><small>برای شروع، یک پرونده را از فهرست باز کنید یا با یکی از دکمه‌های بالای صفحه پرونده جدید بسازید.</small></div></div>' +
        '<div class="cc3-active-actions"><span>پس از انتخاب پرونده، خلاصه اطلاعات و میانبرهای آن در این قسمت نمایش داده می‌شود.</span></div>';
      return;
    }
    var st = statusMeta(c);
    refs.active.innerHTML =
      '<div class="cc3-active-person"><span class="cc3-active-icon">۶۳۶</span><div><span class="cc3-active-label">پرونده فعال</span><b>' + esc(c.name || 'متقاضی بدون نام') + '</b>' +
        '<small>کلاسه ' + esc(fa(c.code || '—')) + ' · شناسه ' + esc(fa(c.nid || 'ثبت نشده')) + '</small></div></div>' +
      '<div class="cc3-active-facts"><span>' + esc(groupLabel(c)) + '</span><span>' + esc(c.project || 'نوع طرح مشخص نشده') + '</span><span>ظرفیت: ' + esc(fa(c.cap || 'ثبت نشده')) + '</span>' +
        '<span class="cc3-status cc3-status-' + st[1] + '">' + esc(st[0]) + '</span></div>' +
      '<div class="cc3-active-actions"><button type="button" data-cc-quick="info">اطلاعات</button><button type="button" data-cc-quick="map">کروکی زمین</button><button type="button" data-cc-quick="letters">مکاتبات</button><button type="button" onclick="NezamSms.open()">پیامک متقاضی</button><button type="button" onclick="switchMainPane(\'pane-technical\')">محاسبات فنی</button><button type="button" data-cc-quick="list">فهرست پرونده‌ها</button></div>';
  }

  function statusForStep(c, id) {
    if (!c) {
      if (id === 'sub-list') return 'شروع';
      if (id === 'sub-matrix') return 'فهرست استعلام همه پرونده‌ها';
      return 'ابتدا پرونده انتخاب شود';
    }
    if (id === 'sub-list') return 'پرونده انتخاب شده';
    if (managed(c)) {
      var flow = window.NezamEstablishmentFlow.evaluate(c);
      if (id === 'sub-matrix') return fa(flow.keys.length - flow.unresolved.length) + ' از ' + fa(flow.keys.length) + ' تعیین تکلیف شد';
      if (id === 'sub-establishment-final') return flow.marked ? 'بازبینی ثبت شده' : 'بازبینی ثبت نشده';
      if (id in flow.status) return flow.status[id] ? 'تکمیل شده' : 'نیازمند تکمیل';
    }
    if (id === 'sub-info') return infoComplete(c) ? 'اطلاعات پایه تکمیل' : 'نیازمند تکمیل';
    if (id === 'sub-guide') return guideComplete(c) ? 'فرم بایگانی شده' : 'فرم ساخته نشده';
    if (id === 'sub-docs') {
      var archive = getArchiveStats(c);
      if (!archive) return 'در انتظار دریافت وضعیت از Google Drive';
      if (archive.cloudError) return 'خطا در دریافت بایگانی';
      return documentsComplete(c)
        ? 'مدارک الزامی کامل · ' + fa(archive.done) + ' از ' + fa(archive.required)
        : fa(archive.done) + ' از ' + fa(archive.required) + ' مدرک · ' + fa(archive.missing || 0) + ' نقص';
    }
    if (id === 'sub-matrix') {
      if (isExistingOperationCase(c)) {
        var inquiryStatus = existingOperationInquiryStatus(c);
        return fa(inquiryStatus.approved) + ' از ' + fa(inquiryStatus.required) + ' استعلام با پاسخ مثبت' +
          (inquiryStatus.rejected ? ' · ' + fa(inquiryStatus.rejected) + ' رد/نقص' : '') +
          (inquiryStatus.pending ? ' · ' + fa(inquiryStatus.pending) + ' در انتظار تعیین تکلیف' : '');
      }
      return fa(inquiryProgress(c)) + ' از ۷ وضعیت ثبت شده';
    }
    if (id === 'sub-history') {
      if (isExistingOperationCase(c) && !existingOperationInquiryStatus(c).allApproved) return 'پس از تأیید همه استعلام‌های مرحله تأسیس';
      return fa((c.history || []).length) + ' سابقه ثبت‌شده';
    }
    return '';
  }

  function render() {
    if (!state.mounted) return;
    var c = activeCase();
    var id = currentStep();
    var ordered = orderedSteps(c);
    var api = window.NezamEstablishmentFlow;
    var flow = managed(c) ? api.evaluate(c) : null;
    var index = ordered.findIndex(function (step) { return step.id === id; });
    if (index < 0) { id = c ? 'sub-info' : 'sub-list'; index = c ? 1 : 0; }
    if (flow && api.block(c, id)) {
      id = flow.first;
      index = ordered.findIndex(function (step) { return step.id === id; });
    }
    state.current = id;
    renderActiveCase();
    renderDirectory();

    var step = ordered[index];
    byId('cc3-step-index').textContent = 'مرحله ' + fa(index + 1) + ' از ' + fa(ordered.length);
    byId('cc3-step-title').textContent = step.title;
    byId('cc3-step-desc').textContent = step.desc;
    byId('cc3-guidance').textContent = step.action;

    refs.nav.querySelectorAll('[data-cc-step]').forEach(function (button) {
      var stepId = button.dataset.ccStep;
      var at = ordered.findIndex(function(s) { return s.id === stepId; });
      button.hidden = at < 0;
      button.style.display = at < 0 ? 'none' : '';
      if (at < 0) return;
      button.querySelector('.cc3-step-number').textContent = fa(at + 1);
      button.querySelector('b').textContent = ordered[at].title;
      button.classList.toggle('is-current', stepId === id);
      button.classList.toggle('is-locked', (flow && api.block(c, stepId)) || (!c && stepId !== 'sub-list' && stepId !== 'sub-matrix'));
      var small = button.querySelector('small');
      if (small) small.textContent = statusForStep(c, stepId);
      var stateText = button.querySelector('.cc3-step-state');
      if (stateText) {
        var complete = stepId === 'sub-list' ? !!c :
          stepId === 'sub-info' ? infoComplete(c) :
          stepId === 'sub-guide' ? guideComplete(c) :
          stepId === 'sub-docs' ? documentsComplete(c) :
          stepId === 'sub-matrix' ? (isExistingOperationCase(c) ? existingOperationInquiryStatus(c).allApproved : inquiryProgress(c) === 7) :
          stepId === 'sub-history' ? (!!(c && c.history && c.history.length > 1) && (!isExistingOperationCase(c) || (guideComplete(c) && existingOperationLandUseReady(c) && documentsComplete(c) && existingOperationInquiryStatus(c).allApproved))) : false;
        if (flow && stepId in flow.status) complete = flow.status[stepId];
        if (flow && stepId === 'sub-establishment-final') complete = flow.marked;
        stateText.textContent = complete ? '✓' : '';
      }
    });

    ordered.forEach(function(item, position) {
      var element = refs.nav.querySelector('[data-cc-step="' + item.id + '"]');
      if (refs.nav.children[position] !== element) refs.nav.insertBefore(element, refs.nav.children[position] || null);
    });
    var previous = byId('cc3-prev'), next = byId('cc3-next');
    if (previous) previous.disabled = index === 0;
    if (next) next.disabled = index === ordered.length - 1;
    if (next) next.textContent = 'مرحله بعد';
    var pane = byId(id);
    STEPS.forEach(function (s) {
      var section = byId(s.id);
      if (section) section.classList.toggle('active', s.id === id);
    });
    if (api?.render) api.render(c);
    if (!pane) return;
  }

  function go(id) {
    if (!STEPS.some(function (step) { return step.id === id; })) return;
    if (id !== 'sub-info' && window.caseDraft && !window.confirmCaseDraftExit()) return;
    var currentCase = activeCase();
    if (!orderedSteps(currentCase).some(function(step) { return step.id === id; })) return;
    if (managed(currentCase) && window.NezamEstablishmentFlow.block(currentCase, id)) {
      var first = window.NezamEstablishmentFlow.evaluate(currentCase).first;
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ابتدا «' + window.NezamEstablishmentFlow.stepLabel(first) + '» را کامل کنید.', true);
      if (currentStep() !== first) go(first);
      return;
    }
    if (currentCase) {
      var navigationBlock = getExistingOperationNavigationBlock(currentCase, id);
      if (navigationBlock) {
        if (typeof window.showToastMsg === 'function') window.showToastMsg(navigationBlock.message, true);
        go(navigationBlock.target);
        return;
      }
    }
    if (id !== 'sub-list' && id !== 'sub-matrix' && !(window.caseDraft && id === 'sub-info') && !activeCase()) {
      if (typeof window.requireActiveCase === 'function') {
        window.requireActiveCase('ورود به ' + (STEPS.find(function (s) { return s.id === id; }) || {}).title, function () { go(id); });
      }
      return;
    }
    if (typeof original.switchTab === 'function') original.switchTab(id);
    STEPS.forEach(function (step) {
      var section = byId(step.id);
      if (section) section.classList.toggle('active', step.id === id);
    });
    state.current = id;
    render();
  }

  function bindShell() {
    refs.shell.addEventListener('click', function (event) {
      var navButton = event.target.closest('[data-cc-step]');
      if (navButton) { go(navButton.dataset.ccStep); return; }
      var createButton = event.target.closest('[data-cc-new]');
      if (createButton) {
        if (typeof original.newCase === 'function') original.newCase(createButton.dataset.ccNew);
        window.setTimeout(render, 0);
        return;
      }
      var cardAction = event.target.closest('#cc3-cards [data-case-action]');
      if (cardAction) {
        var record = caseList().find(function (item) { return String(item.id) === String(cardAction.dataset.caseId); });
        if (!record || typeof window.selectActiveCase !== 'function') return;
        var action = cardAction.dataset.caseAction;
        if (window.selectActiveCase(record.id) === false) return;
        if (action === 'map') window.switchMainPane('pane-croquis');
        else if (action === 'letter') window.switchMainPane('pane-letters');
        else if (action === 'continue') go(nextCaseStep(record));
        else go('sub-info');
        render();
        return;
      }
      var quick = event.target.closest('[data-cc-quick]');
      if (quick) {
        var actionQuick = quick.dataset.ccQuick;
        if (actionQuick === 'info') go('sub-info');
        else if (actionQuick === 'map') window.switchMainPane('pane-croquis');
        else if (actionQuick === 'letters') window.switchMainPane('pane-letters');
        else go('sub-list');
        return;
      }
      if (event.target.closest('#cc3-prev')) {
        var ordered = orderedSteps(activeCase());
        var at = ordered.findIndex(function (s) { return s.id === currentStep(); });
        if (at > 0) go(ordered[at - 1].id);
        return;
      }
      if (event.target.closest('#cc3-next')) {
        var ordered = orderedSteps(activeCase());
        var nextAt = ordered.findIndex(function (s) { return s.id === currentStep(); });
        if (nextAt >= 0 && nextAt < ordered.length - 1) go(ordered[nextAt + 1].id);
        return;
      }
      if (event.target.closest('#cc3-clear-filters')) {
        ['adv-search-q','adv-filter-group','adv-filter-entity','adv-filter-status','adv-filter-date'].forEach(function (id) {
          var input = byId(id);
          if (!input) return;
          input.value = input.tagName === 'SELECT' ? 'ALL' : '';
        });
        if (byId('cc3-sort')) byId('cc3-sort').value = 'newest';
        renderDirectory();
      }
    });

    var filterHost = byId('cc3-filter-host');
    if (filterHost) {
      filterHost.addEventListener('input', renderDirectory);
      filterHost.addEventListener('change', renderDirectory);
    }
    var searchRow = byId('cc3-filter-host') && byId('cc3-filter-host').querySelector('.cc3-filter-row');
    if (searchRow) {
      var sort = document.createElement('label');
      sort.className = 'cc3-sort';
      sort.innerHTML = '<span>مرتب‌سازی</span><select id="cc3-sort"><option value="newest">جدیدترین ابتدا</option><option value="oldest">قدیمی‌ترین ابتدا</option><option value="name">نام متقاضی</option></select>';
      searchRow.appendChild(sort);
    }
  }

  function style() {
    if (byId('cc3-style')) return;
    var node = document.createElement('style');
    node.id = 'cc3-style';
    node.textContent = [
      '#case-center-v3{direction:rtl;color:#26382d;font-family:Tahoma,Arial,sans-serif;margin:0 0 24px}',
      '#case-center-v3 *{box-sizing:border-box}',
      '.cc3-header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;flex-wrap:wrap;padding:20px 22px;background:#fff;border:1px solid #e0e8e1;border-radius:16px}',
      '.cc3-eyebrow{font-size:10px;font-weight:800;color:#6b8c72}.cc3-brand h2{margin:5px 0;color:#204b31;font-size:21px;font-weight:900}.cc3-brand p{margin:0;color:#77837a;font-size:11px;line-height:1.9}',
      '.cc3-create{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.cc3-create>span{font-size:10px;font-weight:900;color:#6b796e;margin-left:4px}.cc3-create button{border:1px solid #d5e2d7;background:#f7faf7;color:#315b3c;border-radius:8px;padding:9px 11px;font:800 10px Tahoma;cursor:pointer}.cc3-create button:hover{background:#eaf3eb;border-color:#aecbb4}',
      '.cc3-active{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:13px 17px;margin-top:10px;background:#f5f8f5;border:1px solid #e0e8e1;border-radius:12px}',
      '.cc3-no-active{display:flex;align-items:center;gap:10px}.cc3-no-active-icon{width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:#fff0dd;color:#9a6b22;font-weight:900}.cc3-no-active b{display:block;font-size:11px;color:#425747}.cc3-no-active small{display:block;margin-top:3px;color:#7a867d;font-size:9px;line-height:1.8}',
      '.cc3-active-person{display:flex;align-items:center;gap:10px}.cc3-active-icon{width:41px;height:41px;display:grid;place-items:center;border-radius:11px;background:#e2eee4;color:#315e3c;font-size:10px;font-weight:900}.cc3-active-label{display:block;color:#77907b;font-size:8px;font-weight:800}.cc3-active-person b{display:block;margin:3px 0;color:#244a30;font-size:13px}.cc3-active-person small{display:block;color:#7b887e;font-size:9px}',
      '.cc3-active-facts{display:flex;gap:6px;flex-wrap:wrap}.cc3-active-facts>span{padding:6px 9px;background:#fff;border:1px solid #e0e8e1;border-radius:7px;color:#5e7062;font-size:9px}.cc3-status{display:inline-flex!important;align-items:center;border-radius:20px;padding:5px 8px;font-size:8px;font-weight:900;white-space:nowrap}.cc3-status-active{background:#e8f4ea!important;color:#2d6840!important;border-color:#d6e7d8!important}.cc3-status-progress{background:#fff4d8!important;color:#82641b!important;border-color:#f0e2b9!important}.cc3-status-approved{background:#e8f0fb!important;color:#345f91!important;border-color:#d9e3f2!important}.cc3-status-archived{background:#eef0ef!important;color:#68736b!important;border-color:#e1e4e1!important}',
      '.cc3-active-actions{display:flex;gap:6px;flex-wrap:wrap}.cc3-active-actions button{border:1px solid #dbe5dc;background:#fff;color:#416348;padding:7px 10px;border-radius:7px;font:800 9px Tahoma;cursor:pointer}',
      '.cc3-layout{display:grid;grid-template-columns:235px minmax(0,1fr);gap:13px;align-items:start;margin-top:12px}',
      '.cc3-rail{position:sticky;top:12px;padding:12px;background:#fff;border:1px solid #e1e9e2;border-radius:12px}.cc3-rail-title{padding:4px 7px 11px;color:#385d40;font-size:11px;font-weight:900}.cc3-nav{display:flex;flex-direction:column;gap:5px}',
      '.cc3-nav-item{width:100%;display:flex;align-items:center;gap:8px;text-align:right;padding:10px 8px;border:1px solid transparent;border-radius:9px;background:#fff;color:#45584a;cursor:pointer;font-family:Tahoma}.cc3-nav-item:hover{background:#f7faf7;border-color:#e4ece5}.cc3-nav-item.is-current{background:#edf5ee;border-color:#cfe0d1}.cc3-nav-item.is-locked{opacity:.55}.cc3-step-number{width:28px;height:28px;flex:0 0 28px;display:grid;place-items:center;border-radius:8px;background:#eff3ef;color:#627368;font-size:10px;font-weight:900}.cc3-nav-item.is-current .cc3-step-number{background:#2f7048;color:#fff}.cc3-step-copy{min-width:0;flex:1}.cc3-step-copy b{display:block;color:#36513d;font-size:10px}.cc3-step-copy small{display:block;margin-top:4px;color:#849087;font-size:8px;line-height:1.6}.cc3-step-state{font-size:10px;color:#36814d;font-weight:900}',
      '.cc3-rail-help{margin-top:13px;padding:10px;background:#f7faf7;border-radius:8px}.cc3-rail-help b{font-size:9px;color:#52705a}.cc3-rail-help p{font-size:9px;color:#7a867d;line-height:1.85;margin:5px 0 0}',
      '.cc3-main{min-width:0;padding:14px;background:#f7f9f7;border:1px solid #e1e9e2;border-radius:12px}.cc3-main-heading{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:2px 2px 12px;border-bottom:1px solid #e2e9e3}.cc3-main-heading h3{margin:4px 0;color:#244c31;font-size:16px;font-weight:900}.cc3-main-heading p{margin:0;color:#7c887f;font-size:10px;line-height:1.8}#cc3-step-index{font-size:9px;color:#739078;font-weight:900}.cc3-guidance{max-width:330px;padding:8px 10px;background:#edf4ee;border:1px solid #dce9dd;border-radius:8px;color:#527058;font-size:9px;line-height:1.85}',
      '.cc3-content{min-width:0}.cc3-content .case-subpane{display:none!important}.cc3-content .case-subpane.active{display:block!important}.cc3-content .card-clean{padding:15px;background:#fff;border:1px solid #e2e9e3;border-radius:10px;box-shadow:none;margin-bottom:12px}.cc3-content .case-flow-footer{display:none!important}',
      '.cc3-directory-head,.cc3-results-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cc3-directory-head h4{margin:0 0 4px;color:#2d5739;font-size:14px}.cc3-directory-head p{margin:0;color:#77847a;font-size:9px;line-height:1.8}.cc3-clear{border:1px solid #dce6dd;background:#fff;border-radius:7px;padding:7px 10px;color:#5f7563;font:800 9px Tahoma;cursor:pointer}',
      '.cc3-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.cc3-stat{display:flex;flex-direction:column;gap:5px;padding:10px 12px;background:#f8faf8;border:1px solid #e5ece5;border-radius:9px}.cc3-stat span{font-size:8px;color:#7e8a80}.cc3-stat b{font-size:18px;color:#2e6841}.cc3-stat-progress b{color:#8a6e28}.cc3-stat-approved b{color:#466e9a}',
      '.cc3-filter-label{margin:14px 0 7px;color:#536d58;font-size:10px;font-weight:900}.cc3-filter-row{display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr));gap:8px;margin:0!important;padding:10px!important;border:1px solid #e4ebe4!important;border-radius:9px;background:#fbfcfb!important}.cc3-filter-row>div{width:auto!important;max-width:none!important;grid-column:span 3;padding:0!important;margin:0!important}.cc3-filter-row>div:first-child{grid-column:span 4}.cc3-filter-row label{display:block;margin-bottom:4px;font-size:8px}.cc3-filter-row input,.cc3-filter-row select{min-height:36px;font-size:10px;border:1px solid #d8e3d9;border-radius:7px}.cc3-sort{grid-column:span 2;display:flex;flex-direction:column;justify-content:flex-end;gap:4px;font-size:8px;color:#687b6b}.cc3-sort select{min-height:36px;border:1px solid #d8e3d9;border-radius:7px;font:10px Tahoma;background:#fff;padding:5px}',
      '.cc3-results-head{margin:14px 0 8px;color:#49634e;font-size:10px}.cc3-results-head span{color:#7b887d;font-size:9px}',
      '.cc3-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cc3-case-card{min-width:0;padding:12px;border:1px solid #e2eae3;border-radius:10px;background:#fff;transition:border-color .15s,box-shadow .15s}.cc3-case-card.is-selected{border-color:#76a984;box-shadow:0 0 0 2px rgba(65,126,79,.09);background:#fcfffc}.cc3-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.cc3-case-code{font-size:8px;color:#588064;font-weight:900}.cc3-card-name h5{margin:4px 0;color:#294831;font-size:12px;font-weight:900}.cc3-card-name small{font-size:8px;color:#879188}.cc3-card-data{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0}.cc3-card-data>div{min-width:0;padding:7px 8px;border-radius:7px;background:#f7f9f7}.cc3-card-data small{display:block;margin-bottom:3px;color:#8a958c;font-size:7px}.cc3-card-data b{display:block;color:#526b57;font-size:9px;line-height:1.65;overflow-wrap:anywhere}.cc3-card-footer{display:flex;justify-content:space-between;align-items:flex-end;gap:8px;flex-wrap:wrap;padding-top:9px;border-top:1px solid #edf1ed}.cc3-card-footer>span{font-size:8px;color:#859087}.cc3-card-footer>span b{color:#47674d}.cc3-card-actions{display:flex;flex-wrap:wrap;gap:5px}.cc3-card-actions button{border:1px solid #dce7de;background:#fff;color:#49664e;border-radius:6px;padding:6px 8px;font:800 8px Tahoma;cursor:pointer}.cc3-card-actions button.primary{background:#2f7048;color:#fff;border-color:#2f7048}.cc3-empty{grid-column:1/-1;padding:25px;border:1px dashed #cbd9ce;border-radius:10px;text-align:center;color:#6e7c72}.cc3-empty b{display:block;font-size:11px}.cc3-empty span{display:block;margin-top:5px;font-size:9px}',
      '.cc3-form-section{display:flex;flex-direction:column;gap:4px;margin:18px 0 9px;padding:10px 12px;background:#f4f8f4;border-right:3px solid #4d8a5d;border-radius:7px}.cc3-form-section b{color:#315d3d;font-size:10px}.cc3-form-section small{color:#7b887e;font-size:8px;line-height:1.8}.cc3-content #sub-info>.card-clean>.border-bottom{position:relative}.cc3-content #sub-info .btn{border-radius:7px;font-size:9px}.cc3-content input,.cc3-content select,.cc3-content textarea{max-width:100%}',
      '.cc3-content #sub-docs .table-responsive,.cc3-content #sub-matrix .table-responsive,.cc3-content #sub-history .table-responsive{overflow-x:auto;border:1px solid #e4ebe4;border-radius:8px}.cc3-content #sub-docs .table,.cc3-content #sub-matrix .table,.cc3-content #sub-history .table{min-width:650px;margin:0}.cc3-content #sub-matrix .inquiry-hub-banner{border:1px solid #e0e9e1;border-radius:10px;background:#f8faf8;padding:12px;margin-bottom:12px}.cc3-content #sub-history #new-history-note-input{min-width:0}',
      '.cc3-footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:13px;padding-top:12px;border-top:1px solid #e2e9e3}.cc3-footer button{border:1px solid #d7e3d8;background:#fff;color:#42634a;border-radius:7px;padding:8px 13px;font:800 9px Tahoma;cursor:pointer}.cc3-footer button:last-child{background:#2f7048;color:#fff;border-color:#2f7048}.cc3-footer button:disabled{opacity:.35;cursor:not-allowed}.cc3-footer span{flex:1;text-align:center;color:#879288;font-size:8px}',
      '@media(max-width:1050px){.cc3-layout{grid-template-columns:1fr}.cc3-rail{position:static}.cc3-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.cc3-rail-help{display:none}}',
      '@media(max-width:760px){.cc3-filter-row>div,.cc3-filter-row>div:first-child{grid-column:span 6}.cc3-sort{grid-column:span 6}.cc3-cards{grid-template-columns:1fr}.cc3-active{padding:11px}.cc3-main{padding:10px}}',
      '@media(max-width:520px){.cc3-header{padding:14px}.cc3-brand h2{font-size:18px}.cc3-create{width:100%}.cc3-create button{flex:1}.cc3-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.cc3-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.cc3-filter-row>div,.cc3-filter-row>div:first-child,.cc3-sort{grid-column:span 12}.cc3-card-actions button{flex:1}.cc3-active-actions{width:100%}.cc3-footer span{order:3;flex-basis:100%}}'
    ].join('');
    document.head.appendChild(node);
  }

  function installWrappers() {
    if (original.switchTab) {
      window.switchCaseSubTab = function (id) { go(id); };
    }
    if (original.selectCase) {
      window.selectActiveCase = function () {
        var result = original.selectCase.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.newCase) {
      window.startNewCaseWizard = function () {
        var result = original.newCase.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.saveCase) {
      window.saveActiveCaseChanges = function () {
        var result = original.saveCase.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.deleteCase) {
      window.deleteActiveCase = function () {
        var result = original.deleteCase.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.renderDirectory) {
      window.renderApplicantsDirectoryTable = function () {
        var result = original.renderDirectory.apply(this, arguments);
        renderDirectory();
        return result;
      };
    }
    if (original.renderMatrix) {
      window.renderUnifiedCasesMatrix = function () {
        var result = original.renderMatrix.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.renderHistory) {
      window.renderActiveCaseHistory = function () {
        var result = original.renderHistory.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.renderDocs) {
      window.renderActiveCaseDocsChecklist = function () {
        // Invalidate the previous Drive snapshot until this refresh completes.
        state.archiveStats = null;
        var result = original.renderDocs.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.addHistory) {
      window.addManualHistoryNoteToCase = function () {
        var result = original.addHistory.apply(this, arguments);
        window.setTimeout(render, 0);
        return result;
      };
    }
    if (original.toggleInquiry) {
      window.toggleCaseInquiryStatus = function () {
        var result = original.toggleInquiry.apply(this, arguments);
        if (typeof window.refreshNezamExistingOperationState === 'function') {
          window.refreshNezamExistingOperationState(activeCase());
        }
        window.setTimeout(render, 0);
        return result;
      };
    }
  }

  window.updateCaseWorkflowArchiveStats = function (stats) {
    var c = activeCase();
    if (!c || !stats || typeof stats !== 'object') return;
    if (stats.caseId && String(stats.caseId) !== String(c.id)) return;
    state.archiveStats = Object.assign({}, stats, {
      caseId: String(c.id),
      updatedAt: Date.now()
    });
    render();
  };

  window.updateNezamCaseCenter = render;

  function init() {
    style();
    buildShell();
    if (!state.mounted) return;
    installWrappers();
    bindShell();
    // Ensure the starting tab is the directory and legacy content is rendered once.
    if (!currentStep()) state.current = 'sub-list';
    if (original.renderDirectory) original.renderDirectory();
    if (original.renderMatrix) original.renderMatrix();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
