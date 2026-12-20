/* Private archive access via the office's existing case-scoped Drive bridge. */
(function () {
  'use strict';
  var imageTypes = { png:'image/png', jpg:'image/jpeg', jpeg:'image/jpeg', gif:'image/gif', webp:'image/webp' };
  var allowed = ['application/pdf','image/png','image/jpeg','image/gif','image/webp'];
  var maxBytes = 10 * 1024 * 1024;
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c];
    });
  }
  function inlineType(file) {
    var mime = String(file.mimeType || '').toLowerCase();
    if (allowed.indexOf(mime) !== -1) return mime;
    if (mime && mime !== 'application/octet-stream') return '';
    var ext = String(file.fileName || file.name || '').split('.').pop().toLowerCase();
    return ext === 'pdf' ? 'application/pdf' : (Object.hasOwn(imageTypes, ext) ? imageTypes[ext] : '');
  }
  function buttons(file, caseId, viewLabel, downloadLabel) {
    var fileId = file.fileId || file.id;
    var type = inlineType(file);
    if (!caseId || !fileId || !type || Number(file.size) > maxBytes) return null;
    var attrs = ' data-case-id="' + esc(caseId) + '" data-case-file-id="' + esc(fileId) +
      '" data-case-file-type="' + esc(type) + '" data-case-file-name="' + esc(file.fileName || file.name || 'فایل') + '"';
    function button(action, label, style) {
      return '<button type="button" class="btn btn-sm btn-outline-' + style +
        ' py-0 px-2" data-case-file-action="' + action + '"' + attrs + '>' + esc(label) + '</button>';
    }
    return button('view', viewLabel, 'primary') + (downloadLabel ? button('download', downloadLabel, 'secondary') : '');
  }
  function toast(message) {
    if (typeof window.showToastMsg === 'function') window.showToastMsg(message, true);
    else window.alert(message);
  }
  function button(label) {
    var el = document.createElement('button');
    el.type = 'button'; el.className = 'btn btn-sm btn-outline-secondary';
    el.textContent = label;
    return el;
  }
  function show(title, cleanup) {
    var existing = document.getElementById('case-file-local-preview');
    if (existing) existing.close();
    var dialog = document.createElement('dialog');
    dialog.id = 'case-file-local-preview'; dialog.dir = 'rtl';
    dialog.style.cssText = 'width:min(980px,94vw);max-width:94vw;height:90vh;height:90dvh;max-height:92vh;padding:12px;border:1px solid #b6c4be;border-radius:12px;box-shadow:0 12px 45px #172a1d66';
    dialog.setAttribute('aria-label', title);
    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px';
    var heading = document.createElement('strong');
    heading.style.cssText = 'flex:1;min-width:0;overflow-wrap:anywhere';
    heading.textContent = title;
    bar.appendChild(heading);
    var close = button('بستن');
    close.addEventListener('click', function () { dialog.close(); });
    bar.appendChild(close);
    var body = document.createElement('div');
    body.style.cssText = 'display:flex;flex:1;min-height:0;overflow:auto;background:#e5e7eb';
    var layout = document.createElement('div');
    layout.style.cssText = 'height:100%;display:flex;flex-direction:column';
    layout.append(bar, body);
    dialog.appendChild(layout);
    dialog.addEventListener('close', function () {
      dialog.remove();
      if (cleanup) cleanup();
    }, {once:true});
    document.body.appendChild(dialog);
    dialog.showModal();
    return {bar:bar, body:body, close:close};
  }
  function frame(title) {
    var el = document.createElement('iframe');
    el.title = title; el.style.cssText = 'width:100%;height:100%;border:0';
    el.referrerPolicy = 'no-referrer';
    return el;
  }
  function showPrint(title, html) {
    var modal = show(title);
    var print = button('چاپ / ذخیره PDF');
    print.disabled = true;
    modal.bar.insertBefore(print, modal.close);
    var preview = frame(title);
    preview.setAttribute('sandbox','allow-same-origin allow-modals');
    preview.addEventListener('load', function () { if (preview.contentDocument && preview.contentDocument.querySelector('.nbi-print-content')) print.disabled = false; });
    print.addEventListener('click', function () {
      try { preview.contentWindow.focus(); preview.contentWindow.print(); }
      catch (_) { toast('چاپ در این مرورگر ممکن نشد. از نسخهٔ PDF در بایگانی استفاده کنید.'); }
    });
    preview.srcdoc = html;
    modal.body.appendChild(preview);
  }
  function download(url, name) {
    var link = document.createElement('a');
    link.href = url; link.download = name;
    document.body.appendChild(link);
    try { link.click(); } finally { link.remove(); }
  }
  function showFile(blob, name) {
    var url = URL.createObjectURL(blob);
    var modal;
    try { modal = show(name, function () { URL.revokeObjectURL(url); }); }
    catch (error) { URL.revokeObjectURL(url); throw error; }
    var save = button('دانلود فایل');
    save.addEventListener('click', function () { download(url, name); });
    modal.bar.insertBefore(save, modal.close);
    var view = blob.type === 'application/pdf' ? frame(name) : document.createElement('img');
    if (view.tagName === 'IMG') {
      view.alt = name; view.style.cssText = 'display:block;margin:auto;max-width:100%;height:auto;object-fit:contain';
    }
    view.src = url;
    modal.body.appendChild(view);
  }
  var pending = false;
  document.addEventListener('click', async function (event) {
    var control = event.target.closest && event.target.closest('button[data-case-file-action]');
    if (!control || pending) return;
    var drive = window.NezamDriveDocuments;
    if (!drive || typeof drive.getFileContent !== 'function') { toast('بایگانی آنلاین در دسترس نیست؛ صفحه را تازه‌سازی کنید.'); return; }
    var title = control.textContent;
    var action = control.dataset.caseFileAction;
    var id = control.dataset.caseFileId;
    var caseId = control.dataset.caseId;
    pending = true;
    control.disabled = true;
    control.textContent = 'در حال دریافت…';
    try {
      var ctx = drive.getCaseContext();
      if (ctx.caseId !== caseId) throw new Error('پرونده عوض شده است. فهرست پروندهٔ فعال را دوباره باز کنید.');
      var file = await drive.getFileContent(id, ctx);
      if (drive.getCaseContext().caseId !== caseId) throw new Error('پرونده در زمان دریافت عوض شد؛ فایل باز نشد.');
      if (String(file.id || '') !== id || file.convertedFrom || allowed.indexOf(file.mimeType) === -1 ||
          file.mimeType !== control.dataset.caseFileType || typeof file.data !== 'string' ||
          file.data.length > Math.ceil(maxBytes / 3) * 4) {
        throw new Error('نوع یا شناسهٔ فایل برگشتی با بایگانی مطابق نیست.');
      }
      var data = atob(file.data);
      if (!data.length || data.length > maxBytes || (file.mimeType === 'application/pdf' && !data.startsWith('%PDF-'))) {
        throw new Error('محتوای فایل ناقص است یا از اندازهٔ مجاز بیشتر است.');
      }
      var blob = new Blob([Uint8Array.from(data, function (c) { return c.charCodeAt(0); })], {type:file.mimeType});
      var name = String(file.name || control.dataset.caseFileName || 'فایل').replace(/[\\/\x00-\x1f]/g, '_');
      if (action === 'view') showFile(blob, name);
      else {
        var url = URL.createObjectURL(blob);
        try { download(url, name); }
        finally { window.setTimeout(function () { URL.revokeObjectURL(url); }, 30000); }
      }
    } catch (error) {
      toast('دریافت فایل انجام نشد: ' + (error.message || 'خطای نامشخص'));
    } finally {
      pending = false; control.disabled = false; control.textContent = title;
    }
  });
  window.NezamCaseFileAccess = { inlineType:inlineType, buttons:buttons, showPrint:showPrint };
})();
