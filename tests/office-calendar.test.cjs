const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../nezam-office-calendar.js'),'utf8'),ctx);
const C=ctx.NezamOfficeCalendar;
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const plain=v=>JSON.parse(JSON.stringify(v));
test('Tehran Persian dates, mixed digits, Gregorian task dates, invalid or ambiguous dates',()=>{
  assert.equal(C.keyAt(Date.parse('2026-12-15T20:29:59Z')),'1405/09/24');
  assert.equal(C.keyAt(Date.parse('2026-12-15T20:30:00Z')),'1405/09/25');
  assert.equal(C.dayKey(' ۱۴۰۵/٩/۲۴ '),'1405/09/24');
  assert.equal(C.dayKey('2026-12-15'),'1405/09/24');
  for(const invalid of ['1405/13/1','1405/07/31','1404/12/30','2026-02-30','15/12/2026','تعیین نشده',''])assert.equal(C.dayKey(invalid),'');
  assert.equal(iso(C.startOf('1403/12/30')), '2025-03-20');
});
test('Persian month grid has real lengths, leap year and a Saturday-based week',()=>{
  const m=plain(C.month(1405,9));
  assert.equal(m.days.length,30);
  assert.equal(m.days[23],'1405/09/24');
  assert.equal((m.offset+23)%7,3); // Tuesday
  assert.equal(C.month(1404,12).days.length,29);
  assert.equal(C.month(1403,12).days.length,30);
  assert.deepEqual(plain(C.shiftMonth(1405,12,1)),{year:1406,month:1});
});
test('groups dated tasks and letter deadlines without mixing or duplicating records',()=>{
  const rows=plain(C.events([
    {id:'T1',due:'۱۴۰۵/۹/۲۴',title:'عنوان پیگیری',caseId:'A'},
    {id:'T1',due:'1405/9/24',title:'نسخه تکراری',caseId:'A'},
    {id:'T2',due:'1405/9/24',status:'انجام شده',title:'تکمیل'},
    {id:'T3',due:'1405/9/32',title:'خطا'},
  ],[
    {id:'T1',deadline:'2026-12-15',subject:'نامه',caseId:'B'},
    {id:'L2',deadline:'1405/9/23',status:'مختومه',subject:'بسته'},
    {id:'L3',deadline:'1405/9/22',status:'پاسخ دریافت شد',subject:'پاسخ'},
  ]));
  assert.deepEqual(rows.map(r=>[r.id,r.day,r.caseId,r.done]),[
    ['letter:L3','1405/09/22','',true],['letter:L2','1405/09/23','',true],['task:T1','1405/09/24','A',false],['letter:T1','1405/09/24','B',false],
    ['task:T2','1405/09/24','',true],
  ]);
});
test('SMS preview starts with the exact office name and does not leak titles, phone, ID, or address',()=>{
  const row={kind:'task',caseId:'A',done:false,day:'1405/09/24',title:'secret detail',cat:'یادآوری به متقاضی'};
  const c={id:'A',mobile:'۰۹۰۰۰۰۰۰۰۱۲',caseStatus:'ACTIVE',nid:'1234567890'};
  const preview=C.preview(row,c);
  assert.ok(preview.startsWith('دفتر خدمات کشاورزی و منابع طبیعی شهرستان خفر ۶۳۶.\n'));
  assert.match(preview,/۱۴۰۵\/۰۹\/۲۴/);
  assert.doesNotMatch(preview,/secret|۰۰۰۱۲|1234567890/);
  for(const notAllowed of [{...row,kind:'letter'},{...row,done:true},{...row,caseId:'B'},{...row,cat:'پیگیری استعلام ادارات'},{...row,day:'1405/09/32'}])assert.equal(C.preview(notAllowed,c),null);
  assert.equal(C.preview(row,{...c,caseStatus:'ARCHIVED'}),null);
  assert.equal(C.preview(row,{...c,mobile:'۰۰۰'}),null);
});
