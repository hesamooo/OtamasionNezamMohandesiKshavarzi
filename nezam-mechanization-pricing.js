/* مرکز ۶۳۶ خفر | نرخ‌گذاری و قیمت‌گذاری خدمات مکانیزاسیون کشاورزی
 * نرخ‌های اولیه از منابع اینترنتی ایران گردآوری شده‌اند.
 * ارقام منطقه‌ای هستند و به‌عنوان تعرفه مصوب خفر معرفی نمی‌شوند.
 * داده این ماژول با کلید nezam636_ در نسخه اصلی Google Drive ذخیره می‌شود.
 */
(function () {
  'use strict';
  if (window.__nezam636MechanizationPricingLoaded) return;
  window.__nezam636MechanizationPricingLoaded = true;

  var STORE_KEY = 'nezam636_mechanization_pricing_v1';
  var root = null;
  var saveTimer = null;
  var state = null;

  var SOURCES = [
    {
      id: 'koohdasht',
      title: 'نرخ خدمات مکانیزاسیون شهرستان کوهدشت',
      region: 'کوهدشت، لرستان',
      date: 'سال زراعی ۱۴۰۵–۱۴۰۶',
      note: 'نرخ‌نامه منتشرشده منطقه‌ای؛ برای مقایسه با خفر، نه تعرفه خفر',
      url: 'https://xn--r1a.website/s/kashkanews?before=78718',
      reliability: 'متوسط'
    },
    {
      id: 'charousa',
      title: 'صورتجلسه تعیین نرخ خدمات تراکتور بخش چاروسا',
      region: 'چاروسا، کهگیلویه و بویراحمد',
      date: '۱۴۰۵/۰۹/۰۱',
      note: 'گزارش جلسه با حضور جهاد کشاورزی، بخشداری، کشاورزان و تراکتورداران',
      url: 'https://aramsh69ir.blogfa.com/post/446',
      reliability: 'متوسط'
    },
    {
      id: 'taybad',
      title: 'نرخ ادوات کشاورزی دشت‌های کرات، پلبند و خیرآباد',
      region: 'تایباد، خراسان رضوی',
      date: 'تاریخ انتشار در متن منبع مشخص نیست',
      note: 'برای مقایسه؛ تا زمان تأیید تاریخ و اعتبار، نرخ‌ها غیرفعال‌اند',
      url: 'https://t.me/s/taybadonline/184708',
      reliability: 'پایین'
    },
    {
      id: 'pistachio',
      title: 'گزارش هزینه تولید پسته محصول ۱۴۰۴',
      region: 'ایران، گزارش هزینه تولید',
      date: 'پاییز ۱۴۰۴',
      note: 'مرجع تاریخی هزینه ماشین‌ساعت؛ تعرفه جاری خدمات نیست',
      url: 'https://www.iranpistachio.org/fa/images/amar/Cost_of_Production/%D9%87%D8%B2%DB%8C%D9%86%D9%87_%D8%AA%D9%88%D9%84%DB%8C%D8%AF_%D9%BE%D8%B3%D8%AA%D9%87_%D9%85%D8%AD%D8%B5%D9%88%D9%84_1404.pdf',
      reliability: 'متوسط، تاریخی'
    }
  ];

  function defaults() {
    return {
      version: 1,
      region: 'خفر، استان فارس',
      checkedAt: '۱۴۰۵/۰۹/۰۸',
      updatedAt: '',
      rates: [
        { id:'plough-ha', title:'شخم با گاوآهن برگرداندار', group:'آماده‌سازی زمین', unit:'هکتار', rate:2500000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'plough-hour-k', title:'شخم با گاوآهن برگرداندار (ساعتی)', group:'آماده‌سازی زمین', unit:'ساعت', rate:800000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'plough-hour-c', title:'شخم‌زنی تراکتور (ساعتی)', group:'آماده‌سازی زمین', unit:'ساعت', rate:2500000, region:'چاروسا', date:'۱۴۰۵/۰۹/۰۱', sourceId:'charousa', active:true, custom:false },
        { id:'disc-ha', title:'دیسک', group:'آماده‌سازی زمین', unit:'هکتار', rate:1700000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'deep-ha', title:'عمیق‌کار / زیرشکن', group:'خاک‌ورزی', unit:'هکتار', rate:1600000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'line-seed-ha', title:'خطی‌کار', group:'کاشت', unit:'هکتار', rate:1700000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'fine-seed-ha', title:'ریزدانه‌کار', group:'کاشت', unit:'هکتار', rate:3000000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'duckfoot-ha', title:'پنجه‌غازی', group:'وجین و داشت', unit:'هکتار', rate:1300000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'fertilizer-bag', title:'کودپاش سانتریفیوژ', group:'کودپاشی', unit:'کیسه', rate:150000, region:'کوهدشت', date:'۱۴۰۵–۱۴۰۶', sourceId:'koohdasht', active:true, custom:false },
        { id:'spray-ha', title:'سم‌پاشی زراعی تراکتوری', group:'سم‌پاشی', unit:'هکتار', rate:0, region:'خفر، فارس', date:'نیازمند استعلام محلی', sourceId:'', active:false, custom:false },
        { id:'spray-tank', title:'سم‌پاشی با تانکر ۲۰۰۰ لیتری', group:'سم‌پاشی', unit:'تانکر', rate:500000, region:'تایباد', date:'تاریخ نامشخص', sourceId:'taybad', active:false, custom:false },
        { id:'spray-hour-old', title:'محلول‌پاشی (ماشین‌ساعت؛ مرجع تاریخی)', group:'سم‌پاشی', unit:'ساعت', rate:500000, region:'گزارش هزینه تولید پسته', date:'پاییز ۱۴۰۴', sourceId:'pistachio', active:false, custom:false }
      ],
      calc: {
        operationId:'plough-ha', mode:'market', quantity:1, passes:1, marketUnitRate:2500000,
        soilFactor:1, slopeFactor:1, shapeFactor:1, regionFactor:1,
        minimumFee:0, distanceKm:0, transportPerKm:0, transportFixed:0, discountPct:0,
        fuelLitersHour:0, dieselPrice:0, operatorHour:0, tractorHour:0, implementHour:0,
        repairHour:0, overheadHour:0, productivity:0, profitPct:15
      }
    };
  }

  function fa(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString('fa-IR', { maximumFractionDigits: 2 }) : '۰';
  }
  function money(value) { return fa(Math.round(Number(value) || 0)) + ' تومان'; }
  function num(value) {
    var s = String(value == null ? '' : value)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[٬,،\s]/g, '');
    var v = Number(s);
    return Number.isFinite(v) ? v : 0;
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function findRate(id) {
    return state.rates.find(function (r) { return r.id === id; }) || state.rates[0];
  }
  function getSource(id) {
    return SOURCES.find(function (s) { return s.id === id; }) || null;
  }
  function readState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.rates) || !parsed.calc) return null;
      var base = defaults();
      parsed.calc = Object.assign(base.calc, parsed.calc);
      parsed.rates = parsed.rates.filter(function (r) { return r && r.id && r.title; });
      if (!parsed.rates.length) parsed.rates = base.rates;
      return Object.assign(base, parsed);
    } catch (e) {
      console.warn('Mechanization pricing data could not be read:', e);
      return null;
    }
  }
  function persistNow() {
    if (!state) return;
    state.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      setStatus('تغییرات ثبت شد؛ همگام‌سازی Google Drive در صف قرار گرفت.', 'success');
    } catch (e) {
      setStatus('ذخیره اطلاعات نرخ‌ها ناموفق بود؛ فضای مرورگر را بررسی کنید.', 'error');
    }
  }
  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persistNow, 650);
  }
  function setStatus(message, kind) {
    var el = document.getElementById('mpr-save-status');
    if (!el) return;
    el.textContent = message;
    el.className = 'mpr-status ' + (kind || '');
  }
  function addStyles() {
    if (document.getElementById('nezam-mech-pricing-style')) return;
    var style = document.createElement('style');
    style.id = 'nezam-mech-pricing-style';
    style.textContent =
      '#nezam-mech-pricing-root{color:#24372c}' +
      '#nezam-mech-pricing-root .mpr-card{background:#fff;border:1px solid #e0e9e2;border-radius:16px;padding:16px;box-shadow:0 5px 18px rgba(31,67,44,.045);margin-bottom:14px}' +
      '#nezam-mech-pricing-root .mpr-hero{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;padding:16px;border-radius:17px;background:linear-gradient(115deg,#173e2c,#2e6e4a);color:#fff;margin-bottom:14px}' +
      '#nezam-mech-pricing-root .mpr-hero h2{font-size:1.16rem;margin:0 0 5px;font-weight:800}' +
      '#nezam-mech-pricing-root .mpr-hero p{margin:0;color:#e3efe5;font-size:.81rem;line-height:1.9;max-width:780px}' +
      '#nezam-mech-pricing-root .mpr-actions{display:flex;flex-wrap:wrap;gap:7px}' +
      '#nezam-mech-pricing-root .mpr-top-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin:12px 0}' +
      '#nezam-mech-pricing-root .mpr-kpi{padding:12px;border:1px solid #e4ece5;border-radius:13px;background:linear-gradient(140deg,#fff,#f7faf7);min-width:0}' +
      '#nezam-mech-pricing-root .mpr-kpi small{display:block;color:#6b7b70;font-weight:700;margin-bottom:4px}' +
      '#nezam-mech-pricing-root .mpr-kpi strong{display:block;color:#245a3a;font-size:1.05rem;overflow-wrap:anywhere}' +
      '#nezam-mech-pricing-root .mpr-grid{display:grid;grid-template-columns:minmax(0,1.12fr) minmax(300px,.88fr);gap:14px;align-items:start}' +
      '#nezam-mech-pricing-root .mpr-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
      '#nezam-mech-pricing-root .mpr-field{min-width:0}' +
      '#nezam-mech-pricing-root .mpr-field label{display:block;font-size:.78rem;margin-bottom:4px;color:#506657;font-weight:700}' +
      '#nezam-mech-pricing-root .mpr-field input,#nezam-mech-pricing-root .mpr-field select{width:100%;min-height:39px;border:1px solid #d5e1d8;border-radius:9px;padding:7px 9px;background:#fff;color:#20392a;font-size:.84rem}' +
      '#nezam-mech-pricing-root .mpr-field input:focus,#nezam-mech-pricing-root .mpr-field select:focus{outline:2px solid #a7cfb2;border-color:#528b61}' +
      '#nezam-mech-pricing-root .mpr-section-title{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap;padding-bottom:9px;margin-bottom:12px;border-bottom:1px solid #e8eee9;color:#235a39;font-weight:800}' +
      '#nezam-mech-pricing-root .mpr-section-title small{font-weight:500;color:#78877c}' +
      '#nezam-mech-pricing-root .mpr-note{padding:10px 12px;border-radius:11px;background:#fff8e9;border:1px solid #f0dfb3;color:#76551c;font-size:.77rem;line-height:1.9;margin:10px 0}' +
      '#nezam-mech-pricing-root .mpr-result{border:1px solid #dbe9df;background:linear-gradient(145deg,#f7fbf7,#fff);border-radius:14px;padding:14px}' +
      '#nezam-mech-pricing-root .mpr-total{font-size:1.55rem;font-weight:900;color:#1f6b41;margin:3px 0 9px;overflow-wrap:anywhere}' +
      '#nezam-mech-pricing-root .mpr-breakdown{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-top:10px}' +
      '#nezam-mech-pricing-root .mpr-breakdown div{background:#fff;border:1px solid #e5eee7;border-radius:10px;padding:8px;font-size:.76rem}' +
      '#nezam-mech-pricing-root .mpr-breakdown b{display:block;color:#2c6542;margin-top:2px}' +
      '#nezam-mech-pricing-root .mpr-status{font-size:.76rem;padding:7px 10px;border-radius:9px;background:#f1f5f2;color:#506657}' +
      '#nezam-mech-pricing-root .mpr-status.success{background:#edf8ef;color:#26603a}' +
      '#nezam-mech-pricing-root .mpr-status.error{background:#fff0ee;color:#a33d32}' +
      '#nezam-mech-pricing-root .mpr-table-wrap{overflow:auto;border:1px solid #e3ebe5;border-radius:12px}' +
      '#nezam-mech-pricing-root table{width:100%;border-collapse:collapse;min-width:780px;font-size:.77rem}' +
      '#nezam-mech-pricing-root th{background:#eff6f0;color:#285d3e;text-align:right;white-space:nowrap;padding:9px;border-bottom:1px solid #dce8df}' +
      '#nezam-mech-pricing-root td{padding:8px;border-bottom:1px solid #edf2ee;vertical-align:middle}' +
      '#nezam-mech-pricing-root tbody tr:nth-child(even){background:#fbfdfb}' +
      '#nezam-mech-pricing-root td input[type=number]{width:120px;max-width:100%;border:1px solid #d8e3da;border-radius:7px;padding:6px;min-height:32px}' +
      '#nezam-mech-pricing-root .mpr-tag{display:inline-block;padding:3px 7px;border-radius:20px;background:#edf5ef;color:#326344;font-size:.7rem;white-space:nowrap}' +
      '#nezam-mech-pricing-root .mpr-tag.warn{background:#fff3dc;color:#875b15}' +
      '#nezam-mech-pricing-root .mpr-source{padding:10px 0;border-bottom:1px solid #edf1ed;display:flex;justify-content:space-between;gap:12px;align-items:flex-start}' +
      '#nezam-mech-pricing-root .mpr-source:last-child{border-bottom:0}' +
      '#nezam-mech-pricing-root .mpr-source a{color:#2e6b49;text-decoration:none;font-weight:700;white-space:nowrap}' +
      '#nezam-mech-pricing-root .mpr-source a:hover{text-decoration:underline}' +
      '#nezam-mech-pricing-root .mpr-muted{font-size:.74rem;color:#718075;line-height:1.8}' +
      '#nezam-mech-pricing-root .mpr-cost-panel{background:#f8fbf8;border:1px dashed #cbdccc;padding:12px;border-radius:12px;margin-top:12px}' +
      '#nezam-mech-pricing-root .mpr-cost-panel[hidden]{display:none!important}' +
      '@media(max-width:900px){#nezam-mech-pricing-root .mpr-grid{grid-template-columns:1fr}#nezam-mech-pricing-root .mpr-top-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
      '@media(max-width:560px){#nezam-mech-pricing-root .mpr-fields{grid-template-columns:1fr}#nezam-mech-pricing-root .mpr-hero{padding:13px}#nezam-mech-pricing-root .mpr-card{padding:12px}#nezam-mech-pricing-root .mpr-total{font-size:1.25rem}}' +
      '@media print{body *{visibility:hidden!important}#pane-mechanization,#pane-mechanization *{visibility:visible!important}#pane-mechanization{position:absolute!important;inset:0!important;width:100%!important}#nezam-mech-pricing-root .mpr-hero,#nezam-mech-pricing-root .mpr-actions,#nezam-mech-pricing-root .no-print{display:none!important}#nezam-mech-pricing-root .mpr-card{box-shadow:none!important;break-inside:avoid}#nezam-mech-pricing-root .mpr-grid{display:block!important}}';
    document.head.appendChild(style);
  }

  function field(label, key, value, suffix, step) {
    return '<div class="mpr-field"><label for="mpr-' + key + '">' + label + '</label><div style="position:relative"><input id="mpr-' + key + '" type="number" min="0" step="' + (step || '1') + '" data-field="' + key + '" value="' + esc(value) + '">' +
      (suffix ? '<small style="position:absolute;left:9px;top:10px;color:#809086;font-size:.68rem">' + suffix + '</small>' : '') + '</div></div>';
  }
  function selectField(label, key, options, value) {
    var html = '<div class="mpr-field"><label for="mpr-' + key + '">' + label + '</label><select id="mpr-' + key + '" data-field="' + key + '">';
    options.forEach(function (o) {
      html += '<option value="' + esc(o.value) + '"' + (String(o.value) === String(value) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    });
    return html + '</select></div>';
  }
  function operationOptions() {
    return state.rates.map(function (r) {
      return { value:r.id, label:r.title + ' — ' + r.unit + (r.region ? ' (' + r.region + ')' : '') };
    });
  }

  function renderRateTable() {
    var holder = document.getElementById('mpr-rate-table');
    if (!holder) return;
    var rows = state.rates.map(function (r) {
      var src = getSource(r.sourceId);
      var confidence = src ? src.reliability : (r.custom ? 'نرخ ثبت‌شده مرکز' : 'نیازمند بررسی');
      return '<tr>' +
        '<td><b>' + esc(r.title) + '</b><div class="mpr-muted">' + esc(r.group || 'سایر') + ' | ' + esc(r.region || '—') + ' | ' + esc(r.date || '—') + '</div></td>' +
        '<td>' + esc(r.unit) + '</td>' +
        '<td><input type="number" min="0" step="1000" data-rate-id="' + esc(r.id) + '" data-rate-field="rate" value="' + esc(r.rate) + '" aria-label="قیمت ' + esc(r.title) + '"></td>' +
        '<td><label style="display:flex;align-items:center;gap:5px;font-size:.74rem"><input type="checkbox" data-rate-id="' + esc(r.id) + '" data-rate-field="active"' + (r.active ? ' checked' : '') + '> معتبر برای محاسبه</label></td>' +
        '<td><span class="mpr-tag' + (confidence.indexOf('پایین') >= 0 || confidence.indexOf('نیازمند') >= 0 ? ' warn' : '') + '">' + esc(confidence) + '</span></td>' +
        '<td>' + (src ? '<a href="' + esc(src.url) + '" target="_blank" rel="noopener">مشاهده منبع ↗</a>' : (r.custom ? 'ثبت مرکز' : 'بدون منبع')) +
        (r.custom ? ' <button type="button" class="btn btn-sm btn-outline-danger" data-action="delete-rate" data-id="' + esc(r.id) + '">حذف</button>' : '') + '</td>' +
      '</tr>';
    }).join('');
    holder.innerHTML = '<div class="mpr-table-wrap"><table><thead><tr><th>عملیات / منطقه و تاریخ</th><th>واحد</th><th>نرخ (تومان)</th><th>وضعیت</th><th>اعتبار منبع</th><th>منبع / مدیریت</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function renderSources() {
    var holder = document.getElementById('mpr-sources');
    if (!holder) return;
    holder.innerHTML = SOURCES.map(function (s) {
      return '<div class="mpr-source"><div><b>' + esc(s.title) + '</b><div class="mpr-muted">' + esc(s.region) + ' | ' + esc(s.date) + ' | اعتبار: ' + esc(s.reliability) + '</div><div class="mpr-muted">' + esc(s.note) + '</div></div><a href="' + esc(s.url) + '" target="_blank" rel="noopener">بازکردن ↗</a></div>';
    }).join('');
  }

  function renderCalculator() {
    var holder = document.getElementById('mpr-calculator');
    if (!holder) return;
    var c = state.calc;
    var op = findRate(c.operationId);
    if (!op) return;
    var modeOptions = [
      {value:'market',label:'استفاده از نرخ مرجع / نرخ محلی'},
      {value:'cost',label:'محاسبه از بهای تمام‌شده ماشین'}
    ];
    var html = '<div class="mpr-fields">' +
      selectField('نوع عملیات', 'operationId', operationOptions(), c.operationId) +
      selectField('روش قیمت‌گذاری', 'mode', modeOptions, c.mode) +
      field('مقدار کار / مساحت', 'quantity', c.quantity, op.unit, '0.01') +
      field('تعداد دفعات اجرای عملیات', 'passes', c.passes, 'مرتبه', '1') +
      (c.mode === 'market' ? field('نرخ پایه هر ' + esc(op.unit), 'marketUnitRate', c.marketUnitRate, 'تومان', '1000') : '') +
      selectField('بافت خاک', 'soilFactor', [{value:0.9,label:'سبک (ضریب ۰٫۹)'},{value:1,label:'متوسط (ضریب ۱)'},{value:1.15,label:'سنگین (ضریب ۱٫۱۵)'},{value:1.3,label:'بسیار سنگین (ضریب ۱٫۳)'}], c.soilFactor) +
      selectField('شیب زمین', 'slopeFactor', [{value:1,label:'هموار (۱)'},{value:1.1,label:'شیب ملایم (۱٫۱)'},{value:1.2,label:'شیب متوسط (۱٫۲)'},{value:1.35,label:'شیب زیاد (۱٫۳۵)'}], c.slopeFactor) +
      selectField('شکل و پراکندگی قطعه', 'shapeFactor', [{value:1,label:'یکپارچه و منظم (۱)'},{value:1.1,label:'نامنظم (۱٫۱)'},{value:1.2,label:'چندقطعه / پراکنده (۱٫۲)'}], c.shapeFactor) +
      field('ضریب تعدیل محلی خفر', 'regionFactor', c.regionFactor, 'قابل تنظیم', '0.01') +
      field('حداقل دستمزد / حداقل فاکتور', 'minimumFee', c.minimumFee, 'تومان', '1000') +
      field('مسافت رفت‌وبرگشت', 'distanceKm', c.distanceKm, 'کیلومتر', '0.1') +
      field('هزینه حمل به‌ازای هر کیلومتر', 'transportPerKm', c.transportPerKm, 'تومان', '1000') +
      field('هزینه ثابت رفت‌وآمد', 'transportFixed', c.transportFixed, 'تومان', '1000') +
      field('تخفیف توافقی', 'discountPct', c.discountPct, 'درصد', '0.5') +
      '</div>';
    if (c.mode === 'cost') {
      html += '<div class="mpr-cost-panel"><div class="mpr-section-title">مدل بهای تمام‌شده <small>همه مبالغ را به تومان وارد کنید</small></div>' +
        '<div class="mpr-fields">' +
        field('مصرف گازوئیل در ساعت', 'fuelLitersHour', c.fuelLitersHour, 'لیتر/ساعت', '0.1') +
        field('قیمت هر لیتر گازوئیل', 'dieselPrice', c.dieselPrice, 'تومان', '100') +
        field('دستمزد راننده در ساعت', 'operatorHour', c.operatorHour, 'تومان', '1000') +
        field('هزینه استهلاک تراکتور در ساعت', 'tractorHour', c.tractorHour, 'تومان', '1000') +
        field('هزینه ادوات در ساعت', 'implementHour', c.implementHour, 'تومان', '1000') +
        field('تعمیر و نگهداری در ساعت', 'repairHour', c.repairHour, 'تومان', '1000') +
        field('هزینه سربار در ساعت', 'overheadHour', c.overheadHour, 'تومان', '1000') +
        field('ظرفیت واقعی کار در ساعت', 'productivity', c.productivity, 'واحد خدمت/ساعت', '0.01') +
        field('سود پیشنهادی', 'profitPct', c.profitPct, 'درصد', '0.5') +
        '</div><div class="mpr-muted" style="margin-top:8px">قیمت سوخت، دستمزد، مصرف و ظرفیت را از شرایط واقعی تراکتور و منطقه وارد کنید. هیچ‌یک از این هزینه‌ها به‌صورت خودکار و بدون منبع معتبر فرض نشده است.</div></div>';
    }
    holder.innerHTML = html;
    updateResults();
  }

  function calculate() {
    var c = state.calc;
    var op = findRate(c.operationId);
    if (!op) return { valid:false, error:'نوع عملیات انتخاب نشده است.' };
    var baseRate = 0;
    var hourlyCost = 0;
    if (c.mode === 'market') {
      baseRate = Math.max(0, num(c.marketUnitRate));
    } else {
      hourlyCost =
        Math.max(0, num(c.fuelLitersHour)) * Math.max(0, num(c.dieselPrice)) +
        Math.max(0, num(c.operatorHour)) +
        Math.max(0, num(c.tractorHour)) +
        Math.max(0, num(c.implementHour)) +
        Math.max(0, num(c.repairHour)) +
        Math.max(0, num(c.overheadHour));
      var productivity = num(c.productivity);
      if (productivity > 0) baseRate = hourlyCost / productivity * (1 + Math.max(0, num(c.profitPct)) / 100);
    }
    var factors = Math.max(0, num(c.soilFactor)) * Math.max(0, num(c.slopeFactor)) *
      Math.max(0, num(c.shapeFactor)) * Math.max(0, num(c.regionFactor));
    var passes = Math.max(0, num(c.passes));
    var qty = Math.max(0, num(c.quantity));
    var adjustedUnit = baseRate * factors * passes;
    var serviceSubtotal = adjustedUnit * qty;
    var minimum = Math.max(0, num(c.minimumFee));
    var minApplied = Math.max(serviceSubtotal, minimum);
    var transport = Math.max(0, num(c.distanceKm)) * Math.max(0, num(c.transportPerKm)) +
      Math.max(0, num(c.transportFixed));
    var beforeDiscount = minApplied + transport;
    var discount = beforeDiscount * Math.min(100, Math.max(0, num(c.discountPct))) / 100;
    var total = Math.max(0, beforeDiscount - discount);
    var valid = baseRate > 0 && qty > 0 && passes > 0;
    return {
      valid:valid, baseRate:baseRate, hourlyCost:hourlyCost, factors:factors, passes:passes,
      adjustedUnit:adjustedUnit, serviceSubtotal:serviceSubtotal, minimum:minimum,
      minApplied:minApplied, transport:transport, beforeDiscount:beforeDiscount,
      discount:discount, total:total, quantity:qty, unit:op.unit,
      perUnit: qty > 0 ? total / qty : 0, op:op
    };
  }

  function updateResults() {
    var holder = document.getElementById('mpr-results');
    if (!holder) return;
    var r = calculate();
    if (!r.valid) {
      holder.innerHTML = '<div class="mpr-result"><div class="mpr-muted">برای محاسبه، نرخ پایه را وارد کنید یا روش «بهای تمام‌شده» را انتخاب و ظرفیت واقعی کار در ساعت را تکمیل نمایید.</div></div>';
      return;
    }
    var source = getSource(r.op.sourceId);
    holder.innerHTML =
      '<div class="mpr-result">' +
        '<div class="mpr-muted">برآورد خدمت: ' + esc(r.op.title) + '</div>' +
        '<div class="mpr-total">' + money(r.total) + '</div>' +
        '<div class="mpr-muted">نرخ مؤثر هر ' + esc(r.unit) + ': <b>' + money(r.perUnit) + '</b></div>' +
        '<div class="mpr-breakdown">' +
          '<div>نرخ پایه هر واحد<b>' + money(r.baseRate) + '</b></div>' +
          '<div>ضریب تعدیل ترکیبی<b>' + fa(r.factors) + '</b></div>' +
          '<div>پس از ضریب و دفعات کار<b>' + money(r.adjustedUnit) + '</b></div>' +
          '<div>هزینه عملیات<b>' + money(r.serviceSubtotal) + '</b></div>' +
          '<div>حمل و ایاب‌وذهاب<b>' + money(r.transport) + '</b></div>' +
          '<div>تخفیف<b>' + money(r.discount) + '</b></div>' +
        '</div>' +
        (source ? '<div class="mpr-muted" style="margin-top:8px">مرجع نرخ: ' + esc(source.region) + '، ' + esc(source.date) + '؛ این نرخ، تعرفه مصوب خفر نیست.</div>' : '') +
      '</div>';
  }

  function renderApp() {
    if (!root || !state) return;
    var c = state.calc;
    var selected = findRate(c.operationId);
    root.innerHTML =
      '<div class="mpr-hero">' +
        '<div><h2>🚜 سامانه هوشمند نرخ‌گذاری خدمات مکانیزاسیون کشاورزی</h2>' +
          '<p>محاسبه نرخ شخم، دیسک، زیرشکن، کاشت، کودپاشی، سم‌پاشی، برداشت و خدمات سفارشی؛ با تفکیک نرخ مرجع، هزینه تمام‌شده، شرایط زمین و حمل‌ونقل.</p>' +
          '<div class="mpr-muted" style="color:#dcece0;margin-top:5px">محدوده کاری: ' + esc(state.region) + ' | بررسی اینترنتی منابع: ' + esc(state.checkedAt) + '</div></div>' +
        '<div class="mpr-actions no-print">' +
          '<button class="btn btn-sm btn-warning" data-action="save-drive">☁️ ذخیره در Google Drive</button>' +
          '<button class="btn btn-sm btn-light" data-action="print">🖨️ چاپ برآورد</button>' +
          '<button class="btn btn-sm btn-light" data-action="copy">کپی نتیجه</button>' +
          '<button class="btn btn-sm btn-light" data-action="export">خروجی نرخ‌ها</button>' +
          '<button class="btn btn-sm btn-light" data-action="import">ورود نرخ‌ها</button>' +
        '</div>' +
      '</div>' +
      '<div class="mpr-note"><b>توجه مهم:</b> نرخ‌های اولیه از منابع اینترنتی شهرستان‌های دیگر گردآوری شده‌اند؛ نرخ مصوب استان فارس یا شهرستان خفر نیستند. نرخ‌های کم‌اعتبار غیرفعال‌اند و فقط با تأیید شما وارد محاسبه می‌شوند. ضریب‌های خاک، شیب، پراکندگی و منطقه نیز ضرایب پیشنهادی و قابل تنظیم‌اند، نه مصوبه رسمی.</div>' +
      '<div class="mpr-top-grid">' +
        '<div class="mpr-kpi"><small>عملیات انتخاب‌شده</small><strong>' + esc(selected ? selected.title : '—') + '</strong></div>' +
        '<div class="mpr-kpi"><small>نرخ پایه</small><strong id="mpr-kpi-rate">' + money(c.mode === 'market' ? c.marketUnitRate : 0) + '</strong></div>' +
        '<div class="mpr-kpi"><small>واحد محاسبه</small><strong id="mpr-kpi-unit">' + esc(selected ? selected.unit : '—') + '</strong></div>' +
        '<div class="mpr-kpi"><small>وضعیت اتصال ابری</small><strong id="mpr-kpi-drive">در حال بررسی</strong></div>' +
      '</div>' +
      '<div class="mpr-grid">' +
        '<div>' +
          '<section class="mpr-card"><div class="mpr-section-title">۱. محاسبه و برآورد قیمت <small>نتیجه با تغییر اعداد فوراً محاسبه می‌شود</small></div>' +
            '<div id="mpr-calculator"></div>' +
            '<div id="mpr-results" style="margin-top:13px"></div>' +
          '</section>' +
          '<section class="mpr-card"><div class="mpr-section-title">۲. پایگاه نرخ‌های مرجع و نرخ محلی خفر <small>قابل ویرایش و توسعه</small></div>' +
            '<div class="d-flex flex-wrap gap-2 mb-2 no-print">' +
              '<button class="btn btn-sm btn-success" data-action="add-rate">➕ افزودن خدمت / نرخ جدید</button>' +
              '<button class="btn btn-sm btn-outline-primary" data-action="web-search">🌐 بررسی نرخ‌های جدید اینترنتی</button>' +
            '</div>' +
            '<div id="mpr-rate-table"></div>' +
          '</section>' +
        '</div>' +
        '<div>' +
          '<section class="mpr-card"><div class="mpr-section-title">۳. صورت هزینه تمام‌شده <small>برای عملیات فاقد نرخ معتبر</small></div>' +
            '<div class="mpr-muted">در روش بهای تمام‌شده، ابتدا هزینه ساعتی ماشین محاسبه و بر ظرفیت واقعی کار تقسیم می‌شود؛ سپس سود افزوده خواهد شد. سم، کود، بذر و مواد مصرفی به‌صورت جداگانه محاسبه می‌شوند و در نرخ خدمات ماشین منظور نشده‌اند.</div>' +
            '<div class="mpr-note">فرمول: (سوخت + راننده + استهلاک + ادوات + تعمیرات + سربار) ÷ ظرفیت ساعتی × ضریب شرایط زمین × تعداد دفعات کار + حمل‌ونقل − تخفیف</div>' +
            '<div class="mpr-muted">برای فعال‌کردن این مدل، در بخش محاسبه، روش «محاسبه از بهای تمام‌شده ماشین» را انتخاب کنید.</div>' +
          '</section>' +
          '<section class="mpr-card"><div class="mpr-section-title">۴. منابع اینترنتی نرخ‌ها <small>لینک مستقیم به مرجع</small></div><div id="mpr-sources"></div>' +
            '<div class="mpr-muted" style="margin-top:9px">دکمه بررسی وب، جستجوی تازه را باز می‌کند؛ نرخ جدید پس از بررسی منبع و تأیید شما در جدول ثبت می‌شود تا عدد تأییدنشده به‌صورت خودکار تعرفه تلقی نشود.</div>' +
          '</section>' +
          '<section class="mpr-card"><div class="mpr-section-title">۵. ذخیره‌سازی و پایداری <small>فقط Google Drive</small></div>' +
            '<div id="mpr-save-status" class="mpr-status">در انتظار تأیید اتصال Google Drive</div>' +
            '<div class="mpr-muted" style="margin-top:8px">اطلاعات نرخ‌ها در فضای اصلی اتوماسیون و در مسیر Google Drive ذخیره می‌شود. در صورت قطع ارتباط، تغییرات تا زمان همگام‌سازی مجدد در صف می‌ماند.</div>' +
          '</section>' +
        '</div>' +
      '</div>' +
      '<input type="file" id="mpr-import-file" accept=".json,application/json" style="display:none">';
    renderCalculator();
    renderRateTable();
    renderSources();
    refreshDriveBadge();
  }

  function refreshDriveBadge() {
    var el = document.getElementById('mpr-kpi-drive');
    if (!el) return;
    if (window.__nezamDriveReady) {
      var btn = document.getElementById('gdrive-status-btn');
      var label = btn ? String(btn.textContent || '').trim() : '';
      el.textContent = label || 'اتصال بررسی شد';
      setStatus('اتصال اولیه Google Drive بررسی شد؛ تغییرات این بخش در همان پایگاه داده ابری ذخیره می‌شود.', 'success');
    } else {
      el.textContent = 'در حال اتصال…';
    }
  }

  function updateField(key, value) {
    if (key === 'operationId') {
      var previous = findRate(state.calc.operationId);
      var next = findRate(value);
      if (!next) return;
      state.calc.operationId = value;
      state.calc.mode = next.active && num(next.rate) > 0 ? 'market' : 'cost';
      state.calc.marketUnitRate = num(next.rate);
      if (state.calc.mode === 'cost' && !state.calc.productivity) state.calc.productivity = next.unit === 'ساعت' ? 1 : 0;
      renderCalculator();
      var rateKpi = document.getElementById('mpr-kpi-rate');
      var unitKpi = document.getElementById('mpr-kpi-unit');
      if (rateKpi) rateKpi.textContent = money(state.calc.mode === 'market' ? state.calc.marketUnitRate : 0);
      if (unitKpi) unitKpi.textContent = next.unit;
      scheduleSave();
      return;
    }
    if (key === 'mode') {
      state.calc.mode = value === 'cost' ? 'cost' : 'market';
      if (state.calc.mode === 'cost' && !state.calc.productivity) state.calc.productivity = findRate(state.calc.operationId).unit === 'ساعت' ? 1 : 0;
      renderCalculator();
      scheduleSave();
      return;
    }
    state.calc[key] = value;
    if (key === 'marketUnitRate') {
      var rateKpi2 = document.getElementById('mpr-kpi-rate');
      if (rateKpi2) rateKpi2.textContent = money(value);
    }
    scheduleSave();
    updateResults();
  }

  function updateRateField(id, key, value) {
    var rate = findRate(id);
    if (!rate) return;
    if (key === 'active') {
      rate.active = Boolean(value);
      if (rate.id === state.calc.operationId) {
        if (rate.active && num(rate.rate) > 0) {
          state.calc.mode = 'market';
          state.calc.marketUnitRate = num(rate.rate);
        } else {
          state.calc.mode = 'cost';
        }
        renderCalculator();
      }
    } else {
      rate[key] = value;
      if (rate.id === state.calc.operationId && state.calc.mode === 'market') {
        state.calc.marketUnitRate = num(value);
        var rateKpi = document.getElementById('mpr-kpi-rate');
        if (rateKpi) rateKpi.textContent = money(value);
      }
    }
    scheduleSave();
    updateResults();
  }

  function estimateText() {
    var r = calculate();
    var op = findRate(state.calc.operationId);
    if (!r.valid) return 'برای ' + (op ? op.title : 'خدمت') + ' هنوز نرخ پایه یا ظرفیت معتبر وارد نشده است.';
    return [
      'برآورد خدمات مکانیزاسیون کشاورزی - مرکز ۶۳۶ خفر',
      'عملیات: ' + op.title,
      'مقدار: ' + fa(r.quantity) + ' ' + r.unit,
      'دفعات اجرا: ' + fa(r.passes),
      'نرخ مؤثر هر واحد: ' + money(r.perUnit),
      'هزینه خدمات و حمل‌ونقل پس از تخفیف: ' + money(r.total),
      'توضیح: نرخ برآوردی است و جایگزین نرخ‌نامه مصوب محلی یا قرارداد طرفین نیست.'
    ].join('\n');
  }

  function downloadJson() {
    var blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json;charset=utf-8'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'nezam636-mechanization-rates.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function importJson(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var incoming = JSON.parse(String(reader.result || ''));
        if (!incoming || incoming.version !== 1 || !Array.isArray(incoming.rates) || !incoming.calc) {
          throw new Error('ساختار فایل نرخ‌ها معتبر نیست.');
        }
        var base = defaults();
        incoming.calc = Object.assign(base.calc, incoming.calc);
        incoming.rates = incoming.rates.filter(function (r) { return r && r.id && r.title && r.unit; });
        if (!incoming.rates.length) throw new Error('فایل، فهرست نرخ معتبر ندارد.');
        state = Object.assign(base, incoming);
        renderApp();
        persistNow();
        setStatus('فهرست نرخ‌ها وارد و برای همگام‌سازی ابری ثبت شد.', 'success');
      } catch (e) {
        alert('ورود فایل انجام نشد: ' + (e.message || e));
      }
    };
    reader.readAsText(file, 'UTF-8');
  }
  function addRate() {
    var title = prompt('نام عملیات یا خدمت را وارد کنید:');
    if (!title || !title.trim()) return;
    var unit = prompt('واحد محاسبه را وارد کنید (هکتار، ساعت، تانکر، کیسه، سرویس و ...):', 'هکتار');
    if (!unit || !unit.trim()) return;
    var value = prompt('نرخ هر واحد به تومان را وارد کنید:', '0');
    if (value === null) return;
    var rate = Math.max(0, num(value));
    var id = 'custom-' + Date.now();
    state.rates.push({
      id:id, title:title.trim(), group:'خدمات سفارشی', unit:unit.trim(), rate:rate,
      region:'خفر، فارس', date:'ثبت دستی ' + new Date().toLocaleDateString('fa-IR'),
      sourceId:'', active:rate > 0, custom:true
    });
    state.calc.operationId = id;
    state.calc.mode = rate > 0 ? 'market' : 'cost';
    state.calc.marketUnitRate = rate;
    renderApp();
    persistNow();
  }
  function deleteRate(id) {
    var rate = findRate(id);
    if (!rate || !rate.custom) return;
    if (!confirm('خدمت «' + rate.title + '» از فهرست نرخ‌ها حذف شود؟')) return;
    state.rates = state.rates.filter(function (r) { return r.id !== id; });
    if (state.calc.operationId === id) {
      state.calc.operationId = state.rates[0].id;
      state.calc.marketUnitRate = num(state.rates[0].rate);
      state.calc.mode = state.rates[0].active ? 'market' : 'cost';
    }
    renderApp();
    persistNow();
  }

  function saveToDrive() {
    persistNow();
    if (!window.__nezamDriveReady) {
      setStatus('Google Drive هنوز آماده نیست؛ پس از برقراری اتصال، ذخیره انجام دهید.', 'error');
      return;
    }
    if (typeof window.syncAllDataToDrive !== 'function') {
      setStatus('تابع همگام‌سازی Google Drive در دسترس نیست.', 'error');
      return;
    }
    setStatus('درخواست ذخیره در Google Drive ارسال شد…', '');
    Promise.resolve(window.syncAllDataToDrive(true)).then(function (ok) {
      if (ok) setStatus('ذخیره در Google Drive تأیید شد.', 'success');
      else setStatus('ذخیره هنوز تأیید نشده است؛ وضعیت دکمه Drive بالای سامانه را بررسی کنید.', 'error');
    }).catch(function (e) {
      setStatus('خطا در ذخیره Drive: ' + String(e && e.message || e), 'error');
    });
  }

  function handleClick(event) {
    var btn = event.target.closest('[data-action]');
    if (!btn) return;
    var action = btn.getAttribute('data-action');
    if (action === 'print') window.print();
    if (action === 'copy') {
      var text = estimateText();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { setStatus('خلاصه برآورد کپی شد.', 'success'); }).catch(function () { alert(text); });
      } else alert(text);
    }
    if (action === 'export') downloadJson();
    if (action === 'import') document.getElementById('mpr-import-file').click();
    if (action === 'add-rate') addRate();
    if (action === 'delete-rate') deleteRate(btn.getAttribute('data-id'));
    if (action === 'save-drive') saveToDrive();
    if (action === 'web-search') {
      var q = encodeURIComponent('نرخ خدمات مکانیزاسیون کشاورزی ۱۴۰۵ ۱۴۰۶ شخم دیسک سمپاشی استان فارس شهرستان');
      window.open('https://www.google.com/search?q=' + q, '_blank', 'noopener');
    }
  }

  function init() {
    root = document.getElementById('nezam-mech-pricing-root');
    if (!root) return;
    addStyles();
    state = defaults();
    root.innerHTML = '<div class="mpr-card">در حال آماده‌سازی نرخ‌ها و اتصال به Google Drive…</div>';
    root.addEventListener('click', handleClick);
    root.addEventListener('input', function (event) {
      var el = event.target;
      if (el.dataset && el.dataset.field) updateField(el.dataset.field, el.value);
      if (el.dataset && el.dataset.rateId && el.dataset.rateField && el.type !== 'checkbox') {
        updateRateField(el.dataset.rateId, el.dataset.rateField, num(el.value));
      }
    });
    root.addEventListener('change', function (event) {
      var el = event.target;
      if (el.dataset && el.dataset.field && el.tagName === 'SELECT') updateField(el.dataset.field, el.value);
      if (el.dataset && el.dataset.rateId && el.dataset.rateField === 'active') updateRateField(el.dataset.rateId, 'active', el.checked);
      if (el.id === 'mpr-import-file' && el.files && el.files[0]) importJson(el.files[0]);
    });

    var attempts = 0;
    var wait = setInterval(function () {
      attempts++;
      if (window.__nezamDriveReady || attempts > 160) {
        clearInterval(wait);
        var stored = readState();
        state = stored || defaults();
        if (!stored) persistNow();
        renderApp();
        refreshDriveBadge();
      }
    }, 250);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();