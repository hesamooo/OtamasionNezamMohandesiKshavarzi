/* Presentation only. Keep all existing controls, IDs, storage and handlers. */
(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const make = (tag, cls, value) => {
    const item = document.createElement(tag);
    item.className = cls;
    if (value !== undefined) item.textContent = value;
    return item;
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class','kh-icon');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#kh-'+name);
    svg.appendChild(use);
    return svg;
  }
  function action(title, symbol, run, cls='kh-link') {
    const button = make('button',cls,title);
    button.type='button';
    button.prepend(icon(symbol));
    button.addEventListener('click',run);
    return button;
  }
  function setup(){
    const nav = document.querySelector('nav.app-navbar');
    const dash = el('pane-dashboard');
    const bar = document.querySelector('header.top-hero-bar > div');
    const brand = el('nezam-sb-brand-box');
    if(!brand || !nav || !dash || !bar || el('kh-cover')) return;
    const menu = [
      ['dashboard','پیشخوان','layout-dashboard'], ['cases','پرونده‌ها','folders'],
      ['office','کارتابل','list-checks'], ['letters','دبیرخانه','mails'],
      ['technical','محاسبات فنی','calculator'], ['croquis','کروکی UTM','map'],
      ['print','چاپ و فرم‌ها','printer'], ['guide','راهنما','circle-help']
    ];
    const logo = make('div','kh-logo');
    const brandName = make('div','kh-name');
    brandName.append(make('b','','نظام مهندسی کشاورزی'),make('small','','شهرستان خفر · دفتر ۶۳۶'));
    logo.append(brandName);
    const collapse = brand.querySelector('button');
    collapse.replaceChildren(icon('menu'));
    collapse.setAttribute('aria-label','تغییر اندازهٔ منو');
    brand.replaceChildren(logo,collapse);
    menu.forEach(([key,label,symbol],i)=>{
      const link=el('nav-btn-'+key);
      if(!link)return;
      if(i===4)nav.append(make('span','kh-caption','ابزارهای دفتر'));
      link.replaceChildren(icon(symbol),make('span','kh-text',label));
      link.title=label;
      link.setAttribute('aria-label',label);
      nav.append(link);
    });
    const search=el('nezam-ux-search-trigger');
    const tools=el('office-top-tools');
    const date=el('live-clock').parentElement;
    date.classList.add('kh-date');
    date.replaceChildren(icon('calendar-days'),el('live-date'),el('live-clock'));
    const identity=bar.firstElementChild;
    identity.classList.add('kh-identity');
    const info=make('details','kh-brand-info');
    const summary=make('summary','kh-summary','دفتر ۶۳۶');
    summary.prepend(icon('info'));
    info.append(summary,identity);
    if(search){
      search.replaceChildren(icon('search'),make('span','','جست‌وجوی بخش‌ها و ابزارها'),make('kbd','','Ctrl K'));
      bar.prepend(search);
    }
    bar.append(date,info);
    const cloud=el('gdrive-status-btn');
    if(cloud){
      bar.insertBefore(cloud,date);
      const syncColor=()=>cloud.style.setProperty('--kh-state',cloud.style.backgroundColor||'#087657');
      const refreshCloud=()=>{
        if(cloud.style.getPropertyValue('--kh-state')!==(cloud.style.backgroundColor||'#087657')) syncColor();
      };
      syncColor();
      new MutationObserver(refreshCloud).observe(cloud,{attributes:true,attributeFilter:['style']});
    }
    const restore=el('gdrive-restore-btn');
    if(restore)restore.replaceChildren(icon('history'),'بازخوانی از درایو');
    const download=tools.querySelector('.nezam-windows-export-btn');
    if(download){
      download.replaceChildren(icon('download'),'نسخه ویندوز با داده‌ها');
      download.title='این خروجی شامل اطلاعات موجود در مرورگر است. فایل را خصوصی نگه دارید.';
      download.setAttribute('aria-label','دانلود نسخه ویندوز شامل داده‌های جاری');
    }
    const panel=make('div','kh-tools');
    panel.append(tools);
    nav.append(panel);
    const opener=action('','menu',()=>toggleMenu(true),'kh-mobile');
    opener.setAttribute('aria-label','نمایش منوی دفتر');
    opener.setAttribute('aria-expanded','false');
    const shade=make('button','kh-shade');
    shade.type='button';
    shade.setAttribute('aria-label','بستن منو');
    bar.prepend(opener);
    document.body.append(shade);
    const narrow=matchMedia('(max-width: 991px)');
    function toggleMenu(open){
      document.body.classList.toggle('kh-open',open);
      opener.setAttribute('aria-expanded',String(open));
      if(narrow.matches)nav.inert=!open;
      if(open)collapse.focus();else if(narrow.matches)opener.focus();
    }
    nav.inert=narrow.matches;
    narrow.addEventListener('change',()=>{nav.inert=narrow.matches;toggleMenu(false)});
    shade.onclick=()=>toggleMenu(false);
    const collapseNav=collapse.onclick;
    collapse.onclick=()=>narrow.matches?toggleMenu(false):collapseNav.call(collapse);
    nav.addEventListener('click',e=>{
      if(narrow.matches && e.target.closest('.nav-link'))toggleMenu(false);
    });
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'){if(document.body.classList.contains('kh-open'))toggleMenu(false);info.open=false;}
    });
    document.addEventListener('click',e=>{if(!info.contains(e.target))info.open=false;});
    const context=document.querySelector('.active-applicant-ContextBar');
    const buttons=context.querySelectorAll('button');
    buttons[0].replaceChildren(icon('plus'),'ثبت متقاضی');
    buttons[1].replaceChildren(icon('x'),'بستن پرونده');
    const cover=make('section','kh-hero');
    cover.id='kh-cover';
    const newCase=action('ثبت پرونده جدید','plus',()=>{
      const group=el('office-section-groups');
      group.scrollIntoView({block:'start'});
      group.querySelector('button')?.focus({preventScroll:true});
    },'kh-btn kh-main');
    const actions=make('div','kh-actions');
    actions.append(newCase,action('ثبت نامه','mail-plus',()=>window.switchMainPane('pane-letters'),'kh-btn'));
    const title=make('h2','','پیشخوان دفتر');
    title.append(make('span','kh-location','خفر · ۶۳۶'));
    cover.append(title,actions);
    const stats=el('office-section-stats');
    const cards=make('div','kh-metrics');
    const defs=[['folder-open','کل پرونده‌ها'],['mail','نامه‌های صادره'],['inbox','نامه‌های وارده'],['clock-3','پیگیری‌های باز']];
    stats.querySelectorAll('.kpi-macro-card').forEach((card,i)=>{
      const [symbol,label]=defs[i];
      const line=make('div','kh-metric');
      const count=card.querySelector('[id^="kpi-"]');
      const group=make('div','');
      group.append(make('span','',label),count);
      line.append(icon(symbol),group);
      cards.append(line);
    });
    const ops=el('office-section-actions');
    const listing=dash.querySelector('.office-list');
    const groups=el('office-section-groups');
    const flow=make('div','kh-grid');
    const right=make('div','kh-column'),left=make('div','kh-column');
    const panelList=(label,dest,linkText,sym)=>{
      const box=make('section','kh-box');
      const head=make('div','kh-head');
      head.append(make('h3','',label),action(linkText,sym,()=>window.switchMainPane(dest)));
      const items=make('div','kh-items');
      box.append(head,items);
      return {box,items};
    };
    const tasks=panelList('پیگیری‌های باز','pane-office','کارتابل','list-checks');
    const letters=panelList('آخرین مکاتبات','pane-letters','دبیرخانه','mails');
    right.append(listing,letters.box);
    left.append(tasks.box,ops);
    flow.append(right,left);
    stats.replaceChildren(cards);
    dash.prepend(cover,stats,flow);
    const groupHeading=make('h3','kh-groups-title','گروه‌های تخصصی');
    groups.prepend(groupHeading);
    groups.querySelectorAll('.tri-group-card strong').forEach((strong,i)=>{
      strong.replaceChildren(icon(['sprout','warehouse','pill'][i]),['گلخانه و قارچ','دام، طیور و شیلات','کلینیک و داروخانه گیاه‌پزشکی'][i]);
    });
    listing.querySelector('strong').textContent='پرونده‌های دفتر';
    const clear=el('office-clear');
    clear.setAttribute('aria-label','پاک کردن جست‌وجو');
    clear.title='پاک کردن جست‌وجو';
    clear.replaceChildren(icon('filter-x'));
    function locateLetter(query){
      if(window.switchMainPane('pane-letters')===false)return;
      const field=el('sec-search-q');
      if(!field)return;
      el('sec-clear-filters')?.click();
      field.value=query;
      field.dispatchEvent(new Event('input',{bubbles:true}));
      field.scrollIntoView({block:'center'});
      field.focus({preventScroll:true});
    }
    function populate(host,rows,empty,symbol,fields,open){
      host.replaceChildren();
      if(!rows.length){
        const state=make('div','kh-empty');
        state.append(icon(symbol),make('span','',empty));
        host.append(state);
      }
      for(const row of rows.slice(0,4)){
        const [title,caption,date]=fields(row);
        const item=make(open?'button':'div','kh-item');
        if(open){
          item.type='button';
          item.addEventListener('click',()=>open(row));
        }
        const inner=make('div','');
        inner.append(make('b','',title),make('small','',caption));
        item.append(icon(symbol),inner,make('time','',date));
        host.append(item);
      }
    }
    const stepNames={waterSupply:'تأمین آب',waterSetback:'حریم آب',water:'آب',elec:'برق',gas:'گاز',env:'محیط زیست',natres:'منابع طبیعی',road:'راه',vet:'دامپزشکی'};
    const activeSummary=make('section','kh-case-actions');
    activeSummary.setAttribute('aria-label','پیگیری پرونده و مکاتبات');
    const current=el('cc3-active-case');
    if(current)current.after(activeSummary);
    function updateCase(){
      const c=window.getActiveCase?.();
      activeSummary.replaceChildren();
      activeSummary.hidden=!c||!window.NezamDriveDocuments?.getAccessKey();
      if(activeSummary.hidden)return;
      const matches=row=>row&&String(row.caseId)===String(c.id);
      const letters=(window.lettersDB||[]).filter(matches);
      const openLetters=letters.filter(l=>!['مختومه','پاسخ دریافت شد'].includes(l.status));
      const tasks=(window.tasksDB||[]).filter(t=>matches(t)&&t.status!=='انجام شده');
      const flow=window.NezamEstablishmentFlow;
      const managed=flow?.isApplicable(c);
      const state=managed?flow.evaluate(c):null;
      const issues=managed?state.unresolved:Object.keys(c.inquiries||{}).filter(k=>['WAIT','REJ'].includes(c.inquiries[k]));
      const rows=managed?(state.fresh?c.regulatoryProfile?.establishmentFlow?.inquiries:null):c.inquiries;
      const detail=issues.map(k=>{
        const value=managed?rows?.[k]?.status:rows?.[k];
        return (stepNames[k]||k)+' ('+(value==='REJ'?'منفی یا نیازمند اصلاح':value==='WAIT'?'در انتظار پاسخ':'نیازمند بررسی')+')';
      });
      const header=make('div','kh-head');
      header.append(make('h3','',managed?'مرحلهٔ پیش‌رو · '+flow.stepLabel(state.first):'پیگیری پرونده'));
      header.append(action('مکاتبات · '+window.toFa(letters.length),'mails',()=>locateLetter(c.code||'')));
      activeSummary.append(header);
      if(detail.length)activeSummary.append(make('p','kh-inquiries','استعلام‌های باز · '+detail.join('، ')));
      if(!tasks.length&&!openLetters.length)activeSummary.append(make('p','kh-inquiries','پیگیری یا نامهٔ باز با مسئول و مهلت ثبت نشده است.'));
      for(const row of [...tasks,...openLetters]){
        const line=make('div','kh-owner');
        line.append(make('b','',row.title||row.subject||'مکاتبه'),make('span','','مسئول '+(row.assignee||'تعیین نشده')),
          make('span','','مهلت '+window.toFa(row.due||row.deadline||'تعیین نشده')));
        if(openLetters.includes(row)) line.append(action(row.registryNo||row.number||'مشاهده نامه','mail',()=>locateLetter(row.registryNo||row.number||row.subject||c.code)));
        else line.append(action('کارتابل','list-checks',()=>window.switchMainPane('pane-office')));
        activeSummary.append(line);
      }
    }
    function refresh(){
      updateCase();
      if(!window.NezamDriveDocuments?.getAccessKey()){
        for(const host of [tasks.items,letters.items])host.replaceChildren(make('div','kh-empty','برای نمایش جزئیات به درایو وارد شوید.'));
        return;
      }
      const pending=(window.tasksDB||[]).filter(t=>t&&t.status!=='انجام شده');
      const key=t=>window.toEn(t.due||'').replace(/\D/g,'')||'99999999';
      pending.sort((a,b)=>key(a).localeCompare(key(b)));
      populate(tasks.items,pending,'پیگیری بازی برای نمایش نیست','clipboard-check',t=>[t.title,'مسئول '+(t.assignee||'تعیین نشده'),window.toFa(t.due||'بدون مهلت')]);
      populate(letters.items,(window.lettersDB||[]).filter(Boolean),'مکاتبه‌ای برای نمایش نیست','mails',l=>[l.subject||l.recipient||'نامه', (l.type==='IN'?'وارده':'صادره')+' · '+(l.registryNo||l.number||'بدون شماره')+' · '+(l.status||'وضعیت نامشخص'),window.toFa(l.registeredDate||l.date||'')],l=>locateLetter(l.registryNo||l.number||l.subject||''));
    }
    const observer=new MutationObserver(refresh);
    ['tasks-list-holder','secretariat-tbody','dash-cases-summary-tbody'].forEach(id=>{if(el(id))observer.observe(el(id),{childList:true});});
    if(current)observer.observe(current,{childList:true});
    if(cloud)observer.observe(cloud,{childList:true});
    window.addEventListener('nezam-session-cleared',refresh);
    window.addEventListener('nezam-pane-changed',()=>{refresh();window.scrollTo(0,0);});
    refresh();
    document.body.classList.add('kh-ready');
  }
  if(document.readyState==='complete')setup();
  else window.addEventListener('load',setup,{once:true});
})();
