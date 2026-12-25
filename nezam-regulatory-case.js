/* ==========================================================================
   NEZAM636 | Applicant Permit Guide & Signed Form
   محاسبه مشخصات طرح، چک‌لیست مدارک، راهنمای قانونی، فرم چاپی و بایگانی در پرونده
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636RegulatoryCaseLoaded) return;
  window.__nezam636RegulatoryCaseLoaded = true;

  var PANEL_ID = 'nezam636-regulatory-case-panel';
  var REQUIRED_ESTABLISHMENT_INQUIRIES = ['water', 'elec', 'road', 'gas', 'env', 'natres', 'vet'];
  var lastFormHtml = '';
  var lastFormCaseId = '';
  var lastFormSignature = '';
  var generation = 0;

  var GROUP_LABELS = {
    GREENHOUSE_MUSHROOM: 'گلخانه و قارچ خوراکی',
    LIVESTOCK_POULTRY_FISHERIES: 'دام، طیور و شیلات',
    CLINIC_PHARMACY: 'واحدهای گیاه‌پزشکی'
  };
  var REQUESTS = {
    GREENHOUSE_MUSHROOM: [
      { value: 'new', label: 'احداث واحد جدید' },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری' },
      { value: 'renewal', label: 'تمدید پروانه' },
      { value: 'change', label: 'تغییر نام، گروه محصول یا مشخصات' },
      { value: 'expansion', label: 'توسعه یا افزایش سطح' }
    ],
    LIVESTOCK_POULTRY_FISHERIES: [
      { value: 'new', label: 'احداث واحد جدید' },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری' },
      { value: 'renewal', label: 'تمدید پروانه' },
      { value: 'expansion', label: 'توسعه یا افزایش ظرفیت' },
      { value: 'transfer', label: 'انتقال یا تغییر مالکیت' },
      { value: 'change', label: 'تغییر نوع فعالیت یا اصلاح مشخصات' }
    ],
    CLINIC_PHARMACY: [
      { value: 'new', label: 'تأسیس واحد جدید' },
      { value: 'operation', label: 'دریافت پروانه بهره‌برداری' },
      { value: 'existing_operation', label: 'بهره‌برداری موجود (بدون موافقت اصولی و پروانه تأسیس)' },
      { value: 'renewal', label: 'تمدید مجوز یا پروانه' },
      { value: 'change', label: 'توسعه یا اصلاح فعالیت' },
      { value: 'cancel', label: 'ابطال یا لغو مجوز' }
    ]
  };

  // Minimum total land is a fixed threshold, not an area per animal.
  // Water is in L/day/head. Covered and uncovered areas are in m²/head.
  var LEGAL_COEFFICIENTS = {
    sheep_high: {
      water: 10, roof: 2.3, open: 2.65,
      source: 'نظام دامپروری کشور، جلد اول، صفحهٔ ۲۱ و راهنمای پرورش گوسفند و بز، صفحهٔ ۱۱۱',
      variants: {
        ewe: { row: 'میش مادر', minCount: 100, minLand: 1100, water: 10, roof: 2.3, open: 2.65 }
      }
    },
    lamb: { row: 'پرواربندی بره', minCount: 200, minLand: 1300, water: 10, roof: 1.4, open: 1.6 },
    goat: { row: 'بز مولد', minCount: 50, minLand: 430, water: 9.5, roof: 1.55, open: 2.31 },
    cow: { row: 'گاو شیری، بر مبنای گاو مولد', minCount: 100, minLand: 10000, water: 140, roof: 19, open: 24.65 },
    calf: {
      variants: {
        pure: { row: 'پرواربندی گوساله اصیل', minCount: 50, minLand: 1200, water: 70, roof: 4.5, open: 6.3 },
        cross: { row: 'پرواربندی گوساله آمیخته', minCount: 50, minLand: 800, water: 66, roof: 3, open: 4.2 }
      }
    },
    camel: {
      variants: {
        breeding: { row: 'شتر داشتی ماده، پرورش مزرعه‌ای', minCount: 20, water: 40, roof: 9.9, open: 17.8 }
      }
    },
    poultry_broiler: {
      water: 0.6,
      source: 'نظام دامپروری کشور، جلد اول، جدول آب مصرفی مرغداری صنعتی'
    }
  };

  function selectedRow(c, key) {
    var variants = (LEGAL_COEFFICIENTS[key] || {}).variants;
    var value = guideState(c).livestockRow;
    return variants && Object.prototype.hasOwnProperty.call(variants, value) ? value : '';
  }

  function renderRowSelector(c) {
    var select = byId('c-table-row'), wrap = byId('c-table-row-wrap');
    if (!select || !wrap) return;
    var key = getActivity(c).key;
    var variants = (LEGAL_COEFFICIENTS[key] || {}).variants;
    wrap.hidden = !variants;
    select.innerHTML = '<option value="">تعیین نشده یا خارج از جدول</option>' +
      Object.keys(variants || {}).map(function (id) {
        return '<option value="' + id + '">' + esc(variants[id].row) + '</option>';
      }).join('');
    select.value = selectedRow(c, key);
    select.onchange = function () {
      var current = formCase();
      if (!current) return;
      window.recalcCaseSpecsFromHeadcount();
    };
  }

  function metricDetails(result) {
    var law = result.law || {}, notes = [], basis = {};
    if (law.row) notes.push('جدول اطلاعات تخصصی جهت پرورش دام، ۱۳۹۶/۴/۳۱، صفحهٔ ۲، ردیف «' + law.row + '»');
    else if (law.source) notes.push(law.source);
    if (law.minCount) {
      notes.push('حداقل ظرفیت در جدول: ' + fmt(law.minCount) + ' رأس');
      if (result.capacity > 0 && result.capacity < law.minCount) notes.push('ظرفیت واردشده کمتر از حداقل همین جدول است');
    }
    if (law.minLand && result.facts.land != null && result.facts.land < law.minLand) {
      notes.push('زمین واردشده کمتر از حداقل همین جدول است');
    }
    if (law.variants) notes.push('ردیف متناسب با نوع دام را انتخاب کنید');
    if (result.activity.key.indexOf('greenhouse_') === 0 && result.facts.footprint != null && result.facts.footprint < 300) {
      notes.push('سطح سازه کمتر از ۳۰۰ مترمربع است؛ شمول مسیر کوچک‌مقیاس جداگانه بررسی شود');
    }
    if (law.row || law.source) notes.push('اعتبار جاری منبع با مرجع صدور کنترل شود');
    if (result.mode === 'land' && result.capacity == null && !result.error) {
      notes.push('از مساحت کل زمین به‌تنهایی ظرفیت یا آب استخراج نمی‌شود؛ سطح مفید و ضابطهٔ اختصاصی طرح لازم است');
    }
    if (result.error) notes.unshift(result.error);
    ['land','water','covered','open'].forEach(function (key) {
      basis[key] = result.values[key] == null ? 'نیازمند بررسی' :
        (key === 'land' ? 'حداقل کل در منبع، نه مساحت واقعی' : 'برآورد مستند؛ اعتبار جاری نیازمند بررسی');
    });
    return {reference:notes.join(' | '), minimumLand:law.minLand || null, basis:basis};
  }

  function metricExplanation(result) {
    var d = metricDetails(result);
    return d.reference || 'ضریب مستند قابل اعمال برای این ورودی در سامانه ثبت نشده است.';
  }

  var PLANT_UNIT_BY_ACTIVITY = {
    pharmacy: 'داروخانه گیاه‌پزشکی',
    clinic_plant: 'کلینیک گیاه‌پزشکی',
    plant_diagnostic_lab: 'آزمایشگاه تشخیص آفات و بیماری‌های گیاهی',
    insectarium: 'انستکتاریوم',
    bio_control_center: 'مرکز تولید عوامل کنترل بیولوژیک آفات',
    pest_control_co: 'شرکت دفع آفات نباتی و ضدعفونی',
    pesticide_distribution_company: 'شرکت توزیع و پخش سراسری آفت‌کش‌های نباتی',
    pesticide_distribution_rep: 'نمایندگی شرکت توزیع و پخش سراسری آفت‌کش‌های نباتی در استان',
    pesticide_store: 'فروشگاه آفت‌کش‌های نباتی'
  };

  function byId(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch];
    });
  }
  function fa(value) {
    var s = String(value == null ? '' : value);
    try { return s.replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[Number(d)]; }); }
    catch (e) { return s; }
  }
  function enDigits(value) {
    return String(value == null ? '' : value)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[٬،]/g, ',').replace(/٫/g, '.');
  }
  function num(value) {
    var n = Number(enDigits(value).replace(/,/g, '').replace(/[^\d.-]/g, ''));
    return Number.isFinite(n) ? n : 0;
  }
  function fmt(value, digits) {
    var n = Number(value || 0);
    if (!Number.isFinite(n)) return '—';
    var text = n.toLocaleString('en-US', { maximumFractionDigits: digits == null ? 2 : digits });
    return fa(text.replace(/,/g, '،'));
  }
  // Technical facts are measured/operator-entered. Never read them from estimate fields.
  var ACTUAL_WATER_UNITS = {lps:'لیتر بر ثانیه', lpd:'لیتر در شبانه‌روز', m3d:'مترمکعب در شبانه‌روز'};
  function strictPositive(value, label) {
    if (value == null || String(value).trim() === '') return null;
    var raw = enDigits(value).trim();
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?$/.test(raw)) {
      throw new Error(label + ' باید یک عدد مثبت باشد.');
    }
    var number = Number(raw.replace(/,/g, ''));
    if (!Number.isFinite(number) || number <= 0) throw new Error(label + ' باید یک عدد مثبت باشد.');
    return number;
  }
  function parseTechnicalFacts(raw) {
    raw = raw || {};
    var land = strictPositive(raw.land, 'مساحت واقعی زمین');
    var footprint = strictPositive(raw.footprint, 'مساحت واقعی سطح اشغال سازه');
    var water = strictPositive(raw.water, 'نیاز آبی واقعی طرح');
    if (land != null && footprint != null && footprint > land) {
      throw new Error('مساحت سطح اشغال سازه نمی‌تواند از مساحت زمین بیشتر باشد.');
    }
    if (water != null && !Object.prototype.hasOwnProperty.call(ACTUAL_WATER_UNITS, raw.waterUnit)) {
      throw new Error('واحد نیاز آبی را صریح انتخاب کنید.');
    }
    return {land:land, footprint:footprint, water:water, waterUnit:water == null ? '' : raw.waterUnit};
  }
  function readTechnicalFacts(c) {
    c = c || {};
    try {
      if (c.technicalFacts && typeof c.technicalFacts === 'object') return parseTechnicalFacts(c.technicalFacts);
      var fields = Array.isArray(c.customFields) ? c.customFields : [];
      function unique(label, pattern) {
        var rows = fields.filter(function (row) { return row && row.label === label; });
        var match = rows.length === 1 && enDigits(rows[0].value).trim().match(pattern);
        return match ? match[1] : '';
      }
      var land = unique('مساحت واقعی کل زمین (مترمربع)', /^([0-9,.]+)(?: مترمربع)?$/);
      var footprint = unique('مساحت واقعی سازه گلخانه (مترمربع)', /^([0-9,.]+)(?: مترمربع \(.*\))?$/);
      var flow = unique('نیاز آبی طرح براساس مساحت سازه (لیتر بر ثانیه)', /^([0-9,.]+)(?: لیتر بر ثانیه(?: برای .*)?)?$/);
      return parseTechnicalFacts({land:land, footprint:footprint, water:flow, waterUnit:flow ? 'lps' : ''});
    } catch (_) { return parseTechnicalFacts({}); }
  }
  function factNumber(value) {
    return fa(String(value).replace('.', '٫'));
  }
  function technicalFactsSummary(facts) {
    var result = [];
    if (facts.land != null) result.push('مساحت واقعی زمین: ' + factNumber(facts.land) + ' مترمربع');
    if (facts.footprint != null) {
      result.push('سطح اشغال واقعی سازه: ' + factNumber(facts.footprint) + ' مترمربع' +
        (facts.land != null ? ' (' + fmt(100 * facts.footprint / facts.land, 2).replace('.', '٫') + '٪ زمین)' : ''));
    }
    if (facts.water != null) result.push('نیاز آبی ثبت‌شده طرح: ' + factNumber(facts.water) + ' ' + ACTUAL_WATER_UNITS[facts.waterUnit]);
    return result.length ? result.join(' | ') : 'هنوز عدد واقعی برای زمین، سازه یا آب ثبت نشده است.';
  }
  function recordedTechnicalFactsHtml(c) {
    return '<div class="notice"><b>مشخصات واقعی ثبت‌شده پرونده (نه تأیید مرجع):</b> ' +
      esc(technicalFactsSummary(readTechnicalFacts(c))) + '</div>';
  }
  var ACTUAL_CASE_FIELDS = {land:'c-actual-land',footprint:'c-actual-footprint',water:'c-actual-water',waterUnit:'c-actual-water-unit'};
  window.NezamTechnicalFacts = {parse:parseTechnicalFacts, read:readTechnicalFacts, summary:technicalFactsSummary};
  window.readNezamTechnicalFactsIntoForm = function (c) {
    var values = readTechnicalFacts(c);
    Object.keys(ACTUAL_CASE_FIELDS).forEach(function (key) {
      var field = byId(ACTUAL_CASE_FIELDS[key]);
      if (field) field.value = values[key] == null ? '' : key === 'waterUnit' ? values[key] : factNumber(values[key]);
    });
    if (byId('c-tech-mode')) byId('c-tech-mode').value = c && c.technicalBasis === 'land' ? 'land' : 'capacity';
  };
  function factsFromForm() {
    var raw = {};
    Object.keys(ACTUAL_CASE_FIELDS).forEach(function (key) {
      raw[key] = (byId(ACTUAL_CASE_FIELDS[key]) || {}).value;
    });
    return parseTechnicalFacts(raw);
  }
  window.collectNezamTechnicalFactsFromForm = function () {
    return byId(ACTUAL_CASE_FIELDS.land) ? factsFromForm() : null;
  };
  function inputMode(group, choice) {
    return group === 'GREENHOUSE_MUSHROOM' ? 'land' :
      group === 'CLINIC_PHARMACY' ? 'unit' : (choice === 'land' ? 'land' : 'capacity');
  }
  function capacityNumber(raw, unit) {
    var n = strictPositive(raw, 'تعداد یا ظرفیت');
    if (n != null && /^(?:ر[اأ]س|قطعه|واحد|فروند|کلنی)$/.test(unit) && !Number.isSafeInteger(n)) {
      throw new Error('تعداد ' + unit + ' باید به‌صورت عدد صحیح وارد شود.');
    }
    return n;
  }
  window.collectNezamTechnicalBasisFromForm = function () {
    var activity = getActivity(formCase());
    var mode = inputMode(getGroup(formCase()), (byId('c-tech-mode') || {}).value);
    return {mode:mode, unit:activity.unit || 'واحد',
      capacity:mode === 'land' ? null : capacityNumber((byId('c-count') || {}).value, activity.unit || 'واحد')};
  };
  function syncCalculationControls(c) {
    var group = getGroup(c), activity = getActivity(c);
    var mode = inputMode(group, (byId('c-tech-mode') || {}).value);
    if (byId('c-tech-mode-wrap')) byId('c-tech-mode-wrap').hidden = group !== 'LIVESTOCK_POULTRY_FISHERIES';
    if (byId('c-tech-count-wrap')) byId('c-tech-count-wrap').hidden = mode === 'land';
    // Keep an editable measured-land field even in capacity mode so a saved site can be checked against the table.
    if (byId('c-tech-count-label')) byId('c-tech-count-label').textContent = 'تعداد / ظرفیت (' + (activity.unit || 'واحد') + ')';
  }
  function getCase() {
    return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null;
  }
  // Drafts have no active case. Only form previews and collection can use them.
  function formCase() {
    return window.caseDraft || getCase();
  }
  function getGroup(c) {
    c = c || getCase() || {};
    return String((byId('c-main-group') || {}).value || c.mainGroup || 'GREENHOUSE_MUSHROOM');
  }
  function getActivity(c) {
    c = c || getCase() || {};
    var key = String((byId('c-act-type') || {}).value || c.actType || '');
    var specs = window.ACT_SPECS || {};
    var spec = specs[key] || {};
    var unit = PLANT_UNIT_BY_ACTIVITY[key] || '';
    return { key: key, row: selectedRow(c, key), spec: spec, title: unit || spec.title || c.project || 'فعالیت انتخاب‌شده', unit: spec.unit || '' };
  }
  function ensureProfile(c) {
    if (!c) return {};
    if (!c.regulatoryProfile || typeof c.regulatoryProfile !== 'object' || Array.isArray(c.regulatoryProfile)) c.regulatoryProfile = {};
    return c.regulatoryProfile;
  }
  function guideState(c) {
    var profile = ensureProfile(c);
    if (!profile.permitGuide || typeof profile.permitGuide !== 'object') profile.permitGuide = {};
    return profile.permitGuide;
  }
  var PERMIT_STAGES = [
    { value: 'approval', label: 'موافقت اصولی' },
    { value: 'establishment', label: 'تأسیس' },
    { value: 'operation', label: 'بهره‌برداری' },
    { value: 'existing_operation', label: 'بهره‌برداری موجود' }
  ];
  var PERMIT_ACTIONS = [
    { value: 'issue', label: 'صدور' }, { value: 'renewal', label: 'تمدید' }, { value: 'correction', label: 'اصلاح' },
    { value: 'rename', label: 'تغییر نام' }, { value: 'expansion', label: 'توسعه' },
    { value: 'cancel', label: 'ابطال' }
  ];
  function currentRequest(c) {
    var group = getGroup(c), state = guideState(c);
    if (group !== 'CLINIC_PHARMACY') {
      var stage = String((byId('nrc-permit-stage') || {}).value || state.permitStage || 'establishment');
      var action = String((byId('nrc-request-type') || {}).value || state.requestType || 'issue');
      var st = PERMIT_STAGES.find(function (x) { return x.value === stage; }) || PERMIT_STAGES[1];
      var ac = PERMIT_ACTIONS.find(function (x) { return x.value === action; }) || PERMIT_ACTIONS[0];
      var existing = st.value === 'existing_operation';
      return {
        value: ac.value, stage: st.value, stageLabel: st.label, actionLabel: existing ? 'صدور مستقیم' : ac.label,
        label: existing ? 'بهره‌برداری موجود — صدور مستقیم بدون موافقت اصولی و پروانه تأسیس' : st.label + ' — ' + ac.label,
        requiresApproval: !existing && group === 'LIVESTOCK_POULTRY_FISHERIES',
        isExistingOperation: existing
      };
    }
    var list = REQUESTS[group] || REQUESTS.GREENHOUSE_MUSHROOM;
    var wanted = String((byId('nrc-request-type') || {}).value || state.requestType || list[0].value);
    var selected = list.find(function (item) { return item.value === wanted; }) || list[0];
    if (selected.value === 'existing_operation') {
      return Object.assign({}, selected, {
        stage: 'existing_operation', stageLabel: 'بهره‌برداری موجود',
        actionLabel: 'صدور مستقیم',
        label: 'بهره‌برداری موجود — صدور مستقیم بدون موافقت اصولی و پروانه تأسیس',
        isExistingOperation: true, requiresApproval: false
      });
    }
    return Object.assign({}, selected, { isExistingOperation: false });
  }
  function requestOptions(c) {
    var select = byId('nrc-request-type');
    if (!select) return;
    var group = getGroup(c), saved = guideState(c);
    var stageControl = byId('nrc-stage-control');
    if (stageControl) stageControl.hidden = group === 'CLINIC_PHARMACY';
    if (group !== 'CLINIC_PHARMACY') {
      var stageSelect = byId('nrc-permit-stage');
      var stage = (!saved.requestGroup || saved.requestGroup === group) ? (saved.permitStage || 'establishment') : 'establishment';
      var action = (!saved.requestGroup || saved.requestGroup === group) ? (saved.requestType || 'issue') : 'issue';
      if (stageSelect) {
        stageSelect.innerHTML = PERMIT_STAGES.map(function (x) { return '<option value="' + x.value + '">' + x.label + '</option>'; }).join('');
        stageSelect.value = PERMIT_STAGES.some(function (x) { return x.value === stage; }) ? stage : 'establishment';
      }
      var allowed = stage === 'existing_operation' ? [PERMIT_ACTIONS[0]] : PERMIT_ACTIONS.filter(function (x) {
        return stage !== 'approval' || group !== 'GREENHOUSE_MUSHROOM' || x.value === 'issue' || x.value === 'cancel';
      });
      select.innerHTML = allowed.map(function (x) { return '<option value="' + x.value + '">' + x.label + '</option>'; }).join('');
      select.value = allowed.some(function (x) { return x.value === action; }) ? action : 'issue';
      saved.requestGroup = group; saved.permitStage = stageSelect ? stageSelect.value : stage; saved.requestType = select.value;
      saved.isExistingOperation = saved.permitStage === 'existing_operation';
      return;
    }
    var list = REQUESTS[group] || REQUESTS.GREENHOUSE_MUSHROOM;
    var value = saved.requestGroup === group ? saved.requestType : '';
    select.innerHTML = list.map(function (item) { return '<option value="' + esc(item.value) + '">' + esc(item.label) + '</option>'; }).join('');
    select.value = list.some(function (item) { return item.value === value; }) ? value : list[0].value;
    saved.requestGroup = group; saved.requestType = select.value;
    saved.isExistingOperation = select.value === 'existing_operation';
    saved.permitStage = saved.isExistingOperation ? 'existing_operation' : '';
  }

  function isExistingOperationRequest(c, request) {
    request = request || currentRequest(c);
    return !!(request && (request.isExistingOperation || request.stage === 'existing_operation' || request.value === 'existing_operation'));
  }

  function isLandUseChangeApproved(c) {
    var state = guideState(c);
    return state.landUseChangeStatus === 'OK';
  }

  function getExistingOperationReadiness(c) {
    var state = guideState(c);
    var inquiries = c && c.inquiries || {};
    var approved = REQUIRED_ESTABLISHMENT_INQUIRIES.filter(function (key) { return inquiries[key] === 'OK'; });
    var rejected = REQUIRED_ESTABLISHMENT_INQUIRIES.filter(function (key) { return inquiries[key] === 'REJ'; });
    var pending = REQUIRED_ESTABLISHMENT_INQUIRIES.filter(function (key) { return inquiries[key] !== 'OK' && inquiries[key] !== 'REJ'; });
    return {
      landUseApproved: state.landUseChangeStatus === 'OK',
      inquiryCount: REQUIRED_ESTABLISHMENT_INQUIRIES.length,
      approvedInquiryKeys: approved,
      rejectedInquiryKeys: rejected,
      pendingInquiryKeys: pending,
      inquiriesApproved: approved.length === REQUIRED_ESTABLISHMENT_INQUIRIES.length,
      readyForNormalOperationSteps: state.landUseChangeStatus === 'OK' && approved.length === REQUIRED_ESTABLISHMENT_INQUIRIES.length
    };
  }

  function renderExistingOperationControls(c) {
    var request = currentRequest(c);
    var visible = isExistingOperationRequest(c, request);
    var control = byId('nrc-land-use-change-control');
    var referenceControl = byId('nrc-land-use-reference-control');
    var hint = byId('nrc-existing-operation-hint');
    var status = byId('nrc-land-use-change-status');
    var reference = byId('nrc-land-use-change-reference');
    var state = guideState(c);
    if (control) control.hidden = !visible;
    if (referenceControl) referenceControl.hidden = !visible;
    if (hint) {
      var readiness = getExistingOperationReadiness(c);
      hint.hidden = !visible;
      hint.textContent = !visible ? '' : (!readiness.landUseApproved
        ? 'پیش‌نیاز اول: ابتدا نتیجه مثبت تغییر کاربری از امور اراضی را دریافت و در پرونده ثبت کنید. پس از آن، تمام استعلام‌های لازم مرحله تأسیس باید تعیین تکلیف شوند.'
        : 'پیش‌نیاز دوم: تمام استعلام‌های لازم مرحله تأسیس باید پاسخ مثبت و ثبت‌شده داشته باشند. وضعیت فعلی: ' + readiness.approvedInquiryKeys.length + ' از ' + readiness.inquiryCount + ' استعلام تأیید شده.' +
          (readiness.rejectedInquiryKeys.length ? ' پاسخ رد/نقص وجود دارد و تا رفع مانع، عبور به مراحل بعدی مجاز نیست.' : '') +
          (readiness.pendingInquiryKeys.length ? ' استعلام‌های ارسال‌نشده یا منتظر پاسخ هنوز تعیین تکلیف نشده‌اند.' : ' همه استعلام‌ها تأیید شده‌اند؛ اکنون مراحل معمول بهره‌برداری ادامه می‌یابد.'));
    }
    if (status) status.value = state.landUseChangeStatus || 'NONE';
    if (reference) reference.value = state.landUseChangeReference || '';
  }

  function bindExistingOperationGuards() {
    if (typeof window.switchCaseSubTab === 'function' && !window.switchCaseSubTab.__existingOperationGuard) {
      var originalSwitch = window.switchCaseSubTab;
      var guardedSwitch = function (subId) {
        var c = getCase();
        if (!c || !isExistingOperationRequest(c, currentRequest(c))) {
          return originalSwitch.apply(this, arguments);
        }
        var readiness = getExistingOperationReadiness(c);
        if (['sub-docs', 'sub-matrix', 'sub-history'].indexOf(subId) >= 0 && !readiness.landUseApproved) {
          if (typeof window.showToastMsg === 'function') window.showToastMsg('برای مسیر بهره‌برداری موجود، ابتدا باید نتیجه مثبت تغییر کاربری ثبت شود.', true);
          return originalSwitch.call(this, 'sub-guide');
        }
        if (['sub-docs', 'sub-history'].indexOf(subId) >= 0 && !readiness.inquiriesApproved) {
          if (typeof window.showToastMsg === 'function') {
            window.showToastMsg('تا دریافت پاسخ مثبت هر هفت استعلام مرحله تأسیس، ورود به مدارک و مراحل معمول بهره‌برداری مجاز نیست.', true);
          }
          return originalSwitch.call(this, 'sub-matrix');
        }
        return originalSwitch.apply(this, arguments);
      };
      guardedSwitch.__existingOperationGuard = true;
      window.switchCaseSubTab = guardedSwitch;
    }

    if (typeof window.toggleCaseInquiryStatus === 'function' && !window.toggleCaseInquiryStatus.__existingOperationRefresh) {
      var originalToggle = window.toggleCaseInquiryStatus;
      var refreshedToggle = function () {
        var result = originalToggle.apply(this, arguments);
        var c = getCase();
        if (c) renderExistingOperationControls(c);
        if (typeof window.updateNezamCaseWorkflow === 'function') window.updateNezamCaseWorkflow();
        return result;
      };
      refreshedToggle.__existingOperationRefresh = true;
      window.toggleCaseInquiryStatus = refreshedToggle;
    }
  }

  function styles() {
    if (byId('nrc-permit-form-style')) return;
    var style = document.createElement('style');
    style.id = 'nrc-permit-form-style';
    style.textContent = [
      '#case-technical-calculator [hidden]{display:none!important}',
      '#case-technical-result .nrc-metric{padding:10px;border:1px solid #dfe8e1;border-radius:10px;background:#fbfdfb}',
      '#case-technical-result .nrc-metric small{color:#58685c}',
      '#' + PANEL_ID + '{margin:16px 0;border:1px solid #dfe8e1;border-radius:16px;overflow:hidden;background:#fff;color:#24392d}',
      '#' + PANEL_ID + ' *{box-sizing:border-box}',
      '#' + PANEL_ID + ' .nrc-head{padding:18px 20px;background:linear-gradient(115deg,#eef6ef,#fbfcf8);border-bottom:1px solid #e4ece5}',
      '#' + PANEL_ID + ' .nrc-title{display:flex;align-items:center;gap:10px;font-size:16px;font-weight:900;color:#205436}',
      '#' + PANEL_ID + ' .nrc-subtitle{margin-top:7px;color:#66786b;font-size:11px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-block{padding:16px 18px;border-bottom:1px solid #edf1ed}',
      '#' + PANEL_ID + ' .nrc-block-title{font-size:13px;font-weight:900;color:#2d6542;margin:0 0 10px}',
      '#' + PANEL_ID + ' .nrc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}',
      '#' + PANEL_ID + ' .nrc-control{display:flex;flex-direction:column;gap:6px;min-width:0;color:#405b49;font-size:11px;font-weight:800}',
      '#' + PANEL_ID + ' .nrc-control select,#' + PANEL_ID + ' .nrc-control textarea,#' + PANEL_ID + ' .nrc-control input{width:100%;border:1px solid #d7e2d9;border-radius:10px;padding:10px;background:#fff;color:#253a2d;font:12px Tahoma,Arial,sans-serif;min-height:40px}',
      '#' + PANEL_ID + ' .nrc-control textarea{min-height:70px;line-height:1.9;resize:vertical}',
      '#' + PANEL_ID + ' .nrc-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}',
      '#' + PANEL_ID + ' .nrc-metric{border:1px solid #e1e9e2;border-radius:11px;background:#fbfdfb;padding:10px;min-width:0}',
      '#' + PANEL_ID + ' .nrc-metric label{display:block;color:#536b59;font-size:10px;font-weight:900;margin-bottom:6px}',
      '#' + PANEL_ID + ' .nrc-metric input{width:100%;min-width:0;border:1px solid #d7e2d9;border-radius:8px;padding:8px 7px;background:#fff;color:#203b2c;font:800 14px Tahoma;text-align:center}',
      '#' + PANEL_ID + ' .nrc-metric small{display:block;color:#7a877d;font-size:9px;line-height:1.7;margin-top:5px}',
      '#' + PANEL_ID + ' .nrc-note{margin-top:10px;padding:10px 12px;border:1px solid #eee6ce;border-radius:9px;background:#fffdf6;color:#76633c;font-size:10px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
      '#' + PANEL_ID + ' .nrc-btn{border:1px solid #cbd9ce;border-radius:9px;padding:9px 13px;background:#fff;color:#315d3e;font:800 11px Tahoma;cursor:pointer}',
      '#' + PANEL_ID + ' .nrc-btn.primary{background:#246441;color:#fff;border-color:#246441}',
      '#' + PANEL_ID + ' .nrc-btn:disabled{opacity:.55;cursor:wait}',
      '#' + PANEL_ID + ' .nrc-status{margin-top:10px;color:#66786b;font-size:11px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-doc{display:flex;align-items:flex-start;gap:9px;padding:10px;border:1px solid #e5ece6;border-radius:9px;margin:7px 0;background:#fff}',
      '#' + PANEL_ID + ' .nrc-doc input{margin-top:3px;flex:0 0 auto}',
      '#' + PANEL_ID + ' .nrc-doc b{font-size:11px;color:#344f3c}',
      '#' + PANEL_ID + ' .nrc-doc small{display:block;color:#768279;font-size:9px;line-height:1.8;margin-top:3px}',
      '#' + PANEL_ID + ' .nrc-step{border:1px solid #e2eae4;border-radius:11px;padding:12px;margin:8px 0;background:#fff}',
      '#' + PANEL_ID + ' .nrc-step b{font-size:11px;color:#274d35}',
      '#' + PANEL_ID + ' .nrc-step p{font-size:10px;line-height:1.9;color:#526357;margin:5px 0}',
      '#' + PANEL_ID + ' .nrc-file-link{font-size:10px;color:#246441;word-break:break-all}',
      '#' + PANEL_ID + ' [hidden]{display:none!important}',
      '@media(max-width:760px){#' + PANEL_ID + ' .nrc-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media(max-width:560px){#' + PANEL_ID + ' .nrc-grid{grid-template-columns:1fr}#' + PANEL_ID + ' .nrc-block{padding:13px}}'
    ].join('');
    document.head.appendChild(style);
  }

  function markup() {
    return '<section id="' + PANEL_ID + '" class="nrc-card">' +
      '<header class="nrc-head"><div class="nrc-title"><span>📋</span><span>فرم راهنمای طرح و صدور مجوز</span></div>' +
      '<div class="nrc-subtitle" id="nrc-case-context">با انتخاب طرح و ظرفیت در همین پرونده، مشخصات فنی، مدارک و مراحل راهنمای متقاضی آماده می‌شود.</div></header>' +
      '<div class="nrc-block"><div class="nrc-grid">' +
      '<label class="nrc-control" id="nrc-stage-control">مرحله مجوز<select id="nrc-permit-stage"></select></label>' +
      '<label class="nrc-control">نوع درخواست<select id="nrc-request-type"></select></label>' +
      '<label class="nrc-control" id="nrc-land-use-change-control" hidden>نتیجه تغییر کاربری (پیش‌نیاز بهره‌برداری موجود)<select id="nrc-land-use-change-status"><option value="NONE">هنوز دریافت نشده</option><option value="WAIT">درخواست ارسال شده / منتظر نتیجه</option><option value="OK">نتیجه مثبت دریافت و تأیید شد</option><option value="REJ">رد شده یا دارای نقص</option></select></label>' +
      '<label class="nrc-control" id="nrc-land-use-reference-control" hidden>شماره / تاریخ نامه نتیجه تغییر کاربری (در صورت وجود)<input id="nrc-land-use-change-reference" type="text" placeholder="شماره و تاریخ نامه یا شناسه پاسخ"></label>' +
      '<label class="nrc-control" id="nrc-expansion-control" hidden>آیا توسعه با افزایش سطح زمین همراه است؟<select id="nrc-expansion-area"><option value="">ابتدا مشخص کنید</option><option value="inside">خیر؛ فقط افزایش ظرفیت در محدوده قبلی</option><option value="expanded">بله؛ افزایش سطح زمین</option></select></label>' +
      '<label class="nrc-control">روش تأمین علوفه (برای طرح‌های مشمول)<select id="nrc-forage-mode"><option value="not_set">انتخاب نشده</option><option value="pasture">اتکا به مرتع و منابع علوفه‌ای موجود</option><option value="irrigated">کشت علوفه آبی</option><option value="rainfed">کشت علوفه دیم</option><option value="contract">خرید یا قرارداد تأمین علوفه (نیازمند تأیید مرجع)</option></select></label>' +
      '</div><div class="nrc-status" id="nrc-project-status"></div>' +
      '<div class="nrc-note" id="nrc-existing-operation-hint" hidden></div></div>' +
      '<div class="nrc-block"><h4 class="nrc-block-title">خلاصهٔ محاسبات پرونده (فقط خواندنی)</h4><div class="nrc-note" id="nrc-actual-facts"></div>' +
      '<div class="nrc-metrics" id="nrc-metrics"></div>' +
      '<div class="nrc-status" id="nrc-forage-result"></div>' +
      '<div class="nrc-note" id="nrc-metric-basis"></div>' +
      '</div>' +
      '<div class="nrc-block nrc-case-document-copy"><h4 class="nrc-block-title">مدارکی که متقاضی باید آماده کند</h4>' +
      '<div class="nrc-status">مدارک بر اساس نوع فعالیت، شخصیت متقاضی و چک‌لیست اختصاصی سامانه فهرست می‌شوند. عنوان و مرحله هر مدرک در فرم چاپی درج خواهد شد.</div>' +
      '<div id="nrc-document-list"></div></div>' +
      '<div class="nrc-block nrc-note no-print" id="nrc-pilot-advisory" role="note" aria-live="polite" hidden></div>' +
      '<div class="nrc-block"><h4 class="nrc-block-title">مراحل و راهنمای قانونی</h4>' +
      '<div class="nrc-status">مراحل فرم از چک‌لیست دفتر تنظیم می‌شود. نتایج جست‌وجوی مخزن را پیش از استناد با اصل دستورالعمل تطبیق دهید.</div>' +
      '<label class="nrc-control" style="margin-top:10px">توضیح یا وضعیت خاص پرونده<textarea id="nrc-case-question" placeholder="مثلاً متقاضی زمین دارد، آب از چاه تأمین می‌شود، ظرفیت درخواستی ۲۰۰ رأس است..."></textarea></label>' +
      '<div class="nrc-actions"><button type="button" class="nrc-btn primary" id="nrc-generate-form">ساخت فرم راهنما و بایگانی در پرونده</button>' +
      '<button type="button" class="nrc-btn" id="nrc-print-form" hidden>چاپ فرم و اخذ امضا</button>' +
      '<label class="nrc-btn" id="nrc-signed-label" hidden>بارگذاری نسخه امضاشده<input type="file" id="nrc-signed-file" accept=".pdf,.jpg,.jpeg,.png" hidden></label>' +
      '<button type="button" class="nrc-btn" id="nrc-open-library">بازکردن مخزن قوانین</button></div>' +
      '<div class="nrc-status" id="nrc-status">پس از انتخاب نوع طرح و ظرفیت، دکمه ساخت فرم راهنما را بزنید.</div>' +
      '<div id="nrc-form-file-info" class="nrc-status"></div>' +
      '</div>' +
      '<div class="nrc-block" id="nrc-source-preview"><h4 class="nrc-block-title">منابع قانونی و فنی مرتبط</h4><div class="nrc-status">منابع هنگام ساخت فرم نمایش داده می‌شوند.</div></div>' +
      '</section>';
  }

  function setStatus(message, busy) {
    var status = byId('nrc-status');
    var button = byId('nrc-generate-form');
    if (status) status.textContent = message;
    if (button) {
      button.disabled = Boolean(busy);
      button.textContent = busy ? 'در حال تهیه راهنما و ذخیره در پرونده…' : 'ساخت فرم راهنما و بایگانی در پرونده';
    }
  }

  function forageInfo(activity, capacity, mode) {
    var result = { area: null, text: '', warning: '' };
    if (activity.key === 'sheep_high') {
      if (mode === 'irrigated') result.area = capacity * 200;
      else if (mode === 'rainfed') result.area = capacity * 400;
      else if (mode === 'pasture') result.text = 'در روش متکی به مرتع، سطح مرتع و سایر منابع علوفه‌ای باید بر اساس ظرفیت چرا و نظر مرجع صادرکننده کنترل شود؛ عدد ثابت در این قسمت محاسبه نشده است.';
      else if (mode === 'contract') result.text = 'زمین زراعی جداگانه برآورد نشده است؛ قرارداد/مدارک تأمین علوفه و پذیرش آن از سوی مرجع صادرکننده باید بررسی شود.';
      else result.text = 'روش تأمین علوفه را انتخاب کنید. در نظام دامپروری، برای پرورش مزرعه‌ای بدون اتکا به مرتع، زمین آبی یا دیم جداگانه پیش‌بینی شده است.';
      if (result.area != null) result.text = 'زمین زراعی علوفه موردنیاز بر مبنای نظام دامپروری: ' + fmt(result.area, 0) + ' مترمربع (' + (mode === 'irrigated' ? 'یک هکتار برای ۵۰ رأس میش مادر' : 'یک هکتار برای ۲۵ رأس میش مادر') + '). این مساحت جدا از عرصه جایگاه دامداری است.';
      result.warning = 'منبع: نظام دامپروری کشور، جلد اول، بخش ضوابط گوسفند داشتی. کاربرد نصاب کشت علوفه تابع روش بهره‌برداری و احراز شرایط پرونده است.';
    } else if (activity.key === 'goat') {
      if (mode === 'irrigated') result.area = capacity * (10000 / 60);
      else if (mode === 'rainfed') result.area = capacity * (10000 / 30);
      else if (mode === 'pasture') result.text = 'در روش متکی به مرتع، سطح مرتع و سایر منابع علوفه‌ای باید بر اساس ظرفیت چرا و نظر مرجع صادرکننده کنترل شود؛ عدد ثابت در این قسمت محاسبه نشده است.';
      else if (mode === 'contract') result.text = 'زمین زراعی جداگانه برآورد نشده است؛ قرارداد/مدارک تأمین علوفه و پذیرش آن از سوی مرجع صادرکننده باید بررسی شود.';
      else result.text = 'روش تأمین علوفه را انتخاب کنید. برای پرورش مزرعه‌ای بز، ضابطه زمین آبی و دیم جداگانه است.';
      if (result.area != null) result.text = 'زمین زراعی علوفه موردنیاز بر مبنای نظام دامپروری: ' + fmt(result.area, 0) + ' مترمربع (' + (mode === 'irrigated' ? 'یک هکتار برای ۶۰ رأس بز مولد' : 'یک هکتار برای ۳۰ رأس بز مولد') + '). این مساحت جدا از عرصه جایگاه دامداری است.';
      result.warning = 'منبع: نظام دامپروری کشور، جلد اول، بخش ضوابط بز داشتی.';
    } else if (activity.key === 'cow') {
      if (mode === 'irrigated') {
        result.area = capacity * 2000;
        result.text = 'زمین زراعی آبی برای تأمین علوفه، بر مبنای یک هکتار برای هر ۵ رأس گاو مولد: ' + fmt(result.area, 0) + ' مترمربع. این مساحت جدا از عرصه ساختمان‌ها و جایگاه است.';
      } else if (mode === 'contract') {
        result.text = 'در ضابطه ارسالی امکان بررسی تأمین علوفه از طریق قرارداد یا خرید با تشخیص کمیسیون پیش‌بینی شده است؛ پذیرش این روش باید از مرجع صادرکننده استعلام شود.';
      } else {
        result.text = 'برای این ضابطه، مبنای محاسبه زمین زراعی آبی است. در صورت تأمین علوفه از طریق خرید/قرارداد، امکان پذیرش آن باید از کمیسیون استعلام شود.';
      }
      result.warning = 'منبع: نظام دامپروری کشور، جلد اول، ضوابط واحد گاو شیری صنعتی اصیل.';
    }
    return result;
  }

  function calculate(c, live) {
    c = c || formCase() || {};
    var state = c.regulatoryProfile && c.regulatoryProfile.permitGuide || {};
    var group = live ? getGroup(c) : (c.mainGroup || 'GREENHOUSE_MUSHROOM');
    var key = live ? getActivity(c).key : (c.actType || '');
    var spec = (window.ACT_SPECS || {})[key] || {};
    var rule = Object.prototype.hasOwnProperty.call(LEGAL_COEFFICIENTS, key) ? LEGAL_COEFFICIENTS[key] : null;
    var selected = live && byId('c-table-row') ? byId('c-table-row').value : state.livestockRow;
    var row = rule && rule.variants && Object.prototype.hasOwnProperty.call(rule.variants, selected) ? selected : '';
    var activity = {key:key,row:row,spec:spec,unit:spec.unit || 'واحد',title:PLANT_UNIT_BY_ACTIVITY[key] || spec.title || c.project || 'فعالیت انتخاب‌شده'};
    var mode = inputMode(group, live && byId('c-tech-mode') ? byId('c-tech-mode').value : c.technicalBasis);
    var capacity = null, facts = readTechnicalFacts(c), error = '';
    try {
      if (live && byId(ACTUAL_CASE_FIELDS.land)) facts = factsFromForm();
      if (mode !== 'land') capacity = capacityNumber(live && byId('c-count') ? byId('c-count').value : (c.count || ''), activity.unit);
    } catch (e) { error = e.message; facts = parseTechnicalFacts({}); capacity = null; }
    var law = row ? rule.variants[row] : rule;
    // A row specific to a variety cannot be used until the operator selects the variety.
    var applied = law && !law.variants ? law : null;
    var values = {land:null,water:null,covered:null,open:null};
    if (!error && applied && (capacity != null || facts.land != null) && applied.minLand != null) values.land = applied.minLand;
    if (!error && applied && capacity != null) {
      if (applied.water != null) values.water = capacity * applied.water;
      if (applied.roof != null) values.covered = capacity * applied.roof;
      if (applied.open != null) values.open = capacity * applied.open;
      Object.keys(values).forEach(function(k) { if (values[k] != null && !Number.isFinite(values[k])) values[k] = null; });
    }
    var forageMode = (live && (byId('nrc-forage-mode') || {}).value) || state.forageMode || 'not_set';
    return {activity:activity, mode:mode, capacity:capacity, facts:facts, error:error, values:values, law:law,
      signature:JSON.stringify([group,key,row,mode,capacity,facts]), forageMode:forageMode,
      forage:capacity != null && applied ? forageInfo(activity, capacity, forageMode) : {area:null,text:''}};
  }

  function metricValue(value, unit) {
    return value == null ? 'نیازمند بررسی' : fmt(value, 2) + ' ' + unit;
  }
  function capacityLabel(result) {
    return result.capacity != null ? metricValue(result.capacity,result.activity.unit) : 'تعیین نشده';
  }
  function metricField(key, label, value, unit, basis) {
    return '<div class="nrc-metric col-md-3"><b>' + esc(label) + '</b><output class="d-block fw-bold" data-nrc-metric="' + key + '">' +
      esc(metricValue(value, unit)) + '</output><small>' + esc(basis) + '</small></div>';
  }
  function metricCards(result) {
    var values = result.values;
    var basis = metricDetails(result).basis;
    return metricField('land', 'حداقل عرصه در منبع', values.land, 'مترمربع', basis.land) +
      metricField('water', 'نیاز آبی برآوردی', values.water, 'لیتر در شبانه‌روز', basis.water) +
      metricField('covered', 'فضای مسقف برآوردی', values.covered, 'مترمربع', basis.covered) +
      metricField('open', 'فضای غیرمسقف برآوردی', values.open, 'مترمربع', basis.open);
  }
  function renderTechnical(c) {
    if (!c) return;
    syncCalculationControls(c);
    var result = calculate(c, true);
    var noteText = metricExplanation(result);
    if (byId('case-technical-result')) byId('case-technical-result').innerHTML = metricCards(result);
    if (byId('case-auto-calculation-note')) byId('case-auto-calculation-note').textContent = noteText;
    if (byId('nrc-metrics')) byId('nrc-metrics').innerHTML = metricCards(result);
    if (byId('nrc-actual-facts')) byId('nrc-actual-facts').textContent = 'مشخصات واقعی پرونده: ' + technicalFactsSummary(result.facts);
    if (byId('nrc-metric-basis')) byId('nrc-metric-basis').textContent = noteText;
    if (byId('nrc-forage-result')) byId('nrc-forage-result').textContent = result.forage.text;
    if (byId('nrc-project-status')) byId('nrc-project-status').textContent = result.activity.title +
      ' | ظرفیت: ' + capacityLabel(result) + (c.code ? ' | کلاسه: ' + c.code : '');
  }

  function permitRuleDocuments(c) {
    var req = currentRequest(c), group = getGroup(c), stage = req.stage || 'establishment', action = req.value;
    var rows = [];
    function add(code, title, stageName, mandatory, note) {
      rows.push({ code: code, title: title, stage: stageName, mandatory: mandatory !== false, legalRef: note || 'بر اساس اطلاعات اعلام‌شده توسط دفتر خدمات کشاورزی شهرستان خفر' });
    }
    add('ID_THREE_VOLUME', 'مدارک هویتی سه‌جلدی شامل شناسنامه، کارت ملی و سایر مدارک هویتی متقاضی', 'مدارک عمومی', true);
    add('LAND_DETAILS', 'مشخصات زمین و مدارک مربوط به حق تصرف/مالکیت زمین', 'مدارک عمومی', true);
    add('WATER_SOURCE', 'مدارک و مشخصات منبع تأمین آب', 'مدارک عمومی', true);
    if (req.isExistingOperation || stage === 'existing_operation') {
      add('LAND_USE_CHANGE_RESULT', 'نتیجه مثبت و نامه تأیید تغییر کاربری از امور اراضی؛ پیش‌نیاز اجباری و نخست این درخواست', '۱. پیش‌نیاز تغییر کاربری', true);
      add('ESTABLISHMENT_INQUIRIES', 'پاسخ تمام استعلام‌های لازم مرحله تأسیس؛ وضعیت هر مرجع باید در ماتریس پرونده ثبت و نتیجه آن تأیید و تعیین تکلیف شده باشد', '۲. استعلام‌های مرحله تأسیس', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ وضعیت موجود، محدوده اجرای طرح و محدوده زمین', '۳. مدارک معمول بهره‌برداری', true);
      if (group !== 'CLINIC_PHARMACY') {
        add('CONSULTANT_FIVE_STAGE', 'نظریه و گزارش پنج‌مرحله‌ای مشاور از مراحل اجرای طرح تا بهره‌برداری', '۳. مدارک معمول بهره‌برداری', true);
      }
      add('EXPERT_VISIT', 'بازدید کارشناس و گزارش بازدید واحد موجود', '۳. مدارک معمول بهره‌برداری', true);
      if (group !== 'CLINIC_PHARMACY') {
        add('NOTARIZED_16', 'تعهدنامه محضری ۱۶ بندی تنظیم‌شده و امضاشده توسط متقاضی', '۳. مدارک معمول بهره‌برداری', true);
      }
      return rows;
    }
    if (stage === 'approval') {
      if (action === 'issue') {
        if (group === 'GREENHOUSE_MUSHROOM') {
          add('NATURAL_RESOURCES_LAND_ALLOCATION', 'مدارک مربوط به درخواست واگذاری زمین از منابع طبیعی؛ فقط در صورت درخواست واگذاری', 'موافقت اصولی', false);
        }
      } else if (action === 'cancel') {
        add('WRITTEN_CANCEL_REQUEST', 'درخواست کتبی متقاضی برای ابطال موافقت اصولی', 'موافقت اصولی', true);
        add('OLD_APPROVAL', 'نسخه موافقت اصولی قبلی برای برداشت مشخصات', 'موافقت اصولی', true);
      }
      return rows;
    }
    if (stage === 'establishment' && action === 'issue') {
      add('APPROVAL_IF_REQUIRED', group === 'LIVESTOCK_POULTRY_FISHERIES' ? 'موافقت اصولی؛ برای دام، طیور و شیلات الزامی است' : 'موافقت اصولی؛ فقط در صورت نیاز یا درخواست واگذاری زمین از منابع طبیعی', 'تأسیس', group === 'LIVESTOCK_POULTRY_FISHERIES');
      add('WATER_AND_WATER_BOUNDARY', 'استعلام تأمین آب و حریم آب از آب منطقه‌ای شهرستان', 'تأسیس', true);
      add('POWER_BOUNDARY', 'استعلام حریم برق از ریاست حقوقی برق منطقه‌ای فارس', 'تأسیس', true);
      add('GAS_BOUNDARY', 'استعلام حریم گاز از ریاست منطقه ۵ عملیات انتقال گاز', 'تأسیس', true);
      add('NATURAL_RESOURCES', 'استعلام منابع طبیعی شهرستان', 'تأسیس', true);
      add('ENVIRONMENT', 'استعلام محیط زیست شهرستان', 'تأسیس', true);
      add('LAND_AFFAIRS', 'استعلام امور اراضی؛ در صورت تأیید کارشناس', 'تأسیس', false);
      add('ROADS_BOUNDARY', 'استعلام حریم راهداری؛ در صورت اعلام کارشناس بازدید', 'تأسیس', false);
      add('EXPERT_VISIT', 'نظریه کارشناس بازدید', 'تأسیس', true);
      add('JUSTIFICATION_PLAN', 'طرح توجیهی', 'تأسیس', true);
      add('EXECUTION_MAP', 'نقشه اجرایی طرح', 'تأسیس', true);
      add('LAND_MAP', 'نقشه زمین', 'تأسیس', true);
      add('OWNERSHIP_DOCS', 'مدارک مالکیتی زمین', 'تأسیس', true);
      add('WATER_DOCS', 'مدارک تأمین آب', 'تأسیس', true);
      add('NOTARIZED_16', 'تعهدنامه محضری ۱۶ بندی تنظیم‌شده و امضاشده توسط متقاضی', 'تأسیس', true);
    } else if (stage === 'establishment' && action === 'correction') {
      add('WRITTEN_REQUEST', 'درخواست کتبی متقاضی', 'تأسیس - اصلاح', true);
      add('COLOR_MAP', 'نقشه دورنگ یا سه‌رنگ شامل محدوده زمین تحت تصرف متقاضی، محدوده اجرای طرح و محدوده درج‌شده در پروانه تأسیس', 'تأسیس - اصلاح', true);
      add('EXPERT_VISIT_OPINION', 'بازدید کارشناس و نظریه کارشناس', 'تأسیس - اصلاح', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'تأسیس - اصلاح', true);
    } else if (stage === 'establishment' && action === 'rename') {
      add('LAND_TRANSFER', 'مدرک زمین به نام شخص جدید: سند تک‌برگ یا انتقال محضری', 'تأسیس - تغییر نام', true);
      add('WATER_TRANSFER', 'مدرک آب به نام شخص جدید: پروانه چاه، مدرک چشمه یا قنات، یا نامه آب منطقه‌ای شهرستان', 'تأسیس - تغییر نام', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'تأسیس - تغییر نام', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'تأسیس - تغییر نام', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ', 'تأسیس - تغییر نام', true);
    } else if (stage === 'establishment' && action === 'expansion') {
      add('WRITTEN_REQUEST', 'درخواست متقاضی', 'تأسیس - توسعه', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ', 'تأسیس - توسعه', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'تأسیس - توسعه', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'تأسیس - توسعه', true);
      add('WATER_REASSESSMENT', 'استعلام مجدد تأمین آب به علت افزایش احتمالی مصرف', 'تأسیس - توسعه', true);
      var expansionArea = String(guideState(c).expansionArea || '');
      if (expansionArea === 'expanded') {
        add('ESTABLISHMENT_INQUIRIES', 'استعلام‌های مرحله تأسیس به دلیل افزایش سطح زمین', 'تأسیس - توسعه', true);
      } else if (!expansionArea) {
        add('EXPANSION_AREA_DECISION', 'ابتدا مشخص شود توسعه در محدوده قبلی و بدون افزایش سطح است یا با افزایش سطح زمین همراه است؛ استعلام‌های مرحله تأسیس بر همین اساس تعیین می‌شوند.', 'تأسیس - توسعه', false);
      }
    } else if (stage === 'establishment' && action === 'cancel') {
      add('WRITTEN_REQUEST', 'درخواست کتبی متقاضی برای ابطال', 'تأسیس - ابطال', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'تأسیس - ابطال', true);
    } else if (stage === 'operation' && action === 'issue') {
      add('VALID_ESTABLISHMENT_PERMIT', 'پروانه تأسیس دارای اعتبار و تاریخ اعتبار منقضی‌نشده', 'بهره‌برداری', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ', 'بهره‌برداری', true);
      add('CONSULTANT_FIVE_STAGE', 'نظریه پنج‌مرحله‌ای مشاور؛ بازدید مشاور در پنج مرحله از تأسیس تا بهره‌برداری', 'بهره‌برداری', true);
      add('EXPERT_VISIT', 'بازدید کارشناس', 'بهره‌برداری', true);
      add('LAND_USE_CHANGE', 'نامه تغییر کاربری از امور اراضی', 'بهره‌برداری', true);
      add('NOTARIZED_16', 'تعهدنامه محضری ۱۶ بندی تنظیم‌شده و امضاشده توسط متقاضی', 'بهره‌برداری', true);
    } else if (stage === 'operation' && action === 'correction') {
      add('WRITTEN_REQUEST', 'درخواست کتبی متقاضی', 'بهره‌برداری - اصلاح', true);
      add('COLOR_MAP', 'نقشه دورنگ یا سه‌رنگ شامل محدوده زمین تحت تصرف متقاضی، محدوده اجرای طرح و محدوده درج‌شده در پروانه بهره‌برداری', 'بهره‌برداری - اصلاح', true);
      add('EXPERT_VISIT_OPINION', 'بازدید کارشناس و نظریه کارشناس', 'بهره‌برداری - اصلاح', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'بهره‌برداری - اصلاح', true);
    } else if (stage === 'operation' && action === 'rename') {
      add('LAND_TRANSFER', 'مدرک زمین به نام شخص جدید: سند تک‌برگ یا انتقال محضری', 'بهره‌برداری - تغییر نام', true);
      add('WATER_TRANSFER', 'مدرک آب به نام شخص جدید: پروانه چاه، مدرک چشمه یا قنات، یا نامه آب منطقه‌ای شهرستان', 'بهره‌برداری - تغییر نام', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'بهره‌برداری - تغییر نام', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'بهره‌برداری - تغییر نام', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ', 'بهره‌برداری - تغییر نام', true);
    } else if (stage === 'operation' && action === 'expansion') {
      add('WRITTEN_REQUEST', 'درخواست متقاضی', 'بهره‌برداری - توسعه', true);
      add('COLOR_MAP', 'نقشه سه‌رنگ', 'بهره‌برداری - توسعه', true);
      add('CONSULTANT_OPINION', 'نظریه مشاور', 'بهره‌برداری - توسعه', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'بهره‌برداری - توسعه', true);
      add('WATER_REASSESSMENT', 'استعلام مجدد تأمین آب به علت افزایش احتمالی مصرف', 'بهره‌برداری - توسعه', true);
      add('ESTABLISHMENT_INQUIRIES', 'استعلام‌های مرحله تأسیس؛ در صورت افزایش سطح زمین. در توسعه داخل محدوده قبلی و بدون افزایش سطح، استعلام‌های منابع طبیعی، محیط زیست، حریم آب، برق، گاز و امور اراضی لازم نیستند.', 'بهره‌برداری - توسعه', false);
    } else if (stage === 'operation' && action === 'cancel') {
      add('WRITTEN_REQUEST', 'درخواست کتبی متقاضی برای ابطال', 'بهره‌برداری - ابطال', true);
      add('EXPERT_OPINION', 'نظریه کارشناس', 'بهره‌برداری - ابطال', true);
    }
    return rows;
  }

  function existingOperationSteps(c, docs) {
    var group = getGroup(c);
    var baseDocs = (docs || []).map(function (doc) { return doc.title; });
    var steps = [
      {
        title: 'کنترل واحد موجود و ثبت درخواست مستقیم بهره‌برداری',
        applicantAction: 'مشخصات واحدی را که هم‌اکنون موجود است، نوع فعالیت، ظرفیت، محل، پلاک زمین و مدارک هویتی را ارائه کنید. این درخواست از مسیر «بهره‌برداری موجود» رسیدگی می‌شود؛ اخذ موافقت اصولی و پروانه تأسیس پیش‌نیاز این مسیر نیست و نباید به‌عنوان مدرک اجباری مطالبه شود.',
        authority: 'دفتر خدمات کشاورزی شهرستان خفر و مرجع صادرکننده مجوز',
        officeCheck: 'تطبیق مشخصات واحد موجود با ردیف فعالیت و ثبت صریح مسیر بهره‌برداری موجود',
        expectedOutput: 'پرونده برای طی مسیر مستقیم بهره‌برداری آماده شود.',
        blockers: 'ابهام در نوع فعالیت، ظرفیت، محل یا وضعیت واقعی واحد موجود',
        requiredDocuments: ['مدارک هویتی متقاضی', 'مشخصات زمین و پلاک ثبتی', 'مشخصات و مستندات واحد موجود']
      },
      {
        title: '۱. دریافت و ثبت نتیجه تغییر کاربری؛ پیش‌نیاز اجباری',
        applicantAction: 'ابتدا درخواست تغییر کاربری را از مرجع امور اراضی پیگیری کنید و نتیجه رسمی و مثبت آن را به دفتر ارائه دهید. تا زمانی که نتیجه تأییدشده تغییر کاربری دریافت و در پرونده ثبت نشده، مراحل بعدی بهره‌برداری موجود آغاز نمی‌شود.',
        authority: 'مدیریت امور اراضی / مرجع قانونی تغییر کاربری',
        officeCheck: 'کنترل نامه یا مستند رسمی پاسخ، ثبت شماره و تاریخ آن و ثبت وضعیت «تأیید و دریافت شد» در پرونده',
        expectedOutput: 'نتیجه مثبت تغییر کاربری در پرونده ثبت و تأیید شود.',
        blockers: 'دریافت نشدن نتیجه، رد درخواست یا وجود نقص در تغییر کاربری؛ در این حالت مسیر متوقف می‌ماند.',
        requiredDocuments: ['نامه یا نتیجه رسمی و مثبت تغییر کاربری از امور اراضی']
      },
      {
        title: '۲. اخذ و تعیین تکلیف تمام استعلام‌های لازم مرحله تأسیس',
        applicantAction: 'پس از ثبت نتیجه مثبت تغییر کاربری، پاسخ تمام استعلام‌های لازم برای صدور پروانه تأسیس را از مراجع مربوط دریافت و ارائه کنید. وضعیت هر هفت مرجع موجود در ماتریس استعلام دفتر باید در پرونده ثبت شود؛ پاسخ منتظر یا مخالفت/نقص، تأیید محسوب نمی‌شود و تا رفع مانع یا ثبت نتیجه نهایی مسیر متوقف می‌ماند.',
        authority: 'مراجع ذی‌ربط استعلام در ماتریس پرونده و دفتر خدمات کشاورزی شهرستان خفر',
        officeCheck: 'کنترل وضعیت آب، برق، راهداری، گاز، محیط زیست، منابع طبیعی و دامپزشکی؛ هیچ موردی نباید ارسال‌نشده، منتظر پاسخ یا دارای مخالفت/نقصِ رفع‌نشده باقی بماند.',
        expectedOutput: 'تمام استعلام‌های لازم دارای پاسخ مثبت ثبت‌شده و پرونده برای ادامه مراحل معمول بهره‌برداری آماده باشد.',
        blockers: 'نتیجه تغییر کاربری تأیید نشده، استعلام ناقص/منتظر پاسخ است، یا پاسخ منفی/دارای نقص هنوز رفع و تعیین تکلیف نهایی نشده است.',
        requiredDocuments: ['پاسخ استعلام آب', 'پاسخ استعلام برق', 'پاسخ استعلام راهداری', 'پاسخ استعلام گاز', 'پاسخ استعلام محیط زیست', 'پاسخ استعلام منابع طبیعی', 'پاسخ استعلام دامپزشکی']
      }
    ];
    if (group === 'CLINIC_PHARMACY') {
      steps.push({
        title: '۳. تکمیل الزامات اختصاصی بهره‌برداری واحد گیاه‌پزشکی',
        applicantAction: 'فرم و مدارک اختصاصی همان نوع واحد (کلینیک، داروخانه، آزمایشگاه یا سایر واحدهای مشمول)، مدارک مسئول فنی و شرایط محل را مطابق ضوابط مربوط ارائه کنید. فرم‌ها و شرایط واحدهای مختلف را با یکدیگر جایگزین نکنید.',
        authority: 'مرجع صادرکننده مجوز واحدهای گیاه‌پزشکی و مراجع تخصصی ذی‌ربط',
        officeCheck: 'تطبیق نوع واحد با فرم صحیح، مدارک مسئول فنی، شرایط محل و چک‌لیست تخصصی',
        expectedOutput: 'مدارک تخصصی بهره‌برداری کامل و آماده بازدید/بررسی باشد.',
        blockers: 'استفاده از فرم واحد متفاوت یا نقص صلاحیت و مدارک تخصصی',
        requiredDocuments: baseDocs
      });
    } else {
      steps.push({
        title: '۳. کنترل نقشه و مستندات فنی واحد موجود',
        applicantAction: 'نقشه سه‌رنگ وضعیت موجود، محدوده زمین و محدوده اجرای طرح را مطابق چک‌لیست ارائه کنید. مدارک فنی باید وضع واقعی واحد را نشان دهد؛ داشتن پروانه تأسیس در این مسیر پیش‌نیاز نیست.',
        authority: 'دفتر خدمات کشاورزی، مشاور طرح و کارشناس بررسی‌کننده',
        officeCheck: 'تطبیق نقشه و مستندات با وضع موجود، ظرفیت و مشخصات واحد',
        expectedOutput: 'مدارک فنی مرحله بهره‌برداری برای بررسی آماده شود.',
        blockers: 'مغایرت نقشه با وضع موجود یا نقص اطلاعات فنی',
        requiredDocuments: baseDocs
      });
      steps.push({
        title: '۴. تکمیل گزارش مشاور، بازدید کارشناس و تعهدنامه',
        applicantAction: 'نظریه و گزارش پنج‌مرحله‌ای مشاور، گزارش بازدید کارشناس و تعهدنامه محضری ۱۶ بندی امضاشده را مطابق ضوابط همین نوع واحد ارائه کنید.',
        authority: 'مشاور ذی‌صلاح، کارشناس بازدید و دفترخانه اسناد رسمی',
        officeCheck: 'کنترل گزارش‌های مشاور و کارشناس و تطبیق تعهدنامه با فرم موردنیاز',
        expectedOutput: 'مدارک و گزارش‌های معمول مرحله بهره‌برداری کامل شود.',
        blockers: 'ناقص بودن گزارش‌های مشاور/کارشناس یا تعهدنامه محضری',
        requiredDocuments: baseDocs
      });
    }
    steps.push({
      title: group === 'CLINIC_PHARMACY' ? '۴. بازدید نهایی و صدور پروانه بهره‌برداری' : '۵. بازدید نهایی، رفع نقص و صدور پروانه بهره‌برداری',
      applicantAction: 'برای بازدید نهایی و بررسی شرایط واقعی واحد همکاری کنید و هر نقصی را که به‌صورت رسمی اعلام می‌شود برطرف نمایید.',
      authority: 'کارشناس بازدید و مرجع صادرکننده پروانه بهره‌برداری',
      officeCheck: 'کنترل انطباق واحد موجود با ضوابط و مستندات مرحله بهره‌برداری و ثبت نتیجه بررسی',
      expectedOutput: 'صدور پروانه بهره‌برداری در صورت احراز تمام شرایط و تأیید مرجع صادرکننده',
      blockers: 'مغایرت واحد موجود یا رفع نشدن نواقص اعلام‌شده',
      requiredDocuments: baseDocs
    });
    return steps;
  }

  function permitRuleSteps(c, req, docs) {
    var group = getGroup(c), stage = req.stage || 'establishment', action = req.value;
    if (req.isExistingOperation || stage === 'existing_operation') return existingOperationSteps(c, docs);
    var titles = {
      approval: 'موافقت اصولی', establishment: 'پروانه تأسیس', operation: 'پروانه بهره‌برداری'
    };
    var common = [{
      title: 'کنترل نوع فعالیت و مشخصات متقاضی و طرح',
      applicantAction: 'نوع فعالیت، مشخصات هویتی، مشخصات زمین و منبع تأمین آب را اعلام و مدارک پایه را ارائه کنید.' +
        (group === 'LIVESTOCK_POULTRY_FISHERIES' && stage === 'establishment' ? ' توجه: اخذ موافقت اصولی برای دام، طیور و شیلات الزامی است و باید پیش از ورود به تأسیس ارائه شود.' : ''),
      authority: 'دفتر خدمات کشاورزی شهرستان خفر',
      officeCheck: 'تطبیق مشخصات متقاضی، زمین و منبع آب با اطلاعات پرونده',
      expectedOutput: 'آماده شدن اطلاعات پایه برای بررسی درخواست',
      blockers: 'ناقص بودن مدارک هویتی، مشخصات زمین یا اطلاعات منبع آب' +
        (group === 'LIVESTOCK_POULTRY_FISHERIES' && stage === 'establishment' ? '؛ نداشتن موافقت اصولی' : ''),
      requiredDocuments: ['مدارک هویتی سه‌جلدی شامل شناسنامه و کارت ملی', 'مشخصات زمین', 'مدارک منبع تأمین آب'].concat(
        group === 'LIVESTOCK_POULTRY_FISHERIES' && stage === 'establishment' ? ['موافقت اصولی الزامی'] : []),
      sourceRefs: []
    }];
    var specific = [];
    function step(title, applicant, authority, check, output, blockers, required) {
      specific.push({ title: title, applicantAction: applicant, authority: authority, officeCheck: check,
        expectedOutput: output, blockers: blockers, requiredDocuments: required || docs.map(function (d) { return d.title; }), sourceRefs: [] });
    }
    if (stage === 'approval' && action === 'issue' && group === 'GREENHOUSE_MUSHROOM') {
      step('بررسی نیاز به موافقت اصولی', 'برای گلخانه و قارچ، موافقت اصولی فقط زمانی مطرح است که متقاضی درخواست واگذاری زمین از منابع طبیعی داشته باشد.', 'منابع طبیعی شهرستان و مرجع صدور مربوط', 'احراز اینکه درخواست واگذاری زمین مطرح است یا خیر', 'تعیین نیاز یا عدم نیاز به موافقت اصولی', 'درخواست واگذاری زمین مطرح نشده باشد، موافقت اصولی در این مسیر موضوعیت ندارد.', docs.map(function(d){return d.title;}));
    } else if (stage === 'approval' && action === 'issue') {
      step('پیگیری صدور موافقت اصولی الزامی', 'برای دام، طیور و شیلات، ابتدا موافقت اصولی را از مسیر مرجع صادرکننده پیگیری کنید. فرم درخواست و نقشه محل را آماده و وضعیت پروانه بهداشتی را بررسی کنید.', 'مرجع صادرکننده مجوز مربوط', 'کنترل دریافت موافقت اصولی پیش از ورود به مرحله تأسیس', 'موافقت اصولی برای ادامه فرایند', 'تطبیق مدارک با آخرین شرایط مرجع صادرکننده لازم است.', docs.map(function(d){return d.title;}));
    } else if (stage === 'approval' && action === 'cancel') {
      step('درخواست ابطال موافقت اصولی', 'درخواست کتبی ابطال را همراه نسخه موافقت اصولی قبلی ارائه کنید تا مشخصات آن استخراج شود.', 'دفتر خدمات کشاورزی و مرجع صادرکننده', 'کنترل درخواست کتبی و تطبیق مشخصات موافقت اصولی قبلی', 'ثبت و پیگیری درخواست ابطال', 'نبود نسخه موافقت اصولی قبلی یا ناقص بودن درخواست کتبی', docs.map(function(d){return d.title;}));
    } else if (stage === 'establishment' && action === 'issue') {
      step('تکمیل مدارک پایه، زمین و آب', 'مدارک هویتی سه‌جلدی، مدارک زمین، نقشه زمین و مدارک منبع تأمین آب را آماده کنید.', 'دفتر خدمات کشاورزی و مراجع مربوط', 'تطبیق هویت، مدارک مالکیتی، نقشه زمین و مستندات تأمین آب', 'تکمیل مدارک پایه پرونده', 'مغایرت مشخصات متقاضی یا زمین و نقص مدارک آب', docs.map(function(d){return d.title;}));
      step('اخذ استعلام‌ها و نظریه کارشناسی', 'استعلام‌های آب و حریم آب، برق، گاز، منابع طبیعی و محیط زیست را پیگیری کنید. امور اراضی در صورت تأیید کارشناس و حریم راهداری در صورت اعلام کارشناس بازدید پیگیری می‌شود.', 'آب منطقه‌ای شهرستان؛ حقوقی برق منطقه‌ای فارس؛ منطقه ۵ عملیات انتقال گاز؛ منابع طبیعی و محیط زیست شهرستان؛ امور اراضی و راهداری حسب مورد', 'کنترل پاسخ استعلام‌ها و نظریه کارشناس بازدید', 'تکمیل استعلام‌های موردنیاز پرونده', 'عدم پاسخ یا وجود مغایرت در استعلام‌ها؛ استعلام‌های مشروط فقط در صورت تحقق شرط پیگیری شوند.', docs.map(function(d){return d.title;}));
      step('تهیه طرح و نقشه و تکمیل تعهدنامه', 'طرح توجیهی، نقشه اجرایی و تعهدنامه محضری ۱۶ بندی را تهیه و پس از تنظیم در دفترخانه به امضا برسانید.', 'مشاور طرح و دفترخانه اسناد رسمی', 'تطبیق طرح توجیهی، نقشه اجرایی و وجود تعهدنامه امضاشده', 'تکمیل مستندات فنی و تعهدات مرحله تأسیس', 'ناقص بودن طرح یا نقشه و ارائه نشدن تعهدنامه امضاشده', docs.map(function(d){return d.title;}));
    } else if (stage === 'establishment' && action === 'correction') {
      step('ثبت درخواست اصلاح و تهیه نقشه', 'درخواست کتبی ارائه کنید و نقشه دورنگ یا سه‌رنگی تهیه کنید که محدوده زمین تحت تصرف، محدوده اجرای طرح و محدوده درج‌شده در پروانه تأسیس را نشان دهد.', 'دفتر خدمات کشاورزی و نقشه‌بردار/مشاور', 'تطبیق سه محدوده نقشه با پروانه تأسیس', 'آماده شدن مستندات درخواست اصلاح', 'نامشخص بودن هر یک از سه محدوده در نقشه', docs.map(function(d){return d.title;}));
      step('بازدید و اخذ نظریه‌ها', 'برای بازدید کارشناس و تهیه نظریه مشاور همکاری کنید.', 'کارشناس بازدید و مشاور طرح', 'ثبت نظریه کارشناس و مشاور', 'تکمیل مستندات فنی اصلاح', 'ارائه نشدن نظریه‌های موردنیاز', docs.map(function(d){return d.title;}));
    } else if (action === 'rename') {
      step('انتقال مستندات زمین و آب به نام شخص جدید', 'برای زمین سند تک‌برگ یا انتقال محضری ارائه کنید. برای آب، پروانه چاه، مدرک چشمه یا قنات یا نامه آب منطقه‌ای شهرستان را به نام شخص جدید ارائه دهید.', 'مراجع ثبتی/دفترخانه و آب منطقه‌ای شهرستان', 'تطبیق نام شخص جدید در مدارک زمین و آب', 'تکمیل مستندات انتقال', 'عدم تطبیق نام شخص جدید در مدارک زمین یا آب', docs.map(function(d){return d.title;}));
      step('تکمیل نقشه و نظریه‌ها', 'نقشه سه‌رنگ و نظریه کارشناس و مشاور را ارائه کنید.', 'کارشناس و مشاور طرح', 'کنترل نقشه سه‌رنگ و نظریه‌ها', 'تکمیل پرونده تغییر نام', 'نقص نقشه یا نظریه کارشناس/مشاور', docs.map(function(d){return d.title;}));
    } else if (action === 'expansion') {
      step('ثبت درخواست توسعه و بررسی محدوده', 'درخواست توسعه و نقشه سه‌رنگ را ارائه کنید. مشخص کنید توسعه داخل محدوده زمین قبلی است یا با افزایش سطح زمین همراه است.', 'دفتر خدمات کشاورزی، مشاور و کارشناس', 'مقایسه محدوده فعلی و محدوده توسعه و بررسی نظریه مشاور و کارشناس', 'تعیین مسیر استعلام‌های توسعه', 'نامشخص بودن اینکه سطح زمین افزایش می‌یابد یا خیر', docs.map(function(d){return d.title;}));
      var expansionArea = String(guideState(c).expansionArea || '');
      var inquiryText = expansionArea === 'inside'
        ? 'چون توسعه فقط افزایش ظرفیت در محدوده قبلی است و سطح زمین افزایش نمی‌یابد، استعلام منابع طبیعی، محیط زیست، حریم آب، برق، گاز و امور اراضی لازم نیست. با این حال استعلام مجدد تأمین آب الزامی است.'
        : expansionArea === 'expanded'
          ? 'به علت افزایش سطح زمین، استعلام‌های مرحله تأسیس نیز باید بررسی و پیگیری شوند؛ استعلام مجدد تأمین آب هم الزامی است.'
          : 'ابتدا مشخص کنید سطح زمین افزایش می‌یابد یا خیر. در هر دو حالت استعلام مجدد تأمین آب لازم است؛ استعلام‌های دیگر به افزایش سطح زمین وابسته‌اند.';
      step('بررسی استعلام‌ها با توجه به محدوده توسعه', inquiryText, 'آب منطقه‌ای شهرستان و مراجع استعلام مرحله تأسیس حسب مورد', 'کنترل افزایش مصرف آب و تعیین شمول استعلام‌ها بر اساس افزایش سطح', 'تکمیل استعلام‌های لازم برای توسعه', 'نامشخص بودن وضعیت افزایش سطح یا انجام ندادن استعلام مجدد تأمین آب', docs.map(function(d){return d.title;}));
    } else if (stage === 'operation' && action === 'issue') {
      step('کنترل اعتبار پروانه تأسیس و نقشه', 'پروانه تأسیس دارای اعتبار و نقشه سه‌رنگ را ارائه کنید. تاریخ اعتبار پروانه باید منقضی نشده باشد.', 'دفتر خدمات کشاورزی', 'کنترل تاریخ اعتبار پروانه و تطبیق نقشه سه‌رنگ', 'احراز پیش‌نیازهای پرونده بهره‌برداری', 'انقضای اعتبار پروانه تأسیس یا مغایرت نقشه', docs.map(function(d){return d.title;}));
      step('تکمیل بازدیدها و مستندات مشاور', 'نظریه پنج‌مرحله‌ای مشاور را ارائه کنید؛ مشاور باید در پنج مرحله از تأسیس تا بهره‌برداری از طرح بازدید کرده باشد. برای بازدید کارشناس نیز همکاری کنید.', 'مشاور طرح و کارشناس بازدید', 'کنترل نظریه پنج‌مرحله‌ای و ثبت بازدید کارشناس', 'تکمیل گزارش‌های فنی بهره‌برداری', 'ناقص بودن بازدیدهای پنج‌مرحله‌ای یا نظریه کارشناس', docs.map(function(d){return d.title;}));
      step('ارائه نامه تغییر کاربری و تعهدنامه', 'نامه تغییر کاربری از امور اراضی و تعهدنامه محضری ۱۶ بندی امضاشده را ارائه کنید.', 'امور اراضی و دفترخانه اسناد رسمی', 'کنترل نامه تغییر کاربری و تعهدنامه', 'تکمیل مدارک صدور پروانه بهره‌برداری', 'ارائه نشدن نامه تغییر کاربری یا تعهدنامه', docs.map(function(d){return d.title;}));
    } else if (stage === 'operation' && action === 'correction') {
      step('ثبت درخواست اصلاح و تهیه نقشه', 'درخواست کتبی ارائه کنید و نقشه دورنگ یا سه‌رنگی تهیه کنید که محدوده زمین تحت تصرف، محدوده اجرای طرح و محدوده درج‌شده در پروانه بهره‌برداری را نشان دهد.', 'دفتر خدمات کشاورزی و نقشه‌بردار/مشاور', 'تطبیق سه محدوده نقشه با پروانه بهره‌برداری', 'آماده شدن مستندات درخواست اصلاح', 'نامشخص بودن هر یک از سه محدوده در نقشه', docs.map(function(d){return d.title;}));
      step('بازدید و اخذ نظریه‌ها', 'برای بازدید کارشناس و تهیه نظریه مشاور همکاری کنید.', 'کارشناس بازدید و مشاور طرح', 'ثبت نظریه کارشناس و مشاور', 'تکمیل مستندات فنی اصلاح', 'ارائه نشدن نظریه‌های موردنیاز', docs.map(function(d){return d.title;}));
    } else if (action === 'cancel') {
      step('ثبت درخواست ابطال', 'درخواست ابطال را ارائه کنید و برای بازدید و دریافت نظریه کارشناس همکاری نمایید.', 'دفتر خدمات کشاورزی و کارشناس بازدید', 'کنترل درخواست متقاضی و نظریه کارشناس', 'تکمیل پرونده درخواست ابطال', 'ارائه نشدن درخواست یا نظریه کارشناس', docs.map(function(d){return d.title;}));
    }
    if (!specific.length) {
      step('تکمیل اطلاعات اختصاصی این درخواست', 'مدارک و شرایط اختصاصی این حالت هنوز در اطلاعات دفتر مشخص نشده است؛ پیش از اعلام فهرست قطعی به متقاضی، ضوابط مرجع صادرکننده بررسی شود.', 'مرجع صادرکننده مجوز', 'تکمیل اطلاعات مستند این درخواست', 'تعیین مدارک و گردش‌کار قطعی', 'اطلاعات این حالت هنوز دریافت نشده است.', docs.map(function(d){return d.title;}));
    }
    return common.concat(specific);
  }

  // Merge by stable document code so local office requirements keep their status.
  // Additional source checks are advisory until the issuing authority confirms applicability.
  function instructionDocuments(c, request, documents) {
    var group = getGroup(c), key = getActivity(c).key;
    var entity = (byId('c-entity-type') || {}).value || c.entityType || 'INDIVIDUAL';
    var corporate = entity === 'LEGAL' || entity === 'ORG';
    var action = request.value, stage = request.stage;
    var rows = documents.slice();
    var reference, section;
    function check(code, title, ref) {
      var i = rows.findIndex(function (d) { return d.code === code; });
      var item = { code: code, title: title, legalRef: ref || reference };
      if (i < 0) rows.push(Object.assign(item, { stage: section, mandatory: false }));
      else rows[i] = Object.assign({}, rows[i], item);
    }
    if (group === 'LIVESTOCK_POULTRY_FISHERIES' && action === 'issue') {
      section = 'تطبیق مدارک ' + request.stageLabel;
      reference = 'دستورالعمل اجرایی ماده ۵ قانون نظام جامع دامپروری، ۱۳۹۱، ماده ۲۱، صفحات ۲۰ و ۲۱ فایل';
      if (stage === 'approval') {
        check('ID_THREE_VOLUME', corporate ? 'تصویر اساسنامه، آگهی تأسیس یا آخرین تغییرات و کارت ملی مدیرعامل' : 'تصویر شناسنامه و کارت ملی متقاضی');
        check('LP_SERVICE', 'تصویر کارت پایان خدمت یا معافیت برای آقایان مشمول');
        check('LP_PHOTO', 'دو قطعه عکس ۳×۴ متقاضی یا مدیرعامل');
        check('LP_APPROVAL_FORM', 'فرم تکمیل‌شده درخواست موافقت اصولی');
        check('LP_APPROVAL_HEALTH', 'پروانه بهداشتی موافقت اصولی از نظام دامپزشکی');
        check('LP_SITE', 'نقشه محل اجرای طرح با مهر مهندس ناظر');
      } else if (stage === 'establishment') {
        check('APPROVAL_IF_REQUIRED', 'اصل موافقت اصولی');
        check('LP_EST_FORM', 'فرم تکمیل‌شده درخواست پروانه تأسیس');
        check('LP_EST_HEALTH', 'پروانه بهداشتی تأسیس از نظام دامپزشکی');
        check('LAND_MAP', 'نقشه موقعیت زمین و محل اجرای پروژه');
        check('JUSTIFICATION_PLAN', 'طرح توجیهی و فنی');
        check('LP_LAND', 'تطبیق نوع تصرف با سند، اجاره‌نامه، وکالت شرکا، تأیید تصرف یا قرارداد واگذاری متناسب با وضعیت زمین',
          'دستورالعمل اجرایی ماده ۵ قانون نظام جامع دامپروری، ۱۳۹۱، ماده ۱۹، صفحهٔ ۲۰ فایل');
      } else if (stage === 'operation') {
        check('LP_APPROVAL_ORIGINAL', 'اصل موافقت اصولی');
        check('LP_OP_FORM', 'فرم تکمیل‌شده درخواست پروانه بهره‌برداری');
        check('LP_COMPLETION', 'فرم مهندس ناظر برای اتمام ساختمان و نصب تأسیسات و تجهیزات');
        check('LP_BUILDING', 'فرم تکمیل‌شده پایان کار ساختمان');
        check('LP_OP_HEALTH', 'اصل پروانه‌های بهداشتی موافقت اصولی و بهره‌برداری');
        check('LP_MANAGER', 'معرفی مسئول فنی تولید');
      }
    }
    if (group === 'LIVESTOCK_POULTRY_FISHERIES' && key === 'fish_trout' && stage === 'establishment' && action === 'issue') {
      check('TROUT_WATER', 'تطبیق آزمایش آب مزرعه قزل‌آلا با جدول مشخصات فیزیکی و شیمیایی، از جمله دما، اکسیژن و pH',
        'نرماتیوهای مورد نیاز مزارع تکثیر و پرورش آبزیان، صفحات ۵ و ۶ فایل');
    }
    if (group === 'GREENHOUSE_MUSHROOM' && (action === 'issue' || action === 'expansion')) {
      reference = 'نظام صدور پروانه‌های واحدهای گلخانه‌ای و قارچ خوراکی، ماده ۶، صفحات ۱۷ و ۱۸ فایل';
      section = 'تطبیق مدارک ' + request.stageLabel;
      var establishment = stage === 'establishment';
      if (establishment || (stage === 'operation' && action === 'issue')) {
        if (corporate) check('GH_COMPANY', 'اصل و تصویر اساسنامه و تأییدیه ثبت شرکت');
        else {
          check('GH_PHOTO', 'یک قطعه عکس ۳×۴ و تصویر آخرین مدرک تحصیلی');
          check('GH_SERVICE', 'تصویر پایان خدمت یا معافیت برای مشمولان');
        }
        check('GH_APPLICATION', 'فرم تکمیل‌شده درخواست ' + (action === 'expansion' ? 'توسعه' : request.stageLabel));
      }
      if (establishment) {
        check('LAND_MAP', 'کروکی یا پلان نقشه با مختصات جغرافیایی و نقاط UTM');
        check('WATER_DOCS', 'مدرک پروانه چاه، حقابه یا مستند تأمین آب');
        check('JUSTIFICATION_PLAN', 'طرح توجیهی فنی، اقتصادی و مالی از مهندس مشاور دارای صلاحیت');
        check('GH_WATER_TEST', 'نتیجه آزمایش آب');
        if (key.indexOf('greenhouse_') === 0) check('GH_SOIL_TEST', 'نتیجه آزمایش خاک فقط برای کشت خاکی');
        if (key === 'mushroom_oyster') {
          check('GH_TRAINING', 'گواهی قبولی آموزش نظری و عملی قارچ صدفی یا شاه‌صدف');
          check('GH_SUBSTRATE', 'مدرک خرید بستر کشت از مرکز معتبر (توصیه‌شده)');
        }
        check('GH_ENV', 'تعهد رعایت ضوابط زیست‌محیطی', 'نظام صدور پروانه‌های گلخانه و قارچ، ماده ۷، صفحهٔ ۱۹ فایل');
      } else if (stage === 'operation' && action === 'issue') {
        check('GH_COMPLETION', 'گواهی پایان کار تأییدشده توسط مهندس ناظر بر اساس نقشه‌های اجرایی');
        check('GH_MANAGER', 'معرفی مسئول فنی واجد شرایط یا گواهی مسئول فنی تجربی تولید، با کنترل استثناهای ماده ۱۶',
          'نظام صدور پروانه‌های گلخانه و قارچ، مواد ۷ و ۱۶، صفحات ۲۰ و ۲۲ فایل');
      }
    }
    if (group === 'CLINIC_PHARMACY') {
      var stagePattern = { new: /تأسیس/, operation: /بهره‌برداری/, renewal: /تمدید/, change: /توسعه|اصلاح/, cancel: /ابطال|لغو/ }[action];
      rows = rows.filter(function (d) {
        var label = d.stage || '';
        if (key === 'pharmacy' && d.code === 'PLANT_FORM1') return false;
        return !stagePattern || !/تأسیس|بهره‌برداری|تمدید|توسعه|اصلاح|ابطال|لغو/.test(label) || stagePattern.test(label);
      });
      section = 'تطبیق مدارک ' + request.label;
      reference = 'نظام صدور مجوز و پروانه‌های واحدهای گیاه‌پزشکی، ماده ۱۰، صفحات ۱۴ و ۱۵ فایل';
      if (key === 'pharmacy' && action !== 'cancel') {
        check('PH_APPLICANT', 'تعهد محضری متقاضی داروخانه با مشخصات هویتی، نشانی و امضا',
          'تعهد محضری متقاضی داروخانه گیاه‌پزشکی، صفحهٔ ۱ فایل');
        check('PH_CONTRACT', 'قرارداد همکاری مسئول فنی با شماره و اعتبار پروانه‌ها، تاریخ شروع، محل اشتغال و امضای طرفین',
          'قرارداد همکاری مسئول فنی داروخانه گیاه‌پزشکی و مسئول داروخانه، صفحهٔ ۱ فایل');
      if (['new','renewal','operation'].indexOf(action) !== -1) {
        var note = 'راهنمای داخلی دفتر، بخش ۲ مدارک مسئول فنی داروخانه، برای بررسی و تطبیق با مقررات روز';
        check('PH_EDU', 'کنترل اعتبار عضویت، مدرک تحصیلی و تأییدیه آن، پروانه اشتغال و حسب مورد گواهی تخصص یا کارآموزی', note);
        check('PH_ROLE', 'بررسی معرفی سمت و تعهد حضور تمام‌وقت مسئول فنی و وضعیت تمبر مالیاتی سال مربوط', note);
        check('PH_TRAINING', 'تطبیق گواهی‌های آموزشی معتبر با دوره مربوط و بررسی پذیرش تعهد رفع کسری توسط مرجع صدور', note);
      }
      }
      if (action === 'new' || action === 'operation') {
        check('PL_SERVICE', 'مدرک وضعیت خدمت متقاضی یا صاحبان امضای مجاز مشمول');
        check('PL_EMPLOYMENT', 'تعهد محضری عدم اشتغال دولتی یا عمومی متقاضی یا صاحبان امضا');
        check('PL_RECORD', 'گواهی‌های مربوط به پیشینه کیفری و محکومیت انتظامی متقاضی یا صاحبان امضا');
      }
      if (action === 'new') {
        check('PL_SITE', 'مدرک مالکیت محل یا اجاره‌نامه رسمی برای مدت اعتبار مجوز');
        check('PL_MANAGER', 'معرفی‌نامه مسئول فنی واجد شرایط');
        if (corporate) check('PL_COMPANY', 'آگهی آخرین تغییرات یا ثبت و اساسنامه با موضوع فعالیت واحد');
        if (key === 'clinic_plant' || key === 'insectarium') check('PL_PLAN', 'طرح توجیه فنی و اقتصادی');
      } else if (action === 'operation') {
        check('PL_EST', 'تصویر مجوز تأسیس');
        if (!rows.some(function (d) { return /_FORM2$|_FORM1[789]$|_FORM2[01]$/.test(d.code); }))
          check('PL_REQUEST', 'فرم تکمیل‌شده درخواست پروانه بهره‌برداری');
        if (!rows.some(function (d) { return /_FORM4$/.test(d.code); }))
          check('PL_VISIT', 'گزارش بازدید کارشناسی از فضا و تجهیزات');
      }
      if (key === 'pharmacy' && (action === 'operation' || action === 'renewal')) {
        reference = 'فرم نظارت بر داروخانه‌های گیاه‌پزشکی فارس، صفحهٔ ۱ فایل';
        section = 'کنترل هنگام بازدید داروخانه';
        check('PH_LICENSES', 'اعتبار و نصب پروانه‌های تأسیس، مسئول فنی و مرکز خدمات در معرض دید');
        check('PH_VISIT', 'حضور مسئول فنی، تابلو استاندارد و برچسب قیمت');
        check('PH_SALES', 'فاکتور خرید و فروش، ثبت در سامانه مانیتورینگ و نسخه الکترونیکی');
      }
    }
    return rows;
  }

  function docListForCase(c) {
    c = c || getCase() || {};
    var activity = getActivity(c);
    var spec = activity.spec || {};
    var all = window.DOC_CHECKLISTS || {};
    var key = spec.docGroup || (getGroup(c) === 'LIVESTOCK_POULTRY_FISHERIES' ? 'LIVESTOCK' : 'GREENHOUSE');
    var list = Array.isArray(all[key]) ? all[key].slice() : [];
    if (getGroup(c) === 'CLINIC_PHARMACY') {
      list = (Array.isArray(all.PLANT_COMMON) ? all.PLANT_COMMON : []).concat(list);
    }
    var unitType = PLANT_UNIT_BY_ACTIVITY[activity.key] || '';
    var entityType = String((byId('c-entity-type') || {}).value || c.entityType || 'INDIVIDUAL');
    var request = currentRequest(c);
    if (request.isExistingOperation) {
      var routeDocs = permitRuleDocuments(c);
      if (getGroup(c) !== 'CLINIC_PHARMACY') return routeDocs;
      var existingCodes = {};
      routeDocs.forEach(function (doc) { existingCodes[String(doc.code || '')] = true; });
      return routeDocs.concat(list.filter(function (doc) {
        if (!doc) return false;
        if (Array.isArray(doc.unitTypes) && doc.unitTypes.length && doc.unitTypes.indexOf(unitType) < 0) return false;
        if (Array.isArray(doc.entityTypes) && doc.entityTypes.length && doc.entityTypes.indexOf(entityType) < 0) return false;
        var docStage = String(doc.stage || '');
        if (/تأسیس|موافقت اصولی/.test(docStage) && !/بهره‌برداری/.test(docStage) && String(doc.code || '') !== 'ESTABLISHMENT_INQUIRIES') return false;
        if (/تمدید/.test(docStage) && !/بهره‌برداری/.test(docStage)) return false;
        var code = String(doc.code || '');
        if (code && existingCodes[code]) return false;
        if (code) existingCodes[code] = true;
        return true;
      }));
    }
    if (getGroup(c) === 'GREENHOUSE_MUSHROOM' || getGroup(c) === 'LIVESTOCK_POULTRY_FISHERIES') return instructionDocuments(c, request, permitRuleDocuments(c));
    return instructionDocuments(c, request, list.filter(function (doc) {
      if (!doc) return false;
      if (Array.isArray(doc.unitTypes) && doc.unitTypes.length && doc.unitTypes.indexOf(unitType) < 0) return false;
      if (Array.isArray(doc.entityTypes) && doc.entityTypes.length && doc.entityTypes.indexOf(entityType) < 0) return false;
      return true;
    }));
  }

  // Read-only research guidance. Deliberately OUTSIDE the actual document
  // checklist, form generation, approval checks and database. No form fields.
  function renderPilotAdvisory(c) {
    var panel = byId('nrc-pilot-advisory');
    if (!panel) return;
    panel.hidden = true;
    panel.innerHTML = '';
    if (!c) return;
    var profile = c.regulatoryProfile && c.regulatoryProfile.permitGuide || {};
    var group = getGroup(c), activity = getActivity(c).key;
    if (group !== c.mainGroup || activity !== c.actType) return;
    var stage = String((byId('nrc-permit-stage') || {}).value || profile.permitStage || '');
    var action = String((byId('nrc-request-type') || {}).value || profile.requestType || '');
    var title = '', rows = [];
    if (group === 'GREENHOUSE_MUSHROOM' && /^greenhouse_/.test(activity) &&
        action === 'renewal' && ['establishment','operation'].indexOf(stage) >= 0) {
      title = 'بررسی داخلی تمدید ' + (stage === 'operation' ? 'بهره‌برداری' : 'تأسیس') + ' گلخانه';
      rows = [
        'نسخه پروانه فعلی و تاریخ اعتبار؛ نقشه قبلی و تغییرات را جداگانه تطبیق دهید.',
        'مدرک تأمین آب: مستقل از پاسخ استعلام حریم آب؛ هرکدام فقط حسب شمول مستند.',
        'قرارداد یا معرفی مسئول فنی: مستقل از شواهد حضور واقعی؛ قرارداد اثبات حضور نیست.',
        'نسخه کاربرگ متناسب با همین مرحله و مرجع صادرکننده را بررسی کنید.'
      ];
    } else if (group === 'LIVESTOCK_POULTRY_FISHERIES' &&
        ['sheep_high','lamb','goat','cow','calf','camel'].indexOf(activity) >= 0 &&
        /کارت شناسایی دامداری|دامداری روستایی|دامداری غیر ?صنعتی|(?:نه|عدم) (?:دامداری )?روستایی|روستایی.*صنعتی/.test(String(c.project || '').replace(/[‌\s]+/g,' ').replace(/ي/g,'ی').replace(/ك/g,'ک'))) {
      title = 'بررسی عنوان کارت شناسایی دامداری روستایی و غیرصنعتی';
      rows = [
        'عنوان و شمول مسیر روستایی یا صنعتی احراز نشده است؛ از نام پروژه، محل یا ظرفیت نتیجه رسمی نگیرید.',
        'تعداد کل دام، تعداد دام مولد و مساحت عرصه / جایگاه: سه مستند مستقل؛ مقدار قبلی را به دیگری نسبت ندهید.',
        'کاربرگ معتبر جاری و مرجع صادرکننده باید با موضوع واقعی درخواست تطبیق داده شوند.'
      ];
    } else if (group === 'CLINIC_PHARMACY' && ['pharmacy','clinic_plant'].indexOf(activity) >= 0 && action === 'renewal') {
      title = 'بررسی داخلی تمدید ' + (activity === 'pharmacy' ? 'داروخانه' : 'کلینیک') + ' گیاه‌پزشکی';
      rows = [
        'عنوان پروانه فعلی، مالکیت یا اجاره محل و نشانی / دارنده را مستقل تطبیق دهید.',
        'صلاحیت و معرفی مسئول فنی، شواهد حضور واقعی و تاریخ اعتبار پروانه یا معرفی: سه مستند مستقل.',
        'شمول هر مورد و نسخه معتبر کاربرگ را از مرجع صادرکننده بررسی کنید؛ قرارداد به تنهایی حضور نیست.'
      ];
    }
    if (!rows.length) return;
    panel.innerHTML = '<strong>' + esc(title) + '</strong><p>راهنمای پژوهشی دفتر؛ کاربرگ رسمی جاری تأیید نشده است. این راهنما فاقد اثر در چک‌لیست، اعلام نقص، صدور، تأیید، بایگانی و مسیر رسمی است؛ الزام تازه‌ای ایجاد نمی‌کند.</p><ul>' +
      rows.map(function(row) { return '<li>' + esc(row) + '</li>'; }).join('') + '</ul>';
    panel.hidden = false;
  }

  function renderDocuments(c) {
    renderPilotAdvisory(c);
    var root = byId('nrc-document-list');
    if (!root) return;
    var docs = docListForCase(c);
    if (!docs.length) {
      root.innerHTML = '<div class="nrc-note">برای این نوع فعالیت در چک‌لیست فعلی سامانه مدرک اختصاصی ثبت نشده است. پیش از اعلام فهرست قطعی، دستورالعمل همان نوع مجوز باید بررسی شود.</div>';
      return;
    }
    var groups = {};
    docs.forEach(function (doc) {
      var stage = String(doc.stage || 'حسب مورد');
      if (!groups[stage]) groups[stage] = [];
      groups[stage].push(doc);
    });
    root.innerHTML = Object.keys(groups).map(function (stage) {
      var items = groups[stage].map(function (doc) {
        return '<label class="nrc-doc"><input type="checkbox" data-nrc-doc-check="' + esc(doc.code || '') + '">' +
          '<span><b>' + esc(doc.title || 'مدرک بدون عنوان') + '</b>' +
          '<small>' + (doc.mandatory === false ? 'در صورت شمول / تکمیلی' : 'در چک‌لیست دفتر: ضروری') +
          ' | مرحله: ' + esc(doc.stage || 'حسب مورد') +
          (doc.legalRef ? '<br>مبنای درج در چک‌لیست: ' + esc(doc.legalRef) : '') + '</small></span></label>';
      }).join('');
      return '<div class="nrc-section-subtitle" style="font-size:11px;font-weight:900;color:#4b6a53;margin:12px 0 5px">' + esc(stage) + '</div>' + items;
    }).join('');
  }

  function groupName(c) { return GROUP_LABELS[getGroup(c)] || 'فعالیت کشاورزی'; }

  function collectSources(hits) {
    var map = {};
    var sources = [];
    var context = [];
    (hits || []).forEach(function (hit) {
      var id = String(hit.id || hit.source || '');
      if (!map[id]) {
        var ref = 'S' + (sources.length + 1);
        map[id] = ref;
        sources.push({
          ref: ref, id: id, name: hit.source || 'سند بدون عنوان',
          category: hit.category || '', issuer: hit.issuer || '',
          effectiveDate: hit.effectiveDate || '', description: hit.description || '',
          excerpts: []
        });
      }
      var source = sources.find(function (item) { return item.ref === map[id]; });
      if (source && source.excerpts.length < 2 && hit.text) source.excerpts.push(String(hit.text).slice(0, 900));
      if (hit.text && context.join('\n').length < 15000) {
        context.push('[' + map[id] + ' | ' + (hit.source || 'سند') +
          (hit.effectiveDate ? ' | تاریخ: ' + hit.effectiveDate : '') + ']\n' + String(hit.text).slice(0, 1800));
      }
    });
    return { sources: sources, context: context.join('\n\n---\n\n') };
  }

  async function searchLegal(c, request) {
    var api = window.Nezaam636Knowledge;
    if (!api || typeof api.search !== 'function') return { sources: [], context: '', hits: [] };
    var activity = getActivity(c);
    var q = [
      activity.title, groupName(c), request.label, request.stageLabel || '',
      'مراحل صدور مجوز', 'مدارک موردنیاز', 'فرم درخواست', 'بازدید کارشناسی',
      'مساحت زمین', 'آب موردنیاز', 'مسقف', 'غیرمسقف', 'پروانه تأسیس', 'بهره‌برداری',
      request.isExistingOperation ? 'بهره‌برداری موجود نتیجه تغییر کاربری نقشه سه‌رنگ نظریه پنج‌مرحله‌ای مشاور بازدید کارشناس و تعهدنامه محضری' : ''
    ].join(' ');
    try {
      var hits = await api.search(q, 20);
      var unique = [];
      var seen = {};
      (hits || []).forEach(function (hit) {
        var key = String(hit.id || hit.source || '') + '|' + String(hit.chunk || '');
        if (!seen[key]) { seen[key] = true; unique.push(hit); }
      });
      var sourceData = collectSources(unique);
      return { sources: sourceData.sources, context: sourceData.context, hits: unique };
    } catch (error) {
      return { sources: [], context: '', hits: [], error: error && error.message ? error.message : String(error) };
    }
  }

  function defaultSteps(c, request, documents) {
    var group = getGroup(c);
    if (request.isExistingOperation) return existingOperationSteps(c, documents);
    if (group === 'GREENHOUSE_MUSHROOM' || group === 'LIVESTOCK_POULTRY_FISHERIES') return permitRuleSteps(c, request, documents);
    var activity = getActivity(c);
    var docsText = (documents || []).map(function (doc) { return doc.title; });
    var common = [
      {
        title: 'کنترل نوع فعالیت، ظرفیت و مشخصات متقاضی',
        applicantAction: 'نوع طرح، ظرفیت درخواستی، روش بهره‌برداری، نشانی محل اجرا و مشخصات هویتی را با دقت اعلام کنید. مقادیر محاسباتی این فرم را با طرح واقعی خود تطبیق دهید.',
        authority: 'دفتر خدمات کشاورزی و مرجع بررسی‌کننده درخواست',
        officeCheck: 'تطبیق نوع فعالیت با ردیف مجوز، کنترل ظرفیت و تکمیل مشخصات متقاضی و محل',
        expectedOutput: 'مشخص شدن عنوان دقیق درخواست و اطلاعات پایه پرونده',
        blockers: 'ابهام در نوع فعالیت، ظرفیت یا مشخصات متقاضی باید پیش از ثبت درخواست رفع شود.',
        sourceRefs: []
      }
    ];
    if (group === 'GREENHOUSE_MUSHROOM') {
      if (request.value === 'new') {
        return common.concat([
          {
            title: 'آماده‌سازی مدارک هویتی، زمین و نقشه محل',
            applicantAction: 'تصویر مدارک هویتی و سمت متقاضی را آماده کنید. سند یا مدرک معتبر حق استفاده از زمین، مشخصات پلاک و نقشه تفکیکی/کروکی محل اجرای طرح را تحویل دهید.',
            authority: 'دفتر خدمات کشاورزی برای تشکیل پرونده؛ مرجع ثبتی برای مدارک پلاک، حسب مورد',
            officeCheck: 'تطبیق نام متقاضی با مدرک حق استفاده، کنترل پلاک و موقعیت محل و کامل بودن نقشه',
            expectedOutput: 'پرونده پایه و مدارک شناسایی محل آماده ثبت شود.',
            blockers: 'مغایرت نام، پلاک یا محدوده زمین و ناقص بودن مدرک حق استفاده',
            sourceRefs: []
          },
          {
            title: 'تعیین و تأیید میزان آب و انرژی موردنیاز',
            applicantAction: 'میزان آب موردنیاز را از مهندس مشاور طرح دریافت کنید و تأییدیه میزان آب متناسب با طرح را ارائه دهید. مدارک تأمین برق و سوخت را نیز متناسب با نوع گلخانه، تجهیزات و محل اجرا آماده کنید.',
            authority: 'مرجع آب و شرکت توزیع برق/مرجع سوخت، حسب نوع طرح و شرایط محل',
            officeCheck: 'بررسی تناسب تأییدیه آب با برآورد مشاور و کنترل شمول استعلام‌های انرژی',
            expectedOutput: 'مبنای تأمین آب و انرژی طرح مشخص شود.',
            blockers: 'عدد محاسباتی داخلی سامانه جایگزین برآورد مهندس مشاور یا تأییدیه مرجع آب نیست.',
            sourceRefs: []
          },
          {
            title: 'تهیه طرح و نقشه فنی و درخواست پروانه تأسیس',
            applicantAction: 'طرح فنی و نقشه‌های موردنیاز را با کمک مهندس مشاور ذی‌صلاح تهیه و برای بررسی ارائه کنید. پس از تکمیل مدارک، درخواست مربوط به موافقت اصولی/پروانه تأسیس را از مسیر اعلام‌شده ثبت کنید.',
            authority: 'مرجع صادرکننده مجوز گلخانه و سامانه ثبت درخواست مربوط',
            officeCheck: 'کنترل عنوان طرح، سطح، گروه محصول، طرح فنی، نقشه و مستندات تأمین زیرساخت',
            expectedOutput: 'بررسی فنی و صدور مجوز مرحله تأسیس در صورت احراز شرایط',
            blockers: 'نقص در طرح، نقشه، زمین یا مستندات آب و انرژی',
            sourceRefs: []
          },
          {
            title: 'احداث مطابق طرح و نقشه تأییدشده',
            applicantAction: 'ساخت و نصب سازه و تجهیزات را مطابق سطح، نقشه و مشخصات تأییدشده انجام دهید. قبل از تغییر سطح، نام، گروه محصول یا مشخصات اصلی، درخواست اصلاح/توسعه را پیگیری کنید.',
            authority: 'مهندس ناظر و مرجع نظارت/صدور مجوز، حسب مورد',
            officeCheck: 'تطبیق پیشرفت و اجرای سازه با نقشه و مشخصات مجوز تأسیس',
            expectedOutput: 'واحد تکمیل‌شده و آماده درخواست بهره‌برداری',
            blockers: 'مغایرت اجرا با نقشه یا افزایش سطح بدون مجوز اصلاحی',
            sourceRefs: []
          },
          {
            title: 'درخواست بازدید و صدور پروانه بهره‌برداری',
            applicantAction: 'پس از تکمیل ساخت و نصب تجهیزات، گواهی پایان کار/تأیید ناظر و مدارک مسئول فنی را طبق شمول طرح آماده کنید و درخواست بازدید و پروانه بهره‌برداری بدهید.',
            authority: 'مرجع صادرکننده پروانه و کارشناس/ناظر معرفی‌شده',
            officeCheck: 'تطبیق واحد اجراشده با طرح مصوب، بررسی گواهی ناظر و مدارک مسئول فنی',
            expectedOutput: 'صدور پروانه بهره‌برداری پس از تأیید نهایی',
            blockers: 'نقص ساخت، مدارک مسئول فنی یا عدم تطابق اجرا با طرح مصوب',
            sourceRefs: []
          }
        ]);
      }
      return common.concat([
        {
          title: request.value === 'operation' ? 'کنترل پروانه تأسیس و نقشه مصوب' : 'کنترل پروانه فعلی و نوع درخواست',
          applicantAction: 'تصویر مجوز فعلی، مشخصات طرح و ظرفیت/سطح مصوب را آماده کنید. برای تمدید، تاریخ اعتبار پروانه را کنترل کنید؛ برای تغییر یا توسعه، مقدار و موضوع تغییر را دقیق اعلام کنید.',
          authority: 'مرجع صادرکننده مجوز گلخانه',
          officeCheck: 'تطبیق مشخصات مجوز قبلی با طرح موجود و نوع درخواست جدید',
          expectedOutput: 'مشخص شدن مدارک و بررسی‌های لازم برای درخواست جاری',
          blockers: 'نداشتن نسخه مجوز قبلی یا نامشخص بودن موضوع تغییر',
          sourceRefs: []
        },
        {
          title: 'تکمیل مدارک فنی و درخواست رسیدگی',
          applicantAction: 'مدارک مرحله مربوط را طبق چک‌لیست این فرم تکمیل کنید. در صورت تغییر سطح یا گروه محصول، طرح و نقشه اصلاحی و در صورت تمدید، مدارک اعتبار مجوز را ارائه دهید.',
          authority: 'مرجع صادرکننده و مهندس مشاور/ناظر، حسب مورد',
          officeCheck: 'کنترل مدارک فنی و تطبیق تغییرات با ضوابط و مجوز پیشین',
          expectedOutput: 'درخواست کامل برای بررسی کارشناسی',
          blockers: 'نقص طرح اصلاحی، مغایرت سطح یا فقدان تأییدیه‌های موردنیاز',
          sourceRefs: []
        },
        {
          title: 'بازدید، رفع نقص و دریافت مجوز اصلاحی/تمدیدشده',
          applicantAction: 'در صورت اعلام نقص، موارد را مطابق اعلام کتبی اصلاح کنید و نتیجه را به دفتر تحویل دهید.',
          authority: 'کارشناس یا مرجع صادرکننده مجوز',
          officeCheck: 'ثبت نتیجه بررسی، بازدید و رفع نقص',
          expectedOutput: 'تمدید یا اصلاح مجوز در صورت تأیید مرجع',
          blockers: 'عدم رفع نقص یا عدم احراز شرایط لازم',
          sourceRefs: []
        }
      ]);
    }
    if (group === 'LIVESTOCK_POULTRY_FISHERIES') {
      if (request.value === 'new') {
        return common.concat([
          {
            title: 'بررسی ظرفیت، روش بهره‌برداری و منابع علوفه',
            applicantAction: 'تعداد و نوع دام/طیور/آبزی، شیوه پرورش و ظرفیت موردتقاضا را مشخص کنید. برای گوسفند و بز، روش تأمین علوفه و وضعیت مرتع/زمین زراعی را روشن کنید.',
            authority: 'دفتر خدمات کشاورزی و کارشناس دامپروری/شیلات',
            officeCheck: 'تطبیق ظرفیت با ضوابط گونه و روش بهره‌برداری و کنترل منابع علوفه/آب',
            expectedOutput: 'عنوان و ظرفیت قابل بررسی طرح مشخص شود.',
            blockers: 'ظرفیت خارج از حدود مجاز یا نامشخص بودن منبع علوفه/آب',
            sourceRefs: []
          },
          {
            title: 'تهیه مدارک زمین، موقعیت و تأمین آب',
            applicantAction: 'سند یا مدرک معتبر حق استفاده از زمین، نقشه/کروکی و مشخصات پلاک را آماده کنید. برای تأمین آب دامداری، تأییدیه یا مجوز مرجع آب ذی‌ربط را حسب مورد تهیه کنید. در فعالیت‌های مشمول کشت علوفه، مدارک زمین زراعی و تأییدیه آب کشت را نیز ارائه دهید.',
            authority: 'مرجع آب استان یا دستگاه ذی‌ربط؛ مدیریت جهاد کشاورزی و مراجع زمین، حسب مورد',
            officeCheck: 'تطبیق مالکیت/حق استفاده، پلاک، موقعیت، آب و مدارک زمین علوفه',
            expectedOutput: 'مستندات محل و منابع زیرساختی طرح تکمیل شود.',
            blockers: 'نبود حق قانونی محل، نبود تأییدیه آب یا نقص مدارک اراضی علوفه',
            sourceRefs: []
          },
          {
            title: 'ثبت درخواست اولیه و بررسی محل',
            applicantAction: 'فرم درخواست اولیه و مشخصات فعالیت، ظرفیت، محل و مدارک پایه را تکمیل و درخواست را از مسیر اعلام‌شده ثبت کنید. برای بررسی محل و بازدید کارشناسی همکاری کنید.',
            authority: 'مرجع ثبت درخواست و کمیسیون صدور پروانه استان/مرجع ذی‌ربط',
            officeCheck: 'کنترل فرم درخواست اولیه، مدارک پایه و نتیجه بازدید محل',
            expectedOutput: 'نتیجه بررسی اولیه و اعلام امکان ادامه فرایند',
            blockers: 'نقص فرم، ابهام در موقعیت یا عدم تأیید محل',
            sourceRefs: []
          },
          {
            title: 'تهیه طرح و نقشه فنی و تکمیل مدارک پروانه تأسیس',
            applicantAction: 'طرح و نقشه واحد، سالن‌ها و تأسیسات را مطابق ظرفیت و ضوابط فنی تهیه کنید. مدارک تکمیلی و فرم‌های مربوط به مرحله تأسیس را پس از اعلام مرجع تحویل دهید.',
            authority: 'مشاور/طراح ذی‌صلاح و کمیسیون/مرجع صدور پروانه',
            officeCheck: 'تطبیق ظرفیت، مساحت زمین، سطح مسقف و غیرمسقف و نقشه با ضوابط فعالیت',
            expectedOutput: 'طرح تأییدشده و پروانه تأسیس در صورت احراز شرایط',
            blockers: 'عدم انطباق طرح و نقشه، کمبود مدارک یا تأیید نشدن محل',
            sourceRefs: []
          },
          {
            title: 'احداث مطابق پروانه تأسیس',
            applicantAction: 'ساختمان‌ها و تأسیسات را مطابق نقشه و زیربنای مصوب اجرا کنید. افزایش ظرفیت یا احداث ساختمان اضافه بر مجوز را بدون موافقت مرجع صادرکننده انجام ندهید.',
            authority: 'مرجع صادرکننده پروانه و ناظر/کارشناس معرفی‌شده',
            officeCheck: 'ثبت پیشرفت ساخت و کنترل انطباق عملیات با پروانه و نقشه مصوب',
            expectedOutput: 'واحد تکمیل‌شده و آماده بازدید بهره‌برداری',
            blockers: 'تغییر ظرفیت یا ساخت‌وساز خارج از مشخصات پروانه',
            sourceRefs: []
          },
          {
            title: 'بازدید نهایی و درخواست پروانه بهره‌برداری',
            applicantAction: 'پس از تکمیل ساختمان‌ها و تجهیزات، درخواست بازدید نهایی را کتبی ارائه دهید و برای بازدید مشترک کارشناسان دامپروری و دامپزشکی همکاری کنید.',
            authority: 'کارشناسان دامپروری و دامپزشکی و کمیسیون صدور پروانه',
            officeCheck: 'تطبیق اجرای واحد با پروانه تأسیس و ثبت نتیجه فرم بازدید مربوط',
            expectedOutput: 'صدور پروانه بهره‌برداری در صورت تأیید انطباق',
            blockers: 'عدم تطابق واحد اجراشده با پروانه یا نیاز به رفع نقص',
            sourceRefs: []
          }
        ]);
      }
      return common.concat([
        {
          title: 'بررسی مجوز فعلی و موضوع درخواست',
          applicantAction: 'تصویر پروانه فعلی، ظرفیت و مشخصات بهره‌برداری را ارائه کنید. موضوع تمدید، توسعه، انتقال یا تغییر فعالیت را دقیق مشخص کنید.',
          authority: 'مرجع صادرکننده پروانه و کمیسیون مربوط',
          officeCheck: 'کنترل اعتبار پروانه، ظرفیت مصوب و سوابق تغییرات',
          expectedOutput: 'تعیین مسیر رسیدگی متناسب با نوع درخواست',
          blockers: 'پروانه نامعتبر، مغایرت مالکیت یا نامشخص بودن موضوع تغییر',
          sourceRefs: []
        },
        {
          title: 'تکمیل مدارک اختصاصی درخواست',
          applicantAction: 'مدارک و فرم‌های مرحله مربوط را طبق فهرست همین فرم تکمیل کنید. برای توسعه، ظرفیت فعلی و پیشنهادی و نقشه اصلاحی؛ برای انتقال، مدارک طرفین و مستندات قانونی انتقال را آماده کنید.',
          authority: 'دفتر خدمات کشاورزی و مرجع صادرکننده/کمیسیون',
          officeCheck: 'تطبیق مدارک با نوع درخواست و کنترل شرایط فنی و قانونی',
          expectedOutput: 'پرونده کامل جهت بررسی کارشناسی',
          blockers: 'فقدان مدارک اختصاصی یا عدم احراز شرایط انتقال/توسعه',
          sourceRefs: []
        },
        {
          title: 'بازدید یا بررسی کمیسیون و ابلاغ نتیجه',
          applicantAction: 'در بازدید یا جلسه بررسی حاضر شوید و در صورت اعلام نقص، موارد را در مهلت اعلام‌شده رفع کنید.',
          authority: 'کارشناس و کمیسیون صدور پروانه',
          officeCheck: 'ثبت گزارش بازدید، تصمیم کمیسیون و شماره/تاریخ ابلاغ',
          expectedOutput: 'تمدید، اصلاح، انتقال یا رد درخواست طبق نظر مرجع',
          blockers: 'رفع نشدن نواقص یا عدم تأیید مرجع صادرکننده',
          sourceRefs: []
        }
      ]);
    }
    if (request.value === 'new') {
      return common.concat([
        {
          title: 'تعیین دقیق نوع واحد گیاه‌پزشکی',
          applicantAction: 'مشخص کنید درخواست برای داروخانه، کلینیک، آزمایشگاه، شرکت دفع آفات، نمایندگی، فروشگاه آفت‌کش یا نوع دیگری از واحد است. فرم‌ها و شرایط این واحدها یکسان نیست.',
          authority: 'دفتر خدمات کشاورزی و مرجع صادرکننده مجوز گیاه‌پزشکی',
          officeCheck: 'تطبیق نوع واحد با ردیف مجوز و فرم‌های اختصاصی همان نوع',
          expectedOutput: 'نوع مجوز و کاربرگ صحیح مشخص شود.',
          blockers: 'استفاده از فرم یا ضابطه واحد مشابه ولی متفاوت',
          sourceRefs: []
        },
        {
          title: 'آماده‌سازی مدارک مؤسس، محل و نیروی انسانی',
          applicantAction: 'مدارک هویتی متقاضی یا صاحبان امضای مجاز، مدارک ثبتی شخص حقوقی، مدرک مالکیت یا حق استفاده از محل و مدارک تخصصی/پروانه اشتغال مسئول فنی را طبق نوع واحد آماده کنید.',
          authority: 'مرجع صادرکننده مجوز و سازمان نظام مهندسی، حسب نوع صلاحیت',
          officeCheck: 'کنترل شخصیت حقیقی/حقوقی، محل، شرایط مدیر/مسئول فنی و مدارک تخصصی',
          expectedOutput: 'مدارک پایه و صلاحیت‌های لازم قابل بررسی باشد.',
          blockers: 'نقص مدارک محل، مدارک ثبتی یا صلاحیت نیروی انسانی',
          sourceRefs: []
        },
        {
          title: 'ثبت درخواست پروانه تأسیس و تکمیل فرم مخصوص',
          applicantAction: 'فرم درخواست مربوط به نوع واحد را تکمیل کنید. فرم شماره ۱ در نظام ارسالی برای درخواست تأسیس واحدهای مشمول آمده است؛ برای انواع دیگر، فرم اختصاصی همان فعالیت باید انتخاب شود.',
          authority: 'مرجع صادرکننده مجوز واحدهای گیاه‌پزشکی',
          officeCheck: 'کنترل فرم اختصاصی، پیوست‌ها و ثبت درخواست',
          expectedOutput: 'درخواست تأسیس ثبت و وارد فرایند بررسی شود.',
          blockers: 'فرم اشتباه یا نقص اطلاعات',
          sourceRefs: []
        },
        {
          title: 'بازدید، رفع نقص و دریافت مجوز مرحله بعد',
          applicantAction: 'در صورت نیاز، محل و امکانات را برای بازدید آماده کنید و نواقص اعلام‌شده را رفع کنید. برای بهره‌برداری، فرم مربوط به نوع واحد و فرم بازدید را تکمیل نمایید.',
          authority: 'کارشناس بازدید و مرجع صدور پروانه',
          officeCheck: 'کنترل گزارش بازدید و مدارک مرحله بهره‌برداری متناسب با نوع واحد',
          expectedOutput: 'صدور پروانه بهره‌برداری در صورت احراز شرایط',
          blockers: 'عدم انطباق محل یا تجهیزات و نقص مدارک تخصصی',
          sourceRefs: []
        }
      ]);
    }
    return common.concat([
      {
        title: 'کنترل پروانه فعلی و فرم اختصاصی واحد',
        applicantAction: 'نسخه پروانه فعلی، تاریخ اعتبار و مشخصات واحد را ارائه کنید. برای تمدید، فرم شماره ۳ در نظام ارسالی پیش‌بینی شده است؛ برای توسعه یا اصلاح، فرم و ضابطه همان نوع واحد را کنترل کنید.',
        authority: 'مرجع صادرکننده مجوز گیاه‌پزشکی',
        officeCheck: 'تطبیق نوع واحد و دامنه شمول فرم تمدید/اصلاح',
        expectedOutput: 'نوع فرم و مسیر رسیدگی مشخص شود.',
        blockers: 'استناد به فرم واحد متفاوت یا نداشتن پروانه قبلی',
        sourceRefs: []
      },
      {
        title: 'تکمیل مدارک، بازدید و ثبت نتیجه',
        applicantAction: 'مدارک متناسب با درخواست را طبق چک‌لیست همین فرم آماده کنید و در صورت درخواست مرجع، برای بازدید و بررسی کارشناسی همکاری نمایید.',
        authority: 'مرجع صادرکننده و کارشناس بازدید',
        officeCheck: 'بررسی مدارک، گزارش بازدید و انطباق شرایط با نوع مجوز',
        expectedOutput: 'تمدید، اصلاح یا تصمیم مرجع درباره درخواست',
        blockers: 'رفع نشدن نقص یا عدم احراز شرایط قانونی',
        sourceRefs: []
      }
    ]);
  }

  function sourceRefsForSteps(steps) {
    return (steps || []).map(function (step, index) {
      step = step || {};
      if (!Array.isArray(step.sourceRefs)) step.sourceRefs = [];
      step._index = index;
      return step;
    });
  }

  function makeApplicantMessage(c, request, metrics, docs, guide) {
    if (guide && guide.applicantMessage) return guide.applicantMessage;
    var activity = getActivity(c);
    var lines = [
      'متقاضی گرامی،',
      'موضوع درخواست شما: ' + activity.title,
      'نوع درخواست: ' + request.label,
      'ظرفیت ثبت‌شده: ' + capacityLabel(metrics),
      '',
      'لطفاً مراحل و مدارک درج‌شده در این فرم را به ترتیب پیگیری و مدارک هر مرحله را کامل ارائه کنید.'
    ];
    (guide.steps || []).forEach(function (step, index) {
      lines.push((index + 1) + '. ' + step.title + ': ' + (step.applicantAction || 'طبق توضیحات همین مرحله اقدام کنید.'));
    });
    lines.push('', 'در صورت نبودن جزئیات یک شرط یا مدرک در اسناد بررسی‌شده، پیش از اقدام نهایی از مرجع صادرکننده استعلام بگیرید.');
    lines.push('امضای شما به معنی دریافت و مطالعه راهنماست و به معنی تضمین صدور مجوز یا تأیید نهایی طرح نیست.');
    return lines.join('\n');
  }

  function tableRow(label, value) {
    return '<tr><th>' + esc(label) + '</th><td>' + esc(value) + '</td></tr>';
  }
  function buildFormHtml(c, request, metrics, docs, guide, sources, generatedAt) {
    var activity = getActivity(c);
    var values = metrics.values;
    var sourceRows = (sources || []).map(function (s) {
      return '<li><b>[' + esc(s.ref) + '] ' + esc(s.name) + '</b>' +
        '<small>' + esc([s.category, s.issuer, s.effectiveDate].filter(Boolean).join(' | ')) + '</small></li>';
    }).join('');
    var documentRows = (docs || []).map(function (d, i) {
      return '<tr><td style="text-align:center">' + (i + 1) + '</td><td>□</td><td>' + esc(d.title || '') + '</td><td>' +
        esc(d.stage || 'حسب مورد') + '</td><td>' + (d.mandatory === false ? 'تکمیلی / حسب شمول' : 'ضروری در چک‌لیست دفتر') +
        '</td><td>' + esc(d.legalRef || 'مبنای اختصاصی در چک‌لیست ثبت نشده؛ بررسی شود') + '</td></tr>';
    }).join('');
    var stepRows = (guide.steps || []).map(function (step, i) {
      var required = Array.isArray(step.requiredDocuments) ? step.requiredDocuments : [];
      return '<article class="step"><div class="step-title"><span>' + (i + 1) + '</span><b>' + esc(step.title || ('مرحله ' + (i + 1))) + '</b></div>' +
        '<p><b>اقدام متقاضی:</b> ' + esc(step.applicantAction || 'طبق راهنمای کارشناس و مدارک مرحله اقدام شود.') + '</p>' +
        (step.authority ? '<p><b>مرجع مراجعه:</b> ' + esc(step.authority) + '</p>' : '') +
        (required.length ? '<p><b>مدارک این مرحله:</b> ' + esc(required.join('، ')) + '</p>' : '') +
        (step.sourceRefs && step.sourceRefs.length ? '<div class="refs">مستند: ' + esc(step.sourceRefs.join('، ')) + '</div>' : '') +
        '<div class="completion">□ انجام شد &nbsp;&nbsp; تاریخ پیگیری: ............................</div></article>';
    }).join('');
    var noteRows = (guide.importantNotes || []).map(function (n) {
      var text = typeof n === 'string' ? n : n.text;
      var refs = typeof n === 'string' ? [] : (n.sourceRefs || []);
      return '<li>' + esc(text || '') + (refs.length ? ' <small>[' + esc(refs.join('، ')) + ']</small>' : '') + '</li>';
    }).join('');
    var forageText = metrics.forage.text || 'برای این طرح، زمین زراعی علوفه در این فرم محاسبه نشده است.';
    var forageAreaText = metrics.forage.area != null ? fmt(metrics.forage.area, 0) + ' مترمربع' : 'طبق روش تأمین علوفه و ضابطه مربوط تعیین شود';
    var metricBasis = metricExplanation(metrics);
    var applicantMessage = makeApplicantMessage(c, request, metrics, docs, guide);
    var refValidity = 'اعتبار جاری دستورالعمل‌ها، اصلاحات بعدی، عنوان دقیق ردیف مجوز و رویه مرجع صادرکننده باید هنگام ثبت درخواست کنترل شود. برخی اسناد بارگذاری‌شده قدیمی‌اند.';
    var question = (byId('nrc-case-question') || {}).value || '';
    var html = '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>فرم راهنمای متقاضی - ' + esc(c.name || '') + '</title><style>' +
      '@page{size:A4;margin:13mm}*{box-sizing:border-box}body{font-family:Tahoma,Arial,sans-serif;color:#17251c;direction:rtl;font-size:10pt;line-height:1.9;margin:0;background:#fff}' +
      '.top{border:2px solid #1e5636;border-radius:7px;padding:11px 14px;text-align:center;margin-bottom:10px}.top .org{font-size:10pt;font-weight:bold;color:#315d40}.top h1{font-size:15pt;margin:5px 0;color:#174b2d}.top .sub{font-size:9pt;color:#53675a}' +
      '.notice{background:#f4f8f4;border-right:4px solid #39784e;padding:9px 11px;margin:9px 0;border-radius:4px;font-size:9.5pt;text-align:justify;line-height:2;overflow-wrap:anywhere}' +
      '.applicant-summary{white-space:normal!important;text-align:justify;line-height:2.15;font-size:10pt;padding:12px 14px;direction:rtl;unicode-bidi:plaintext;overflow-wrap:anywhere;page-break-inside:auto}' +
      '.applicant-summary p{margin:0 0 7px}.applicant-summary p:last-child{margin-bottom:0}' +
      'h2{break-after:avoid-page;page-break-after:avoid}.step{break-inside:avoid-page;page-break-inside:avoid}.step p{line-height:1.85;text-align:justify;overflow-wrap:anywhere}' +
      'h2{font-size:12pt;color:#205837;border-bottom:1px solid #b9c9bd;padding-bottom:4px;margin:15px 0 7px}table{width:100%;border-collapse:collapse;font-size:8.5pt;margin:6px 0 10px}th,td{border:1px solid #aebbb1;padding:5px 6px;vertical-align:top}th{background:#eef4ef;text-align:right;width:25%}td{background:#fff}' +
      '.metric td{text-align:center;font-weight:bold;font-size:10pt}.metric th{width:auto;text-align:center}.step{border:1px solid #aebbb1;border-radius:6px;padding:9px 11px;margin:8px 0;page-break-inside:avoid}.step-title{display:flex;align-items:center;gap:8px;margin-bottom:5px;color:#174b2d}.step-title span{width:23px;height:23px;border:1px solid #3c7950;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:bold}.step p{margin:4px 0;font-size:9pt}.refs{font-size:8pt;color:#466a4e;margin-top:5px}.completion{border-top:1px dashed #b6c0b8;padding-top:5px;margin-top:7px;font-size:8pt;color:#526358}' +
      'ul{padding-right:20px;margin:5px 0}li{margin:4px 0}.signature{border:1.5px solid #263d2c;border-right:4px solid #2e8054;padding:11px;margin-top:15px;page-break-inside:avoid}.siggrid{display:grid;grid-template-columns:1fr 30mm;gap:10px}.sigbox{height:25mm;border:1px dashed #6e7c71;padding:5px}.finger{min-height:30mm;border:1px dashed #6e7c71;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:bold;font-size:8pt}.footer{margin-top:10px;text-align:center;color:#718075;font-size:8pt;border-top:1px solid #cbd5cc;padding-top:6px}.small{font-size:8pt;color:#5e6d62}.keep{page-break-inside:avoid}' +
      '@media print{@page{size:A4;margin:13mm}body{print-color-adjust:exact;-webkit-print-color-adjust:exact;font-size:9.5pt}.no-print{display:none!important}a{color:inherit;text-decoration:none}.top,h2,.notice{break-inside:avoid}.applicant-summary{orphans:3;widows:3}.step{break-inside:avoid-page}.signature{break-inside:avoid-page}table{break-inside:auto}tr{break-inside:avoid-page;page-break-inside:avoid}}' +
      '</style></head><body>' +
      '<div class="top"><div class="org">سازمان نظام مهندسی کشاورزی و منابع طبیعی استان فارس</div><div class="org">دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر</div>' +
      '<h1>فرم راهنمای مراحل، مشخصات فنی و مدارک لازم متقاضی</h1><div class="sub">این فرم برای اطلاع‌رسانی، تشکیل پرونده و پیگیری مراحل درخواست تهیه شده است.</div></div>' +
      '<div class="notice"><b>موضوع درخواست:</b> ' + esc(request.label) + ' — <b>طرح:</b> ' + esc(activity.title) + '<br>' +
      '<b>توضیح ثبت‌شده:</b> ' + esc(question || '—') + '</div>' +
      '<h2>۱. مشخصات متقاضی و طرح</h2><table>' +
      tableRow('نام متقاضی / شرکت', c.name || '—') + tableRow('کد ملی / شناسه ملی', c.nid || '—') +
      tableRow('شماره پرونده', c.code || '—') + tableRow('شماره تماس', c.mobile || '—') +
      tableRow('گروه فعالیت', groupName(c)) + tableRow('عنوان طرح', activity.title) +
      tableRow('ظرفیت / مقدار طرح', capacityLabel(metrics)) +
      tableRow('محل اجرای طرح', c.loc || '—') + tableRow('پلاک / مشخصات زمین', c.landParcel || '—') +
      tableRow('تاریخ تهیه فرم', generatedAt) + '</table>' +
      '<h2>۲. مشخصات فنی و برآورد منابع موردنیاز</h2>' + recordedTechnicalFactsHtml(c) +
      '<p>جدول زیر صرفاً برآورد سامانه است و به معنای تأیید شرایط محل یا حقابه نیست.</p><table class="metric"><thead><tr><th>حداقل عرصه در منبع</th><th>نیاز آب</th><th>مساحت مسقف</th><th>مساحت غیرمسقف</th></tr></thead><tbody><tr>' +
      '<td>' + metricValue(values.land, 'مترمربع') + '</td><td>' + metricValue(values.water, 'لیتر/شبانه‌روز') +
      '</td><td>' + metricValue(values.covered, 'مترمربع') + '</td><td>' + metricValue(values.open, 'مترمربع') + '</td></tr></tbody></table>' +
      '<div class="notice"><b>مبنای جداگانه هر شاخص:</b> ' + esc(metricBasis) + '<br>' +
      '<b>زمین زراعی علوفه:</b> ' + esc(forageAreaText) + '. ' + esc(forageText) + '<br>' +
      'ارقام این جدول باید با نقشه، شرایط محل، ترکیب واقعی ظرفیت و ضوابط جاری مرجع صادرکننده تطبیق داده شوند. برای گلخانه و قارچ، میزان آب نهایی باید مطابق برآورد مهندس مشاور و تأییدیه مرجع آب تعیین شود.</div>' +
      '<h2>۳. مدارکی که متقاضی باید آماده کند</h2>' +
      (docs.length ? '<table><thead><tr><th style="width:7%">ردیف</th><th style="width:6%">تحویل</th><th>عنوان مدرک</th><th>مرحله</th><th>وضعیت</th><th>مبنای درج در چک‌لیست</th></tr></thead><tbody>' + documentRows + '</tbody></table>' :
        '<div class="notice">برای این نوع فعالیت در چک‌لیست فعلی سامانه مدرک اختصاصی ثبت نشده است؛ فهرست نهایی باید از مرجع صادرکننده استعلام شود.</div>') +
      '<h2>۴. مراحل اقدام متقاضی</h2><div class="notice">' + esc(guide.overview || 'مراحل زیر به ترتیب برای پیگیری درخواست ارائه شده‌اند.') + '</div>' + stepRows +
      (noteRows ? '<h2>۵. نکات مهم و موارد نیازمند استعلام</h2><ul>' + noteRows + '</ul>' : '') +
      '<h2>۶. منابع و مستندات بررسی‌شده</h2>' +
      (sourceRows ? '<ul>' + sourceRows + '</ul>' : '<div class="small">در این نوبت، قطعه متنی مستقیمی از مخزن دانش بازیابی نشد؛ مبانی درج‌شده کنار مدارک و محاسبات باید در نسخه اصلی دستورالعمل کنترل شوند.</div>') +
      '<div class="notice"><b>تذکر اداری:</b> ' + esc(refValidity) + '<br>این فرم راهنمای اطلاع‌رسانی و ثبت دریافت توضیحات است و جایگزین پروانه، موافقت اصولی، تأییدیه دستگاه‌های استعلام‌شونده یا رأی مرجع صادرکننده نیست.</div>' +
      '<section class="signature"><div style="font-weight:bold;text-align:center;color:#174b2d;margin-bottom:7px">تأیید دریافت توضیحات و تعهد به پیگیری مراحل</div>' +
      '<p>اینجانب صحت مشخصات درج‌شده را بررسی کردم و مراحل، مدارک و توضیحات مندرج در این فرم به اینجانب ارائه و تفهیم شد. متعهد می‌شوم مدارک را مطابق موارد اعلام‌شده تهیه و هرگونه تغییر در مشخصات طرح را پیش از اجرا به دفتر/مرجع صادرکننده اطلاع دهم. امضای این فرم صرفاً تأیید دریافت و مطالعه راهنماست و به معنی تضمین صدور مجوز یا تأیید نهایی طرح نیست.</p>' +
      '<div class="siggrid"><div><p><b>نام و نام خانوادگی متقاضی:</b> ' + esc(c.name || '........................................') + '</p>' +
      '<p><b>کد ملی / شناسه:</b> ' + esc(c.nid || '........................................') + '</p>' +
      '<div class="sigbox"><b>محل امضای متقاضی:</b></div><p><b>تاریخ:</b> ............................</p></div>' +
      '<div class="finger">محل اثر انگشت متقاضی</div></div>' +
      '<div style="border-top:1px dashed #aebbb1;margin-top:7px;padding-top:7px"><b>نام و امضای کارشناس توضیح‌دهنده:</b> ........................................................................</div>' +
      '</section>' +
      '<div class="footer">دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر — شناسه فرم: ' + esc(c.code || '') + ' — نسخه تهیه‌شده در ' + esc(generatedAt) + '</div>' +
      '</body></html>';
    return html;
  }

  function renderSources(sources) {
    var root = byId('nrc-source-preview');
    if (!root) return;
    var html = '<h4 class="nrc-block-title">منابع قانونی و فنی مرتبط</h4>';
    if (!sources || !sources.length) {
      html += '<div class="nrc-status">در جست‌وجوی مخزن دانش سند مستقیمی بازیابی نشد. مبانی چک‌لیست در فرم چاپی درج می‌شود و موارد نامشخص باید استعلام شوند.</div>';
    } else {
      sources.forEach(function (s) {
        html += '<div class="nrc-doc"><span><b>[' + esc(s.ref) + '] ' + esc(s.name) + '</b><small>' +
          esc([s.category, s.issuer, s.effectiveDate].filter(Boolean).join(' | ')) + '</small>' +
          (s.excerpts || []).slice(0, 1).map(function (x) { return '<small style="white-space:pre-wrap">' + esc(String(x).slice(0, 700)) + '</small>'; }).join('') +
          '</span></div>';
      });
    }
    root.innerHTML = html;
  }

  function safeDriveUrl(value) {
    var url = String(value || '');
    return /^https:\/\/drive\.google\.com\//i.test(url) ? url : '';
  }
  function setFormReady(file) {
    var print = byId('nrc-print-form');
    var signed = byId('nrc-signed-label');
    var info = byId('nrc-form-file-info');
    if (print) print.hidden = !lastFormHtml;
    if (signed) signed.hidden = !lastFormHtml;
    if (info) {
      var url = file ? safeDriveUrl(file.webViewLink || file.downloadUrl) : '';
      info.innerHTML = file
        ? 'فرم اصلی در بایگانی Google Drive همین پرونده ذخیره شد: ' + (url ? '<a class="nrc-file-link" target="_blank" rel="noopener noreferrer" href="' + esc(url) + '">' + esc(file.fileName || file.name || 'مشاهده فرم') + '</a>' : esc(file.fileName || file.name || 'فرم بایگانی‌شده'))
        : 'فرم برای چاپ آماده است؛ ذخیره فایل در Drive تأیید نشده است.';
    }
  }

  function printLastForm() {
    var c = getCase();
    var liveMetrics = c ? calculate(c, true) : null;
    var liveQuestion = (byId('nrc-case-question') || {}).value || '';
    var liveReq = c ? currentRequest(c) : {};
    var liveSignature = liveMetrics ? (liveMetrics.signature + '|' + JSON.stringify(liveMetrics.values) + '|' + (liveReq.stage || '') + '|' + liveReq.value + '|' + liveMetrics.forageMode + '|' + liveQuestion) : '';
    if (!lastFormHtml || !c || String(c.id) !== String(lastFormCaseId) || liveSignature !== lastFormSignature) {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ابتدا فرم نهایی همین پرونده را بسازید.', true);
      return;
    }
    var popup = null;
    try { popup = window.open('', '_blank'); } catch (e) {}
    if (!popup) {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('مرورگر پنجره چاپ را مسدود کرد؛ اجازه بازشدن پنجره جدید را فعال و دوباره کلیک کنید.', true);
      return;
    }
    popup.document.open();
    popup.document.write(lastFormHtml);
    popup.document.close();
    popup.focus();
    setTimeout(function () {
      try { popup.print(); } catch (e) { console.warn('Permit guide print dialog failed:', e); }
    }, 700);
  }

  async function uploadSignedFile(input) {
    var c = getCase();
    if (!c || !input || !input.files || !input.files.length) return;
    if (input.files.length !== 1) {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('برای نسخه امضاشده فقط یک فایل انتخاب کنید.', true);
      input.value = '';
      return;
    }
    var service = window.NezamDriveDocuments;
    if (!service || typeof service.uploadFiles !== 'function') {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('اتصال بایگانی Google Drive در دسترس نیست.', true);
      input.value = '';
      return;
    }
    setStatus('در حال ذخیره نسخه امضاشده در پوشه همین پرونده…', true);
    try {
      var result = await service.uploadFiles(input.files, {
        caseId: String(c.id), fullName: String(c.name || ''),
        nationalCode: String(c.nid || c.code || ''),
        docCode: 'PERMIT_GUIDE_SIGNED',
        docTitle: 'نسخه امضاشده فرم راهنمای متقاضی',
        versioned: true
      });
      if (!result.successes || !result.successes.length) throw new Error(result.failures && result.failures[0] ? result.failures[0].message : 'فایل امضاشده ذخیره نشد.');
      logCase(c, 'نسخه امضاشده فرم راهنمای متقاضی در بایگانی پرونده ذخیره شد.');
      if (typeof window.saveAllDB === 'function') window.saveAllDB();
      if (typeof window.syncAllDataToDrive === 'function') {
        var syncOk = await window.syncAllDataToDrive(false);
        if (!syncOk) console.warn('Signed form history saved locally; master database sync was not confirmed.');
      }
      if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
      setStatus('نسخه امضاشده در پوشه Google Drive این پرونده ثبت شد.' + (syncOk ? ' سوابق پرونده نیز همگام‌سازی شد.' : ' همگام‌سازی سوابق اصلی تأیید نشد؛ وضعیت Drive را بررسی کنید.'), false);
    } catch (error) {
      setStatus('ذخیره نسخه امضاشده ناموفق بود: ' + (error.message || String(error)), false);
    } finally {
      input.value = '';
    }
  }

  function logCase(c, message) {
    if (typeof window.logCaseAction === 'function') window.logCaseAction(c, message);
    else {
      if (!Array.isArray(c.history)) c.history = [];
      c.history.unshift({ date: new Date().toLocaleString('fa-IR'), action: message, by: 'دفتر خدمات کشاورزی شهرستان خفر' });
    }
  }

  async function persistExistingOperationState(c, successText) {
    var localSaved = typeof window.saveAllDB === 'function' ? window.saveAllDB() : false;
    if (typeof window.syncAllDataToDrive !== 'function') {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ذخیره محلی انجام شد، اما همگام‌سازی Google Drive در دسترس نیست.', true);
      return false;
    }
    try {
      var cloudSaved = await window.syncAllDataToDrive(false);
      if (!cloudSaved) throw new Error('پاسخ همگام‌سازی پایگاه اصلی Drive تأیید نشد.');
      if (typeof window.showToastMsg === 'function') {
        window.showToastMsg((successText || 'وضعیت مسیر بهره‌برداری موجود') + ' در پرونده و Google Drive ذخیره شد.' + (localSaved ? '' : ' ذخیره محلی مرورگر تأیید نشد.'), !localSaved);
      }
      return true;
    } catch (error) {
      console.warn('Existing-operation metadata sync failed:', error);
      if (typeof window.showToastMsg === 'function') window.showToastMsg('اطلاعات در حافظه محلی ثبت شد، اما همگام‌سازی Drive ناموفق بود: ' + (error.message || String(error)), true);
      return false;
    }
  }

  async function generateFinalForm() {
    var c = getCase();
    if (!c) {
      setStatus('ابتدا پرونده متقاضی را از بخش پرونده‌ها انتخاب کنید.', false);
      return;
    }
    if (!c.id || !c.name || c.name === 'متقاضی جدید' || !c.nid) {
      setStatus('ابتدا نام متقاضی و کد ملی/شناسه را در مشخصات پرونده تکمیل و ذخیره کنید.', false);
      return;
    }
    var metrics = calculate(c, true);
    if (metrics.error || (metrics.capacity == null && metrics.facts.land == null)) {
      setStatus(metrics.error || 'ابتدا مساحت زمین یا ظرفیت طرح را در مشخصات پرونده وارد کنید.', false);
      return;
    }
    if (metrics.signature !== calculate(c, false).signature) {
      setStatus('ابتدا ورودی‌های محاسبات فنی را در پرونده ذخیره کنید و سپس فرم راهنما را بسازید.', false);
      return;
    }
    var current = ++generation;
    var caseId = String(c.id);
    var request = currentRequest(c);
    var docs = docListForCase(c);
    try {
      setStatus('در حال جست‌وجوی ضوابط و دستورالعمل‌های متناسب با طرح…', true);
      var retrieved = await searchLegal(c, request);
      if (current !== generation || String((getCase() || {}).id || '') !== caseId) return;
      var guide = {
          overview: 'مراحل زیر بر اساس گردش‌کارهای موجود در اسناد دفتر و چک‌لیست فعالیت تنظیم شده‌اند. هرجا جزئیات در متن سند بازیابی‌شده احراز نشده، مرجع یا شرط باید پیش از اقدام نهایی استعلام شود.',
          steps: defaultSteps(c, request, docs),
          importantNotes: [
            { text: 'عدد تنها برای ردیف دارای مبنای مستند نمایش داده شده است. این اعداد را با نقشه و شرایط واقعی محل تطبیق دهید.' },
            { text: 'اعتبار جاری دستورالعمل‌ها و اصلاحات بعدی باید پیش از ثبت درخواست نهایی کنترل شود.' }
          ]
        };
      guide.steps = sourceRefsForSteps(guide.steps || []);
      var generatedAt = new Date().toLocaleDateString('fa-IR');
      var html = buildFormHtml(c, request, metrics, docs, guide, retrieved.sources, generatedAt);
      lastFormHtml = html;
      lastFormCaseId = caseId;
      var formQuestion = (byId('nrc-case-question') || {}).value || '';
      lastFormSignature = metrics.signature + '|' + JSON.stringify(metrics.values) + '|' + (request.stage || '') + '|' + request.value + '|' + metrics.forageMode + '|' + formQuestion;

      setStatus('فرم آماده شد؛ در حال ذخیره نسخه قابل چاپ در بایگانی پرونده Google Drive…', true);
      var drive = window.NezamDriveDocuments;
      if (!drive || typeof drive.uploadFiles !== 'function') throw new Error('ماژول بایگانی Google Drive بارگذاری نشده است.');
      var safeCode = String(c.code || c.id).replace(/[^A-Za-z0-9\u0600-\u06FF_-]/g, '_').slice(0, 50);
      var fileName = 'فرم_راهنمای_متقاضی_' + safeCode + '.html';
      var htmlFile = new File([html], fileName, { type: 'text/html;charset=utf-8' });
      var upload = await drive.uploadFiles([htmlFile], {
        caseId: caseId,
        fullName: String(c.name || ''),
        nationalCode: String(c.nid || c.code || ''),
        docCode: 'PERMIT_GUIDE_FORM',
        docTitle: 'فرم راهنمای مراحل، مشخصات فنی و مدارک متقاضی',
        versioned: true
      });
      if (!upload.successes || !upload.successes.length) {
        var firstFailure = upload.failures && upload.failures[0] ? upload.failures[0].message : 'پاسخ ذخیره‌سازی معتبر نبود.';
        setFormReady(null);
        throw new Error('فرم تولید شد، اما در Google Drive ذخیره نشد: ' + firstFailure);
      }
      var savedFile = upload.successes[0];
      var profile = ensureProfile(c);
      var state = guideState(c);
      state.requestGroup = getGroup(c);
      state.permitStage = getGroup(c) === 'CLINIC_PHARMACY'
        ? (request.isExistingOperation ? 'existing_operation' : '')
        : (request.stage || state.permitStage || '');
      state.requestType = request.value;
      state.isExistingOperation = !!request.isExistingOperation;
      if (request.isExistingOperation) {
        state.requiredEstablishmentInquiries = REQUIRED_ESTABLISHMENT_INQUIRIES.slice();
        if (!state.landUseChangeStatus) state.landUseChangeStatus = 'NONE';
      }
      state.question = formQuestion;
      state.activityKey = metrics.activity.key;
      state.activityTitle = metrics.activity.title;
      state.capacity = metrics.capacity;
      state.metricSignature = metrics.signature;
      state.metricBasis = metricExplanation(metrics);
      state.forageMode = metrics.forageMode;
      state.generatedAt = new Date().toISOString();
      state.formFileId = savedFile.fileId || savedFile.id || '';
      state.formFileName = savedFile.fileName || savedFile.name || fileName;
      state.formDriveUrl = safeDriveUrl(savedFile.webViewLink || savedFile.downloadUrl);
      state.formVersion = Number(savedFile.version || 1);
      state.formFileStatus = savedFile.documentStatus || 'ACTIVE';
      state.steps = guide.steps;
      state.sources = retrieved.sources;
      state.documents = docs.map(function (d) { return { code: d.code, title: d.title, stage: d.stage, mandatory: d.mandatory !== false, legalRef: d.legalRef || '' }; });
      state.status = 'generated-and-archived';
      profile.permitGuide = state;
      logCase(c, (upload.successes[0].duplicate ? 'تأیید مجدد محتوای نسخه فعلی' : 'ایجاد نسخه ' + String(savedFile.version || 1) + ' و غیرفعال‌سازی نسخه‌های قبلی بدون حذف') + ' فرم راهنمای متقاضی در پوشه Google Drive پرونده');
      var localSaved = typeof window.saveAllDB === 'function' ? window.saveAllDB() : false;
      var cloudSaved = false;
      if (typeof window.syncAllDataToDrive === 'function') {
        try { cloudSaved = await window.syncAllDataToDrive(false); } catch (syncError) { console.warn('Case metadata Drive sync failed:', syncError); }
      }
      renderSources(retrieved.sources);
      setFormReady(savedFile);
      if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
      var supersededCount = Number((savedFile.supersededDocuments || []).length || 0);
      var versionMessage = upload.successes[0].duplicate
        ? ' محتوای مشابه از قبل وجود داشت و نسخه جدید تکراری ساخته نشد.'
        : ' نسخه ' + String(savedFile.version || 1) + ' فعال شد؛ ' + String(supersededCount) + ' نسخه قبلی بدون حذف، غیرفعال و در سوابق نگهداری شدند.';
      if (cloudSaved) {
        setStatus('فرم نهایی در پوشه Google Drive پرونده ذخیره شد؛ مشخصات و سابقه آن نیز در پایگاه اصلی Drive همگام‌سازی شد.' + versionMessage, false);
      } else {
        setStatus('فایل فرم در پوشه Google Drive پرونده ذخیره شد. همگام‌سازی پایگاه اصلی Drive تأیید نشد و باید وضعیت ابر را بررسی کنید.' + versionMessage, false);
      }
      if (!localSaved && typeof window.showToastMsg === 'function') window.showToastMsg('هشدار: فایل در Drive ذخیره شد، اما ذخیره فراداده در حافظه محلی کامل تأیید نشد.', true);
    } catch (error) {
      if (current !== generation) return;
      setStatus(error && error.message ? error.message : String(error), false);
      if (typeof window.showToastMsg === 'function') window.showToastMsg('ساخت/بایگانی فرم راهنمای متقاضی با خطا روبه‌رو شد.', true);
    }
  }

  function bind() {
    bindExistingOperationGuards();
    var generate = byId('nrc-generate-form');
    if (generate && generate.dataset.bound !== '1') {
      generate.dataset.bound = '1';
      generate.addEventListener('click', generateFinalForm);
    }
    var print = byId('nrc-print-form');
    if (print && print.dataset.bound !== '1') {
      print.dataset.bound = '1';
      print.addEventListener('click', printLastForm);
    }
    var stageSelect = byId('nrc-permit-stage');
    if (stageSelect && stageSelect.dataset.bound !== '1') {
      stageSelect.dataset.bound = '1';
      stageSelect.addEventListener('change', function () {
        var c = formCase(), state = guideState(c);
        state.permitStage = stageSelect.value;
        requestOptions(c);
        state.requestType = (byId('nrc-request-type') || {}).value || 'issue';
        updateExpansionVisibility(c);
        renderExistingOperationControls(c);
        renderDocuments(c);
      });
    }
    var expansionArea = byId('nrc-expansion-area');
    if (expansionArea && expansionArea.dataset.bound !== '1') {
      expansionArea.dataset.bound = '1';
      expansionArea.addEventListener('change', function () {
        var c = getCase(), state = guideState(c);
        state.expansionArea = expansionArea.value;
        renderDocuments(c);
      });
    }
    var request = byId('nrc-request-type');
    if (request && request.dataset.bound !== '1') {
      request.dataset.bound = '1';
      request.addEventListener('change', function () {
        var c = formCase();
        var state = guideState(c);
        state.requestGroup = getGroup(c);
        state.requestType = request.value;
        state.permitStage = getGroup(c) === 'CLINIC_PHARMACY'
          ? (request.value === 'existing_operation' ? 'existing_operation' : '')
          : ((byId('nrc-permit-stage') || {}).value || state.permitStage || 'establishment');
        state.isExistingOperation = request.value === 'existing_operation' ||
          (getGroup(c) !== 'CLINIC_PHARMACY' && state.permitStage === 'existing_operation');
        updateExpansionVisibility(c);
        renderExistingOperationControls(c);
        renderDocuments(c);
      });
    }
    var landUseStatus = byId('nrc-land-use-change-status');
    if (landUseStatus && landUseStatus.dataset.bound !== '1') {
      landUseStatus.dataset.bound = '1';
      landUseStatus.addEventListener('change', function () {
        var c = getCase();
        if (!c) return;
        var state = guideState(c);
        var previous = state.landUseChangeStatus || 'NONE';
        state.landUseChangeStatus = landUseStatus.value || 'NONE';
        if (previous !== state.landUseChangeStatus && typeof window.logCaseAction === 'function') {
          window.logCaseAction(c, 'وضعیت نتیجه تغییر کاربری در مسیر بهره‌برداری موجود به «' + landUseStatus.options[landUseStatus.selectedIndex].text + '» تغییر کرد.');
        }
        renderExistingOperationControls(c);
        if (typeof window.renderActiveCaseHistory === 'function') window.renderActiveCaseHistory();
        if (typeof window.updateNezamCaseWorkflow === 'function') window.updateNezamCaseWorkflow();
        persistExistingOperationState(c, 'نتیجه تغییر کاربری');
      });
    }
    var landUseReference = byId('nrc-land-use-change-reference');
    if (landUseReference && landUseReference.dataset.bound !== '1') {
      landUseReference.dataset.bound = '1';
      landUseReference.addEventListener('change', function () {
        var c = getCase();
        if (!c) return;
        guideState(c).landUseChangeReference = landUseReference.value.trim();
        persistExistingOperationState(c, 'شماره و تاریخ نامه تغییر کاربری');
      });
    }
    var forage = byId('nrc-forage-mode');
    if (forage && forage.dataset.bound !== '1') {
      forage.dataset.bound = '1';
      forage.addEventListener('change', function () {
        var c = getCase();
        var state = guideState(c);
        state.forageMode = forage.value;
        renderTechnical(c);
      });
    }
    var signed = byId('nrc-signed-file');
    if (signed && signed.dataset.bound !== '1') {
      signed.dataset.bound = '1';
      signed.addEventListener('change', function () { uploadSignedFile(signed); });
    }
    var library = byId('nrc-open-library');
    if (library && library.dataset.bound !== '1') {
      library.dataset.bound = '1';
      library.addEventListener('click', function () {
        if (window.Nezaam636Knowledge && typeof window.Nezaam636Knowledge.open === 'function') window.Nezaam636Knowledge.open();
        else setStatus('مخزن قوانین بارگذاری نشده است.', false);
      });
    }
    ['c-main-group','c-act-type'].forEach(function (id) {
      var el = byId(id);
      if (el && el.dataset.nrcPermitBound !== '1') {
        el.dataset.nrcPermitBound = '1';
        el.addEventListener('change', function () { render(formCase()); });
      }
    });
    var entity = byId('c-entity-type');
    if (entity && entity.dataset.nrcPermitBound !== '1') {
      entity.dataset.nrcPermitBound = '1';
      entity.addEventListener('change', function () { renderDocuments(formCase()); });
    }
    ['c-tech-mode','c-actual-land','c-actual-footprint','c-actual-water','c-actual-water-unit'].forEach(function (id) {
      var el = byId(id);
      if (!el || el.dataset.nrcInputBound === '1') return;
      el.dataset.nrcInputBound = '1';
      el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', function () { renderTechnical(formCase()); });
    });
  }

  function context(c) {
    var activity = getActivity(c);
    return (c.name || 'متقاضی انتخاب‌شده') + ' | ' + groupName(c) + ' | ' + activity.title + ' | پرونده: ' + (c.code || '—');
  }

  function updateExpansionVisibility(c) {
    var control = byId('nrc-expansion-control');
    var select = byId('nrc-expansion-area');
    if (!control || !select) return;
    var req = currentRequest(c);
    var visible = getGroup(c) !== 'CLINIC_PHARMACY' && req.value === 'expansion';
    control.hidden = !visible;
    if (visible) select.value = guideState(c).expansionArea || '';
  }

  function render(c) {
    c = c || getCase();
    if (!c) { renderPilotAdvisory(null); return; }
    var host = byId('case-regulatory-workspace') || byId('sub-guide') || byId('sub-info');
    if (!host) return;
    var panel = byId(PANEL_ID);
    if (!panel) {
      host.insertAdjacentHTML('beforeend', markup());
      panel = byId(PANEL_ID);
      if (!panel) return;
    }
    var intake = byId('est-intake-request');
    var stageLabel = byId('nrc-stage-control');
    var requestSelect = byId('nrc-request-type');
    if (intake && stageLabel && requestSelect && stageLabel.parentNode !== intake) {
      intake.appendChild(requestSelect.parentNode);
      intake.appendChild(stageLabel);
    }
    renderRowSelector(c);
    requestOptions(c);
    var label = byId('nrc-case-context');
    if (label) label.textContent = context(c);
    var state = guideState(c);
    if (byId('nrc-case-question')) byId('nrc-case-question').value = state.question || '';
    if (byId('nrc-permit-stage') && getGroup(c) !== 'CLINIC_PHARMACY') byId('nrc-permit-stage').value = state.permitStage || 'establishment';
    if (byId('nrc-expansion-area')) byId('nrc-expansion-area').value = state.expansionArea || '';
    updateExpansionVisibility(c);
    if (byId('nrc-forage-mode')) byId('nrc-forage-mode').value = state.forageMode || 'not_set';
    renderExistingOperationControls(c);
    renderTechnical(c);
    renderDocuments(c);
    renderSources(state.sources || []);
    if (state.formFileId && state.formFileName) {
      var info = byId('nrc-form-file-info');
      var savedUrl = safeDriveUrl(state.formDriveUrl);
      if (info) info.innerHTML = 'آخرین فرم بایگانی‌شده: ' + (savedUrl ? '<a class="nrc-file-link" target="_blank" rel="noopener noreferrer" href="' + esc(savedUrl) + '">' + esc(state.formFileName) + '</a>' : esc(state.formFileName)) + ' — برای ساخت نسخه جدید، فرم را دوباره تولید کنید.';
    }
    bind();
  }

  function collect() {
    var c = formCase();
    var old = Object.assign({}, ensureProfile(c));
    var state = Object.assign({}, old.permitGuide || {});
    if (byId('nrc-request-type')) state.requestType = byId('nrc-request-type').value || state.requestType || 'new';
    if (byId('nrc-permit-stage')) state.permitStage = byId('nrc-permit-stage').value || state.permitStage || 'establishment';
    if (byId('nrc-land-use-change-status')) state.landUseChangeStatus = byId('nrc-land-use-change-status').value || 'NONE';
    if (byId('nrc-land-use-change-reference')) state.landUseChangeReference = byId('nrc-land-use-change-reference').value.trim();
    if (byId('nrc-expansion-area')) state.expansionArea = byId('nrc-expansion-area').value || '';
    state.livestockRow = calculate(c, true).activity.row;
    state.requestGroup = getGroup(c);
    var selectedRequest = currentRequest(c);
    state.isExistingOperation = !!selectedRequest.isExistingOperation;
    state.permitStage = getGroup(c) === 'CLINIC_PHARMACY'
      ? (selectedRequest.isExistingOperation ? 'existing_operation' : '')
      : (selectedRequest.stage || state.permitStage || 'establishment');
    if (byId('nrc-case-question')) state.question = byId('nrc-case-question').value || '';
    if (byId('nrc-forage-mode')) state.forageMode = byId('nrc-forage-mode').value || 'not_set';
    state.updatedAt = new Date().toISOString();
    old.permitGuide = state;
    old.group = getGroup(c);
    old.updatedAt = new Date().toISOString();
    return old;
  }

  window.NezamRegulatoryRules = {
    capacityReferenceRows: function () {
      var rows = [];
      ['sheep_high', 'lamb', 'goat', 'cow', 'calf', 'camel', 'poultry_broiler'].forEach(function (key) {
        var item = LEGAL_COEFFICIENTS[key];
        function push(id, r) {
          rows.push({id:id, label:r.row || 'مرغ گوشتی صنعتی', water:r.water, roof:r.roof, open:r.open,
            minLand:r.minLand, minCount:r.minCount, source:r.row ?
              'جدول اطلاعات تخصصی جهت پرورش دام، ۱۳۹۶/۴/۳۱، ص ۲، ردیف «' + r.row + '»' : r.source});
        }
        if (item.variants) Object.keys(item.variants).forEach(function (v) { push(key + ':' + v, item.variants[v]); });
        else push(key,item);
      });
      return rows;
    },
    technicalReviewContext: function () {
      var c = formCase();
      if (!c || !c.id) return null;
      var r = calculate(c, true);
      return {signature:JSON.stringify([String(c.id),r.signature]), activityKey:r.activity.key,
        row:r.activity.row, unit:r.activity.unit, mode:r.mode, facts:r.facts, capacity:r.capacity, error:r.error};
    },
    activeSummary: function () {
      var c = typeof window.getActiveCase === 'function' && window.getActiveCase();
      if (!c || c.isDraft || String((getCase() || {}).id) !== String(c.id)) return null;
      var current = formCase() || c;
      return {id:String(c.id), request:currentRequest(current).label,
        metrics:window.calculateNezamRegulatoryBaseMetrics(current),
        documents:docListForCase(current).map(function(d) {
          return {code:d.code, title:d.title, stage:d.stage, reference:d.legalRef, optional:d.mandatory === false};
        })};
    },
    requiredEstablishmentInquiries: function () { return REQUIRED_ESTABLISHMENT_INQUIRIES.slice(); },
    getExistingOperationReadiness: getExistingOperationReadiness
  };
  window.refreshNezamExistingOperationState = function (c) {
    renderExistingOperationControls(c || getCase());
  };
  window.renderNezamRegulatoryCasePanel = function (c) { render(c); };
  window.collectNezamRegulatoryProfileFromForm = collect;
  window.updateNezamRegulatoryCaseEstimate = function () { renderTechnical(formCase()); };
  window.calculateNezamRegulatoryBaseMetrics = function (c) {
    var result = calculate(c || formCase(), false);
    var spec = result.activity.spec || {};
    var details = metricDetails(result);
    return {
      activityKey: result.activity.key,
      title: result.activity.title,
      unit: result.activity.unit || spec.unit || 'واحد',
      capacity: result.capacity, mode: result.mode, facts: result.facts, error: result.error,
      values: Object.assign({}, result.values),
      basis: details.basis,
      reference: details.reference,
      minimumLand: details.minimumLand
    };
  };

  function init() {
    styles();
    var c = getCase();
    if (c) render(c);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
