// Local review only. Never render imported text or replace existing records.
(function () {
  'use strict';
  const sections = [
    ['casesDB','nezam636_unified_cases','پرونده'],
    ['lettersDB','nezam636_letters','نامه'],
    ['tasksDB','nezam636_tasks','پیگیری']
  ];
  const dialog = document.createElement('dialog');
  dialog.id = 'office-recovery';
  dialog.dir = 'rtl';
  dialog.setAttribute('aria-labelledby','recovery-title');
  dialog.style.cssText = 'max-width:min(95vw,540px);width:100%;padding:22px;border:1px solid #d5e5df;border-radius:16px;color:#193b35;margin:auto;box-shadow:0 16px 60px #132e3440';
  dialog.innerHTML = '<form method="dialog" class="d-flex justify-content-between align-items-center mb-3">'+
    '<h2 class="h5 fw-bold m-0" id="recovery-title">پشتیبان و بازیابی</h2><button class="btn btn-sm btn-light">بستن</button></form>'+
    '<p class="small">خروجی شامل سوابق ثبت‌شدهٔ این مرورگر است. فایل را خصوصی نگه دارید. اصل پیوست‌ها در Drive می‌ماند.</p>'+
    '<button class="btn btn-success" id="office-export" type="button">دانلود پشتیبان JSON</button><hr>'+
    '<label class="fw-bold mb-2" for="office-import">بررسی پشتیبان دفتر یا بانک اصلی Drive</label>'+
    '<input class="form-control" id="office-import" type="file" accept=".json,application/json">'+
    '<p class="small my-2">فقط فایل مطمئن خودتان را انتخاب کنید. بررسی در همین مرورگر انجام می‌شود و اطلاعات را تغییر نمی‌دهد.</p>'+
    '<div id="office-review" role="status" style="white-space:pre-line;background:#eff7f4;padding:12px;border-radius:10px;line-height:2"></div>'+
    '<button class="btn btn-success mt-3" type="button" id="office-apply" hidden>افزودن سوابق جاافتاده</button>';
  document.body.append(dialog);
  const find = id => document.getElementById(id);
  const input = find('office-import'), review = find('office-review'), apply = find('office-apply');
  let generation = 0, pending = null;
  const fa = n => n.toLocaleString('fa-IR');
  const current = () => ({casesDB, lettersDB, tasksDB});
  function state() {
    return JSON.stringify([current(), localStorage.getItem(NEZAM_DELETION_MANIFEST_KEY),
      localStorage.getItem('__gdrive_sync_ts'), localStorage.getItem('__gdrive_local_change_ts')]);
  }

  function download() {
    const data = {version:'636-PRO-V4',exportDate:todayShamsi(),exportedAt:new Date().toISOString(),
      ...current(),actSpecs:ACT_SPECS,docChecklists:DOC_CHECKLISTS,
      deletionManifest:readNezamDeletionManifest()};
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    link.download = 'Office636-'+data.exportedAt.replace(/[:.]/g,'-')+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    return true;
  }
  window.exportFullSystemBackup = download;
  find('office-export').onclick = download;
  function clear() {
    generation++;
    pending = null;
    apply.hidden = true;
    apply.disabled = true;
    apply.style.setProperty('display','none','important');
    input.value = '';
  }
  dialog.addEventListener('close',clear);
  find('office-recovery-open').onclick = () => {
    clear();
    review.textContent = 'اطلاعات دستگاه · '+sections.map(([key,,label])=>fa(current()[key].length)+' '+label).join('، ');
    dialog.showModal();
  };

  function parseFile(text) {
    let raw = JSON.parse(text.replace(/^\uFEFF/, ''), (name,value)=>{
      if (['__proto__','constructor','prototype'].includes(name)) throw Error();
      return value;
    });
    if (Array.isArray(raw) && raw.length === 1) raw = raw[0];
    if (raw.fullDatabase) raw = raw.fullDatabase;
    const cloud = raw._type === 'FULL_STORAGE_SYNC';
    if (!cloud && !['636-PRO-V3','636-PRO-V4'].includes(raw.version)) throw Error();
    const records = {};
    for (const [key,stored] of sections) {
      let rows = raw[key];
      if (cloud) {
        if (typeof raw.storage[stored] !== 'string') throw Error();
        rows = JSON.parse(raw.storage[stored]);
      }
      const ids = new Set();
      if (!Array.isArray(rows)) throw Error();
      for (const r of rows) {
        if (!r || !['number','string'].includes(typeof r.id) || !String(r.id).trim() ||
            ids.has(String(r.id).trim())) throw Error();
        ids.add(String(r.id).trim());
      }
      records[key] = rows;
    }
    const manifest = cloud ? raw.storage[NEZAM_DELETION_MANIFEST_KEY] :
      raw.version === '636-PRO-V3' ? null : JSON.stringify(raw.deletionManifest);
    if ((cloud || raw.version === '636-PRO-V4') && typeof manifest !== 'string') throw Error();
    return {records, manifest:checkedOfficeManifest(manifest)};
  }

  function safeRecord(value) {
    if (!value || typeof value !== 'object') return typeof value !== 'string' ||
      !/(?:[<>]|(?:javascript|vbscript)\s*:|data:text\/html)/i.test(value);
    return Object.entries(value).every(([k,v])=>!['__proto__','constructor','prototype'].includes(k) && safeRecord(v));
  }

  function plan(file) {
    const manifest = mergeNezamDeletionManifests(checkedOfficeManifest(localStorage.getItem(NEZAM_DELETION_MANIFEST_KEY)),file.manifest);
    const live = current();
    const codes = new Set(live.casesDB.map(r=>caseCodeKey(r.code || '')).filter(Boolean));
    const numbers = new Set(live.lettersDB.map(r=>caseCodeKey(r.registryNo || '')).filter(Boolean));
    const cases = new Set(live.casesDB.map(r=>String(r.id)));
    const additions = {}, summary = [];
    let count = 0, skipped = 0;
    for (const [key,,label] of sections) {
      const known = new Set(live[key].map(r=>String(r.id)));
      const add = additions[key] = [];
      for (const row of file.records[key]) {
        if (known.has(String(row.id))) continue;
        const isCase = key === 'casesDB', isLetter = key === 'lettersDB';
        const serial = isCase ? row.code : isLetter ? row.registryNo : '';
        const used = isCase ? codes : numbers;
        const normalized = caseCodeKey(serial || '');
        if (!/^[\p{L}\p{N}_.:/-]+$/u.test(String(row.id)) || !safeRecord(row) ||
            (serial != null && !['number','string'].includes(typeof serial)) ||
            (normalized && used.has(normalized)) ||
            (!isCase && row.caseId && !cases.has(String(row.caseId))) ||
            (isCase && (!String(row.name || '').trim() || isNezamCaseDeleted(row,manifest))) ||
            (isLetter && (!['IN','OUT'].includes(row.type) || isNezamLetterDeleted(row,manifest))) ||
            (!isCase && !isLetter && !String(row.title || '').trim())) {
          skipped++;
          continue;
        }
        if (normalized) used.add(normalized);
        if (isCase) cases.add(String(row.id));
        add.push(row);
      }
      count += add.length;
      summary.push(label+' · در فایل '+fa(file.records[key].length)+'، قابل افزودن '+fa(add.length));
    }
    if (skipped) summary.push(fa(skipped)+' مورد حذف‌شده، دارای تعارض، متن قالب‌بندی‌شده یا نیازمند بررسی کنار گذاشته شد.');
    summary.push('سوابق موجود و تنظیمات تغییر نمی‌کنند.');
    return {additions,count,summary:summary.join('\n'),before:state()};
  }
  async function inspect(e) {
    const file = e.target.files[0];
    clear();
    if (!file) return;
    const id = generation;
    review.textContent = 'در حال بررسی…';
    try {
      if (!file.size || file.size > 32*1024*1024) throw Error();
      const text = await file.text();
      if (id !== generation) return;
      pending = plan(parseFile(text));
      review.textContent = pending.summary;
      if (pending.count && !window.canRecoverOfficeRecords()) {
        review.textContent += '\nابتدا ذخیره و بازخوانی Drive را تکمیل کنید، سپس فایل را دوباره انتخاب کنید.';
      } else if (pending.count) {
        apply.hidden = false;
        apply.disabled = false;
        apply.style.removeProperty('display');
      }
    } catch (_) {
      if (id === generation) review.textContent = 'فایل ناقص یا نامعتبر است، شناسهٔ تکراری دارد یا حجم آن از ۳۲ مگابایت بیشتر است. تغییری انجام نشد.';
    }
  }
  input.onchange = inspect;
  window.importFullSystemBackup = inspect;
  apply.onclick = () => {
    const item = pending;
    clear();
    const valid = () => item && !caseDraft && !editingLetterId && window.canRecoverOfficeRecords() && state() === item.before;
    if (!valid()) {
      review.textContent = 'وضعیت دفتر تغییر کرده یا پیش‌نویس باز است. پس از پایان ویرایش و همگام‌سازی، دوباره بررسی کنید.';
      return;
    }
    if (!confirm('ابتدا یک پشتیبان از اطلاعات فعلی دانلود می‌شود. فایل را در محل خصوصی نگه دارید. ادامه می‌دهید؟')) return;
    download();
    if (!confirm('پس از اطمینان از دانلود، افزودن '+fa(item.count)+' سابقه از فایل مطمئن خودتان و ارسال به Drive را تأیید می‌کنید؟')) return;
    if (!valid()) { review.textContent = 'اطلاعات تغییر کرده است. فایل را دوباره بررسی کنید.'; return; }
    const previous = current();
    let committed = false;
    try {
      casesDB = JSON.parse(JSON.stringify(casesDB)).concat(item.additions.casesDB);
      lettersDB = lettersDB.concat(item.additions.lettersDB);
      tasksDB = tasksDB.concat(item.additions.tasksDB);
      normalizeAllCasesSchema();
      // Only normalize the appended cases. Keep original objects for open views.
      casesDB = previous.casesDB.concat(casesDB.slice(previous.casesDB.length));
      commitOfficeStorage([], false);
      committed = true;
      refreshAllViews();
      review.textContent = fa(item.count)+' سابقه در دستگاه ثبت شد. تأیید ذخیره در Drive را از نوار بالا بررسی کنید.';
    } catch (_) {
      if (!committed) {
        casesDB = previous.casesDB;
        lettersDB = previous.lettersDB;
        tasksDB = previous.tasksDB;
      }
      review.textContent = committed ? 'ثبت محلی انجام شد. برای نمایش، صفحه را بازخوانی کنید.' :
        'ثبت کامل نشد. وضعیت حافظه و آخرین پشتیبان را بررسی کنید.';
    }
  };
})();
