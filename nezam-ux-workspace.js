/* Nezam 636 — focused UX workspace helpers.
   Navigation-only enhancement: no case data, Drive sync, print or business rules are changed. */
(function () {
  'use strict';
  if (window.__nezam636UxWorkspace) return;
  window.__nezam636UxWorkspace = true;

  var paletteRoot = null, searchInput = null, resultsHost = null;
  var currentItems = [], filteredItems = [], activeIndex = 0, previousFocus = null, scrollButton = null;

  function normalize(value) {
    return String(value == null ? '' : value).toLocaleLowerCase('fa')
      .replace(/[ي]/g, 'ی').replace(/[ك]/g, 'ک').replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\s+/g, ' ').trim();
  }
  function cleanLabel(element) {
    return String(element && (element.getAttribute('aria-label') || element.innerText || element.textContent) || '')
      .replace(/\s+/g, ' ').trim();
  }
  function makeItem(element, kind, section) {
    var label = cleanLabel(element);
    if (!label) return null;
    var extra = [element.getAttribute('title'), element.getAttribute('data-tip')].filter(Boolean).join(' ');
    return { element: element, label: label, searchText: normalize(label + ' ' + extra), kind: kind, section: section || '' };
  }
  function labelForControl(control) {
    var labelText = '';
    if (control.labels && control.labels.length) labelText = cleanLabel(control.labels[0]);
    if (!labelText) {
      var wrappingLabel = control.closest('label');
      if (wrappingLabel) labelText = cleanLabel(wrappingLabel);
    }
    if (!labelText && control.getAttribute('aria-labelledby')) {
      labelText = control.getAttribute('aria-labelledby').split(/\s+/).map(function (id) {
        var node = document.getElementById(id);
        return node ? cleanLabel(node) : '';
      }).filter(Boolean).join(' ');
    }
    if (!labelText) labelText = control.getAttribute('aria-label') || control.getAttribute('placeholder') || '';
    return String(labelText || '').replace(/\s+/g, ' ').trim();
  }

  function collectItems() {
    var items = [];
    var groups = [
      { selector: 'nav.app-navbar .nav-link', kind: 'بخش اصلی', section: 'ناوبری' },
      { selector: '.case-subtab-btn, .subbar-tab-item', kind: 'زیر‌بخش', section: 'زیرمنوها' },
      { selector: '#pane-office .desk-links a', kind: 'ابزار دفتر', section: 'کارتابل' },
      { selector: '#pane-dashboard .tri-group-card', kind: 'گروه متقاضیان', section: 'پرونده‌ها' }
    ];
    groups.forEach(function (group) {
      document.querySelectorAll(group.selector).forEach(function (element) {
        if (element.closest('[hidden], [inert]') || element.disabled || element.style.display === 'none') return;
        var item = makeItem(element, group.kind, group.section);
        if (item) items.push(item);
      });
    });
    document.querySelectorAll('input, select, textarea').forEach(function (control) {
      if (!control.closest('.sec-pane') || control.closest('[hidden], [inert], #nezam-ux-command-palette') || control.disabled || control.style.display === 'none') return;
      var type = String(control.type || '').toLowerCase();
      if (['hidden', 'submit', 'button', 'reset', 'image'].indexOf(type) !== -1) return;
      var label = labelForControl(control);
      if (!label) return;
      var ownerPane = control.closest('.sec-pane');
      var ownerTitle = '';
      if (ownerPane) {
        var heading = ownerPane.querySelector('h1, h2, h3, h4, .pane-title');
        ownerTitle = heading ? cleanLabel(heading) : '';
      }
      var extra = [control.id, control.name, control.getAttribute('placeholder')].filter(Boolean).join(' ');
      items.push({
        element: control,
        label: label,
        searchText: normalize(label + ' ' + extra + ' ' + ownerTitle),
        kind: 'فیلد فرم',
        section: ownerTitle
      });
    });
    var seen = new Set();
    return items.filter(function(item) {
      var key = item.kind + '|' + item.section + '|' + normalize(item.label);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }
  function createPalette() {
    if (paletteRoot) return;
    paletteRoot = document.createElement('div');
    paletteRoot.id = 'nezam-ux-command-palette';
    paletteRoot.className = 'nezam-ux-palette';
    paletteRoot.hidden = true;
    paletteRoot.setAttribute('role', 'dialog');
    paletteRoot.setAttribute('aria-modal', 'true');
    paletteRoot.setAttribute('aria-labelledby', 'nezam-ux-palette-title');
    paletteRoot.innerHTML =
      '<div class="nezam-ux-palette__backdrop" data-ux-close="1"></div>' +
      '<section class="nezam-ux-palette__panel" role="document">' +
        '<header class="nezam-ux-palette__header">' +
          '<div><strong id="nezam-ux-palette-title">جستجوی هوشمند بخش‌ها</strong><small>بخش، ابزار یا عملیات موردنظر را پیدا کنید</small></div>' +
          '<button type="button" class="nezam-ux-palette__close" data-ux-close="1" aria-label="بستن پنجره">×</button>' +
        '</header>' +
        '<label class="nezam-ux-palette__search-wrap" for="nezam-ux-palette-search"><span aria-hidden="true">⌕</span><input id="nezam-ux-palette-search" type="search" autocomplete="off" placeholder="مثلاً: دبیرخانه، کروکی، ثبت متقاضی…" aria-controls="nezam-ux-palette-results" aria-expanded="true"></label>' +
        '<div class="nezam-ux-palette__meta"><span>برای انتخاب از کلیدهای ↑ و ↓ و Enter استفاده کنید</span><kbd>Esc</kbd></div>' +
        '<div id="nezam-ux-palette-results" class="nezam-ux-palette__results" role="listbox" aria-label="نتایج جستجو"></div>' +
        '<footer class="nezam-ux-palette__footer"><span>میانبر بازکردن پنجره</span><kbd>Ctrl</kbd><b>+</b><kbd>K</kbd></footer>' +
      '</section>';
    document.body.appendChild(paletteRoot);
    searchInput = paletteRoot.querySelector('#nezam-ux-palette-search');
    resultsHost = paletteRoot.querySelector('#nezam-ux-palette-results');
    paletteRoot.addEventListener('click', function (event) {
      var closeTarget = event.target.closest('[data-ux-close]');
      if (closeTarget) { closePalette(); return; }
      var result = event.target.closest('[data-ux-result-index]');
      if (result) activateResult(Number(result.getAttribute('data-ux-result-index')));
    });
    searchInput.addEventListener('input', function () { renderResults(searchInput.value); });
    paletteRoot.addEventListener('keydown', handlePaletteKeydown);
  }
  function openPalette() {
    createPalette();
    previousFocus = document.activeElement;
    currentItems = collectItems();
    paletteRoot.hidden = false;
    document.body.classList.add('nezam-ux-palette-open');
    searchInput.value = '';
    renderResults('');
    window.requestAnimationFrame(function () { searchInput.focus(); });
  }
  function closePalette() {
    if (!paletteRoot || paletteRoot.hidden) return;
    paletteRoot.hidden = true;
    document.body.classList.remove('nezam-ux-palette-open');
    if (previousFocus && typeof previousFocus.focus === 'function' && previousFocus.isConnected) previousFocus.focus();
  }
  function renderResults(query) {
    var q = normalize(query), tokens = q ? q.split(' ') : [];
    filteredItems = currentItems.filter(function (item) {
      return !tokens.length || tokens.every(function (token) { return item.searchText.indexOf(token) !== -1; });
    }).slice(0, 30);
    activeIndex = 0;
    resultsHost.textContent = '';
    if (!filteredItems.length) {
      var empty = document.createElement('div');
      empty.className = 'nezam-ux-palette__empty';
      empty.textContent = 'موردی پیدا نشد؛ عبارت کوتاه‌تر یا واژه دیگری را امتحان کنید.';
      resultsHost.appendChild(empty);
      return;
    }
    filteredItems.forEach(function (item, index) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'nezam-ux-palette__result' + (index === 0 ? ' is-active' : '');
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      button.setAttribute('data-ux-result-index', String(index));
      var label = document.createElement('span');
      label.className = 'nezam-ux-palette__result-title';
      label.textContent = item.label;
      var meta = document.createElement('small');
      meta.textContent = item.kind + (item.section ? ' · ' + item.section : '');
      var arrow = document.createElement('span');
      arrow.className = 'nezam-ux-palette__result-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↵';
      button.appendChild(label); button.appendChild(meta); button.appendChild(arrow);
      resultsHost.appendChild(button);
    });
  }
  function updateActiveResult(nextIndex) {
    if (!filteredItems.length) return;
    activeIndex = (nextIndex + filteredItems.length) % filteredItems.length;
    resultsHost.querySelectorAll('[data-ux-result-index]').forEach(function (button, index) {
      var active = index === activeIndex;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', active ? 'true' : 'false');
      if (active) button.scrollIntoView({ block: 'nearest' });
    });
  }
  function activateResult(index) {
    var item = filteredItems[index];
    if (!item || !item.element || !item.element.isConnected) return;
    var element = item.element;
    closePalette();
    if (item.kind === 'فیلد فرم') {
      var fieldPane = element.closest('.sec-pane');
      var fieldSubPane = element.closest('.case-subpane');
      if (fieldPane && window.switchMainPane(fieldPane.id) === false) return;
      var fold = element.closest('details');
      if (fold) fold.open = true;
      if (fieldSubPane && typeof window.switchCaseSubTab === 'function') window.switchCaseSubTab(fieldSubPane.id);
      window.setTimeout(function () {
        if (element.scrollIntoView) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        try { element.focus({ preventScroll: true }); } catch (e) { element.focus(); }
      }, 110);
      return;
    }
    if (element.matches('nav.app-navbar .nav-link')) { element.click(); return; }
    if (element.matches('.case-subtab-btn') && typeof window.switchMainPane === 'function') {
      window.switchMainPane('pane-cases');
    } else {
      var ownerPane = element.closest('.sec-pane');
      if (ownerPane && window.switchMainPane(ownerPane.id) === false) return;
    }
    window.setTimeout(function () {
      element.click();
      if (element.scrollIntoView) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 50);
  }
  function handlePaletteKeydown(event) {
    if (event.key === 'Escape') { event.preventDefault(); closePalette(); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); updateActiveResult(activeIndex + 1); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); updateActiveResult(activeIndex - 1); }
    else if (event.key === 'Enter' && filteredItems.length) { event.preventDefault(); activateResult(activeIndex); }
  }
  function addSearchTrigger() {
    var nav = document.querySelector('nav.app-navbar');
    if (!nav || document.getElementById('nezam-ux-search-trigger')) return;
    var trigger = document.createElement('button');
    trigger.id = 'nezam-ux-search-trigger';
    trigger.type = 'button';
    trigger.className = 'nezam-ux-search-trigger';
    trigger.setAttribute('aria-label', 'جستجوی بخش‌ها و میانبرها؛ کلید میانبر Ctrl و K');
    trigger.title = 'جستجوی بخش‌ها و عملیات (Ctrl + K)';
    trigger.innerHTML = '<span class="nezam-ux-search-trigger__icon" aria-hidden="true">⌕</span><span class="nezam-ux-search-trigger__label">جستجوی سریع</span><kbd>Ctrl K</kbd>';
    trigger.addEventListener('click', openPalette);
    var brand = nav.querySelector('.nezam-sb-top-brand');
    if (brand && brand.parentNode === nav) brand.insertAdjacentElement('afterend', trigger);
    else nav.prepend(trigger);
  }
  function addBackToTop() {
    if (document.getElementById('nezam-ux-back-to-top')) return;
    scrollButton = document.createElement('button');
    scrollButton.id = 'nezam-ux-back-to-top';
    scrollButton.type = 'button';
    scrollButton.className = 'nezam-ux-back-to-top';
    scrollButton.setAttribute('aria-label', 'بازگشت به بالای صفحه');
    scrollButton.title = 'بازگشت به بالای صفحه';
    scrollButton.textContent = '↑';
    scrollButton.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
    document.body.appendChild(scrollButton);
    updateBackToTop();
    window.addEventListener('scroll', updateBackToTop, { passive: true });
  }
  function updateBackToTop() {
    if (scrollButton) scrollButton.classList.toggle('is-visible', window.scrollY > 420);
  }
  function enhanceClickableCards() {
    document.querySelectorAll('.cmd-tile, .workflow-step-pill, .tri-group-card').forEach(function (element) {
      if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '0');
      if (!element.hasAttribute('role')) element.setAttribute('role', 'button');
      if (!element.hasAttribute('aria-label')) element.setAttribute('aria-label', cleanLabel(element));
    });
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      var target = event.target.closest('.cmd-tile, .workflow-step-pill, .tri-group-card');
      if (event.target.closest('button, a, input, select, textarea')) return;
      if (!target || target.tagName === 'BUTTON' || target.tagName === 'A') return;
      event.preventDefault();
      target.click();
    });
  }
  function addSkipLink() {
    if (document.getElementById('nezam-ux-skip-link')) return;
    var main = document.querySelector('main');
    if (!main) return;
    if (!main.id) main.id = 'nezam-main-content';
    var link = document.createElement('a');
    link.id = 'nezam-ux-skip-link';
    link.className = 'nezam-ux-skip-link';
    link.href = '#' + main.id;
    link.textContent = 'رفتن مستقیم به محتوای اصلی';
    document.body.insertBefore(link, document.body.firstChild);
  }
  function syncNavigationAccessibility() {
    document.querySelectorAll('nav.app-navbar .nav-link').forEach(function (button) {
      var label = cleanLabel(button);
      if (!button.title) button.title = label;
      if (button.classList.contains('active')) button.setAttribute('aria-current', 'page');
      else button.removeAttribute('aria-current');
    });
    var collapse = document.querySelector('.nezam-sb-collapse-trigger');
    if (collapse) {
      var expanded = !document.body.classList.contains('nezam-sb-collapsed');
      collapse.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      collapse.setAttribute('aria-label', expanded ? 'جمع کردن منوی اصلی' : 'باز کردن منوی اصلی');
      collapse.title = expanded ? 'جمع کردن منوی اصلی' : 'باز کردن منوی اصلی';
    }
  }
  function observeNavigation() {
    syncNavigationAccessibility();
    var observer = new MutationObserver(function () {
      syncNavigationAccessibility();
      var nav = document.querySelector('nav.app-navbar');
      var current = nav && nav.querySelector('.nav-link.active');
      if (!current || window.innerWidth >= 992) return;
      var box = current.getBoundingClientRect();
      var frame = nav.getBoundingClientRect();
      if (box.left < frame.left || box.right > frame.right) {
        nav.scrollBy({ left: (box.left + box.right - frame.left - frame.right) / 2 });
      }
    });
    document.querySelectorAll('.sec-pane, nav.app-navbar, body').forEach(function (element) {
      observer.observe(element, { attributes: true, attributeFilter: ['class'] });
    });
  }
  function installKeyboardShortcut() {
    document.addEventListener('keydown', function (event) {
      if ((event.ctrlKey || event.metaKey) && String(event.key || '').toLowerCase() === 'k') {
        event.preventDefault(); openPalette();
      }
    });
  }
  function init() {
    addSkipLink(); addSearchTrigger(); createPalette(); addBackToTop();
    enhanceClickableCards(); observeNavigation(); installKeyboardShortcut();
  }
  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
