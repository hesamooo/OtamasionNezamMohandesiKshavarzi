/* ==========================================================================
   NEZAM636 REGULATORY CASE PROFILE
   لایه اطلاعات تخصصی پرونده بر پایه سه مجموعه سند ارسالی کاربر
   اطلاعات این ماژول در خود رکورد پرونده ذخیره می‌شود.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636RegulatoryCaseLoaded) return;
  window.__nezam636RegulatoryCaseLoaded = true;

  var PANEL_ID = 'nezam636-regulatory-case-panel';
  var PLANT_ACTIVITY_TO_UNIT = {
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
  var PLANT_UNIT_TO_ACTIVITY = Object.keys(PLANT_ACTIVITY_TO_UNIT).reduce(function(out, key) {
    out[PLANT_ACTIVITY_TO_UNIT[key]] = key;
    return out;
  }, {});

  var GROUPS = {
    GREENHOUSE_MUSHROOM: {
      title: 'گلخانه و قارچ خوراکی',
      source: 'نظام صدور پروانه واحدهای گلخانه‌ای و قارچ خوراکی، نشریه ۴۷۲؛ نظام پایش گلخانه‌ها و قارچ خوراکی، ماده ۷',
      warning: 'در نظام پایش ارسالی، ماده ۷ قسمت ب برای صدور پروانه تأسیس حداکثر دو ماه از ثبت تقاضا و قسمت ج برای صدور پروانه بهره‌برداری یک ماه از ثبت تقاضا ذکر می‌کند. این مهلت‌ها عین متن نسخه ارسالی‌اند و پیش از استناد اداری باید اعتبار و اصلاحات بعدی آن کنترل شود. تغییر نام، گروه محصول و توسعه سطح نیز در نشریه ۴۷۲ مطرح شده است.',
      stages: [
        'موافقت اصولی',
        'پروانه تأسیس',
        'پروانه بهره‌برداری',
        'تمدید / بررسی اعتبار',
        'اصلاح نام یا گروه محصول',
        'توسعه / افزایش سطح'
      ]
    },
    LIVESTOCK_POULTRY_FISHERIES: {
      title: 'دام، طیور و شیلات',
      source: 'قانون نظام جامع دامپروری کشور و آیین‌نامه‌های آن، نسخه سال ۱۳۸۶، فصل فرایند صدور پروانه و فرم‌های ۱ تا ۳',
      warning: 'نسخه بررسی‌شده مرداد ۱۳۸۶ است. گردش‌کار آن فرم ۱ و موافقت اصولی، فرم ۲ و تکمیل مدارک، فرم ۳ و بازدید محل، بررسی طرح در کمیسیون استانی و فرم ۱۰ برای بازدید مشترک مرحله بهره‌برداری را تفکیک می‌کند. در متن بررسی‌شده برای این مراحل مهلت عددی ثابت درج نشده؛ زمان جاری را از مرجع صادرکننده کنترل کن. اعتبار و اصلاحات بعدی نیز باید استعلام شود.',
      stages: [
        'موافقت اصولی',
        'پروانه تأسیس',
        'پروانه بهره‌برداری',
        'توسعه / افزایش ظرفیت',
        'تمدید',
        'انتقال واحد'
      ]
    },
    CLINIC_PHARMACY: {
      title: 'کلینیک و واحدهای گیاه‌پزشکی',
      source: 'نظام صدور مجوز و پروانه واحدهای گیاه‌پزشکی، نسخه بررسی‌شده سال ۱۳۹۳، فرم‌های ۱ تا ۴',
      warning: 'نظام سال ۱۳۹۳ فرم‌های تأسیس، بهره‌برداری، تمدید و گزارش بازدید را جدا می‌کند. فرم‌های ۱۵ و ۱۶ مخصوص فروشگاه آفت‌کش نباتی و فرم‌های ۱۳ و ۱۴ مخصوص نمایندگی‌اند؛ این‌ها را با «داروخانه گیاه‌پزشکی» یکی فرض نکن. برای داروخانه، در این نسخه فرم اختصاصی هم‌نام با همین عنوان احراز نشده و باید ضابطه/فرم جداگانه بررسی شود. توسعه و ابطال برای برخی فعالیت‌ها ذکر شده‌اند؛ دامنه شمول را برای نوع واحد کنترل کن.',
      stages: [
        'پروانه تأسیس',
        'پروانه بهره‌برداری',
        'تمدید مجوز / پروانه',
        'توسعه / اصلاح فعالیت',
        'ابطال / لغو (در موارد پیش‌بینی‌شده)'
      ]
    }
  };

  function ensureStyles() {
    if (byId('nezam636-regulatory-case-style')) return;
    var style = document.createElement('style');
    style.id = 'nezam636-regulatory-case-style';
    style.textContent = [
      '#' + PANEL_ID + '{margin-top:16px;border:1px solid #dfe8e0;border-radius:14px;overflow:hidden;background:#fff}',
      '#' + PANEL_ID + ' .nrc-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding:15px 17px;background:#f7faf7;border-bottom:1px solid #e4ece5}',
      '#' + PANEL_ID + ' .nrc-head strong{display:block;color:#1f5134;font-size:14px}',
      '#' + PANEL_ID + ' .nrc-head small{display:block;color:#728076;font-size:11px;margin-top:4px}',
      '#' + PANEL_ID + ' .nrc-source-badge{font-size:10px;font-weight:700;color:#315d3d;background:#edf5ee;border:1px solid #d8e8da;padding:5px 9px;border-radius:20px}',
      '#' + PANEL_ID + ' .nrc-source-note{padding:10px 15px;background:#fbfcf7;border-bottom:1px solid #edf0e7;color:#69734d;font-size:10px;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:14px 15px}',
      '#' + PANEL_ID + ' .nrc-field{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#4e6254;min-width:0}',
      '#' + PANEL_ID + ' .nrc-field input,#' + PANEL_ID + ' .nrc-field select,#' + PANEL_ID + ' .nrc-field textarea{width:100%;min-width:0;border:1px solid #d6e0d8;border-radius:8px;padding:9px 10px;background:#fff;color:#203629;font:12px Tahoma,Arial,sans-serif;outline:none}',
      '#' + PANEL_ID + ' .nrc-field input:focus,#' + PANEL_ID + ' .nrc-field select:focus,#' + PANEL_ID + ' .nrc-field textarea:focus{border-color:#5a9a70;box-shadow:0 0 0 2px rgba(62,133,85,.10)}',
      '#' + PANEL_ID + ' .nrc-field textarea{resize:vertical;line-height:1.9}',
      '#' + PANEL_ID + ' [data-rg-group]{border-top:1px solid #e9eee9;padding-top:12px}',
      '#' + PANEL_ID + ' [data-rg-group] h5{font-size:12px;font-weight:800;color:#2e6945;padding:0 15px;margin:6px 0 0}',
      '#' + PANEL_ID + ' .nrc-estimate-box{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 15px 14px;padding:12px;border:1px dashed #cbd9ce;border-radius:10px;background:#fbfdfb}',
      '#' + PANEL_ID + ' .nrc-estimate-box b{display:block;color:#31543a;font-size:11px}',
      '#' + PANEL_ID + ' .nrc-estimate-box small{display:block;color:#758177;font-size:10px;line-height:1.8;max-width:520px;margin-top:3px}',
      '#' + PANEL_ID + ' #nrc-estimate-values{font-size:11px;color:#344a39;line-height:1.9}',
      '#' + PANEL_ID + ' .nrc-estimate-btn{border:1px solid #bfd2c3;background:#fff;border-radius:8px;padding:8px 11px;color:#315c3d;font:700 10px Tahoma;cursor:pointer}',
      '#' + PANEL_ID + ' .nrc-footnote{padding:10px 15px;border-top:1px solid #e8eee9;color:#7a8179;font-size:10px;line-height:1.9}',
      '#' + PANEL_ID + ' [hidden]{display:none!important}',
      '@media(max-width:900px){#' + PANEL_ID + ' .nrc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}',
      '@media(max-width:560px){#' + PANEL_ID + ' .nrc-grid{grid-template-columns:1fr}}'
    ].join('');
    document.head.appendChild(style);
  }

  function byId(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch];
    });
  }
  function toFa(value) {
    if (typeof window.toFa === 'function') return window.toFa(value);
    return String(value == null ? '' : value);
  }
  function getActive() {
    return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null;
  }
  function getGroup() {
    var control = byId('c-main-group');
    var c = getActive();
    return String((control && control.value) || (c && c.mainGroup) || 'GREENHOUSE_MUSHROOM');
  }
  function groupConfig(group) { return GROUPS[group] || GROUPS.GREENHOUSE_MUSHROOM; }
  function ensureProfile(c) {
    if (!c) return {};
    if (!c.regulatoryProfile || typeof c.regulatoryProfile !== 'object' || Array.isArray(c.regulatoryProfile)) {
      c.regulatoryProfile = {};
    }
    return c.regulatoryProfile;
  }
  function field(id, label, type, placeholder, options, extra) {
    extra = extra || {};
    var valueAttr = extra.value ? ' value="' + esc(extra.value) + '"' : '';
    var html = '<label class="nrc-field">' + esc(label);
    if (type === 'select') {
      html += '<select id="' + id + '" data-rg="' + id + '">';
      (options || []).forEach(function (item) {
        var optionValue = typeof item === 'string' ? item : item.value;
        var optionLabel = typeof item === 'string' ? item : item.label;
        html += '<option value="' + esc(optionValue) + '">' + esc(optionLabel) + '</option>';
      });
      html += '</select>';
    } else if (type === 'textarea') {
      html += '<textarea id="' + id + '" data-rg="' + id + '" rows="' + (extra.rows || 2) +
        '" placeholder="' + esc(placeholder || '') + '"></textarea>';
    } else {
      html += '<input id="' + id + '" data-rg="' + id + '" type="' + (type || 'text') +
        '" placeholder="' + esc(placeholder || '') + '"' + valueAttr + '>';
    }
    html += '</label>';
    return html;
  }
  function section(title, content, group) {
    return '<section class="nrc-subsection" ' + (group ? 'data-rg-group="' + group + '"' : '') + '>' +
      '<h5>' + esc(title) + '</h5><div class="nrc-grid">' + content + '</div></section>';
  }
  function buildMarkup() {
    var common = [
      field('rg-request-stage', 'مرحله / نوع درخواست', 'select', '', ['موافقت اصولی','پروانه تأسیس','پروانه بهره‌برداری','تمدید','توسعه / اصلاح','انتقال','ابطال / لغو']),
      field('rg-process-status', 'وضعیت رسیدگی این مرحله', 'select', '', ['هنوز شروع نشده','در حال تکمیل مدارک','ثبت درخواست / تشکیل پرونده','در انتظار استعلام','در انتظار بازدید / کارشناسی','در انتظار کمیسیون / تأیید','رفع نقص','آماده صدور','صادر شده','مختومه']),
      field('rg-previous-license-type', 'نوع مجوز / پروانه قبلی', 'select', '', ['ندارد / درخواست نخستین','موافقت اصولی','پروانه تأسیس','پروانه بهره‌برداری','مجوز تمدیدشده','سایر']),
      field('rg-previous-license-number', 'شماره مجوز / پروانه قبلی', 'text', 'شماره دقیق روی مجوز'),
      field('rg-previous-license-date', 'تاریخ صدور مجوز قبلی', 'text', 'تاریخ درج‌شده روی مجوز'),
      field('rg-previous-license-expiry', 'تاریخ اعتبار / انقضای مجوز قبلی', 'text', 'در صورت درج روی مجوز'),
      field('rg-land-right-type', 'نوع مدرک مالکیت / حق استفاده از زمین یا محل', 'select', '', ['سند مالکیت','اجاره‌نامه رسمی','گواهی واگذاری / تخصیص','حکم قطعی / رأی مرجع صالح','گواهی ثبتی / سند جایگزین','سایر / نیازمند بررسی']),
      field('rg-land-right-holder', 'نام مالک / صاحب حق استفاده', 'text', 'مطابق سند یا قرارداد'),
      field('rg-land-right-number', 'شماره سند / قرارداد / گواهی', 'text', 'شماره یا شناسه مدرک'),
      field('rg-land-right-term', 'مدت / تاریخ اعتبار حق استفاده', 'text', 'فقط در صورت وجود در سند یا قرارداد'),
      field('rg-land-right-notes', 'توضیحات مدرک زمین یا محل', 'textarea', 'تطبیق نام، پلاک، حدود و مدت استفاده را یادداشت کنید', null, {rows:2}),
      field('rg-technical-advisor', 'نام مشاور / طراح / کارشناس ذی‌ربط', 'text', 'در صورت معرفی'),
      field('rg-technical-manager', 'نام مسئول فنی / مدیر فنی', 'text', 'در صورت شمول برای فعالیت'),
      field('rg-technical-manager-degree', 'مدرک و رشته مسئول فنی', 'text', 'مطابق مدرک تحصیلی'),
      field('rg-technical-manager-membership', 'شماره عضویت / شناسه حرفه‌ای مسئول فنی', 'text', 'در صورت وجود / شمول'),
      field('rg-application-received-date', 'تاریخ دریافت درخواست کامل', 'text', 'تاریخ ثبت درخواست'),
      field('rg-application-registration-date', 'تاریخ ثبت درخواست و تشکیل پرونده', 'text', 'تاریخ ثبت در دفتر / سامانه'),
      field('rg-tracking-code', 'کد رهگیری اعلام‌شده به متقاضی', 'text', 'کد دقیق رهگیری'),
      field('rg-required-documents-delivered-date', 'تاریخ تحویل فرم‌ها و اعلام مدارک / استعلامات', 'text', 'تاریخ اعلام کتبی به متقاضی'),
      field('rg-deficiency-notice-date', 'تاریخ اعلام نقص مدارک', 'text', 'در صورت وجود'),
      field('rg-deficiency-details', 'شرح نواقص اعلام‌شده', 'textarea', 'هر نقص را دقیق و قابل پیگیری ثبت کن', null, {rows:2}),
      field('rg-deficiency-response-date', 'تاریخ رفع نقص / دریافت پاسخ متقاضی', 'text', 'در صورت رفع نقص'),
      field('rg-inquiry-requests-date', 'تاریخ ارسال استعلام‌ها به دستگاه‌ها', 'text', 'تاریخ ارسال'),
      field('rg-inquiry-responses-status', 'وضعیت کلی پاسخ استعلام‌ها', 'select', '', ['ارسال نشده','در انتظار پاسخ','بخشی پاسخ داده‌اند','همه پاسخ‌ها دریافت شده','پاسخ منفی / نیازمند رسیدگی']),
      field('rg-committee-referral-date', 'تاریخ ارجاع به کمیسیون / کمیته', 'text', 'در صورت ارجاع'),
      field('rg-committee-result', 'نتیجه کمیسیون / کمیته', 'select', '', ['ارجاع نشده','در انتظار بررسی','تأیید','رد','عودت برای رفع نقص','موکول به ارائه مدرک']),
      field('rg-committee-result-reference', 'شماره و تاریخ صورتجلسه / رأی کمیسیون', 'text', 'در صورت تشکیل جلسه'),
      field('rg-license-issue-date', 'تاریخ صدور پروانه / مجوز', 'text', 'مطابق نسخه صادرشده'),
      field('rg-license-number', 'شماره پروانه / مجوز صادرشده', 'text', 'شماره درج‌شده روی پروانه'),
      field('rg-license-delivery-date', 'تاریخ تحویل پروانه به متقاضی', 'text', 'تاریخ تحویل'),
      field('rg-license-delivery-receipt', 'رسید تحویل پروانه / نام تحویل‌گیرنده', 'text', 'شماره رسید یا مشخصات تحویل‌گیرنده')
    ].join('');

    var greenhouse = [
      field('rg-gh-crop-group', 'گروه محصول / کشت', 'select', '', ['سبزی و صیفی','گل و گیاهان زینتی','گیاهان دارویی','تولید نشاء و نهال','محصولات باغی / میوه‌ای','علوفه‌ای','قارچ دکمه‌ای','قارچ صدفی / شاه‌صدفی','سایر']),
      field('rg-gh-cultivation-method', 'روش کشت', 'select', '', ['خاکی','بدون خاک / هیدروپونیک','سایر / ترکیبی']),
      field('rg-gh-area-approved', 'مساحت / سطح مصوب در مجوز (مترمربع)', 'text', 'مطابق مجوز یا نقشه مصوب'),
      field('rg-gh-area-current', 'سطح موجود / اجراشده (مترمربع)', 'text', 'بر اساس بازدید یا نقشه به‌روز'),
      field('rg-gh-change-type', 'موضوع تغییر / توسعه', 'select', '', ['بدون تغییر','تغییر نام','تغییر گروه محصول','افزایش / توسعه سطح','اصلاح طرح یا نقشه','سایر']),
      field('rg-gh-design-status', 'وضعیت طرح و نقشه', 'select', '', ['تهیه نشده','در دست تهیه','تهیه‌شده توسط مشاور / طراح','ارائه شده برای بررسی','تأیید / تصویب شده','نیازمند اصلاح']),
      field('rg-gh-plan-reference', 'شماره / تاریخ طرح یا نقشه مصوب', 'text', 'در صورت وجود'),
      field('rg-gh-completion-certificate', 'مشخصات گواهی پایان کار / تأیید ناظر', 'text', 'شماره، تاریخ یا نام ناظر'),
      field('rg-gh-operation-readiness', 'وضعیت آمادگی بهره‌برداری', 'select', '', ['ساخت آغاز نشده','در حال ساخت','ساخت تکمیل شده','تجهیزات نصب شده','آماده بازدید / بهره‌برداری','در حال تولید']),
      field('rg-gh-consultant-name', 'نام مهندس مشاور تهیه‌کننده طرح', 'text', 'مطابق قرارداد'),
      field('rg-gh-consultant-contract-date', 'تاریخ قرارداد متقاضی و مهندس مشاور', 'text', 'تاریخ قرارداد تهیه طرح'),
      field('rg-gh-consultant-pledge', 'وضعیت تعهد محضری مهندس مشاور', 'select', '', ['ارائه نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-gh-supervisor-name', 'نام مهندس ناظر', 'text', 'مطابق قرارداد / پروانه'),
      field('rg-gh-supervisor-contract-date', 'تاریخ قرارداد ناظر با متقاضی', 'text', 'تاریخ قرارداد'),
      field('rg-gh-supervisor-pledge', 'وضعیت تعهد محضری مهندس ناظر', 'select', '', ['ارائه نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-gh-contractor-name', 'نام پیمانکار دارای صلاحیت', 'text', 'مطابق قرارداد ساخت'),
      field('rg-gh-construction-contract-date', 'تاریخ قرارداد ساخت متقاضی و پیمانکار', 'text', 'تاریخ قرارداد'),
      field('rg-gh-contractor-pledge', 'وضعیت تعهد محضری پیمانکار', 'select', '', ['ارائه نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-gh-construction-changes', 'تغییرات طرح حین اجرا', 'textarea', 'تغییرات اعلام‌شده و وضعیت تأیید سازمان را ثبت کن', null, {rows:2}),
      field('rg-gh-final-work-date', 'تاریخ درخواست گواهی پایان کار', 'text', 'در صورت تکمیل ساخت'),
      field('rg-gh-final-work-certificate-no', 'شماره / تاریخ گواهی پایان کار تأییدشده', 'text', 'گواهی مهندس ناظر'),
      field('rg-gh-technical-pledge', 'وضعیت فرم محضری مسئول فنی', 'select', '', ['ارائه نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-gh-technical-contract-date', 'تاریخ قرارداد مسئول فنی با متقاضی', 'text', 'تاریخ قرارداد')
    ].join('');

    var livestock = [
      field('rg-ls-kind', 'نوع واحد / گونه دام، طیور یا آبزی', 'text', 'مطابق نوع فعالیت پرونده'),
      field('rg-ls-production-type', 'نوع تولید / نظام پرورش', 'select', '', ['داشتی','پرواربندی','شیری','گوشتی','تخم‌گذار','مولد / اصلاح نژاد','آبزی‌پروری','سایر']),
      field('rg-ls-capacity-status', 'وضعیت ظرفیت', 'select', '', ['ظرفیت درخواستی','ظرفیت مصوب','ظرفیت موجود / فعال','ظرفیت توسعه پس از اجرا']),
      field('rg-ls-design-reference', 'مشخصات طرح / نقشه فنی', 'text', 'شماره، تاریخ یا تهیه‌کننده'),
      field('rg-ls-form1-date', 'تاریخ تکمیل فرم ۱ و درخواست اولیه', 'text', 'درخواست ایجاد واحد'),
      field('rg-ls-initial-approval-date', 'تاریخ صدور موافقت اصولی', 'text', 'پس از بررسی اولیه درخواست'),
      field('rg-ls-form2-delivery-date', 'تاریخ تحویل فرم ۲ و اعلام مدارک پس از موافقت اصولی', 'text', 'به متقاضی'),
      field('rg-ls-form2-completion-date', 'تاریخ دریافت فرم ۲ و مدارک تکمیل‌شده', 'text', 'تاریخ دریافت از متقاضی'),
      field('rg-ls-form3-inspection-date', 'تاریخ بازدید محل و تکمیل فرم ۳', 'text', 'بازدید کارشناسی محل'),
      field('rg-ls-form3-report-reference', 'شماره / تاریخ گزارش فرم ۳', 'text', 'گزارش بازدید محل'),
      field('rg-ls-design-received-date', 'تاریخ دریافت طرح و نقشه‌های فنی', 'text', 'پس از مرحله اولیه'),
      field('rg-ls-design-committee-date', 'تاریخ طرح در کمیسیون استانی', 'text', 'تاریخ جلسه بررسی طرح'),
      field('rg-ls-design-committee-result', 'نتیجه بررسی طرح در کمیسیون', 'select', '', ['بررسی نشده','در انتظار جلسه','تأیید طرح','رفع اشکال / اصلاح طرح','رد طرح']),
      field('rg-ls-form10-inspection-date', 'تاریخ بازدید مشترک مرحله بهره‌برداری (فرم ۱۰)', 'text', 'کارشناسان دامپروری و دامپزشکی'),
      field('rg-ls-form10-report-reference', 'شماره / تاریخ گزارش فرم ۱۰', 'text', 'گزارش بازدید مشترک'),
            field('rg-ls-visit-report', 'مشخصات گزارش بازدید کارشناسی', 'text', 'شماره / تاریخ فرم بازدید یا گزارش'),
      field('rg-ls-technical-approval', 'وضعیت بررسی فنی / کمیسیون', 'select', '', ['بررسی نشده','در حال بررسی','رفع نقص','تأیید شده','رد شده / نیازمند تصمیم']),
      field('rg-ls-transfer-from', 'در صورت انتقال: نام دارنده قبلی', 'text', 'مطابق مجوز قبلی'),
      field('rg-ls-transfer-to', 'در صورت انتقال: نام دارنده جدید', 'text', 'مطابق درخواست انتقال'),
      field('rg-ls-transfer-details', 'جزئیات انتقال و مدارک مرتبط', 'textarea', 'شماره مجوز قبلی، طرفین و مدارک انتقال', null, {rows:2}),
      field('rg-ls-existing-capacity', 'ظرفیت فعلی / مصوب واحد', 'text', 'مطابق پروانه یا بازدید'),
      field('rg-ls-requested-capacity', 'ظرفیت درخواستی / ظرفیت پس از توسعه', 'text', 'عدد و واحد'),
      field('rg-ls-capacity-increase', 'میزان افزایش ظرفیت در درخواست توسعه', 'text', 'تفاوت ظرفیت فعلی و درخواستی'),
      field('rg-ls-appeal-submission-date', 'تاریخ ثبت اعتراض متقاضی به تصمیم کمیسیون', 'text', 'در صورت اعتراض'),
      field('rg-ls-appeal-subject', 'موضوع اعتراض و تصمیم مورد اعتراض', 'textarea', 'شرح تصمیم، دلایل و مستندات اعتراض', null, {rows:2}),
      field('rg-ls-appeal-review-status', 'وضعیت رسیدگی به اعتراض', 'select', '', ['اعتراض ثبت نشده','در انتظار بررسی کمیسیون استانی','در حال بررسی در ستاد مرکزی','پاسخ ابلاغ شده','اعتراض پذیرفته شد','اعتراض رد شد']),
      field('rg-ls-appeal-result-reference', 'شماره / تاریخ پاسخ یا صورتجلسه رسیدگی به اعتراض', 'text', 'در صورت صدور پاسخ')
    ].join('');

    var plant = [
      field('rg-ph-unit-type', 'نوع واحد گیاه‌پزشکی', 'select', '', [
        'داروخانه گیاه‌پزشکی',
        'کلینیک گیاه‌پزشکی',
        'آزمایشگاه تشخیص آفات و بیماری‌های گیاهی',
        'انستکتاریوم',
        'مرکز تولید عوامل کنترل بیولوژیک آفات',
        'شرکت دفع آفات نباتی و ضدعفونی',
        'شرکت توزیع و پخش سراسری آفت‌کش‌های نباتی',
        'نمایندگی شرکت توزیع و پخش سراسری آفت‌کش‌های نباتی در استان',
        'فروشگاه آفت‌کش‌های نباتی'
      ]),
      field('rg-ph-company-type', 'نوع شخصیت حقوقی / نوع شرکت یا تعاونی', 'text', 'مطابق اساسنامه و مدارک ثبتی'),
      field('rg-ph-company-registration-date', 'تاریخ ثبت شرکت / تعاونی', 'text', 'مطابق روزنامه رسمی'),
      field('rg-ph-applicant-identity-serial', 'شماره شناسنامه متقاضی / صاحب امضای مجاز', 'text', 'مطابق شناسنامه'),
      field('rg-ph-applicant-birth-date', 'تاریخ تولد متقاضی / صاحب امضای مجاز', 'text', 'مطابق مدرک هویتی'),
      field('rg-ph-residential-address', 'آدرس محل سکونت متقاضی', 'textarea', 'نشانی کامل محل سکونت', null, {rows:2}),
      field('rg-ph-business-address', 'نشانی محل کار / واحد', 'textarea', 'نشانی دقیق محل فعالیت', null, {rows:2}),
      field('rg-ph-applicant-father', 'نام پدر متقاضی', 'text', 'مطابق شناسنامه'),
      field('rg-ph-education', 'مدرک تحصیلی متقاضی / مؤسس', 'text', 'مقطع تحصیلی'),
      field('rg-ph-major', 'رشته تحصیلی متقاضی / مؤسس', 'text', 'مطابق دانشنامه'),
      field('rg-ph-unit-manager', 'نام مدیر واحد', 'text', 'مطابق فرم بازدید'),
      field('rg-ph-unit-license-date', 'تاریخ اخذ مجوز واحد', 'text', 'مطابق مجوز'),
      field('rg-ph-unit-address', 'نشانی واحد', 'textarea', 'نشانی محل واحد', null, {rows:2}),
      field('rg-ph-unit-phone', 'تلفن واحد', 'text', 'شماره تماس محل فعالیت'),
      field('rg-ph-unit-postal-code', 'کد پستی واحد', 'text', '۱۰ رقم'),
      field('rg-ph-inspector-name', 'نام و نام خانوادگی کارشناس بازدیدکننده', 'text', 'مطابق گزارش بازدید'),
      field('rg-ph-inspector-father', 'نام پدر کارشناس بازدیدکننده', 'text', 'مطابق مشخصات کارشناس'),
      field('rg-ph-inspector-degree', 'رشته تحصیلی کارشناس بازدیدکننده', 'text', 'مطابق مدرک تحصیلی'),
      field('rg-ph-inspector-membership', 'شماره نظام مهندسی / عضویت کارشناس', 'text', 'شماره درج‌شده در فرم بازدید'),
      field('rg-ph-inspector-work-address', 'نشانی و تلفن محل کار کارشناس', 'textarea', 'مشخصات تماس کارشناس', null, {rows:2}),
      field('rg-ph-staff-doctorate', 'تعداد کارکنان دارای مدرک دکترا', 'number', 'تعداد'),
      field('rg-ph-staff-postdoc', 'تعداد کارکنان دارای مدرک فوق‌لیسانس', 'number', 'تعداد'),
      field('rg-ph-staff-masters', 'تعداد کارکنان دارای مدرک لیسانس', 'number', 'تعداد'),
      field('rg-ph-staff-bachelors', 'تعداد کارکنان دارای مدرک فوق‌دیپلم', 'number', 'تعداد'),
      field('rg-ph-staff-diploma', 'تعداد کارکنان دارای مدرک دیپلم', 'number', 'تعداد'),
      field('rg-ph-staff-under-diploma', 'تعداد کارکنان زیر دیپلم', 'number', 'تعداد'),
      field('rg-ph-lab-equipment', 'امکانات آزمایشگاهی / کارگاهی', 'textarea', 'فهرست تجهیزات و امکانات مرتبط', null, {rows:2}),
      field('rg-ph-it-equipment', 'پایگاه اطلاعاتی و تجهیزات رایانه‌ای', 'textarea', 'شرح امکانات و سامانه‌ها', null, {rows:2}),
      field('rg-ph-inspection', 'نتیجه / نکات بازدید کارشناس', 'textarea', 'خلاصه مشاهده و موارد نیازمند اصلاح', null, {rows:3}),
      field('rg-ph-applicant-pledge-status', 'وضعیت تعهد محضری متقاضی / مؤسس (فرم ۵)', 'select', '', ['شامل این نوع واحد نیست / بررسی نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-ph-technical-pledge-status', 'وضعیت تعهد محضری مسئول فنی (فرم ۶)', 'select', '', ['شامل این نوع واحد نیست / بررسی نشده','درخواست شده','ارائه شده','تأیید / دریافت شده','نیازمند اصلاح']),
      field('rg-ph-technical-license-number', 'شماره پروانه اشتغال مسئول فنی (فرم ۲۲)', 'text', 'شماره روی پروانه اشتغال'),
      field('rg-ph-technical-license-date', 'تاریخ صدور پروانه اشتغال مسئول فنی', 'text', 'تاریخ درج‌شده روی پروانه'),
      field('rg-ph-visit-date', 'تاریخ بازدید کارشناسی', 'text', 'تاریخ بازدید و تکمیل فرم ۴')
    ].join('');

    return '<section id="' + PANEL_ID + '" class="card-clean nrc-card">' +
      '<div class="nrc-head"><div><strong>⚖️ اطلاعات تخصصی پرونده بر اساس نظام صدور مجوز</strong>' +
      '<small id="nrc-group-title"></small></div>' +
      '<span class="nrc-source-badge">مبتنی بر اسناد ارسالی</span></div>' +
      '<div class="nrc-source-note" id="nrc-source-note"></div>' +
      '<div class="nrc-grid nrc-common">' + common + '</div>' +
      '<div id="nrc-group-greenhouse" data-rg-group="GREENHOUSE_MUSHROOM"><h5>اطلاعات ویژه گلخانه و قارچ</h5><div class="nrc-grid">' + greenhouse + '</div></div>' +
      '<div id="nrc-group-livestock" data-rg-group="LIVESTOCK_POULTRY_FISHERIES"><h5>اطلاعات ویژه دام، طیور و شیلات</h5><div class="nrc-grid">' + livestock + '</div></div>' +
      '<div id="nrc-group-plant" data-rg-group="CLINIC_PHARMACY"><h5>اطلاعات ویژه واحد گیاه‌پزشکی</h5><div class="nrc-grid">' + plant + '</div></div>' +
      '<div class="nrc-estimate-box"><div><b>برآورد محاسباتی داخلی سامانه</b><small>ضرایب ACT_SPECS قانون محسوب نمی‌شوند؛ مقدار مساحت، آب و سازه باید با مدرک و ضابطه معتبر کنترل شود.</small></div>' +
      '<div id="nrc-estimate-values">پس از انتخاب فعالیت و ظرفیت، فقط برآورد داخلی نمایش داده می‌شود.</div>' +
      '<button type="button" class="nrc-estimate-btn" id="nrc-apply-estimate">درج برآورد داخلی در فیلدهای فرم</button></div>' +
      '<div class="nrc-footnote">اطلاعات این بخش همراه پرونده ذخیره می‌شود. اسناد گیاه‌پزشکی بررسی‌شده مربوط به ۱۳۹۳ و نظام دامپروری بررسی‌شده مربوط به ۱۳۸۶ است؛ این تاریخ‌ها به‌تنهایی اعتبار جاری مقررات را اثبات نمی‌کنند.</div>' +
      '</section>';
  }

  function buildStageOptions(group, selected) {
    var config = groupConfig(group);
    var select = byId('rg-request-stage');
    if (!select) return;
    var current = selected || select.value;
    select.innerHTML = '';
    config.stages.forEach(function (stage) {
      var option = document.createElement('option');
      option.value = stage;
      option.textContent = stage;
      select.appendChild(option);
    });
    if (config.stages.indexOf(current) >= 0) select.value = current;
  }

  function updateVisibility(group) {
    var panels = document.querySelectorAll('#' + PANEL_ID + ' [data-rg-group]');
    for (var i = 0; i < panels.length; i++) {
      panels[i].hidden = panels[i].getAttribute('data-rg-group') !== group;
    }
    var stage = (byId('rg-request-stage') || {}).value || '';
    var isTransfer = stage.indexOf('انتقال') !== -1;
    var transfer = byId('rg-ls-transfer-details');
    if (transfer) {
      var wrap = transfer.closest('label');
      if (wrap) wrap.hidden = !isTransfer;
    }
    ['rg-ls-transfer-from','rg-ls-transfer-to'].forEach(function (id) {
      var input = byId(id);
      if (input && input.closest('label')) input.closest('label').hidden = !isTransfer;
    });
    var prevSection = ['rg-previous-license-number','rg-previous-license-type','rg-previous-license-date','rg-previous-license-expiry'];
    var showPrevious = stage !== 'موافقت اصولی' && stage !== 'پروانه تأسیس';
    prevSection.forEach(function (id) {
      var input = byId(id);
      if (input && input.closest('label')) input.closest('label').hidden = !showPrevious;
    });
    var ghChange = byId('rg-gh-change-type');
    if (ghChange && ghChange.closest('label')) {
      ghChange.closest('label').hidden = !(/اصلاح|تغییر|توسعه/.test(stage));
    }
  }

  function render(c) {
    c = c || getActive();
    if (!c) return;
    var host = byId('sub-info');
    if (!host) return;
    var panel = byId(PANEL_ID);
    if (!panel) {
      var legal = byId('c-legal-extra-fields');
      if (legal && legal.parentNode) legal.insertAdjacentHTML('afterend', buildMarkup());
      panel = byId(PANEL_ID);
      if (!panel) return;
      var groupSelect = byId('c-main-group');
      if (groupSelect) groupSelect.addEventListener('change', function () {
        var current = getActive();
        var pending = collect();
        if (current && pending) current.regulatoryProfile = pending;
        render(current);
      });
      var stageSelect = byId('rg-request-stage');
      if (stageSelect) stageSelect.addEventListener('change', function () {
        updateVisibility(getGroup());
        if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
      });
      var unitTypeField = byId('rg-ph-unit-type');
      if (unitTypeField) unitTypeField.addEventListener('change', function () {
        if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
      });
      var estimateBtn = byId('nrc-apply-estimate');
      if (estimateBtn) estimateBtn.addEventListener('click', applyInternalEstimate);
    }
    var group = String((byId('c-main-group') || {}).value || c.mainGroup || getGroup());
    var config = groupConfig(group);
    var profile = ensureProfile(c);
    byId('nrc-group-title').textContent = config.title;
    byId('nrc-source-note').textContent = config.source + ' — ' + config.warning;

    var previousStage = profile['rg-request-stage'] || '';
    buildStageOptions(group, previousStage);
    var inputs = panel.querySelectorAll('[data-rg]');
    for (var i = 0; i < inputs.length; i++) {
      var key = inputs[i].getAttribute('data-rg');
      var value = profile[key];
      if (inputs[i].type === 'checkbox') inputs[i].checked = Boolean(value);
      else if (value !== undefined && value !== null) inputs[i].value = String(value);
      else if (inputs[i].tagName === 'SELECT' && inputs[i].options.length) inputs[i].selectedIndex = 0;
      else inputs[i].value = '';
    }
    if (config.stages.indexOf(byId('rg-request-stage').value) < 0) {
      var defaultStage = config.stages.filter(function(x){return x === 'موافقت اصولی' || x === 'پروانه تأسیس';})[0] || config.stages[0];
      byId('rg-request-stage').value = defaultStage;
    }
    if (group === 'CLINIC_PHARMACY') {
      var unitField = byId('rg-ph-unit-type');
      if (unitField) {
        var currentActivityKey = (byId('c-act-type') || {}).value || c.actType;
        unitField.value = PLANT_ACTIVITY_TO_UNIT[currentActivityKey] || profile['rg-ph-unit-type'] || '';
      }
    }
    updateVisibility(group);
    updateInternalEstimate();
    if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
  }

  function collect() {
    var panel = byId(PANEL_ID);
    if (!panel) return null;
    var values = {};
    var inputs = panel.querySelectorAll('[data-rg]');
    for (var i = 0; i < inputs.length; i++) {
      var key = inputs[i].getAttribute('data-rg');
      values[key] = inputs[i].type === 'checkbox' ? inputs[i].checked : String(inputs[i].value || '').trim();
    }
    values.updatedAt = new Date().toISOString();
    values.group = getGroup();
    var currentProfile = ensureProfile(getActive());
    if (currentProfile.internalEstimate) values.internalEstimate = currentProfile.internalEstimate;
    values.sourceNote = groupConfig(values.group).source;
    return values;
  }

  function updateInternalEstimate() {
    var target = byId('nrc-estimate-values');
    if (!target) return;
    var act = byId('c-act-type');
    var countInput = byId('c-count');
    var specs = window.ACT_SPECS || {};
    var spec = specs[act ? act.value : ''];
    var count = countInput ? Number(String(countInput.value || '').replace(/[^\d.]/g,'')) : 0;
    var applyButton = byId('nrc-apply-estimate');
    if (!spec || !(count > 0)) {
      target.textContent = 'برای نمایش برآورد داخلی، نوع فعالیت و ظرفیت را انتخاب کنید.';
      target.removeAttribute('data-estimate');
      if (applyButton) applyButton.hidden = true;
      return;
    }
    var water = Math.round(count * Number(spec.water || 0));
    var land = Math.max(Number(spec.minL || 0), Math.round(count * Number(spec.land || 0)));
    var roof = Math.round(count * Number(spec.roof || 0));
    var open = Math.round(count * Number(spec.open || 0));
    var hasEstimate = water > 0 || land > 0 || roof > 0 || open > 0;
    if (!hasEstimate) {
      target.textContent = 'برای این نوع فعالیت در بانک ضرایب داخلی سامانه برآورد عددی تعریف نشده است؛ مقدار قانونی یا فنی از اینجا استنتاج نمی‌شود.';
      target.removeAttribute('data-estimate');
      if (applyButton) applyButton.hidden = true;
      return;
    }
    if (applyButton) applyButton.hidden = false;
    target.textContent = 'زمین: ' + toFa(land) + ' مترمربع · آب: ' + toFa(water) +
      ' لیتر/شبانه‌روز · مسقف: ' + toFa(roof) + ' مترمربع · محوطه: ' + toFa(open) + ' مترمربع';
    target.setAttribute('data-estimate', JSON.stringify({land:land,water:water,roof:roof,open:open}));
  }

  function applyInternalEstimate() {
    updateInternalEstimate();
    var target = byId('nrc-estimate-values');
    if (!target) return;
    var raw = target.getAttribute('data-estimate');
    if (!raw) {
      if (typeof window.showToastMsg === 'function') window.showToastMsg('برای این فعالیت برآورد داخلی قابل محاسبه نیست.', true);
      return;
    }
    var estimate;
    try { estimate = JSON.parse(raw); } catch (e) { return; }
    var message = 'این مقادیر صرفاً برآورد داخلی بر اساس ضرایب ACT_SPECS هستند و حکم یا حدنصاب قانونی محسوب نمی‌شوند. آیا آن‌ها را در فیلدهای مساحت، آب و تفکیک مسقف/محوطه درج می‌کنید؟';
    if (!confirm(message)) return;
    if (byId('c-land')) byId('c-land').value = toFa(estimate.land);
    if (byId('c-water')) byId('c-water').value = toFa(estimate.water);
    if (byId('c-subarea')) byId('c-subarea').value = 'مسقف: ' + toFa(estimate.roof) + ' م.م | محوطه: ' + toFa(estimate.open) + ' م.م';
    var c = getActive();
    var profile = ensureProfile(c);
    profile.internalEstimate = {
      appliedAt: new Date().toISOString(),
      actType: byId('c-act-type') ? byId('c-act-type').value : '',
      count: byId('c-count') ? byId('c-count').value : '',
      values: estimate,
      basis: 'ACT_SPECS داخلی سامانه؛ فاقد ارزش به‌عنوان الزام قانونی'
    };
    if (typeof window.showToastMsg === 'function') window.showToastMsg('برآورد داخلی درج شد. پس از تطبیق با مدارک و ضوابط، ذخیره پرونده را بزنید.');
  }

  function bindCaseChanges() {
    var activitySelect = byId('c-act-type');
    var unitSelect = byId('rg-ph-unit-type');
    if (activitySelect && activitySelect.dataset.plantUnitBound !== '1') {
      activitySelect.dataset.plantUnitBound = '1';
      activitySelect.addEventListener('change', function() {
        var currentGroup = getGroup();
        if (currentGroup === 'CLINIC_PHARMACY' && unitSelect) {
          unitSelect.value = PLANT_ACTIVITY_TO_UNIT[activitySelect.value] || '';
        }
        if (typeof window.renderActiveCaseDocsChecklist === 'function') window.renderActiveCaseDocsChecklist();
      });
    }
    if (unitSelect && unitSelect.dataset.activityBound !== '1') {
      unitSelect.dataset.activityBound = '1';
      unitSelect.addEventListener('change', function() {
        var mappedActivity = PLANT_UNIT_TO_ACTIVITY[unitSelect.value];
        if (mappedActivity && activitySelect && activitySelect.value !== mappedActivity) {
          activitySelect.value = mappedActivity;
          activitySelect.dispatchEvent(new Event('change', { bubbles:true }));
        } else if (typeof window.renderActiveCaseDocsChecklist === 'function') {
          window.renderActiveCaseDocsChecklist();
        }
      });
    }
    ['c-main-group','c-act-type','c-count'].forEach(function(id) {
      var el = byId(id);
      if (el && el.dataset.nrcBound !== '1') {
        el.dataset.nrcBound = '1';
        el.addEventListener('change', updateInternalEstimate);
        el.addEventListener('input', updateInternalEstimate);
      }
    });
  }

  window.renderNezamRegulatoryCasePanel = function(c) { render(c); bindCaseChanges(); };
  window.collectNezamRegulatoryProfileFromForm = collect;
  window.updateNezamRegulatoryCaseEstimate = updateInternalEstimate;

  function init() {
    ensureStyles();
    var c = getActive();
    if (c) render(c);
    bindCaseChanges();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();