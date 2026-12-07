/* ==========================================================================
   NEZAM636 | Central taxonomy registry
   Shared, versioned category vocabulary for cases, permits and office modules.
   Google Drive sync uses the existing nezam636_* full-storage mechanism.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636TaxonomyLoaded) return;
  window.__nezam636TaxonomyLoaded = true;

  var STORAGE_KEY = 'nezam636_taxonomy_v1';
  var SCHEMA_VERSION = 1;
  var INQUIRY_KEYS = ['water', 'elec', 'road', 'gas', 'env', 'natres', 'vet'];

  // Values transcribed from the Sanka request form supplied for this project.
  // Products / activity details are deliberately dynamic: the source form
  // retrieves them from its reference service according to the selected plan.
  var SOURCE_CATALOGS = {
    serviceRosters: [
      { id: '1', title: 'خدمات مهندسی', source: 'SANKA_FORM' },
      { id: '2', title: 'خدمات کارشناسی', source: 'SANKA_FORM' },
      { id: '3', title: 'خدمات اجرایی', source: 'SANKA_FORM' }
    ],
    referralClasses: [
      { id: '1', title: 'مرتبط با صدور مجوزها', source: 'SANKA_FORM' },
      { id: '2', title: 'غیرمرتبط با صدور مجوزها', source: 'SANKA_FORM' }
    ],
    specialistServices: [
      { id: '8', title: 'امور اجرایی', source: 'SANKA_FORM' },
      { id: '10', title: 'امور تفاهم‌نامه‌های استانی', source: 'SANKA_FORM' },
      { id: '6', title: 'امور کارشناسی', source: 'SANKA_FORM' },
      { id: '1', title: 'تهیه طرح توجیهی', source: 'SANKA_FORM' },
      { id: '2', title: 'تهیه نقشه', source: 'SANKA_FORM' },
      { id: '5', title: 'مسئولیت فنی', source: 'SANKA_FORM' },
      { id: '4', title: 'نظارت', source: 'SANKA_FORM' },
      { id: '7', title: 'نقشه‌برداری', source: 'SANKA_FORM' },
      { id: '3', title: 'پیمانکاری', source: 'SANKA_FORM' },
      { id: '9', title: 'کارشناسان رسمی (ماده ۳۲)', source: 'SANKA_FORM' }
    ],
    operations: [
      { id: '1', title: 'صدور', source: 'SANKA_FORM' },
      { id: '2', title: 'تمدید', source: 'SANKA_FORM' },
      { id: '3', title: 'ابطال', source: 'SANKA_FORM' },
      { id: '4', title: 'المثنی', source: 'SANKA_FORM' },
      { id: '5', title: 'اصلاح', source: 'SANKA_FORM' },
      { id: '6', title: 'تغییرنام (انتقال)', source: 'SANKA_FORM' },
      { id: '7', title: 'تغییر طرح (فعالیت)', source: 'SANKA_FORM' },
      { id: '8', title: 'ثبت اطلاعات', source: 'SANKA_FORM' },
      { id: '9', title: 'تغییر کشت', source: 'SANKA_FORM' },
      { id: '20', title: 'توسعه', source: 'SANKA_FORM' }
    ],
    licenseTypes: [
      { id: '1', title: 'بهره‌برداری', source: 'SANKA_FORM' },
      { id: '2', title: 'تأسیس', source: 'SANKA_FORM' },
      { id: '3', title: 'موافقت اصولی', source: 'SANKA_FORM' },
      { id: '5', title: 'بهره‌برداری موجود', source: 'SANKA_FORM' },
      { id: '6', title: 'بهسازی و نوسازی', source: 'SANKA_FORM' },
      { id: '7', title: 'بهره‌برداری روستایی', source: 'SANKA_FORM' },
      { id: '9', title: 'توسعه', source: 'SANKA_FORM' },
      { id: '11', title: 'موافقت اولیه', source: 'SANKA_FORM' },
      { id: '18', title: 'بازسازی و نوسازی', source: 'SANKA_FORM' },
      { id: '27', title: 'پروانه فعالیت', source: 'SANKA_FORM' },
      { id: '28', title: 'معرفی‌نامه واگذاری زمین', source: 'SANKA_FORM' },
      { id: '29', title: 'گواهی ارتقای سلامت محصولات گیاهی', source: 'SANKA_FORM' }
    ],
    planTypes: [
      { id: '1', title: 'تولیدات دامی', source: 'SANKA_FORM' },
      { id: '2', title: 'تولیدات گیاهی', source: 'SANKA_FORM' },
      { id: '3', title: 'گیاه‌پزشکی', source: 'SANKA_FORM' },
      { id: '4', title: 'محصول سالم', source: 'SANKA_FORM' },
      { id: '5', title: 'آزمایشگاه', source: 'SANKA_FORM' },
      { id: '6', title: 'سایر', source: 'SANKA_FORM' }
    ],
    caseStatuses: [
      { id: 'ACTIVE', title: 'فعال', source: 'CURRENT_APP' },
      { id: 'IN_PROGRESS', title: 'در جریان', source: 'CURRENT_APP' },
      { id: 'APPROVED', title: 'دارای مجوز / مصوب', source: 'CURRENT_APP' },
      { id: 'ARCHIVED', title: 'راکد / بایگانی', source: 'CURRENT_APP' }
    ],
    inquiryStatuses: [
      { id: 'NONE', title: 'ارسال نشده', source: 'CURRENT_APP' },
      { id: 'WAIT', title: 'منتظر پاسخ', source: 'CURRENT_APP' },
      { id: 'OK', title: 'موافقت شد', source: 'CURRENT_APP' },
      { id: 'REJ', title: 'مخالفت / نقص', source: 'CURRENT_APP' }
    ],
    inquiryAgencies: [
      { id: 'water', title: 'امور آب', source: 'CURRENT_APP' },
      { id: 'elec', title: 'اداره برق', source: 'CURRENT_APP' },
      { id: 'road', title: 'راهداری', source: 'CURRENT_APP' },
      { id: 'gas', title: 'شرکت گاز', source: 'CURRENT_APP' },
      { id: 'env', title: 'محیط زیست', source: 'CURRENT_APP' },
      { id: 'natres', title: 'منابع طبیعی', source: 'CURRENT_APP' },
      { id: 'vet', title: 'دامپزشکی', source: 'CURRENT_APP' }
    ]
  };

  // Internal office taxonomies are organizational conventions, not legal rules.
  var OFFICE_CATALOGS = {
    documentGroups: [
      { id: 'identity', title: 'هویتی و نمایندگی' },
      { id: 'legal', title: 'حقوقی و ثبتی' },
      { id: 'ownership', title: 'مالکیت و حق تصرف' },
      { id: 'land_use', title: 'تغییر کاربری' },
      { id: 'water', title: 'منابع آب' },
      { id: 'technical', title: 'فنی و نقشه‌ها' },
      { id: 'inquiries', title: 'استعلام‌ها' },
      { id: 'permits', title: 'مجوزها' },
      { id: 'inspection', title: 'بازدید و نظارت' },
      { id: 'contracts', title: 'قراردادها' },
      { id: 'undertakings', title: 'تعهدنامه‌ها' },
      { id: 'correspondence', title: 'مکاتبات' },
      { id: 'other', title: 'سایر' }
    ],
    correspondenceTypes: [
      { id: 'incoming', title: 'نامه وارده' },
      { id: 'outgoing', title: 'نامه صادره' },
      { id: 'internal', title: 'نامه داخلی' },
      { id: 'referral', title: 'ارجاع و دستور کار' },
      { id: 'inquiry', title: 'درخواست / پاسخ استعلام' }
    ],
    inspectionTypes: [
      { id: 'establishment', title: 'بازدید تأسیس' },
      { id: 'operation', title: 'بازدید بهره‌برداری' },
      { id: 'existing_operation', title: 'بازدید بهره‌برداری موجود' },
      { id: 'technical', title: 'بازدید فنی' },
      { id: 'monitoring', title: 'نظارت مرحله‌ای / مستمر' },
      { id: 'compliance', title: 'بررسی انطباق و رفع نقص' }
    ],
    permitStages: [
      { id: 'approval', title: 'موافقت اصولی' },
      { id: 'establishment', title: 'تأسیس' },
      { id: 'operation', title: 'بهره‌برداری' },
      { id: 'existing_operation', title: 'بهره‌برداری موجود' }
    ],
    permitActions: [
      { id: 'issue', title: 'صدور' },
      { id: 'correction', title: 'اصلاح' },
      { id: 'rename', title: 'تغییر نام' },
      { id: 'expansion', title: 'توسعه' },
      { id: 'cancel', title: 'ابطال' }
    ],
    documentStatuses: [
      { id: 'NOT_RECEIVED', title: 'دریافت نشده' },
      { id: 'RECEIVED', title: 'دریافت شده' },
      { id: 'UNDER_REVIEW', title: 'در حال بررسی' },
      { id: 'APPROVED', title: 'تأیید شده' },
      { id: 'DEFICIENT', title: 'دارای نقص' },
      { id: 'REVISION_REQUIRED', title: 'نیازمند اصلاح' },
      { id: 'EXPIRED', title: 'منقضی شده' }
    ]
  };

  var GROUPS = [
    { id: 'GREENHOUSE_MUSHROOM', title: 'گلخانه و قارچ', source: 'CURRENT_APP' },
    { id: 'LIVESTOCK_POULTRY_FISHERIES', title: 'دام، طیور و شیلات', source: 'CURRENT_APP' },
    { id: 'CLINIC_PHARMACY', title: 'واحدهای گیاه‌پزشکی', source: 'CURRENT_APP' }
  ];

  var state = loadState();

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function safeText(value) {
    return String(value == null ? '' : value).trim();
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function normalizeCatalogExtensions(input) {
    var output = {};
    var allowed = ['documentGroups', 'correspondenceTypes', 'inspectionTypes'];
    allowed.forEach(function (key) {
      output[key] = Array.isArray(input && input[key]) ? input[key].filter(function (item) {
        return item && /^[a-z0-9_-]{2,48}$/i.test(String(item.id || '')) && safeText(item.title);
      }).map(function (item) {
        return { id: String(item.id), title: safeText(item.title), custom: true };
      }) : [];
    });
    return output;
  }

  function loadState() {
    var stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch (error) {
      console.warn('Taxonomy registry could not be parsed; default catalogues remain active.', error);
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: stored && stored.updatedAt || null,
      customOptions: normalizeCatalogExtensions(stored && stored.customOptions)
    };
  }

  function persist(silent) {
    state.updatedAt = new Date().toISOString();
    var payload = {
      schemaVersion: SCHEMA_VERSION,
      updatedAt: state.updatedAt,
      customOptions: state.customOptions
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      if (!silent && typeof window.showToastMsg === 'function') {
        window.showToastMsg('دسته‌بندی‌های مرکزی ذخیره شدند؛ همگام‌سازی ابری طبق روال سامانه انجام می‌شود.');
      }
      return true;
    } catch (error) {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ذخیره دسته‌بندی‌ها ناموفق بود: ' + (error.message || error), true);
      return false;
    }
  }

  function getCatalog(name) {
    var base = SOURCE_CATALOGS[name] || OFFICE_CATALOGS[name] || [];
    var custom = state.customOptions[name] || [];
    return clone(base.concat(custom));
  }

  function getApplicantGroups() {
    return clone(GROUPS);
  }

  function getActivityOptions(groupId) {
    var specs = window.ACT_SPECS || {};
    return Object.keys(specs).map(function (key) {
      var spec = specs[key] || {};
      return {
        id: key,
        title: spec.title || key,
        groupId: spec.mainGroup || '',
        unit: spec.unit || '',
        source: 'CURRENT_APP'
      };
    }).filter(function (item) {
      return !groupId || item.groupId === groupId;
    }).sort(function (a, b) { return a.title.localeCompare(b.title, 'fa'); });
  }

  function getActivityPath(caseRecord) {
    if (!caseRecord) return [];
    var group = GROUPS.find(function (item) { return item.id === caseRecord.mainGroup; });
    var activity = getActivityOptions(caseRecord.mainGroup).find(function (item) { return item.id === caseRecord.actType; });
    return [
      group ? { id: group.id, title: group.title } : null,
      activity ? { id: activity.id, title: activity.title } : (caseRecord.actType ? { id: caseRecord.actType, title: caseRecord.project || caseRecord.actType } : null)
    ].filter(Boolean);
  }

  function validateSelection(selection) {
    selection = selection || {};
    var errors = [];
    if (selection.serviceRoster && !getCatalog('serviceRosters').some(function (x) { return x.id === String(selection.serviceRoster); })) errors.push('رسته خدمت معتبر نیست.');
    if (selection.referralClass && !getCatalog('referralClasses').some(function (x) { return x.id === String(selection.referralClass); })) errors.push('طبقه‌بندی ارجاع کار معتبر نیست.');
    if (selection.operation && !getCatalog('operations').some(function (x) { return x.id === String(selection.operation); })) errors.push('نوع عملیات معتبر نیست.');
    if (selection.licenseType && !getCatalog('licenseTypes').some(function (x) { return x.id === String(selection.licenseType); })) errors.push('نوع مجوز معتبر نیست.');
    if (selection.planType && !getCatalog('planTypes').some(function (x) { return x.id === String(selection.planType); })) errors.push('نوع طبقه‌بندی طرح معتبر نیست.');
    if (selection.mainGroup && !GROUPS.some(function (x) { return x.id === selection.mainGroup; })) errors.push('حوزه فعالیت معتبر نیست.');
    if (selection.actType && !getActivityOptions(selection.mainGroup).some(function (x) { return x.id === selection.actType; })) errors.push('فعالیت با حوزه انتخاب‌شده سازگار نیست.');
    return { valid: errors.length === 0, errors: errors };
  }

  function getRelationMap() {
    return [
      { from: 'serviceRosters', to: 'referralClasses', relation: 'انتخاب رسته و سپس تعیین ارتباط خدمت با صدور مجوز' },
      { from: 'referralClasses', to: 'specialistServices', relation: 'تعیین گروه خدمت تخصصی' },
      { from: 'specialistServices', to: 'operations', relation: 'انتخاب موضوع و عملیات متناسب' },
      { from: 'operations', to: 'licenseTypes', relation: 'عملیات روی نوع مجوز اعمال می‌شود' },
      { from: 'licenseTypes', to: 'planTypes', relation: 'نوع مجوز همراه با طبقه‌بندی طرح تفسیر می‌شود' },
      { from: 'planTypes', to: 'products', relation: 'محصول از مرجع تخصصی متناظر بارگذاری می‌شود' },
      { from: 'products', to: 'activities', relation: 'فعالیت و جزئیات فعالیت از مرجع متناظر بارگذاری می‌شوند' }
    ];
  }

  function renderCatalogCard(key, title, note) {
    var items = getCatalog(key);
    return '<article class="ntx-catalog-card">' +
      '<div class="ntx-card-head"><b>' + escapeHtml(title) + '</b><span>' + items.length + ' گزینه</span></div>' +
      '<p>' + escapeHtml(note || '') + '</p>' +
      '<div class="ntx-chip-list">' + items.map(function (item) {
        return '<span class="ntx-chip" title="' + escapeHtml(item.id) + '">' + escapeHtml(item.title) + '</span>';
      }).join('') + '</div>' +
      '</article>';
  }

  function styles() {
    if (document.getElementById('nezam-taxonomy-styles')) return;
    var style = document.createElement('style');
    style.id = 'nezam-taxonomy-styles';
    style.textContent = [
      '#pane-taxonomy{direction:rtl}',
      '#pane-taxonomy .ntx-shell{border:1px solid #dfe8e1;border-radius:16px;background:#fff;padding:18px;margin-bottom:16px}',
      '#pane-taxonomy .ntx-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;border-bottom:1px solid #e6ece7;padding-bottom:12px;margin-bottom:14px}',
      '#pane-taxonomy .ntx-header h3{margin:0;color:#205436;font-size:16px;font-weight:900}',
      '#pane-taxonomy .ntx-header p{margin:5px 0 0;color:#647468;font-size:11px;line-height:1.9}',
      '#pane-taxonomy .ntx-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
      '#pane-taxonomy .ntx-catalog-card{border:1px solid #e2eae4;border-radius:12px;padding:12px;background:#fcfdfc;min-width:0}',
      '#pane-taxonomy .ntx-card-head{display:flex;justify-content:space-between;gap:8px;align-items:center;color:#294c35;font-size:12px}',
      '#pane-taxonomy .ntx-card-head span{font-size:10px;color:#748177;background:#eef3ef;border-radius:20px;padding:3px 8px;white-space:nowrap}',
      '#pane-taxonomy .ntx-catalog-card p{color:#718074;font-size:10px;line-height:1.8;margin:6px 0}',
      '#pane-taxonomy .ntx-chip-list{display:flex;flex-wrap:wrap;gap:5px}',
      '#pane-taxonomy .ntx-chip{border:1px solid #dce7de;background:#fff;border-radius:7px;padding:5px 7px;font-size:10px;color:#405b49}',
      '#pane-taxonomy .ntx-select-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
      '#pane-taxonomy .ntx-field{display:flex;flex-direction:column;gap:5px;font-size:11px;color:#405b49;font-weight:800}',
      '#pane-taxonomy .ntx-field select,#pane-taxonomy .ntx-field input{width:100%;min-height:39px;border:1px solid #d7e2d9;border-radius:9px;padding:8px;background:#fff;color:#24392d;font:12px Tahoma}',
      '#pane-taxonomy .ntx-path{background:#f2f7f3;border:1px solid #dbe8dd;border-radius:10px;padding:11px;color:#315b3d;font-size:11px;line-height:2}',
      '#pane-taxonomy .ntx-muted{color:#718074;font-size:10px;line-height:1.9}',
      '#pane-taxonomy .ntx-source{font-size:10px;color:#64748b}',
      '#pane-taxonomy .ntx-add{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}',
      '#pane-taxonomy .ntx-add input,#pane-taxonomy .ntx-add select{min-height:37px;border:1px solid #d7e2d9;border-radius:8px;padding:7px;font:11px Tahoma}',
      '#pane-taxonomy .ntx-add button{border:1px solid #246441;border-radius:8px;padding:7px 12px;background:#246441;color:white;font:800 11px Tahoma;cursor:pointer}',
      '@media(max-width:760px){#pane-taxonomy .ntx-grid{grid-template-columns:1fr}#pane-taxonomy .ntx-select-grid{grid-template-columns:1fr}}'
    ].join('');
    document.head.appendChild(style);
  }

  function optionHtml(items, selected, placeholder) {
    return '<option value="">' + escapeHtml(placeholder || 'انتخاب کنید') + '</option>' +
      items.map(function (item) {
        return '<option value="' + escapeHtml(item.id) + '"' + (String(item.id) === String(selected || '') ? ' selected' : '') + '>' + escapeHtml(item.title) + '</option>';
      }).join('');
  }

  function renderPanel() {
    var root = document.getElementById('pane-taxonomy');
    if (!root) return;
    styles();

    var activities = getActivityOptions();
    var relationRows = getRelationMap().map(function (item, index) {
      var names = {
        serviceRosters: 'رسته خدمت', referralClasses: 'طبقه‌بندی ارجاع کار',
        specialistServices: 'نوع خدمت تخصصی', operations: 'نوع عملیات',
        licenseTypes: 'نوع مجوز', planTypes: 'نوع طبقه‌بندی',
        products: 'محصول', activities: 'نوع فعالیت'
      };
      return '<div class="ntx-relation-row"><b>' + (index + 1) + '. ' + escapeHtml(names[item.from]) +
        ' ← ' + escapeHtml(names[item.to]) + '</b><small>' + escapeHtml(item.relation) + '</small></div>';
    }).join('');

    root.innerHTML =
      '<div class="ntx-shell">' +
        '<div class="ntx-header"><div><h3>🧭 مدیریت مرکزی دسته‌بندی‌ها و ارتباط انتخاب‌ها</h3>' +
          '<p>فرهنگ‌نامه مشترک سامانه؛ هر گزینه شناسه مستقل دارد و ماژول‌های پرونده، مجوز، دبیرخانه و نظارت از همین مرجع استفاده می‌کنند.</p></div>' +
          '<span class="badge bg-success">نسخه ساختار ' + SCHEMA_VERSION + '</span></div>' +
        '<div class="ntx-path"><b>اصل تفکیک:</b> دسته‌بندی مشخص می‌کند «موضوع چیست»؛ عملیات مشخص می‌کند «چه کاری درخواست شده»؛ گردش‌کار مشخص می‌کند «چه مراحلی باید طی شود»؛ وضعیت پرونده مشخص می‌کند «اکنون در چه مرحله‌ای است».</div>' +
      '</div>' +
      '<div class="ntx-shell">' +
        '<h4 class="fw-bold text-success mb-2">۱. پیش‌نمایش انتخاب سلسله‌مراتبی فعالیت</h4>' +
        '<div class="ntx-select-grid">' +
          '<label class="ntx-field">حوزه تخصصی<select id="ntx-main-group">' + optionHtml(getApplicantGroups(), 'GREENHOUSE_MUSHROOM', 'انتخاب حوزه') + '</select></label>' +
          '<label class="ntx-field">نوع فعالیت<select id="ntx-activity">' + optionHtml(getActivityOptions('GREENHOUSE_MUSHROOM'), '', 'انتخاب فعالیت') + '</select></label>' +
          '<label class="ntx-field">نوع عملیات<select id="ntx-operation">' + optionHtml(getCatalog('operations'), '1', 'انتخاب عملیات') + '</select></label>' +
          '<label class="ntx-field">نوع مجوز<select id="ntx-license">' + optionHtml(getCatalog('licenseTypes'), '2', 'انتخاب مجوز') + '</select></label>' +
          '<label class="ntx-field">نوع طبقه‌بندی طرح<select id="ntx-plan">' + optionHtml(getCatalog('planTypes'), '', 'انتخاب طبقه طرح') + '</select></label>' +
          '<label class="ntx-field">محصول / موضوع فعالیت<input id="ntx-product-note" value="از مرجع تخصصی متناسب با طبقه‌بندی بارگذاری می‌شود" readonly /></label>' +
        '</div>' +
        '<div id="ntx-selection-path" class="ntx-path mt-3">مسیر انتخاب پس از تعیین گزینه‌ها نمایش داده می‌شود.</div>' +
        '<p class="ntx-muted mt-2">فهرست محصولات و جزئیات فعالیت در فرم سانکا به‌صورت پویا از سرویس مرجع دریافت می‌شوند؛ این ماژول فهرست ساختگی جایگزین آن نمی‌کند.</p>' +
      '</div>' +
      '<div class="ntx-shell">' +
        '<h4 class="fw-bold text-success mb-2">۲. فرهنگ‌نامه‌های مرجع و موجود</h4>' +
        '<div class="ntx-grid">' +
          renderCatalogCard('serviceRosters', 'رسته خدمت', 'سه رسته درج‌شده در فرم مرجع سانکا.') +
          renderCatalogCard('referralClasses', 'طبقه‌بندی ارجاع کار', 'تفکیک خدمات مرتبط و غیرمرتبط با صدور مجوز.') +
          renderCatalogCard('specialistServices', 'نوع خدمت تخصصی', 'گروه‌های تخصصی درج‌شده در فرم مرجع سانکا.') +
          renderCatalogCard('operations', 'نوع عملیات', 'شناسه‌های عملیات همان فرم مرجع.') +
          renderCatalogCard('licenseTypes', 'نوع مجوز', 'گزینه‌های نوع مجوز در فرم مرجع؛ مستقل از نوع عملیات.') +
          renderCatalogCard('planTypes', 'طبقه‌بندی طرح', 'طبقه‌بندی‌های اصلی فرم مرجع.') +
          renderCatalogCard('permitStages', 'مرحله مجوز در اتوماسیون', 'مراحل گردش‌کار داخلی؛ مستقل از شناسه نوع مجوز در فرم مرجع.') +
          renderCatalogCard('permitActions', 'عملیات روی مجوز', 'عملیات اجرایی مورد استفاده در فرم راهنمای مجوز.') +
          renderCatalogCard('caseStatuses', 'وضعیت پرونده', 'وضعیت‌های مورد استفاده در اتوماسیون فعلی.') +
          renderCatalogCard('inquiryAgencies', 'مراجع استعلام', 'هفت مرجع موجود در ماتریس پیگیری دفتر.') +
          renderCatalogCard('inquiryStatuses', 'وضعیت استعلام', 'وضعیت‌های فعلی ماتریس استعلام؛ «در انتظار» معادل تعیین تکلیف نیست.') +
        '</div>' +
        '<div class="ntx-source mt-2">منبع گزینه‌های سانکا: فرم ثبت درخواست انجام کار ارائه‌شده در این پروژه. فهرست‌های داخلی دفتر، طبقه‌بندی اجرایی‌اند و به‌تنهایی حکم الزام قانونی ندارند.</div>' +
      '</div>' +
      '<div class="ntx-shell">' +
        '<h4 class="fw-bold text-success mb-2">۳. دسته‌بندی‌های مشترک دفتر</h4>' +
        '<div class="ntx-grid">' +
          renderCatalogCard('documentGroups', 'گروه مدارک', 'گروه‌بندی بایگانی؛ فهرست مدارک لازم را موتور قواعد هر فعالیت تعیین می‌کند.') +
          renderCatalogCard('documentStatuses', 'وضعیت مدرک', 'وضعیت اجرایی اسناد در پرونده.') +
          renderCatalogCard('correspondenceTypes', 'نوع مکاتبه', 'طبقه‌بندی نامه‌های وارده، صادره و داخلی.') +
          renderCatalogCard('inspectionTypes', 'نوع بازدید', 'قالب کلی بازدید؛ چک‌لیست تخصصی بر اساس فعالیت انتخاب می‌شود.') +
        '</div>' +
        '<div class="ntx-add">' +
          '<select id="ntx-custom-catalog"><option value="documentGroups">گروه مدارک</option><option value="correspondenceTypes">نوع مکاتبه</option><option value="inspectionTypes">نوع بازدید</option></select>' +
          '<input id="ntx-custom-title" maxlength="80" placeholder="افزودن گزینه داخلی جدید (بدون ایجاد حکم قانونی)" />' +
          '<button type="button" id="ntx-add-option">افزودن گزینه</button>' +
        '</div>' +
      '</div>' +
      '<div class="ntx-shell">' +
        '<h4 class="fw-bold text-success mb-2">۴. نقشه روابط و وابستگی‌ها</h4>' +
        '<div class="ntx-grid">' + relationRows + '</div>' +
        '<p class="ntx-muted mt-2">انتخاب محصول، نوع فعالیت و جزئیات آن باید از سرویس/بانک تخصصی همان طبقه طرح بیاید. این سه سطح در فرم نمونه پویا هستند و نباید با فهرست ثابت و حدسی پر شوند.</p>' +
      '</div>';

    bindPanel();
  }

  function updatePathPreview() {
    var root = document.getElementById('pane-taxonomy');
    if (!root) return;
    var group = (root.querySelector('#ntx-main-group') || {}).value || '';
    var act = (root.querySelector('#ntx-activity') || {}).value || '';
    var op = (root.querySelector('#ntx-operation') || {}).value || '';
    var lic = (root.querySelector('#ntx-license') || {}).value || '';
    var plan = (root.querySelector('#ntx-plan') || {}).value || '';
    var groupItem = GROUPS.find(function (x) { return x.id === group; });
    var actItem = getActivityOptions(group).find(function (x) { return x.id === act; });
    function title(key, id) {
      var item = getCatalog(key).find(function (x) { return x.id === String(id); });
      return item ? item.title : 'انتخاب نشده';
    }
    var parts = [
      groupItem ? groupItem.title : 'حوزه انتخاب نشده',
      actItem ? actItem.title : 'فعالیت انتخاب نشده',
      'عملیات: ' + title('operations', op),
      'مجوز: ' + title('licenseTypes', lic),
      'طبقه طرح: ' + title('planTypes', plan)
    ];
    var target = root.querySelector('#ntx-selection-path');
    if (target) target.textContent = parts.join('  ←  ');
  }

  function bindPanel() {
    var root = document.getElementById('pane-taxonomy');
    if (!root) return;
    var groupSelect = root.querySelector('#ntx-main-group');
    var activitySelect = root.querySelector('#ntx-activity');
    if (groupSelect) groupSelect.addEventListener('change', function () {
      var options = getActivityOptions(groupSelect.value);
      activitySelect.innerHTML = optionHtml(options, '', 'انتخاب فعالیت');
      updatePathPreview();
    });
    ['#ntx-activity', '#ntx-operation', '#ntx-license', '#ntx-plan'].forEach(function (selector) {
      var element = root.querySelector(selector);
      if (element) element.addEventListener('change', updatePathPreview);
    });
    var addButton = root.querySelector('#ntx-add-option');
    if (addButton) addButton.addEventListener('click', function () {
      var catalog = (root.querySelector('#ntx-custom-catalog') || {}).value;
      var input = root.querySelector('#ntx-custom-title');
      var title = safeText(input && input.value);
      if (!title) {
        if (typeof window.showToastMsg === 'function') window.showToastMsg('عنوان گزینه را وارد کنید.', true);
        return;
      }
      var list = state.customOptions[catalog] || [];
      var normalized = title.replace(/\s+/g, ' ').toLowerCase();
      var all = getCatalog(catalog);
      if (all.some(function (item) { return item.title.replace(/\s+/g, ' ').toLowerCase() === normalized; })) {
        if (typeof window.showToastMsg === 'function') window.showToastMsg('این گزینه از قبل وجود دارد.', true);
        return;
      }
      var id = 'custom_' + Date.now().toString(36);
      list.push({ id: id, title: title, custom: true });
      state.customOptions[catalog] = list;
      if (!persist()) return;
      if (input) input.value = '';
      renderPanel();
    });
    updatePathPreview();
  }

  var api = {
    schemaVersion: SCHEMA_VERSION,
    storageKey: STORAGE_KEY,
    getCatalog: getCatalog,
    getApplicantGroups: getApplicantGroups,
    getActivityOptions: getActivityOptions,
    getActivityPath: getActivityPath,
    getRelationMap: getRelationMap,
    validateSelection: validateSelection,
    getInquiryKeys: function () { return INQUIRY_KEYS.slice(); },
    render: renderPanel,
    exportData: function () { return clone(state); },
    persist: persist
  };

  window.NezamTaxonomy = api;

  // Seed the canonical version once; future saves use the established Drive-only
  // sync bridge because the key is part of the existing nezam636_* allow-list.
  if (!localStorage.getItem(STORAGE_KEY)) persist(true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderPanel);
  } else {
    renderPanel();
  }
})();