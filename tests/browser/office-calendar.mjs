import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { readFile } from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
  const requests=[];
  await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!=='http://localhost:6360'){requests.push(route.request().postData());return route.abort();}
    const name=u.pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.addInitScript(()=>sessionStorage.setItem('__nezam636_docs_session_v2','synthetic-calendar-session'));
  await page.goto('http://localhost:6360');
  await page.waitForFunction(()=>window.NezamOfficeCalendar&&Array.isArray(window.tasksDB));
  const date=await page.evaluate(()=>{
    const d=NezamOfficeCalendar.keyAt(Date.now());
    window.tasksDB=[
      {id:'demo-task-1',caseId:'demo-case-1',title:'موعد آزمایشی قابل مشاهده',due:d,cat:'یادآوری به متقاضی',status:'در حال پیگیری'},
      {id:'demo-task-2',caseId:'demo-case-1',title:'کار آزمایشی انجام شده',due:d,cat:'پیگیری استعلام ادارات',status:'انجام شده'},
    ];
    window.lettersDB=[{id:'demo-letter-1',caseId:'demo-case-1',subject:'مهلت آزمایشی نامه',deadline:d,status:'در حال پیگیری'}];
    window.casesDB=[{id:'demo-case-1',mobile:'09000000012',caseStatus:'ACTIVE',code:'TEST-636'}];
    return d;
  });
  await page.locator('#nav-btn-office').evaluate(el=>el.click());
  const cal=page.locator('#office-management-calendar');
  const visible=cal.getByText('موعد آزمایشی قابل مشاهده',{exact:true});
  await visible.waitFor({state:'visible'});
  assert.equal(await cal.getByText('کار آزمایشی انجام شده',{exact:true}).count(),0);
  assert.equal(await cal.getByText('مهلت آزمایشی نامه',{exact:true}).count(),1);
  await cal.getByRole('button',{name:'نمایش کارهای انجام‌شده'}).click();
  await cal.getByText('کار آزمایشی انجام شده',{exact:true}).waitFor({state:'visible'});
  await cal.getByRole('button',{name:'پیش‌نمایش پیامک'}).click();
  const msg=await cal.getByRole('textbox',{name:/متن آمادهٔ کپی/}).inputValue();
  assert.ok(msg.startsWith('دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\n'));
  assert.doesNotMatch(msg,/قابل مشاهده|09000000012/);
  await cal.getByRole('button',{name:'ثبت پیگیری برای این روز'}).click();
  assert.equal(await page.locator('#tsk-due').inputValue(),date.replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]));
  await cal.getByRole('button',{name:'ماه بعد'}).click();
  assert.equal(await visible.count(),0);
  await cal.getByRole('button',{name:'امروز',exact:true}).click();
  await visible.waitFor({state:'visible'});
  assert.equal(requests.some(body=>{try{return JSON.parse(body)?.ownerSmsTest==='send';}catch{return false;}}),false);
  await page.evaluate(()=>window.NezamDriveDocuments.clearAccessKey());
  assert.equal(await cal.isVisible(),false);
  assert.equal(await visible.count(),0);
  console.log('Calendar UI: real page, mobile layout, two deadline sources, filter, month navigation, SMS preview, existing task form; all external traffic intercepted.');
}finally{await browser.close();}
