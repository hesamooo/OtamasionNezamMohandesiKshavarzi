import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try{
  const page=await browser.newPage({viewport:{width:375,height:780},serviceWorkers:'block'});
  const dataSent=[];let firstMap=true;
  await page.route('**/*',async route=>{
    const req=route.request(),u=new URL(req.url());
    if(u.origin!=='http://localhost:6360'){
      if(req.method()!=='POST')return route.abort();
      const body=JSON.parse(req.postData());
      dataSent.push(body);
      if(body.applicantPortal==='view')return route.fulfill({json:{status:'success',data:{slots:[
        {id:'lease',label:'اجاره‌نامهٔ محل فعالیت',count:0},{id:'map',label:'نقشه یا کروکی محل',count:0}
      ],total:0,expiresAt:Date.now()+3600000}}});
      if(body.slot==='map'&&firstMap){firstMap=false;return route.fulfill({json:{status:'error'}});}
      return route.fulfill({json:{status:'success',data:{count:1,total:body.slot==='map'?2:1}}});
    }
    const name=u.pathname.slice(1);
    if(!/^[\w.-]+$/.test(name))return route.abort();
    try{return await route.fulfill({body:await readFile(name),contentType:name.endsWith('.html')?'text/html; charset=utf-8':name.endsWith('.js')?'text/javascript':'text/css'});}
    catch{return route.abort();}
  });
  await page.goto('http://localhost:6360/applicant-upload.html#'+ 'a'.repeat(64));
  await page.getByLabel('چهار رقم آخر شماره همراه').fill('۲۳۴۵');
  await page.getByRole('button',{name:'نمایش مدارک درخواستی',exact:true}).click();
  const a=page.getByRole('region',{name:'اجاره‌نامهٔ محل فعالیت'}), b=page.getByRole('region',{name:'نقشه یا کروکی محل'});
  const png=Buffer.from(await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=1200;c.height=900;
    const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,1200,900);
    x.fillStyle='#173326'; for(let i=0;i<20;i++)x.fillRect(180,100+i*34,700-(i%5)*66,12);
    return c.toDataURL('image/png').split(',')[1];
  }), 'base64');
  await a.getByLabel('عکس گرفتن',{exact:true}).setInputFiles({name:'camera.png',mimeType:'image/png',buffer:png});
  await b.getByLabel('انتخاب فایل',{exact:true}).setInputFiles({name:'other.png',mimeType:'image/png',buffer:png});
  await a.getByRole('button',{name:'ویرایش عکس',exact:true}).click({timeout:3000});
  const editor=page.getByRole('dialog',{name:'ویرایش عکس مدرک'});
  await editor.getByRole('button',{name:'چرخش ۹۰ درجه'}).click();
  await editor.getByLabel('برش از بالا').fill('10');
  await editor.getByLabel('حداکثر ضلع بلند').selectOption('800');
  await editor.getByRole('button',{name:'اعمال ویرایش'}).click();
  await editor.waitFor({state:'hidden'});
  await a.getByText('آمادهٔ ارسال',{exact:true}).waitFor();
  assert.deepEqual(await a.getByRole('img').evaluate(e=>[e.naturalWidth,e.naturalHeight]),[667,800]);
  await b.getByRole('button',{name:'ویرایش عکس',exact:true}).click();
  await editor.getByRole('button',{name:'چرخش ۹۰ درجه'}).click();
  await editor.getByRole('button',{name:'لغو',exact:true}).click();
  assert.equal(await b.getByRole('img').evaluate(e=>e.naturalWidth),1200);
  await b.getByRole('button',{name:'ویرایش عکس',exact:true}).click();
  await editor.getByRole('button',{name:'چرخش ۹۰ درجه'}).click();
  await editor.getByRole('button',{name:'اعمال ویرایش'}).click();
  await editor.waitFor({state:'hidden'});
  await b.getByRole('button',{name:'بازگرداندن عکس اصلی'}).click();
  await b.getByText('آمادهٔ ارسال',{exact:true}).waitFor();
  await page.getByRole('button',{name:'ارسال همهٔ فایل‌های انتخاب‌شده'}).click();
  await a.getByText('رسید دریافت شد',{exact:true}).waitFor();
  await b.getByText('دریافت تأیید نشد؛ دوباره امتحان کن',{exact:true}).waitFor();
  assert.notDeepEqual(Buffer.from(dataSent[1].base64,'base64'),png);
  assert.deepEqual(Buffer.from(dataSent[2].base64,'base64'),png);
  assert.equal(await a.getByRole('button',{name:'ویرایش عکس',exact:true}).isVisible(),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
  assert.equal(await page.evaluate(()=>Object.keys(localStorage).length+Object.keys(sessionStorage).length),0);
  console.log('Camera crop / rotate / resize, cancel, restore byte-for-byte, and send verified');
}finally{await browser.close();}
