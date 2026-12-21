/* ==========================================================================
   NEZAM636 BENEFICIARY INFORMATION DELIVERY REGISTER
   ثبت هر توضیح، آموزش، راهنما، مدرک یا اطلاعات تحویل‌شده به بهره‌بردار
   ========================================================================== */
(function () {
  'use strict';
  if (window.__nezam636BeneficiaryInformationLoaded) return;
  window.__nezam636BeneficiaryInformationLoaded = true;

  var ROOT = 'nezam636-beneficiary-info';
  var blockSeq = 0;
  var formCaseKey = '';
  var guideLoaded = false;
  var requestCaseKey = '';
  function byId(id) { return document.getElementById(id); }
  function activeCase() { return typeof window.getActiveCase === 'function' ? window.getActiveCase() : null; }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch];
    });
  }
  function fa(value) { return typeof window.toFa === 'function' ? window.toFa(value) : String(value == null ? '' : value); }
  function today() { return typeof window.todayShamsi === 'function' ? window.todayShamsi() : new Date().toLocaleDateString('fa-IR'); }
  function notify(message, error) {
    if (typeof window.showToastMsg === 'function') window.showToastMsg(message, !!error);
    else alert(message);
  }
  function ensureRecords(c) {
    if (!Array.isArray(c.beneficiaryInformationRecords)) c.beneficiaryInformationRecords = [];
    return c.beneficiaryInformationRecords;
  }
  function addStyles() {
    if (byId('nezam636-beneficiary-info-style')) return;
    var style = document.createElement('style');
    style.id = 'nezam636-beneficiary-info-style';
    style.textContent = [
      '#' + ROOT + '{border:1px solid #dfe9e1;border-radius:15px;background:#fff;margin-bottom:16px;overflow:hidden}',
      '#' + ROOT + ' .nbi-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding:16px;border-bottom:1px solid #e8eee9;background:#f8fbf8}',
      '#' + ROOT + ' .nbi-head strong{display:block;color:#1f5134;font-size:15px}',
      '#' + ROOT + ' .nbi-head small{display:block;color:#6b7c70;font-size:11px;line-height:1.9;margin-top:3px}',
      '#' + ROOT + ' .nbi-form{padding:15px}',
      '#' + ROOT + ' .nbi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px}',
      '#' + ROOT + ' .nbi-field{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:700;color:#4f6255;min-width:0}',
      '#' + ROOT + ' .nbi-field input,#' + ROOT + ' .nbi-field select,#' + ROOT + ' .nbi-field textarea{width:100%;min-width:0;border:1px solid #d7e1d9;border-radius:8px;padding:9px 10px;background:#fff;color:#203629;font:12px Tahoma,Arial,sans-serif}',
      '#' + ROOT + ' .nbi-field textarea{line-height:1.9;resize:vertical;direction:rtl;text-align:right;font-size:14px}',
      '#' + ROOT + ' .nbi-span-2{grid-column:span 2}',
      '#' + ROOT + ' .nbi-span-4{grid-column:span 4}',
      '#' + ROOT + ' .nbi-divider{height:1px;background:#e8eee9;margin:15px 0}',
      '#' + ROOT + ' .nbi-subhead{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px}',
      '#' + ROOT + ' .nbi-subhead strong{font-size:12px;color:#294c35}',
      '#' + ROOT + ' .nbi-subhead small{font-size:10px;color:#79877d}',
      '#' + ROOT + ' .nbi-item{border:1px solid #e0e9e2;border-radius:10px;padding:11px;margin-bottom:9px;background:#fcfdfc}',
      '#' + ROOT + ' .nbi-item-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:9px}',
      '#' + ROOT + ' .nbi-item-head b{font-size:11px;color:#2d6844}',
      '#' + ROOT + ' .nbi-remove{border:1px solid #efd6d6;background:#fff8f8;color:#a33b3b;border-radius:7px;padding:4px 8px;font:10px Tahoma;cursor:pointer}',
      '#' + ROOT + ' .nbi-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}',
      '#' + ROOT + ' .nbi-btn{border:1px solid #cddbd0;border-radius:8px;padding:8px 13px;background:#fff;color:#29553a;font:700 11px Tahoma;cursor:pointer}',
      '#' + ROOT + ' .nbi-btn-primary{background:#246b43;color:#fff;border-color:#246b43}',
      '#' + ROOT + ' .nbi-btn:disabled{opacity:.55;cursor:wait}',
      '#' + ROOT + ' .nbi-disclaimer{margin-top:11px;padding:9px 11px;border:1px solid #e4e9d8;background:#fbfcf4;border-radius:8px;color:#66714a;font-size:10px;line-height:1.9}',
      '#' + ROOT + ' .nbi-records{padding:14px 15px;border-top:1px solid #e8eee9;background:#fbfcfb}',
      '#' + ROOT + ' .nbi-records h5{font-size:12px;color:#244a32;margin:0 0 9px}',
      '#' + ROOT + ' .nbi-record-row{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid #e9eee9}',
      '#' + ROOT + ' .nbi-record-row:last-child{border-bottom:0}',
      '#' + ROOT + ' .nbi-record-row b{display:block;font-size:11px;color:#284b35}',
      '#' + ROOT + ' .nbi-record-row small{display:block;font-size:10px;color:#77847a;margin-top:3px}',
      '#' + ROOT + ' .nbi-record-actions{display:flex;gap:6px;flex-wrap:wrap}',
      '#' + ROOT + ' .nbi-record-actions button{border:1px solid #d8e2da;background:#fff;color:#345a40;border-radius:7px;padding:5px 9px;font:10px Tahoma;cursor:pointer}',
      '@media(max-width:850px){#' + ROOT + ' .nbi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}#' + ROOT + ' .nbi-span-4{grid-column:span 2}}',
      '@media(max-width:560px){#' + ROOT + ' .nbi-grid{grid-template-columns:1fr}#' + ROOT + ' .nbi-span-2,#' + ROOT + ' .nbi-span-4{grid-column:span 1}}'
    ].join('');
    document.head.appendChild(style);
  }
  function caseKey(c) { return c ? String(c.id || c.code || '') : ''; }

  // Editorial guidance for the office, not a substitute for an official checklist.
  var ALLOCATION_GUIDE = [
    {title:'حضور در دوره آموزشی ویژه بهره‌برداران',body:
      'از دفتر، موضوع دوره، مرکز برگزارکننده، نحوه ثبت‌نام و نوع گواهی قابل ارائه را بپرسید. در دوره متناسب با فعالیت شرکت کنید و رسید ثبت‌نام یا گواهی پایان دوره را برای درج در پرونده تحویل دهید. درباره مدیریت تخصصی واحد، بهداشت، ایمنی، مصرف منابع و ثبت سوابق متناسب با فعالیت خود سؤال کنید. دفتر وضعیت دوره و گواهی را ثبت می‌کند؛ معرفی به دوره یا ثبت‌نام، جای گواهی پایان دوره را نمی‌گیرد.'},
    {title:'ثبت‌نام موافقت اصولی',body:
      'مشخصات متقاضی، نوع فعالیت، ظرفیت طرح و مساحت پیشنهادی را با مدارک هویتی و اطلاعات محل تطبیق دهید. از دفتر بخواهید عنوان خدمت و مسیر ثبت مربوط به همین درخواست را مشخص کند. پس از ثبت، شماره پیگیری و فهرست نواقص را نگه دارید و تغییر ظرفیت یا محل را به دفتر اطلاع دهید. ثبت درخواست یا دریافت کد پیگیری به معنی صدور موافقت اصولی، تخصیص یا اجازه تصرف در زمین نیست.'},
    {title:'تهیه نظریه مشاور',body:
      'پس از هماهنگی با دفتر، اطلاعات طرح و قطعه پیشنهادی را به مشاور واجد صلاحیت معرفی‌شده برای پرونده بدهید. از مشاور بخواهید موضوع طرح، ظرفیت کل و اجزای ظرفیت در صورت کاربرد، سطح موردنیاز، جانمایی پیشنهادی، نیاز آب و زیرساخت و محدودیت‌های محل را روشن کند و فرض‌ها و موارد نیازمند استعلام را جدا بنویسد. نسخه مکتوب، تاریخ‌دار و امضاشده را تحویل دهید تا در پرونده بایگانی و موارد نیازمند تکمیل مشخص شود. نظریه مشاور تأیید نهایی محل یا مساحت نیست.'},
    {title:'اعلام نظر کارشناس رسمی درباره اهلیت اعتباری برای واگذاری',body:
      'مسیر ارجاع و فهرست مستندات را از دفتر و مرجع واگذاری بگیرید. مدارکی را که مرجع ارجاع برای ارزیابی توان تأمین سرمایه و اجرای طرح می‌خواهد، از مسیر اعلام‌شده ارائه کنید. نظر کتبی کارشناس رسمی باید با موضوع ارجاع و مشخصات همین طرح تطبیق داشته باشد. دفتر رسید و وضعیت وصول نظر را پیگیری می‌کند و اگر استعلام یا مدرکی ناقص باشد، آن را جداگانه اعلام می‌کند. نظر کارشناس تصمیم نهایی درباره واگذاری، تأمین اعتبار یا صدور مجوز نیست.'}
  ];
  var GENERAL_GUIDE = [
    {title:'شناخت درخواست و ثبت اولیه',body:
      'عنوان طرح، نوع درخواست و مشخصات متقاضی را با دفتر مرور کنید. برای تمدید، اصلاح یا تغییر، شماره مجوز یا پرونده قبلی و شرح تغییر موردنظر را ارائه دهید. پس از ثبت، کلاسه پرونده و اقدام بعدی را یادداشت کنید؛ ثبت اولیه به معنی قبول درخواست نیست.'},
    {title:'تکمیل مدارک و هماهنگی آموزش',body:
      'فهرست مدارک را برای نوع درخواست خود از دفتر بگیرید و نسخه خوانا را از مسیر اعلام‌شده تحویل دهید. اگر برای پرونده شرکت در دوره آموزشی لازم تشخیص داده شد، مشخصات دوره و مدرک قابل قبول را از دفتر بپرسید و گواهی را در پرونده قرار دهید. مدارک ناقص یا جایگزین را پیش از ارسال نهایی با دفتر بررسی کنید.'},
    {title:'بررسی فنی، بازدید و استعلام در صورت نیاز',body:
      'اگر در پرونده شما بررسی فنی، بازدید، نظر مشاور یا استعلام لازم باشد، موضوع، مرجع و مدارک موردنیاز را از دفتر بگیرید. تغییرات محل، ظرفیت یا مشخصات طرح را قبل از بررسی اعلام کنید. ارجاع یا ارسال استعلام به معنی موافقت نیست؛ نتیجه هر مورد جداگانه در پرونده پیگیری می‌شود.'},
    {title:'رفع نقص و پیگیری نتیجه',body:
      'پس از اعلام نقص، مدرک اصلاحی را با ذکر کلاسه پرونده تحویل دهید. برای اطلاع از وضعیت، همان کلاسه را به دفتر اعلام کنید. نتیجه نهایی را از مرجع مسئول یا مسیر رسمی اعلام‌شده دریافت کنید.'}
  ];
  var RENEWAL_GUIDE = [
    {title:'ثبت درخواست تمدید و مشخصات مجوز',body:'تصویر خوانای مجوز فعلی، شماره یا شناسه و تاریخ اعتبار آن را ارائه کنید. عنوان فعالیت، مرحله مجوز و مشخصات مالک یا بهره‌بردار با پرونده تطبیق داده می‌شود. علت درخواست تمدید و وضعیت اجرای طرح را به‌صورت کتبی توضیح دهید. ثبت درخواست به معنی تمدید اعتبار نیست.'},
    {title:'تکمیل مدارک هویتی و محل اجرای طرح',body:'مدارک هویتی و مستندات حق استفاده از محل طرح را مطابق فهرست اعلامی دفتر ارائه کنید. در صورت تغییر مالک، محل، ظرفیت، نوع محصول یا شرایط قرارداد، تغییر را صریحاً اعلام کنید تا مسیر صحیح درخواست تعیین شود.'},
    {title:'بررسی مستندات آب و زیرساخت',body:'در صورت ارتباط با فعالیت، مدارک تأمین آب، اعتبار پروانه یا قرارداد و سهم مجاز بهره‌بردار و مشخصات محل و نقشه را ارائه کنید. دفتر اعتبار، ارتباط مستند با طرح و موارد نیازمند استعلام را بررسی می‌کند؛ تأیید نهایی با مرجع مسئول است.'},
    {title:'بررسی فنی و وضعیت اجرای طرح',body:'شرح پیشرفت یا فعالیت موجود و تغییرات نسبت به مجوز را آماده کنید. اگر بازدید، گزارش مشاور یا نظر کارشناسی و استعلام لازم باشد، زمان و مستندات آن را با دفتر هماهنگ کنید. پیش از نتیجه بررسی، تغییرات تأییدنشده را قطعی تلقی نکنید.'},
    {title:'آموزش و رفع نواقص',body:'اگر دوره یا گواهی آموزشی طبق نوع درخواست لازم باشد، زمان و مدرک قابل قبول را از دفتر بپرسید. نواقص اعلام‌شده را با کلاسه پرونده تکمیل کنید. از دفتر بخواهید دریافت هر مدرک و موارد باقی‌مانده را مشخص کند.'},
    {title:'پیگیری نتیجه تمدید',body:'درخواست و مدارک تکمیل‌شده از مسیر تعیین‌شده پیگیری می‌شود. کلاسه پرونده و شماره پیگیری را نگه دارید. تمدید تنها پس از تصمیم مرجع ذی‌صلاح و دریافت مجوز معتبر محقق می‌شود.'}
  ];
  var ACTIONS = {issue:'صدور',new:'احداث',operation:'صدور',existing_operation:'صدور',renewal:'تمدید',correction:'اصلاح',rename:'تغییر نام',change:'تغییر یا اصلاح',expansion:'توسعه',transfer:'انتقال',cancel:'ابطال'};
  var STAGES = {approval:'موافقت اصولی',establishment:'پروانه تأسیس',operation:'پروانه بهره‌برداری',existing_operation:'پروانه بهره‌برداری موجود'};
  function requestInfo(c) {
    var state = c && c.regulatoryProfile && c.regulatoryProfile.permitGuide || {};
    return {action:ACTIONS[state.requestType] || '', stage:STAGES[state.permitStage] || ''};
  }
  function suggestedGuide(c) {
    var subject = String(c && c.project || '').replace(/[‌ـ]/g,' ');
    if (/واگذاری\s+زمین/.test(subject) && /اراضی\s+ملی/.test(subject)) return 'national-land';
    return requestInfo(c).action === 'تمدید' || /تمدید/.test(subject) ? 'renewal' : 'general';
  }
  function buildRequestDraft(c) {
    if (!caseKey(c)) return null;
    var info = requestInfo(c), project = String(c.project || '').trim();
    var allocation = suggestedGuide(c) === 'national-land';
    if (!info.action && /تمدید/.test(project)) info.action = 'تمدید';
    var title = 'درخواست کتبی' + (allocation ? ' صدور موافقت اصولی واگذاری زمین' : info.action ? ' ' + info.action + (info.stage ? ' ' + info.stage : ' مجوز') : '');
    var description = allocation ? 'صدور موافقت اصولی واگذاری زمین برای طرح فوق' : info.action ? info.action + (info.stage ? ' ' + info.stage : ' مجوز') + ' برای طرح فوق' : 'بررسی و پیگیری درخواست درج‌شده برای طرح فوق';
    var lines = ['ریاست / مسئول محترم دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر (۶۳۶)', 'با سلام و احترام',
      'اینجانب ' + (String(c.name || '').trim() || '……………………') + '، متقاضی پرونده به کلاسه ' + (String(c.code || '').trim() || '……………………') + ' با موضوع «' + (project || '……………………') + '»، تقاضای ' + description + ' را دارم. خواهشمند است دستور فرمایید مدارک و شرایط درخواست برابر مقررات قابل اعمال بررسی و نتیجه اعلام شود.'];
    if (c.loc) lines.push('محل اجرای طرح: ' + String(c.loc));
    if (c.landParcel) lines.push('مشخصات ثبتی/قطعه: ' + String(c.landParcel));
    if (c.mobile) lines.push('شماره تماس: ' + String(c.mobile));
    if (info.action === 'تمدید' || /تمدید/.test(project)) lines.push('شماره یا شناسه مجوز فعلی: ……………………', 'علت تقاضای تمدید و وضعیت اجرای طرح: ……………………');
    else lines.push('شرح تکمیلی درخواست: ……………………');
    lines.push('با تشکر');
    return {title:title, body:lines.join('\n\n')};
  }
  function resetRequest(c) {
    requestCaseKey = caseKey(c);
    var draft = buildRequestDraft(c);
    byId('nbi-request-title').value = draft ? draft.title : '';
    byId('nbi-request-body').value = draft ? draft.body : '';
  }
  function previewRequest() {
    var c = activeCase();
    if (!caseKey(c)) { notify('ابتدا پرونده متقاضی را انتخاب کنید.',true); return; }
    if (requestCaseKey !== caseKey(c)) { resetRequest(c); notify('پرونده فعال تغییر کرد؛ متن جدید را بررسی کنید.',true); return; }
    var title=byId('nbi-request-title').value.trim(), body=byId('nbi-request-body').value.trim();
    if (!title || !body) { notify('عنوان و متن درخواست را تکمیل کنید.',true); return; }
    printRecord({title:title, requestDraft:true, requestBody:body, recordNo:'ثبت‌نشده', date:'', applicantSnapshot:{code:c.code,name:c.name}});
  }
  window.NezamRoutineForms = {buildRequestDraft:buildRequestDraft,suggestedGuide:suggestedGuide};

  function loadGuide() {
    var c = activeCase();
    syncFormCase(c);
    if (!caseKey(c)) { notify('ابتدا پرونده متقاضی را انتخاب کنید.',true); return; }
    if (guideLoaded) { notify('این راهنما قبلاً وارد فرم شده است. بندها را ویرایش کنید یا «فرم جدید» بزنید.'); return; }
    var existing = Array.prototype.slice.call(byId('nbi-items').querySelectorAll('input,textarea'));
    var hasDraft = ['nbi-title','nbi-summary','nbi-followup','nbi-notes'].some(function(id){return byId(id).value.trim();}) ||
      existing.some(function(input){return input.value.trim();}) || byId('nbi-files').files.length;
    if (hasDraft) { notify('برای حفظ متن فعلی، ابتدا آن را چاپ یا ثبت کنید و سپس «فرم جدید» بزنید.',true); return; }
    var profile = byId('nbi-guide-profile').value;
    var allocation = profile === 'national-land';
    var renewal = profile === 'renewal';
    var land = allocation && window.NezamTechnicalFacts && window.NezamTechnicalFacts.read(c).land;
    var project = String(c.project || '').trim();
    var summary = project ? 'طرح و درخواست ثبت‌شده: ' + project : 'عنوان و شرح کوتاه طرح را پیش از تحویل تکمیل کنید.';
    if (allocation && land > 0) summary += '\nمساحت درج‌شده برای درخواست: ' + fa(land) + ' مترمربع؛ این عدد به معنی تأیید مساحت قابل واگذاری نیست.';
    byId('nbi-title').value = allocation ? 'راهنمای آموزشی مراحل درخواست واگذاری اراضی ملی' : renewal ? 'فرم آموزشی مراحل تمدید' : 'راهنمای آموزشی و مراحل پیگیری درخواست';
    byId('nbi-category').selectedIndex = 0;
    byId('nbi-summary').value = summary;
    byId('nbi-recipient').value = String(c.name || '');
    if (!byId('nbi-recipient-phone').value) byId('nbi-recipient-phone').value = String(c.mobile || '');
    byId('nbi-date').value = '';
    byId('nbi-method').value = '';
    byId('nbi-items').textContent = '';
    blockSeq = 0;
    (allocation ? ALLOCATION_GUIDE : renewal ? RENEWAL_GUIDE : GENERAL_GUIDE).forEach(addItem);
    byId('nbi-followup').value = allocation ?
      'ابتدا زمان و محل دوره آموزشی و مسیر ثبت موافقت اصولی را با دفتر هماهنگ کنید. کلاسه پرونده را در تمام مراجعات همراه داشته باشید.' :
      'دفتر و متقاضی اقدام بعدی، مدرک موردنیاز و زمان پیگیری را هنگام ارائه راهنما مشخص می‌کنند.';
    byId('nbi-notes').value = 'وظایف دفتر: راهنمایی درباره مراحل و مدارک، ثبت و بایگانی مستندات، اعلام نقص‌ها و پیگیری ارجاع‌ها در حدود اختیار دفتر. تصمیم نهایی درباره مجوز، تأیید زمین یا واگذاری با مرجع ذی‌صلاح است.';
    guideLoaded = true;
    byId('nbi-delivery-check').hidden = false;
    byId('nbi-status').textContent = 'پیش‌نویس قابل ویرایش آماده است؛ هنوز چیزی به‌عنوان تحویل‌شده ثبت نشده است.';
  }
  function syncFormCase(c) {
    if (formCaseKey !== caseKey(c)) clearForm();
  }

  function formMarkup() {
    return '<section id="' + ROOT + '">' +
      '<div class="nbi-head"><div><strong>📝 فرم‌های روتین متقاضی و ثبت راهنمایی</strong>' +
      '<small>هر توضیح، آموزش، دستورالعمل، پاسخ، فهرست مدارک، اخطار، نقشه یا فایل ارسالی را در یک سابقه مستقل ثبت کن؛ این فرم محدود به یک نوع مشاوره نیست.</small></div>' +
      '<span class="badge bg-success">متصل به پرونده فعال</span></div>' +
      '<div class="nbi-form"><div id="nbi-case-summary" class="small text-muted mb-3"></div>' +
      '<div class="nbi-item" dir="rtl" aria-labelledby="nbi-request-heading"><div class="nbi-subhead"><div><strong id="nbi-request-heading">۱. فرم درخواست کتبی متقاضی</strong><small>اطلاعات از پرونده فعال؛ ویرایش، چاپ و ذخیره PDF. بدون ثبت یا ارسال رسمی.</small></div></div>' +
      '<div class="nbi-grid"><label class="nbi-field nbi-span-4">عنوان درخواست<input id="nbi-request-title" type="text" dir="rtl"></label>' +
      '<label class="nbi-field nbi-span-4">متن درخواست<textarea id="nbi-request-body" dir="rtl" rows="7"></textarea></label></div>' +
      '<div class="nbi-actions"><button type="button" class="nbi-btn nbi-btn-primary" id="nbi-request-preview">🖨️ پیش‌نمایش و چاپ درخواست کتبی</button><button type="button" class="nbi-btn" id="nbi-request-reset">بازخوانی متن از پرونده</button></div></div>' +
      '<div class="nbi-item" aria-labelledby="nbi-guide-title"><div class="nbi-subhead"><div><strong id="nbi-guide-title">۲. فرم آموزشی و راهنمای مراحل درخواست</strong><small>یک راهنمای قابل ویرایش برای هر پرونده؛ مراحل را متناسب با درخواست انتخاب کنید.</small></div></div>' +
      '<div class="nbi-grid"><label class="nbi-field nbi-span-2">نوع راهنما<select id="nbi-guide-profile"><option value="general">راهنمای عمومی درخواست‌ها</option><option value="renewal">تمدید مجوز یا پروانه</option><option value="national-land">موافقت اصولی و واگذاری اراضی ملی</option></select></label>' +
      '<div class="nbi-actions nbi-span-2"><button type="button" class="nbi-btn" id="nbi-load-guide">آماده‌سازی متن آموزشی</button></div></div></div>' +
      '<div class="nbi-grid">' +
        '<label class="nbi-field nbi-span-2">عنوان برگه / موضوع تحویل‌شده<input id="nbi-title" type="text" placeholder="مثلاً راهنمای تکمیل مدارک پروانه تأسیس گلخانه"></label>' +
        '<label class="nbi-field">دسته اطلاعات<select id="nbi-category"><option>آموزش و راهنمایی</option><option>قانون و دستورالعمل</option><option>مراحل و گردش‌کار مجوز</option><option>فهرست مدارک موردنیاز</option><option>نقص مدارک و اخطار</option><option>پاسخ به پرسش بهره‌بردار</option><option>گزارش بازدید / نقشه</option><option>نامه یا مکاتبه اداری</option><option>سایر</option></select></label>' +
        '<label class="nbi-field">تاریخ ارائه<input id="nbi-date" type="text" placeholder="تاریخ شمسی"></label>' +
        '<label class="nbi-field">روش ارائه<select id="nbi-method"><option value="">روش ارائه را انتخاب کنید</option><option>تحویل حضوری</option><option>توضیح شفاهی در دفتر</option><option>تماس تلفنی</option><option>پیام‌رسان / پیامک</option><option>ارسال فایل / سند</option><option>جلسه آموزشی / بازدید</option><option>سایر</option></select></label>' +
        '<label class="nbi-field">نام دریافت‌کننده / حاضر در جلسه<input id="nbi-recipient" type="text" placeholder="در صورت تفاوت با متقاضی پرونده"></label>' +
        '<label class="nbi-field">سمت / نسبت با بهره‌بردار<input id="nbi-recipient-role" type="text" placeholder="بهره‌بردار، مدیرعامل، نماینده و..."></label>' +
        '<label class="nbi-field">شماره تماس دریافت‌کننده<input id="nbi-recipient-phone" type="text" placeholder="اختیاری"></label>' +
        '<label class="nbi-field nbi-span-4">خلاصه موضوع و هدف ارائه اطلاعات<textarea id="nbi-summary" rows="2" placeholder="چه موضوعی را به بهره‌بردار اعلام کردید؟"></textarea></label>' +
      '</div><div class="nbi-divider"></div>' +
      '<div class="nbi-subhead"><div><strong>جزئیات بندبه‌بند اطلاعات تحویل‌شده</strong><small>هر تعداد بند که لازم است اضافه کن؛ برای هر بند می‌توان منبع و متن را جداگانه نوشت.</small></div><button type="button" class="nbi-btn" id="nbi-add-item">＋ افزودن بند اطلاعات</button></div>' +
      '<div id="nbi-items"></div>' +
      '<div class="nbi-grid">' +
        '<label class="nbi-field nbi-span-2">فایل‌ها و مستندات تحویل‌شده<input id="nbi-files" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.tif,.tiff,.bmp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.rtf,.odt,.ods,.odp"><small>فایل‌ها در پوشه Google Drive همین پرونده بایگانی می‌شوند؛ حداکثر ۱۰ مگابایت برای هر فایل.</small></label>' +
        '<label class="nbi-field nbi-span-2">اقدام بعدی / مهلت / مسئول پیگیری<textarea id="nbi-followup" rows="2" placeholder="اگر اقدام بعدی لازم است، دقیق بنویس"></textarea></label>' +
        '<label class="nbi-field nbi-span-4">توضیح تکمیلی<textarea id="nbi-notes" rows="2" placeholder="هر نکته دیگری که می‌خواهی در سابقه پرونده بماند"></textarea></label>' +
      '</div><div class="nbi-disclaimer">ثبت این برگه به معنی صدور مجوز یا تأیید قانونی اطلاعات نیست؛ فقط سابقه آنچه به بهره‌بردار ارائه یا تحویل شده را مستند می‌کند. در صورت استفاده از قانون، عنوان سند، تاریخ و ماده/صفحه را در بند مربوط وارد کن.</div>' +
      '<div id="nbi-delivery-check" class="nbi-disclaimer" hidden><label><input type="checkbox" id="nbi-delivery-confirmed"> این برگه واقعاً به دریافت‌کننده ارائه شد و تاریخ و روش ارائه را وارد کردم.</label></div>' +
      '<div class="nbi-actions"><button type="button" class="nbi-btn nbi-btn-primary" id="nbi-save">💾 ثبت در پرونده</button><button type="button" class="nbi-btn" id="nbi-preview">🖨️ پیش‌نمایش و چاپ برگه</button><button type="button" class="nbi-btn" id="nbi-clear">فرم جدید / پاک‌سازی فرم</button></div>' +
      '<div id="nbi-status" class="small text-muted mt-2"></div></div>' +
      '<div class="nbi-records"><h5>سوابق اطلاعات و راهنمایی‌های ارائه‌شده به این بهره‌بردار</h5><div id="nbi-record-list"></div></div></section>';
  }
  function addItem(defaults) {
    defaults = defaults || {};
    var host = byId('nbi-items');
    if (!host) return;
    var row = document.createElement('div');
    row.className = 'nbi-item';
    row.setAttribute('data-nbi-item', 'NBI-' + (++blockSeq));
    row.innerHTML =
      '<div class="nbi-item-head"><b>بند اطلاعاتی</b><button type="button" class="nbi-remove" data-nbi-remove>حذف بند</button></div>' +
      '<div class="nbi-grid">' +
        '<label class="nbi-field nbi-span-2">عنوان بند / موضوع<input type="text" data-nbi-title placeholder="عنوان کوتاه و روشن"></label>' +
        '<label class="nbi-field nbi-span-2">منبع / سند / ماده / صفحه<input type="text" data-nbi-source placeholder="اختیاری؛ مانند نام دستورالعمل، ماده و صفحه"></label>' +
        '<label class="nbi-field nbi-span-4">متن دقیق اطلاعات یا توضیحات ارائه‌شده<textarea data-nbi-body rows="3" placeholder="متن آموزش، توضیح، دستورالعمل یا پاسخ را بنویس"></textarea></label>' +
      '</div>';
    row.querySelector('[data-nbi-title]').value = String(defaults.title || '');
    row.querySelector('[data-nbi-source]').value = String(defaults.source || '');
    row.querySelector('[data-nbi-body]').value = String(defaults.body || '');
    host.appendChild(row);
  }
  function collectItems() {
    var host = byId('nbi-items');
    var rows = host ? host.querySelectorAll('[data-nbi-item]') : [];
    var result = [];
    for (var i = 0; i < rows.length; i++) {
      var title = String(rows[i].querySelector('[data-nbi-title]').value || '').trim();
      var source = String(rows[i].querySelector('[data-nbi-source]').value || '').trim();
      var body = String(rows[i].querySelector('[data-nbi-body]').value || '').trim();
      if (!title && !source && !body) continue;
      if (!title || !body) throw new Error('برای هر بند، عنوان و متن اطلاعات ارائه‌شده را کامل کن.');
      result.push({ order:i+1,title:title,source:source,body:body });
    }
    var summary = byId('nbi-summary');
    if (!result.length && (!summary || !summary.value.trim())) {
      throw new Error('حداقل یک بند اطلاعاتی یا خلاصه موضوع را وارد کن.');
    }
    return result;
  }
  function clearForm() {
    ['nbi-title','nbi-summary','nbi-recipient-role','nbi-recipient-phone','nbi-followup','nbi-notes'].forEach(function(id) {
      var el=byId(id); if(el) el.value='';
    });
    var c=activeCase();
    formCaseKey = caseKey(c);
    guideLoaded = false;
    if (byId('nbi-guide-profile')) byId('nbi-guide-profile').value = c ? suggestedGuide(c) : 'general';
    if (byId('nbi-delivery-confirmed')) byId('nbi-delivery-confirmed').checked = false;
    if (byId('nbi-delivery-check')) byId('nbi-delivery-check').hidden = true;
    if (byId('nbi-recipient')) byId('nbi-recipient').value=c ? String(c.name || '') : '';
    if (byId('nbi-date')) byId('nbi-date').value=today();
    if (byId('nbi-category')) byId('nbi-category').selectedIndex=0;
    if (byId('nbi-method')) byId('nbi-method').selectedIndex=1;
    if (byId('nbi-files')) byId('nbi-files').value='';
    if (byId('nbi-items')) byId('nbi-items').innerHTML='';
    blockSeq=0;
    addItem();
    if (byId('nbi-status')) byId('nbi-status').textContent='';
  }
  function recordNumber(c) {
    var dateDigits = String(today())
      .replace(/[۰-۹]/g, function(d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function(d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\D/g,'').slice(0,8);
    return 'اط-' + String(ensureRecords(c).length + 1).padStart(4,'0') + '-' + (dateDigits || String(Date.now()).slice(-8));
  }
  function collectForm(c) {
    var items = collectItems();
    var files = byId('nbi-files') && byId('nbi-files').files ? Array.prototype.slice.call(byId('nbi-files').files) : [];
    return {
      id: 'BINFO-' + Date.now(),
      recordNo: recordNumber(c),
      title: String(byId('nbi-title').value || '').trim() || 'اطلاعات ارائه‌شده به بهره‌بردار',
      category: byId('nbi-category').value,
      date: String(byId('nbi-date').value || '').trim() || today(),
      method: byId('nbi-method').value,
      educationalGuide:guideLoaded,
      recipient: String(byId('nbi-recipient').value || '').trim() || String(c.name || ''),
      recipientRole: String(byId('nbi-recipient-role').value || '').trim(),
      recipientPhone: String(byId('nbi-recipient-phone').value || '').trim(),
      summary: String(byId('nbi-summary').value || '').trim(),
      items: items,
      followup: String(byId('nbi-followup').value || '').trim(),
      notes: String(byId('nbi-notes').value || '').trim(),
      attachments: [],
      attachmentWarnings: [],
      applicantSnapshot: {
        caseId:String(c.id || ''),
        code:String(c.code || ''),
        name:String(c.name || ''),
        project:String(c.project || ''),
        cap:String(c.cap || ''),
        landParcel:String(c.landParcel || '')
      },
      createdAt:new Date().toISOString(),
      _files:files
    };
  }
  async function saveRecord() {
    var c=activeCase();
    if(!c) { notify('ابتدا پرونده بهره‌بردار را انتخاب کن.',true); return; }
    if (formCaseKey !== caseKey(c)) { syncFormCase(c); notify('پرونده فعال تغییر کرد؛ فرم را برای پرونده جدید آماده کنید.',true); return; }
    if (guideLoaded && (!byId('nbi-delivery-confirmed').checked || !byId('nbi-date').value.trim() || !byId('nbi-method').value)) {
      notify('برای ثبت تحویل راهنما، تاریخ و روش ارائه را درج و تحویل واقعی را تأیید کنید. برای پیش‌نویس از پیش‌نمایش استفاده کنید.',true);
      return;
    }
    var button=byId('nbi-save');
    var status=byId('nbi-status');
    if(button){button.disabled=true;button.textContent='در حال ثبت...';}
    try {
      var record=collectForm(c);
      if(record._files.length) {
        if(!window.NezamDriveDocuments || typeof window.NezamDriveDocuments.uploadFiles!=='function') {
          throw new Error('ماژول بایگانی Google Drive در دسترس نیست؛ فایل‌ها بارگذاری نشدند.');
        }
        var result=await window.NezamDriveDocuments.uploadFiles(record._files,{
          caseId:String(c.id || ''),
          fullName:String(c.name || ''),
          nationalCode:String(c.nid || c.code || ''),
          docCode:('BENEFICIARY-INFO-' + record.recordNo).slice(0,110),
          docTitle:('اطلاعات ارائه‌شده به بهره‌بردار - ' + record.recordNo).slice(0,160)
        });
        record.attachments=(result.successes || []).map(function(doc){
          return {
            id:String(doc.id || doc.fileId || ''),
            fileName:String(doc.name || doc.fileName || ''),
            mimeType:String(doc.mimeType || ''),
            size:Number(doc.size || 0),
            webViewLink:String(doc.webViewLink || ''),
            downloadUrl:String(doc.downloadUrl || ''),
            docCode:String(doc.docCode || '')
          };
        });
        record.attachmentWarnings=(result.failures || []).map(function(item){return String(item.fileName || '') + ': ' + String(item.message || 'خطا');});
      }
      delete record._files;
      var records=ensureRecords(c);
      records.push(record);
      if(typeof window.logCaseAction==='function') window.logCaseAction(c,'ثبت برگه اطلاعات تحویل‌شده به بهره‌بردار، شماره ' + record.recordNo);
      var saved=typeof window.saveAllDB==='function' ? window.saveAllDB() : false;
      if(!saved) {
        records.pop();
        throw new Error('ذخیره پرونده در حافظه سامانه موفق نبود؛ برگه به پرونده افزوده نشد.');
      }
      renderRecords();
      if (caseKey(activeCase()) === caseKey(c)) clearForm();
      if(record.attachmentWarnings.length) {
        notify('برگه ثبت شد؛ اما بارگذاری ' + record.attachmentWarnings.length + ' فایل ناموفق بود. جزئیات را در سابقه برگه ببین.',true);
      } else {
        notify('برگه اطلاعات ارائه‌شده با موفقیت در پرونده ثبت شد.');
      }
    } catch(error) {
      if(status) status.textContent=String(error && error.message ? error.message : error);
      notify(String(error && error.message ? error.message : error),true);
    } finally {
      if(button){button.disabled=false;button.textContent='💾 ثبت در پرونده';}
    }
  }
  function printHtml(record) {
    var title = record.title || 'اطلاعات ارائه‌شده به بهره‌بردار';
    var active = activeCase() || {};
    var applicant = record.applicantSnapshot || {};
    var applicantName = applicant.name || active.name || '';
    var caseCode = applicant.code || active.code || '';
    var requestDraft = record.requestDraft === true;
    var draft = record.educationalGuide === true && record.recordNo === 'پیش‌نمایش';
    var attachmentCount = (record.attachments || []).length;
    var attachmentLabel = attachmentCount ? fa(attachmentCount) + ' فایل' : 'ندارد';

    // این بخش یک سند چاپی مستقل دارد؛ از CSS عمومی چاپ نامه‌ها استفاده نمی‌کند.
    var letterheadBuilder = window.buildSingleA4HTML;
    if (typeof letterheadBuilder !== 'function') {
      throw new Error('موتور سربرگ رسمی دفتر بارگذاری نشده است؛ صفحه را تازه‌سازی کنید و دوباره چاپ بگیرید.');
    }

    var templateHtml = letterheadBuilder('', '', record.recordNo || '', record.date || '',
      attachmentLabel, '', false, true, 'A4', false, '', '', 'NONE');
    var templateHost = document.createElement('div');
    templateHost.innerHTML = templateHtml;
    var templatePage = templateHost.querySelector('.a4-page');
    var headerNode = templatePage && templatePage.querySelector('.lh-top');
    var footerNode = templatePage && templatePage.querySelector('.lh-foot');
    if (!headerNode || !footerNode) {
      throw new Error('ساخت سربرگ رسمی دفتر ناموفق بود؛ قالب سربرگ را بررسی کنید.');
    }

    var footerNotice = footerNode.querySelector('.f-warn');
    if (footerNotice) {
      footerNotice.textContent = requestDraft ? 'پیش‌نویس درخواست؛ اعتبار آن منوط به بررسی و امضای متقاضی و ثبت رسمی است.' : draft ? 'این پیش‌نویس آموزشی است و سند تحویل، مجوز یا موافقت با واگذاری نیست.' : 'این برگه سابقه ارائه اطلاعات و مدارک به بهره‌بردار است و جایگزین مجوز یا تأیید مرجع صادرکننده نیست.';
    }

    var items = (record.items || []).map(function(item,index) {
      return '<section class="item"><h3>' + esc(fa(index + 1)) + '. ' + esc(item.title) + '</h3>' +
        (item.source ? '<div class="source">مستند / مرجع: ' + esc(item.source) + '</div>' : '') +
        '<p>' + esc(item.body).replace(/\r?\n/g,'<br>') + '</p></section>';
    }).join('');

    var attachments = (record.attachments || []).map(function(file) {
      var url = String(file.webViewLink || file.downloadUrl || '');
      return '<li>' + esc(file.fileName || 'پیوست') +
        (url.indexOf('https://drive.google.com/') === 0
          ? ' — <a href="' + esc(url) + '">مشاهده در بایگانی</a>' : '') + '</li>';
    }).join('');

    var warnings = (record.attachmentWarnings || []).length
      ? '<p class="warning">فایل‌های بارگذاری‌نشده: ' + esc(record.attachmentWarnings.join('؛ ')) + '</p>' : '';

    var content = requestDraft ?
      '<main class="nbi-print-content" dir="rtl"><h1>' + esc(title) + '</h1><p class="warning">پیش‌نویس درخواست؛ ثبت دبیرخانه نشده</p>' +
      '<div class="request-body">' + String(record.requestBody || '').split(/\n\s*\n/).map(function(part){return '<p>' + esc(part).replace(/\r?\n/g,'<br>') + '</p>';}).join('') + '</div>' +
      '<div class="signature"><div>متقاضی / بهره‌بردار<span>نام، امضا و اثر انگشت</span></div><div>تاریخ<span>……………………</span></div></div></main>' :
      '<main class="nbi-print-content" dir="rtl">' +
      '<h1>' + esc(title) + '</h1>' +
      (draft ? '<p class="warning">پیش‌نویس راهنما، تحویل‌نشده</p>' : '') +
      '<div class="meta">' +
        '<div>متقاضی / بهره‌بردار: <b>' + esc(applicantName) + '</b></div>' +
        '<div>کلاسه پرونده: <b>' + esc(caseCode) + '</b></div>' +
        '<div>' + (draft ? 'دریافت‌کننده پیشنهادی' : 'دریافت‌کننده') + ': <b>' + esc(record.recipient || '—') + '</b></div>' +
        '<div>سمت / نسبت: <b>' + esc(record.recipientRole || '—') + '</b></div>' +
        '<div>دسته اطلاعات: <b>' + esc(record.category || '—') + '</b></div>' +
        (draft ? '' : '<div>روش ارائه: <b>' + esc(record.method || '—') + '</b></div>') +
        (record.recipientPhone ? '<div>شماره تماس دریافت‌کننده: <b>' + esc(record.recipientPhone) + '</b></div>' : '') +
      '</div>' +
      (record.summary ? '<section class="text-section"><h2>' + (record.educationalGuide ? 'خلاصه طرح و هدف راهنما' : 'خلاصه موضوع و هدف ارائه اطلاعات') + '</h2><p>' + esc(record.summary).replace(/\r?\n/g,'<br>') + '</p></section>' : '') +
      (items ? '<h2 class="section-title">' + (record.educationalGuide ? 'راهنمای مرحله‌به‌مرحله' : 'شرح اطلاعات، راهنمایی‌ها و مدارک ارائه‌شده') + '</h2>' + items : '') +
      (record.followup ? '<section class="text-section"><h2>اقدام بعدی / پیگیری</h2><p>' + esc(record.followup).replace(/\r?\n/g,'<br>') + '</p></section>' : '') +
      (record.notes ? '<section class="text-section"><h2>توضیحات تکمیلی</h2><p>' + esc(record.notes).replace(/\r?\n/g,'<br>') + '</p></section>' : '') +
      (attachments ? '<section class="text-section"><h2>فایل‌های پیوست</h2><ul>' + attachments + '</ul></section>' : '') +
      warnings +
      '<div class="signature">' +
        (draft ? '' : '<div><b>تحویل‌دهنده / مسئول دفتر</b><span>نام و امضا</span></div>' +
        '<div><b>دریافت‌کننده / بهره‌بردار</b><span>نام، امضا و اثر انگشت</span></div>') +
      '</div>' +
      '</main>';

    var baseHref = String(document.baseURI || window.location.href).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    var officialHeader = headerNode.outerHTML;
    var officialFooter = footerNode.outerHTML;
    var css = [
      '*{box-sizing:border-box;font-family:Tahoma,"Segoe UI","Noto Sans Arabic",Arial,sans-serif;}',
      'html,body{margin:0!important;padding:0!important;direction:rtl;text-align:right;background:#fff;color:#172a1d;}',
      'body{font-size:12pt;line-height:1.75;}',
      '.lh-top{width:100%;color:#fff;padding:5mm 8mm;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #f3e06b;flex-shrink:0;}',
      '.lh-r{width:42%;text-align:right;}.lh-sub{font-size:8.5pt;font-weight:700;}.lh-main{font-size:10.5pt;font-weight:900;color:#f3e06b;}',
      '.lh-c{width:20%;text-align:center;font-size:12pt;font-weight:900;}.lh-l{width:34%;font-size:9pt;background:rgba(0,0,0,.18);padding:2.5mm 3.5mm;border-radius:6px;}',
      '.m-row{display:flex;justify-content:space-between;margin-bottom:1mm;gap:2mm;}',
      '.lh-foot{width:100%;color:#fff;padding:3.5mm 8mm;border-top:2.5px solid #f3e06b;font-size:8pt;flex-shrink:0;}',
      '.f-warn{text-align:center;font-weight:800;color:#f3e06b;margin-bottom:1mm;}.f-info{display:flex;justify-content:space-between;align-items:center;gap:4mm;}',
      '.nbi-print-content{width:100%;margin:0;padding:0;min-width:0;}',
      '.nbi-print-content h1{text-align:center;font-size:15pt;line-height:1.5;margin:0 0 5mm;color:#1b4332;break-after:avoid;page-break-after:avoid;}',
      '.nbi-print-content h2{font-size:12pt;line-height:1.5;color:#245b3a;margin:4mm 0 1.5mm;break-after:avoid;page-break-after:avoid;}',
      '.nbi-print-content p{margin:1.5mm 0;text-align:right;line-height:1.75;overflow-wrap:anywhere;orphans:3;widows:3;}',
      '.nbi-print-content .meta{display:grid;grid-template-columns:1fr 1fr;gap:2mm 4mm;padding:3mm;margin:0 0 4mm;border:1px solid #cdd8cf;border-radius:2mm;break-inside:avoid;page-break-inside:avoid;}',
      '.nbi-print-content .meta>div{min-width:0;overflow-wrap:anywhere;}',
      '.nbi-print-content .item{margin:2.5mm 0;padding:2.5mm 3mm;border:1px solid #d7e1d9;border-radius:2mm;break-inside:auto;page-break-inside:auto;}',
      '.nbi-print-content .item h3{margin:0 0 1mm;font-size:12pt;line-height:1.5;color:#22583a;break-after:avoid;page-break-after:avoid;}',
      '.nbi-print-content .source{font-size:8.5pt;color:#647368;margin-bottom:1mm;overflow-wrap:anywhere;}',
      '.nbi-print-content .warning{background:#fff8e9;padding:2.5mm;border:1px solid #ead8a8;}',
      '.nbi-print-content .signature{margin-top:7mm;display:grid;grid-template-columns:1fr 1fr;gap:12mm;text-align:center;break-inside:avoid;page-break-inside:avoid;}',
      '.nbi-print-content .signature div{min-height:18mm;display:flex;flex-direction:column;justify-content:space-between;align-items:center;font-weight:bold;}',
      '.nbi-print-content .signature span{display:block;width:75%;border-top:1px solid #888;padding-top:1.5mm;font-weight:normal;}',
      '.nbi-print-content ul{margin:1mm 0;padding-right:6mm;}.nbi-print-content li{margin:1mm 0;overflow-wrap:anywhere;}',
      '@page{size:A4 portrait;margin:10mm 8mm;}',
      '.nbi-header .lh-top,.nbi-footer .lh-foot{position:static!important;height:auto!important;max-height:none!important;transform:none!important;overflow:visible!important;}',
      '.lh-top>*,.f-info>*,.m-row>*{min-width:0;white-space:normal;overflow-wrap:anywhere;}.m-row,.f-info{flex-wrap:wrap;}',
      '.nbi-print-content{clear:both;overflow-wrap:anywhere;orphans:3;widows:3;}.nbi-print-content .source{break-after:avoid;}.nbi-print-content .item{box-decoration-break:clone;}',
      '.nbi-header,.nbi-footer{display:block;position:static;overflow-wrap:anywhere;break-inside:avoid;page-break-inside:avoid;}',
      '.nbi-header{margin-bottom:5mm;break-after:avoid;page-break-after:avoid;}.nbi-footer{margin-top:5mm;}',
      '.lh-top img{max-width:100%;max-height:18mm;object-fit:contain;}.nbi-print-content{padding:0 5mm;}',
      '@media screen{html{background:#e5e7eb;}body{width:210mm;margin:12mm auto!important;padding:5mm!important;box-shadow:0 2mm 8mm rgba(0,0,0,.16);}}',
      '@media print{*{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}}'
    ].join('\n');

    return '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<base href="' + baseHref + '">' +
      '<title>' + esc(title) + '</title><style>' + css + '</style></head><body>' +
      '<header class="nbi-header">' + officialHeader + '</header>' + content +
      '<footer class="nbi-footer">' + officialFooter + '</footer>' +
      '</body></html>';
  }
  function printRecord(record) {
    try {
      if (!window.NezamCaseFileAccess) throw new Error('پیش‌نمایش بارگذاری نشده است؛ صفحه را تازه‌سازی کنید.');
      window.NezamCaseFileAccess.showPrint(record.title || 'پیش‌نمایش برگه', printHtml(record));
    } catch(error) {
      notify(error && error.message ? error.message : 'آماده‌سازی چاپ با سربرگ رسمی ناموفق بود.', true);
    }
  }
  function renderRecords() {
    var c=activeCase();
    var host=byId('nbi-record-list');
    var summary=byId('nbi-case-summary');
    if(!host) return;
    syncFormCase(c);
    if(requestCaseKey !== caseKey(c)) resetRequest(c);
    if(!c) {
      if(summary) summary.textContent='ابتدا یک پرونده فعال انتخاب شود.';
      host.innerHTML='<div class="text-muted small">پرونده‌ای انتخاب نشده است.</div>';
      return;
    }
    if(summary) summary.textContent='پرونده فعال: ' + String(c.code || '') + ' — ' + String(c.name || '');
    var records=ensureRecords(c).slice().reverse();
    if(!records.length) {
      host.innerHTML='<div class="text-muted small">برای این پرونده هنوز برگه اطلاعات ارائه‌شده ثبت نشده است.</div>';
      return;
    }
    host.innerHTML=records.map(function(record){
      return '<div class="nbi-record-row"><div><b>' + esc(record.recordNo || '') + ' — ' + esc(record.title || '') + '</b>' +
        '<small>' + esc(record.date || '') + ' · ' + esc(record.category || '') + ' · ' + esc((record.items || []).length) + ' بند · ' + esc((record.attachments || []).length) + ' پیوست</small></div>' +
        '<div class="nbi-record-actions"><button type="button" data-nbi-print="' + esc(record.id) + '">مشاهده / چاپ</button></div></div>';
    }).join('');
  }
  function findRecord(id) {
    var c=activeCase();
    if(!c) return null;
    var records=ensureRecords(c);
    for(var i=0;i<records.length;i++) if(String(records[i].id)===String(id)) return records[i];
    return null;
  }
  function mount() {
    var pane=byId('pane-print');
    if(!pane || byId(ROOT)) return;
    var anchor=pane.querySelector('.a4-stage-bg');
    if(!anchor) return;
    anchor.insertAdjacentHTML('beforebegin',formMarkup());
    byId('nbi-request-preview').addEventListener('click',previewRequest);
    byId('nbi-request-reset').addEventListener('click',function(){
      if (byId('nbi-request-body').value && !window.confirm('متن فعلی با اطلاعات پرونده جایگزین شود؟')) return;
      resetRequest(activeCase());
    });
    resetRequest(activeCase());
    byId('nbi-load-guide').addEventListener('click',loadGuide);
    byId('nbi-add-item').addEventListener('click',function(){addItem();});
    byId('nbi-items').addEventListener('click',function(event){
      var btn=event.target.closest('[data-nbi-remove]');
      if(!btn) return;
      var row=btn.closest('[data-nbi-item]');
      if(row) row.remove();
      if(!byId('nbi-items').querySelector('[data-nbi-item]')) addItem();
    });
    byId('nbi-save').addEventListener('click',saveRecord);
    byId('nbi-preview').addEventListener('click',function(){
      var c=activeCase();
      if(!c){notify('ابتدا پرونده بهره‌بردار را انتخاب کن.',true);return;}
      if (formCaseKey !== caseKey(c)) { syncFormCase(c); notify('پرونده فعال تغییر کرد؛ فرم را برای پرونده جدید آماده کنید.',true); return; }
      try{
        var record=collectForm(c);
        if (record.educationalGuide) record.date='';
        record.recordNo='پیش‌نمایش';
        record.applicantSnapshot={code:c.code,name:c.name};
        printRecord(record);
      }catch(error){notify(error.message || String(error),true);}
    });
    byId('nbi-clear').addEventListener('click',clearForm);
    byId('nbi-record-list').addEventListener('click',function(event){
      var btn=event.target.closest('[data-nbi-print]');
      if(!btn) return;
      var record=findRecord(btn.getAttribute('data-nbi-print'));
      if(record) printRecord(record);
    });
    clearForm();
    renderRecords();
  }
  function init() {
    addStyles();
    mount();
    if(typeof window.refreshAllViews==='function' && !window.refreshAllViews.__nbiWrapped) {
      var original=window.refreshAllViews;
      var wrapped=function(){
        var result=original.apply(this,arguments);
        renderRecords();
        return result;
      };
      wrapped.__nbiWrapped=true;
      window.refreshAllViews=wrapped;
    }
    if(typeof window.loadActiveCaseIntoForm==='function' && !window.loadActiveCaseIntoForm.__nbiWrapped) {
      var originalLoad=window.loadActiveCaseIntoForm;
      var wrappedLoad=function(){
        var result=originalLoad.apply(this,arguments);
        renderRecords();
        return result;
      };
      wrappedLoad.__nbiWrapped=true;
      window.loadActiveCaseIntoForm=wrappedLoad;
    }
    window.Nezaam636BeneficiaryInformation={render:renderRecords,print:printRecord};
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();