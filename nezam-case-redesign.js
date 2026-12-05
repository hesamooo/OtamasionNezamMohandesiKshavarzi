/* ==========================================================================
   NEZAM636 | Case Workspace Redesign
   Rebuilds the case-management experience without changing case data or IDs.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636CaseRedesignLoaded) return;
  window.__nezam636CaseRedesignLoaded = true;

  var STEPS = [
    { id: 'sub-list', n: '۱', title: 'فهرست پرونده‌ها', desc: 'جستجو، انتخاب و تشکیل پرونده', action: 'برای شروع یک پرونده را انتخاب کنید یا پرونده جدید بسازید.' },
    { id: 'sub-info', n: '۲', title: 'اطلاعات پرونده', desc: 'هویت متقاضی و مشخصات فنی طرح', action: 'اطلاعات متقاضی، فعالیت، ظرفیت، زمین و آب را تکمیل و ذخیره کنید.' },
    { id: 'sub-guide', n: '۳', title: 'راهنمای مجوز', desc: 'نوع درخواست، شرایط و فرم متقاضی', action: 'مرحله مجوز و نوع درخواست را تعیین و فرم راهنما را بررسی کنید.' },
    { id: 'sub-docs', n: '۴', title: 'مدارک و بایگانی', desc: 'چک‌لیست، دریافت و نسخه‌بندی اسناد', action: 'مدارک تحویلی را ثبت کنید و فایل‌ها را در بایگانی پرونده نگه دارید.' },
    { id: 'sub-matrix', n: '۵', title: 'استعلام‌ها', desc: 'ثبت وضعیت پاسخ مراجع مرتبط', action: 'وضعیت هر استعلام را ثبت و پیگیری کنید؛ موارد غیرلازم را مطابق ضوابط پرونده تعیین کنید.' },
    { id: 'sub-history', n: '۶', title: 'سوابق پرونده', desc: 'ثبت اقدامات و ردپای تغییرات', action: 'مکاتبات، پیگیری‌ها و اقدامات انجام‌شده را در سابقه پرونده ثبت کنید.' }
  ];
  var root, nav, content, summary, title, description, hint;
  var originalSwitch = window.switchCaseSubTab;
  var originalSelect = window.selectActiveCase;
  var originalSave = window.saveActiveCaseChanges;
  var originalRender = window.renderApplicantsDirectoryTable;

  function el(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function fa(v) {
    return String(v == null ? '' : v).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; });
  }
  function activeCase() {
    try { return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null; }
    catch (e) { return null; }
  }
  function currentStep() {
    var p = document.querySelector('#pane-cases .case-subpane.active');
    return p ? p.id : 'sub-list';
  }
  function groupName(c) {
    if (!c) return '';
    if (c.mainGroup === 'GREENHOUSE_MUSHROOM') return 'گلخانه و قارچ';
    if (c.mainGroup === 'CLINIC_PHARMACY') return 'گیاه‌پزشکی';
    return 'دام، طیور و شیلات';
  }
  function statusName(c) {
    var map = { ACTIVE:'فعال', IN_PROGRESS:'در حال پیگیری', APPROVED:'دارای مجوز', ARCHIVED:'بایگانی' };
    return map[c && c.caseStatus || 'ACTIVE'] || 'فعال';
  }
  function buildShell() {
    var pane = el('pane-cases');
    if (!pane || el('case-workspace-v2')) return;
    root = document.createElement('div');
    root.id = 'case-workspace-v2';
    root.innerHTML =
      '<header class="cw2-header">' +
        '<div class="cw2-heading"><span class="cw2-kicker">NEZAM 636 · مدیریت پرونده</span><h2>مرکز رسیدگی به پرونده‌ها</h2><p>همه اقدامات پرونده در یک مسیر مشخص، از ثبت اولیه تا بایگانی نهایی</p></div>' +
        '<div class="cw2-create"><span>تشکیل پرونده جدید</span>' +
          '<button type="button" data-new-group="GREENHOUSE_MUSHROOM">گلخانه و قارچ</button>' +
          '<button type="button" data-new-group="LIVESTOCK_POULTRY_FISHERIES">دام، طیور و شیلات</button>' +
          '<button type="button" data-new-group="CLINIC_PHARMACY">گیاه‌پزشکی</button>' +
        '</div>' +
      '</header>' +
      '<section class="cw2-casebar" id="cw2-casebar"><div class="cw2-no-case"><b>هیچ پرونده‌ای انتخاب نشده است</b><span>برای شروع، از فهرست پرونده‌ها یک مورد را باز کنید یا پرونده جدید بسازید.</span></div></section>' +
      '<div class="cw2-layout"><aside class="cw2-sidebar"><div class="cw2-sidebar-title">گردش کار پرونده</div><div class="cw2-nav" id="cw2-nav"></div>' +
        '<div class="cw2-side-note"><b>راهنمای استفاده</b><p>مراحل را به ترتیب پیش ببرید. برای اصلاح اطلاعات قبلی می‌توانید مستقیماً به همان مرحله برگردید.</p></div></aside>' +
        '<main class="cw2-main"><div class="cw2-main-head"><div><span class="cw2-step-kicker" id="cw2-step-kicker">مرحله ۱ از ۶</span><h3 id="cw2-step-title">فهرست پرونده‌ها</h3><p id="cw2-step-desc">جستجو، انتخاب و تشکیل پرونده</p></div><div class="cw2-next-hint" id="cw2-step-hint"></div></div><div class="cw2-content" id="cw2-content"></div></main></div>';
    var oldDashboard = el('case-workflow-dashboard');
    if (oldDashboard) { oldDashboard.hidden = true; oldDashboard.style.display = 'none'; }
    pane.insertBefore(root, pane.firstChild);
    nav = el('cw2-nav'); content = el('cw2-content');
    title = el('cw2-step-title'); description = el('cw2-step-desc'); hint = el('cw2-step-hint'); summary = el('cw2-casebar');
    var oldPanes = STEPS.map(function (s) { return el(s.id); });
    oldPanes.forEach(function (p) { if (p) { p.classList.remove('active'); content.appendChild(p); } });
    // The existing application panels and their IDs remain intact; only their visual container/order changes.
    STEPS.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'cw2-nav-item'; b.dataset.step = s.id;
      b.innerHTML = '<span class="cw2-nav-num">' + s.n + '</span><span class="cw2-nav-copy"><b>' + s.title + '</b><small>' + s.desc + '</small></span><span class="cw2-nav-state"></span>';
      nav.appendChild(b);
    });
    // Remove old appended navigation footers; the new navigation is the single source of movement.
    pane.querySelectorAll('[data-case-flow-footer]').forEach(function (x) { x.hidden = true; });
    // Re-order legacy content to the agreed business sequence.
    var matrix = el('sub-matrix'), docs = el('sub-docs');
    if (docs && matrix && docs.nextElementSibling !== matrix) content.insertBefore(docs, matrix);
    bindShell();
    render();
  }
  function bindShell() {
    root.addEventListener('click', function (e) {
      var stepBtn = e.target.closest('[data-step]');
      if (stepBtn) { go(stepBtn.dataset.step); return; }
      var newBtn = e.target.closest('[data-new-group]');
      if (newBtn && typeof window.startNewCaseWizard === 'function') window.startNewCaseWizard(newBtn.dataset.newGroup);
      if (e.target.closest('#cw2-back')) {
        var current = STEPS.findIndex(function (x) { return x.id === currentStep(); });
        if (current > 0) go(STEPS[current - 1].id);
      }
      if (e.target.closest('#cw2-next')) {
        var currentNext = STEPS.findIndex(function (x) { return x.id === currentStep(); });
        if (currentNext >= 0 && currentNext < STEPS.length - 1) go(STEPS[currentNext + 1].id);
      }
    });
    // Refresh the case header after card actions and existing legacy controls.
    var pane = el('pane-cases');
    pane.addEventListener('click', function (e) {
      if (e.target.closest('[data-case-card-action]')) window.setTimeout(render, 0);
    });
  }
  function go(id) {
    if (!STEPS.some(function (s) { return s.id === id; })) return;
    if (typeof originalSwitch === 'function') originalSwitch(id);
    else {
      STEPS.forEach(function (s) { var p=el(s.id); if(p)p.classList.toggle('active',s.id===id); });
    }
    render();
  }
  function renderHeader(c) {
    if (!c) {
      summary.innerHTML = '<div class="cw2-no-case"><b>هیچ پرونده‌ای انتخاب نشده است</b><span>ابتدا از فهرست، پرونده‌ای را انتخاب کنید. تا قبل از انتخاب پرونده، ویرایش و ثبت اطلاعات غیرفعال است.</span></div>';
      return;
    }
    summary.innerHTML =
      '<div class="cw2-person"><span class="cw2-avatar">پرونده</span><div><b>' + esc(c.name || 'بدون نام') + '</b><small>کلاسه ' + esc(fa(c.code || '—')) + ' · ' + esc(c.nid ? fa(c.nid) : 'شناسه ثبت نشده') + '</small></div></div>' +
      '<div class="cw2-case-meta"><span>' + esc(groupName(c)) + '</span><span>' + esc(c.project || 'فعالیت ثبت نشده') + '</span><span>ظرفیت: ' + esc(fa(c.cap || 'ثبت نشده')) + '</span><span class="cw2-status">' + esc(statusName(c)) + '</span></div>';
  }
  function completion(c) {
    if (!c) return [];
    var identity = !!(c.name && c.name !== 'متقاضی جدید' && c.nid && c.project && c.actType && Number(c.count || 0) > 0);
    var guide = c.regulatoryProfile || {};
    var guideDone = !!(guide.formFileId && guide.status === 'generated-and-archived');
    var docsDone = false;
    var agencies = ['water','elec','road','gas','env','natres','vet'];
    var inquiries = c.inquiries || {};
    var inquiryDone = agencies.every(function (k) { return inquiries[k] && inquiries[k] !== 'NONE'; });
    return [true, identity, guideDone, docsDone, inquiryDone, Array.isArray(c.history) && c.history.length > 1];
  }
  function render() {
    if (!root || !root.isConnected) return;
    var c = activeCase(), id = currentStep(), index = STEPS.findIndex(function (s) { return s.id === id; });
    if (index < 0) index = 0;
    renderHeader(c);
    var step = STEPS[index];
    title.textContent = step.title;
    description.textContent = step.desc;
    el('cw2-step-kicker').textContent = 'مرحله ' + fa(index + 1) + ' از ۶';
    hint.textContent = step.action;
    nav.querySelectorAll('[data-step]').forEach(function (b, i) {
      b.classList.toggle('is-current', i === index);
      b.classList.toggle('is-done', !!completion(c)[i]);
      b.setAttribute('aria-current', i === index ? 'step' : 'false');
      var state = b.querySelector('.cw2-nav-state');
      if (state) state.textContent = completion(c)[i] ? '✓' : (i === index ? '●' : '');
    });
    STEPS.forEach(function (s) { var p=el(s.id); if(p)p.classList.toggle('active',s.id===id); });
    var back = el('cw2-back'), next = el('cw2-next');
    if (back) back.disabled = index === 0;
    if (next) { next.disabled = index === STEPS.length - 1; next.textContent = index === STEPS.length - 2 ? 'پایان گردش کار' : 'مرحله بعد'; }
  }
  function styles() {
    if (el('cw2-style')) return;
    var st = document.createElement('style'); st.id='cw2-style';
    st.textContent = [
      '#case-workspace-v2{direction:rtl;color:#26382d;font-family:Tahoma,Arial,sans-serif;margin:0 0 24px}',
      '#case-workspace-v2 *{box-sizing:border-box}',
      '.cw2-header{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;flex-wrap:wrap;padding:20px 22px;background:#fff;border:1px solid #e1e9e2;border-radius:15px 15px 0 0}',
      '.cw2-kicker{font-size:10px;font-weight:800;color:#6b8c72}.cw2-heading h2{margin:5px 0;color:#204b31;font-size:21px;font-weight:900}.cw2-heading p{margin:0;color:#77837a;font-size:11px;line-height:1.8}',
      '.cw2-create{display:flex;align-items:center;gap:7px;flex-wrap:wrap}.cw2-create>span{font-size:10px;color:#77837a;font-weight:800;margin-left:4px}.cw2-create button{border:1px solid #d5e2d7;background:#f7faf7;color:#315b3c;border-radius:8px;padding:9px 11px;font:800 10px Tahoma;cursor:pointer}.cw2-create button:hover{background:#eaf3eb}',
      '.cw2-casebar{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:13px 20px;background:#f5f8f5;border:1px solid #e1e9e2;border-top:0}',
      '.cw2-no-case{display:flex;flex-direction:column;gap:4px}.cw2-no-case b{font-size:12px;color:#45584a}.cw2-no-case span{font-size:10px;color:#7a867d;line-height:1.8}',
      '.cw2-person{display:flex;align-items:center;gap:10px}.cw2-avatar{width:39px;height:39px;display:grid;place-items:center;background:#e4eee5;border-radius:10px;color:#386044;font-size:9px;font-weight:900}.cw2-person b{display:block;color:#264a31;font-size:13px}.cw2-person small{display:block;color:#77847a;font-size:10px;margin-top:4px}',
      '.cw2-case-meta{display:flex;gap:7px;flex-wrap:wrap}.cw2-case-meta span{padding:6px 9px;border:1px solid #e1e9e2;background:#fff;border-radius:7px;color:#5e7062;font-size:9px;font-weight:700}.cw2-case-meta .cw2-status{background:#eaf3eb;color:#2d6840;border-color:#d6e7d8}',
      '.cw2-layout{display:grid;grid-template-columns:245px minmax(0,1fr);gap:14px;align-items:start;margin-top:14px}',
      '.cw2-sidebar{position:sticky;top:12px;padding:12px;background:#fff;border:1px solid #e2e9e3;border-radius:12px}.cw2-sidebar-title{padding:4px 7px 12px;color:#385d40;font-size:11px;font-weight:900}.cw2-nav{display:flex;flex-direction:column;gap:5px}',
      '.cw2-nav-item{width:100%;display:flex;align-items:center;gap:9px;text-align:right;padding:10px 9px;border:1px solid transparent;border-radius:9px;background:#fff;color:#45584a;cursor:pointer;font-family:Tahoma}.cw2-nav-item:hover{background:#f7faf7;border-color:#e4ece5}.cw2-nav-item.is-current{background:#edf5ee;border-color:#cfe0d1}.cw2-nav-num{width:27px;height:27px;flex:0 0 27px;display:grid;place-items:center;border-radius:8px;background:#f0f3f0;color:#647469;font-size:11px;font-weight:900}.cw2-nav-item.is-current .cw2-nav-num,.cw2-nav-item.is-done .cw2-nav-num{background:#2f7048;color:#fff}.cw2-nav-copy{min-width:0;flex:1}.cw2-nav-copy b{display:block;font-size:10px;color:#36513d}.cw2-nav-copy small{display:block;margin-top:4px;color:#879188;font-size:8px;line-height:1.6}.cw2-nav-state{font-size:10px;color:#3b8150}',
      '.cw2-side-note{margin-top:13px;padding:10px;background:#f7faf7;border-radius:8px}.cw2-side-note b{font-size:9px;color:#52705a}.cw2-side-note p{font-size:9px;color:#7a867d;line-height:1.8;margin:5px 0 0}',
      '.cw2-main{min-width:0;background:#f7f9f7;border:1px solid #e1e9e2;border-radius:12px;padding:15px}.cw2-main-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;padding:2px 2px 12px;border-bottom:1px solid #e2e9e3}.cw2-step-kicker{font-size:9px;color:#739078;font-weight:800}.cw2-main-head h3{margin:4px 0;color:#244c31;font-size:16px;font-weight:900}.cw2-main-head p{margin:0;color:#7c887f;font-size:10px}.cw2-next-hint{max-width:330px;padding:8px 10px;background:#edf4ee;border:1px solid #dce9dd;border-radius:8px;color:#527058;font-size:9px;line-height:1.8}',
      '.cw2-controls{display:flex;justify-content:space-between;gap:8px;margin-top:12px;padding-top:12px;border-top:1px solid #e2e9e3}.cw2-controls button{border:1px solid #d5e2d7;background:#fff;color:#42634a;border-radius:8px;padding:9px 14px;font:800 10px Tahoma;cursor:pointer}.cw2-controls button:last-child{background:#2f7048;color:#fff;border-color:#2f7048}.cw2-controls button:disabled{opacity:.35;cursor:not-allowed}',
      '.cw2-content{min-width:0}.cw2-content .case-subpane{display:none!important}.cw2-content .case-subpane.active{display:block!important}.cw2-content .card-clean{border:1px solid #e2e9e3;border-radius:10px;box-shadow:none;padding:16px;background:#fff;margin-bottom:12px}',
      '.cw2-content .case-pane-heading{margin-bottom:13px}.cw2-content .case-flow-footer{display:none!important}',
      '.cw2-content #sub-list>.card-clean:first-child{padding:16px}.cw2-content #adv-search-q,.cw2-content #adv-filter-group,.cw2-content #adv-filter-entity,.cw2-content #adv-filter-status,.cw2-content #adv-filter-date{min-height:38px;border:1px solid #dce5dd;border-radius:7px;font-size:11px}',
      '.cw2-content .case-directory-overview{grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.cw2-content .case-directory-cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.cw2-content .case-directory-card{box-shadow:0 2px 8px rgba(30,60,35,.035)}',
      '.cw2-content .case-form-section-heading{margin-top:17px}.cw2-content .row{--bs-gutter-x:1rem}.cw2-content label{line-height:1.8}',
      '.cw2-content .table-responsive{border:1px solid #e7ece7;border-radius:8px}.cw2-content table{margin-bottom:0}.cw2-content .table thead th{background:#f3f7f3;color:#526b57;font-size:10px;white-space:nowrap}.cw2-content .table td{font-size:10px;vertical-align:middle}',
      '.cw2-content .btn{border-radius:7px;font-size:10px}.cw2-content .form-control,.cw2-content .form-select{font-size:11px}',
      '@media(max-width:950px){.cw2-layout{grid-template-columns:1fr}.cw2-sidebar{position:static}.cw2-nav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.cw2-side-note{display:none}}',
      '@media(max-width:620px){.cw2-header{padding:15px}.cw2-layout{gap:9px}.cw2-main{padding:10px}.cw2-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.cw2-content .case-directory-cards{grid-template-columns:1fr}.cw2-content .case-directory-overview{grid-template-columns:repeat(2,minmax(0,1fr))}.cw2-create{width:100%}.cw2-create button{flex:1}.cw2-casebar{padding:11px}}'
    ].join('');
    document.head.appendChild(st);
  }
  function refresh() { render(); }
  function init() {
    styles(); buildShell();
    if (!root) return;
    if (typeof originalSwitch === 'function') {
      window.switchCaseSubTab = function (id) {
        originalSwitch(id);
        refresh();
      };
    }
    if (typeof originalSelect === 'function') {
      window.selectActiveCase = function (id) {
        var result = originalSelect.apply(this, arguments);
        refresh();
        return result;
      };
    }
    if (typeof originalSave === 'function') {
      window.saveActiveCaseChanges = function () {
        var result = originalSave.apply(this, arguments);
        if (result && typeof result.then === 'function') result.then(refresh);
        else window.setTimeout(refresh, 0);
        return result;
      };
    }
    if (typeof originalRender === 'function') {
      window.renderApplicantsDirectoryTable = function () {
        var result = originalRender.apply(this, arguments);
        window.setTimeout(refresh, 0);
        return result;
      };
    }
    var globalSelect = el('global-case-selector');
    if (globalSelect) globalSelect.addEventListener('change', function () { window.setTimeout(refresh, 0); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();