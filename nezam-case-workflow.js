/* ==========================================================================
   NEZAM636 | Guided Case Workspace
   Six-step case routine, clearer applicant directory, sectioned case form.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636CaseWorkflowLoaded) return;
  window.__nezam636CaseWorkflowLoaded = true;

  var STEPS = [
    { id: 'sub-list', title: 'انتخاب پرونده', short: 'جستجو و تشکیل پرونده', next: 'sub-info' },
    { id: 'sub-info', title: 'مشخصات متقاضی و طرح', short: 'هویت، ظرفیت، زمین و مختصات', next: 'sub-guide' },
    { id: 'sub-guide', title: 'راهنمای مجوز', short: 'قوانین و فرم قابل امضا', next: 'sub-docs' },
    { id: 'sub-docs', title: 'مدارک و بایگانی', short: 'تحویل مدارک و نسخه اسناد', next: 'sub-matrix' },
    { id: 'sub-matrix', title: 'استعلام‌ها', short: 'پیگیری هفت مرجع', next: 'sub-history' },
    { id: 'sub-history', title: 'سوابق پرونده', short: 'اقدامات و تغییرات', next: '' }
  ];
  var ARCHIVE_STATS = null;
  var originalSwitchSubTab = window.switchCaseSubTab;
  var originalDirectoryRender = window.renderApplicantsDirectoryTable;

  function byId(id) { return document.getElementById(id); }
  function text(value) { return String(value == null ? '' : value); }
  function esc(value) {
    return text(value).replace(/[&<>"']/g, function (ch) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch];
    });
  }
  function normalize(value) {
    return text(value).replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').toLowerCase().trim();
  }
  function fa(value) {
    return text(value).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[Number(d)]; });
  }
  function activeCase() {
    return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null;
  }
  function activeStepId() {
    var panes = document.querySelectorAll('.case-subpane.active');
    return panes.length ? panes[0].id : 'sub-list';
  }
  function getGroupLabel(c) {
    var group = c && c.mainGroup;
    return group === 'GREENHOUSE_MUSHROOM' ? 'گلخانه و قارچ' :
      group === 'CLINIC_PHARMACY' ? 'واحدهای گیاه‌پزشکی' : 'دام، طیور و شیلات';
  }
  function getStatus(c) {
    var map = {
      ACTIVE: { label: 'فعال', css: 'active' },
      IN_PROGRESS: { label: 'در جریان استعلام', css: 'progress' },
      APPROVED: { label: 'دارای مجوز / مصوب', css: 'approved' },
      ARCHIVED: { label: 'راکد / بایگانی', css: 'archived' }
    };
    return map[text(c && c.caseStatus || 'ACTIVE')] || map.ACTIVE;
  }
  function getPermitState(c) {
    var profile = c && c.regulatoryProfile || {};
    return profile.permitGuide && typeof profile.permitGuide === 'object' ? profile.permitGuide : {};
  }
  function getNextStep(c) {
    if (!c) return 'sub-info';
    var identityComplete = text(c.name).trim() && text(c.name) !== 'متقاضی جدید' && text(c.nid).trim() &&
      text(c.project).trim() && text(c.actType).trim() && Number(c.count || 0) > 0;
    if (!identityComplete) return 'sub-info';
    var guide = getPermitState(c);
    if (!guide.formFileId || guide.status !== 'generated-and-archived') return 'sub-guide';
    if (!ARCHIVE_STATS || ARCHIVE_STATS.caseId !== String(c.id) || !ARCHIVE_STATS.required || ARCHIVE_STATS.done < ARCHIVE_STATS.required) return 'sub-docs';
    var agencies = ['water','elec','road','gas','env','natres','vet'];
    var inquiries = c.inquiries || {};
    if (!agencies.every(function (key) { return inquiries[key] && inquiries[key] !== 'NONE'; })) return 'sub-matrix';
    return 'sub-history';
  }
  function completion(c) {
    if (!c) return [false,false,false,false,false,false];
    var identityComplete = !!(text(c.name).trim() && text(c.name) !== 'متقاضی جدید' &&
      text(c.nid).trim() && text(c.project).trim() && text(c.actType).trim() && Number(c.count || 0) > 0);
    var guide = getPermitState(c);
    var guideComplete = !!(guide.formFileId && guide.status === 'generated-and-archived');
    var docsComplete = !!(ARCHIVE_STATS && ARCHIVE_STATS.caseId === String(c.id) &&
      Number(ARCHIVE_STATS.required || 0) > 0 &&
      Number(ARCHIVE_STATS.done || 0) >= Number(ARCHIVE_STATS.required || 0));
    var agencies = ['water','elec','road','gas','env','natres','vet'];
    var inquiries = c.inquiries || {};
    var inquiriesStarted = agencies.every(function (key) { return inquiries[key] && inquiries[key] !== 'NONE'; });
    var hasHistory = Array.isArray(c.history) && c.history.length > 1;
    return [true, identityComplete, guideComplete, docsComplete, inquiriesStarted, hasHistory];
  }

  function updateWorkflow() {
    var c = activeCase();
    var currentId = activeStepId();
    var statuses = completion(c);
    var completedCount = statuses.filter(Boolean).length;
    var activeBox = byId('case-flow-active-case');
    var fill = byId('case-flow-progress-fill');
    var label = byId('case-flow-progress-label');
    var hint = byId('case-flow-next-hint');

    if (activeBox) {
      if (!c) {
        activeBox.innerHTML = '<span class="case-flow-empty">برای شروع، یک پرونده را انتخاب کنید یا پرونده جدید بسازید.</span>';
      } else {
        var st = getStatus(c);
        activeBox.innerHTML =
          '<div class="case-flow-applicant"><span class="case-flow-applicant-icon">👤</span><div><b>' + esc(c.name || 'متقاضی بدون نام') +
          '</b><small>کلاسه ' + esc(fa(c.code || '—')) + ' · ' + esc(c.nid ? fa(c.nid) : 'شناسه ثبت نشده') + '</small></div></div>' +
          '<div class="case-flow-meta"><span>' + esc(getGroupLabel(c)) + '</span><span>' + esc(c.project || 'نوع طرح مشخص نشده') +
          '</span><span>ظرفیت: ' + esc(fa(c.cap || 'ثبت نشده')) + '</span><span class="case-flow-status ' + st.css + '">' + esc(st.label) + '</span></div>';
      }
    }
    if (fill) fill.style.width = Math.round(completedCount / STEPS.length * 100) + '%';
    if (label) label.textContent = fa(completedCount) + ' از ' + fa(STEPS.length) + ' مرحله تکمیل';
    var suggestedId = getNextStep(c);
    var suggested = STEPS.find(function (s) { return s.id === suggestedId; }) || STEPS[0];
    if (hint) hint.textContent = c ? 'اقدام بعدی پیشنهادی: ' + suggested.title : 'مرحله اول: انتخاب یا تشکیل پرونده';

    STEPS.forEach(function (step, index) {
      var btn = byId('btn-' + step.id);
      if (!btn) return;
      var done = Boolean(statuses[index]);
      btn.classList.toggle('is-complete', done);
      btn.classList.toggle('is-current', currentId === step.id);
      btn.setAttribute('aria-current', currentId === step.id ? 'step' : 'false');
      var small = btn.querySelector('small');
      if (small) {
        var base = step.short;
        small.textContent = done ? '✓ تکمیل شد' : (currentId === step.id ? 'در حال انجام · ' + base : base);
      }
    });

    document.querySelectorAll('[data-case-flow-footer]').forEach(function (footer) {
      var stepId = footer.getAttribute('data-case-flow-footer');
      var index = STEPS.findIndex(function (s) { return s.id === stepId; });
      var previous = index > 0 ? STEPS[index - 1] : null;
      var next = index >= 0 && index < STEPS.length - 1 ? STEPS[index + 1] : null;
      var prevButton = footer.querySelector('[data-flow-prev]');
      var nextButton = footer.querySelector('[data-flow-next]');
      if (prevButton) {
        prevButton.disabled = !previous;
        prevButton.textContent = previous ? '← مرحله قبل: ' + previous.title : 'مرحله آغازین';
        prevButton.setAttribute('data-flow-target', previous ? previous.id : '');
      }
      if (nextButton) {
        nextButton.disabled = !next;
        nextButton.textContent = next ? 'مرحله بعد: ' + next.title + ' ←' : 'پایان مسیر';
        nextButton.setAttribute('data-flow-target', next ? next.id : '');
      }
    });
  }

  window.updateCaseWorkflowArchiveStats = function (stats) {
    var c = activeCase();
    if (!c || !stats) return;
    ARCHIVE_STATS = Object.assign({ caseId: String(c.id) }, stats);
    updateWorkflow();
  };

  function addFooters() {
    STEPS.forEach(function (step, index) {
      var pane = byId(step.id);
      if (!pane || pane.querySelector('[data-case-flow-footer]')) return;
      var previous = index > 0 ? STEPS[index - 1] : null;
      var next = index < STEPS.length - 1 ? STEPS[index + 1] : null;
      pane.insertAdjacentHTML('beforeend',
        '<div class="case-flow-footer" data-case-flow-footer="' + step.id + '">' +
          '<div class="case-flow-footer-copy"><b>گام ' + fa(index + 1) + ' از ' + fa(STEPS.length) + '</b><span>' +
            (next ? 'پس از تکمیل این بخش، به مرحله بعد بروید.' : 'مراحل اصلی گردش‌کار پرونده به پایان رسیده است.') + '</span></div>' +
          '<div class="case-flow-footer-actions">' +
            '<button type="button" class="case-flow-prev" data-flow-prev>مرحله قبل</button>' +
            '<button type="button" class="case-flow-next" data-flow-next>مرحله بعد</button>' +
          '</div></div>');
    });
  }

  function decorateInfoForm() {
    var pane = byId('sub-info');
    if (!pane || pane.dataset.workflowDecorated === '1') return;
    var card = pane.querySelector('.card-clean');
    if (!card) return;
    function addHeading(id, anchor, title, description) {
      if (!anchor || byId(id)) return;
      var el = document.createElement('div');
      el.id = id;
      el.className = 'case-form-section-heading';
      el.innerHTML = '<b>' + esc(title) + '</b><small>' + esc(description) + '</small>';
      anchor.parentNode.insertBefore(el, anchor);
    }
    var rows = Array.prototype.slice.call(card.children).filter(function (el) {
      return el.classList && el.classList.contains('row');
    });
    if (rows[0]) addHeading('case-form-heading-identity', rows[0], 'الف) نوع درخواست و هویت متقاضی', 'ابتدا گروه فعالیت، نوع واحد، نوع شخصیت و اطلاعات هویتی را تکمیل کنید.');
    var legal = byId('c-legal-extra-fields');
    if (legal && legal.parentNode) addHeading('case-form-heading-legal', legal, 'مدارک ثبتی و نماینده قانونی', 'این قسمت فقط برای شرکت‌ها و سازمان‌ها نمایش داده می‌شود.');
    var count = byId('c-count');
    var technicalRow = count && count.closest ? count.closest('.row') : null;
    if (technicalRow) addHeading('case-form-heading-technical', technicalRow, 'ب) مشخصات فنی، ظرفیت و منابع طرح', 'ظرفیت، مساحت زمین، آب، سطح مسقف و غیرمسقف را بازبینی کنید.');
    var pointTable = byId('case-segmented-points-tbody');
    var coordRow = pointTable && pointTable.closest ? pointTable.closest('.row') : null;
    if (coordRow) addHeading('case-form-heading-coordinates', coordRow, 'ج) موقعیت و مختصات زمین', 'نقاط UTM یا مختصات جغرافیایی را برای تهیه کروکی ثبت کنید؛ در صورت نداشتن مختصات، این بخش را بعداً تکمیل کنید.');
    pane.dataset.workflowDecorated = '1';
  }

  function statusMeta(c) {
    var map = {
      ACTIVE: ['فعال','active'], IN_PROGRESS: ['در جریان استعلام','progress'],
      APPROVED: ['دارای مجوز / مصوب','approved'], ARCHIVED: ['راکد / بایگانی','archived']
    };
    return map[text(c.caseStatus || 'ACTIVE')] || map.ACTIVE;
  }

  function ensureDirectoryView() {
    var pane = byId('sub-list');
    if (!pane || pane.querySelector('#case-directory-cards')) return;
    var body = byId('applicants-directory-tbody');
    if (!body) return;
    var tableWrap = body.closest('.table-responsive');
    if (tableWrap) tableWrap.style.display = 'none';
    var searchRow = byId('adv-search-q') && byId('adv-search-q').closest('.row');
    var insertAfter = searchRow || pane.querySelector('.card-clean > div');
    var html = '<div id="case-directory-overview" class="case-directory-overview">' +
      '<div><b id="case-directory-total">۰</b><span>کل پرونده‌ها</span></div>' +
      '<div><b id="case-directory-active">۰</b><span>فعال</span></div>' +
      '<div><b id="case-directory-progress">۰</b><span>در جریان</span></div>' +
      '<div><b id="case-directory-approved">۰</b><span>دارای مجوز</span></div>' +
      '</div><div id="case-directory-cards" class="case-directory-cards"></div>';
    if (insertAfter && insertAfter.parentNode) insertAfter.insertAdjacentHTML('afterend', html);
    else pane.insertAdjacentHTML('beforeend', html);
  }

  function renderDirectoryCards() {
    ensureDirectoryView();
    var grid = byId('case-directory-cards');
    if (!grid) return;
    var cases = Array.isArray(window.casesDB) ? window.casesDB : [];
    var q = normalize((byId('adv-search-q') || {}).value || '');
    var group = (byId('adv-filter-group') || {}).value || 'ALL';
    var entity = (byId('adv-filter-entity') || {}).value || 'ALL';
    var status = (byId('adv-filter-status') || {}).value || 'ALL';
    var date = normalize((byId('adv-filter-date') || {}).value || '');

    var total = cases.length;
    var active = cases.filter(function (c) { return (c.caseStatus || 'ACTIVE') === 'ACTIVE'; }).length;
    var inProgress = cases.filter(function (c) { return c.caseStatus === 'IN_PROGRESS'; }).length;
    var approved = cases.filter(function (c) { return c.caseStatus === 'APPROVED'; }).length;
    if (byId('case-directory-total')) byId('case-directory-total').textContent = fa(total);
    if (byId('case-directory-active')) byId('case-directory-active').textContent = fa(active);
    if (byId('case-directory-progress')) byId('case-directory-progress').textContent = fa(inProgress);
    if (byId('case-directory-approved')) byId('case-directory-approved').textContent = fa(approved);

    var filtered = cases.filter(function (c) {
      if (group !== 'ALL' && c.mainGroup !== group) return false;
      if (entity !== 'ALL' && (c.entityType || 'INDIVIDUAL') !== entity) return false;
      if (status !== 'ALL' && (c.caseStatus || 'ACTIVE') !== status) return false;
      if (date && normalize(c.issueDate || '').indexOf(date) < 0) return false;
      var hay = normalize([c.code,c.name,c.nid,c.mobile,c.project,c.loc,c.landParcel,c.repName,c.regNo].join(' '));
      return !q || hay.indexOf(q) >= 0;
    });

    if (byId('adv-search-count-badge')) byId('adv-search-count-badge').textContent = fa(filtered.length) + ' پرونده';
    if (!filtered.length) {
      grid.innerHTML = '<div class="case-directory-empty"><b>پرونده‌ای پیدا نشد.</b><span>عبارت جستجو یا فیلترها را تغییر دهید؛ یا یک پرونده جدید بسازید.</span></div>';
      return;
    }
    grid.innerHTML = filtered.map(function (c) {
      var isSelected = String(c.id) === String(window.activeCaseId || '');
      var st = statusMeta(c);
      var entityLabel = c.entityType === 'LEGAL' ? 'شخص حقوقی' : (c.entityType === 'ORG' ? 'سازمان' : 'شخص حقیقی');
      var nextId = getNextStep(c);
      var nextLabel = (STEPS.find(function (x) { return x.id === nextId; }) || STEPS[1]).title;
      return '<article class="case-directory-card ' + (isSelected ? 'selected' : '') + '">' +
        '<div class="case-directory-card-head"><div><span class="case-directory-code">کلاسه ' + esc(fa(c.code || '—')) + '</span><h3>' + esc(c.name || 'متقاضی جدید') + '</h3><small>' + esc(entityLabel) + ' · ' + esc(fa(c.nid || 'شناسه ثبت نشده')) + '</small></div>' +
        '<span class="case-directory-status ' + st[1] + '">' + esc(st[0]) + '</span></div>' +
        '<div class="case-directory-details"><div><small>نوع فعالیت</small><b>' + esc(c.project || 'مشخص نشده') + '</b></div>' +
        '<div><small>ظرفیت</small><b>' + esc(fa(c.cap || 'ثبت نشده')) + '</b></div>' +
        '<div><small>زمین</small><b>' + esc(fa(c.land || 'ثبت نشده')) + (c.land ? ' مترمربع' : '') + '</b></div>' +
        '<div><small>موقعیت</small><b>' + esc(c.loc || 'ثبت نشده') + '</b></div></div>' +
        '<div class="case-directory-card-foot"><span>اقدام بعدی: <b>' + esc(nextLabel) + '</b></span>' +
        '<div class="case-directory-actions">' +
          '<button type="button" class="primary" data-case-card-action="open" data-case-id="' + esc(c.id) + '">' + (isSelected ? 'بازکردن پرونده فعال' : 'بازکردن پرونده') + '</button>' +
          '<button type="button" data-case-card-action="next" data-case-id="' + esc(c.id) + '">ادامه رسیدگی</button>' +
          '<button type="button" data-case-card-action="croquis" data-case-id="' + esc(c.id) + '">کروکی</button>' +
          '<button type="button" data-case-card-action="letters" data-case-id="' + esc(c.id) + '">نامه</button>' +
        '</div></div></article>';
    }).join('');
  }

  function bind() {
    var pane = byId('pane-cases');
    if (pane && pane.dataset.workflowActionsBound !== '1') {
      pane.dataset.workflowActionsBound = '1';
      pane.addEventListener('click', function (event) {
        var nav = event.target && event.target.closest ? event.target.closest('[data-flow-target]') : null;
        if (nav && pane.contains(nav)) {
          var target = nav.getAttribute('data-flow-target');
          if (target) window.switchCaseSubTab(target);
          return;
        }
        var cardButton = event.target && event.target.closest ? event.target.closest('button[data-case-card-action]') : null;
        if (!cardButton || !pane.contains(cardButton)) return;
        var id = cardButton.getAttribute('data-case-id');
        var action = cardButton.getAttribute('data-case-card-action');
        var c = (window.casesDB || []).find(function (item) { return item && String(item.id) === String(id); });
        if (!c || typeof window.selectActiveCase !== 'function') return;
        window.selectActiveCase(id);
        if (action === 'croquis') window.switchMainPane('pane-croquis');
        else if (action === 'letters') window.switchMainPane('pane-letters');
        else if (action === 'next') window.switchCaseSubTab(getNextStep(c));
        else window.switchCaseSubTab('sub-info');
        updateWorkflow();
      });
    }
  }

  function renderAll() {
    addFooters();
    decorateInfoForm();
    ensureDirectoryView();
    renderDirectoryCards();
    updateWorkflow();
  }

  if (typeof originalSwitchSubTab === 'function') {
    window.switchCaseSubTab = function (subId) {
      if (subId === 'sub-guide' && !activeCase()) {
        if (typeof window.requireActiveCase === 'function') {
          window.requireActiveCase('مشاهده راهنمای قانونی و فرم نهایی', function () { window.switchCaseSubTab(subId); });
        }
        return;
      }
      originalSwitchSubTab(subId);
      updateWorkflow();
    };
  }

  if (typeof originalDirectoryRender === 'function') {
    window.renderApplicantsDirectoryTable = function () {
      originalDirectoryRender();
      renderDirectoryCards();
      updateWorkflow();
    };
  }

  function init() {
    bind();
    renderAll();
    var searchIds = ['adv-search-q','adv-filter-group','adv-filter-entity','adv-filter-status','adv-filter-date'];
    searchIds.forEach(function (id) {
      var el = byId(id);
      if (el && el.dataset.workflowBound !== '1') {
        el.dataset.workflowBound = '1';
        el.addEventListener('input', renderDirectoryCards);
        el.addEventListener('change', renderDirectoryCards);
      }
    });
    if (typeof window.renderActiveCaseDocsChecklist === 'function') {
      var originalDocsRender = window.renderActiveCaseDocsChecklist;
      if (!originalDocsRender.__workflowWrapped) {
        var wrapped = function () {
          var result = originalDocsRender.apply(this, arguments);
          updateWorkflow();
          return result;
        };
        wrapped.__workflowWrapped = true;
        window.renderActiveCaseDocsChecklist = wrapped;
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();