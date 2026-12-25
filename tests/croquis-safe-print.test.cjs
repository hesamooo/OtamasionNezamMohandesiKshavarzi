const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
test('base sheet-two markup cannot certify coordinates if declaration decorator fails to load', () => {
  const source = read('nezam-customizer.js');
  const start = source.indexOf('  var sheet2Content =');
  const end = source.indexOf('  var page1Html =', start);
  assert.ok(start >= 0 && end > start);
  const markup = vm.runInNewContext(source.slice(start, end) + '\nsheet2Content', {
    isA5Sheet:false, m:{title:'SYNTHETIC'}, c:{name:'TEST',nid:'TEST',code:'TEST',loc:'TEST'},
    safeHtmlText:String,toFa:String,layersRows:'<tr><td>LAYER_TEST</td></tr>',coordRows:'<tr><td>COORD_TEST</td></tr>'
  });
  assert.match(markup,/LAYER_TEST/);
  assert.match(markup,/COORD_TEST/);
  assert.match(markup,/class="croquis-expert-certificate"/);
  assert.doesNotMatch(markup,/صحت انطباق مختصات[^<]*مورد تأیید است/);
  assert.match(markup,/نیازمند بررسی/);
});
test('first sheet coordinate box identifies each actual point zone and filters selected layers', () => {
  const source = read('nezam-croquis-enhancements.js');
  const start = source.indexOf('  function getUtmCoordinateLayers(map)');
  const end = source.indexOf('  function decorateCroquisPrintPage()', start);
  assert.ok(start >= 0 && end > start);
  const context = {html:String, ensurePointEnriched:p=>p,getCroquisCoordinatePrintLayerIds:()=>['main','project']};
  const api = vm.runInNewContext(source.slice(start,end)+'\nbuildUtmPointsPrintMarkup',context);
  const map={utmZone:'39R', layers:[
    {id:'main',category:'MAIN_PARCEL',visible:true,points:[{x:500000.01,y:3200000.02,zone:'39R',label:'P1'}]},
    {id:'project',category:'PROJECT_AREA',visible:true,points:[{x:500001.03,y:3200001.04,zone:'40R',label:'K1'}]},
    {id:'other',visible:true,points:[{x:700001,y:3200001,zone:'39R'}]}
  ]};
  const markup=api(map);
  assert.match(markup,/زمین اصلی/); assert.match(markup,/محل اجرای طرح/);
  assert.match(markup,/500000\.01[^<]*39R/);
  assert.match(markup,/500001\.03[^<]*40R/);
  assert.doesNotMatch(markup,/700001/);
});
test('actual coordinate print wrapper replaces only the certificate, preserving tables and surrounding content', () => {
  const source=read('nezam-croquis-print-declaration.js');
  let replacement=null, originalCalls=0, inserted=null;
  const chosenRow={getAttribute:k=>k==='data-layer-id'?'main':null,outerHTML:'<tr>MAIN</tr>'};
  const excludedRow={getAttribute:k=>k==='data-layer-id'?'excluded':null,outerHTML:'<tr>EXCLUDED</tr>'};
  const body={innerHTML:''};
  const table={style:{},querySelector:key=>key==='thead'?{textContent:'کد نقطه X',outerHTML:'<thead>HEADER</thead>'}:body,
    querySelectorAll:()=>[chosenRow,excludedRow],insertAdjacentHTML:(where,html)=>{inserted={where,html}}};
  const certificate={replaceWith:element=>{replacement=element}};
  const container={querySelector:key=>key==='.croquis-expert-certificate'?certificate:null};
  const page={classList:{contains:()=>false},querySelectorAll:()=>[table],querySelector:key=>key==='.lh-content-wrap'?container:null};
  const stage={querySelectorAll:()=>[{},page]};
  const doc={readyState:'complete',querySelector:()=>null,getElementById:()=>stage,
    createElement:()=>({set innerHTML(value){this.firstElementChild={html:value}}})};
  const window={printUtmSketchSheet:()=>{originalCalls++;return 'printed'}};
  vm.runInNewContext(source,{window,document:doc,currentPreviewMode:'CROQUIS',
    getActiveCroquisMap:()=>({layers:[{id:'main',visible:true,points:[{}]}]}),
    getActiveCase:()=>({name:'<TEST>',nid:'SYNTHETIC'})});
  assert.equal(window.printUtmSketchSheet(),'printed');
  assert.equal(originalCalls,1); assert.equal(body.innerHTML,'<tr>MAIN</tr>');
  assert.equal(inserted,null); assert.ok(replacement);
  assert.match(replacement.html,/اقرار و تعهد متقاضی/);
  assert.match(replacement.html,/به‌تنهایی سند مالکیت یا حدنگار/);
  assert.match(replacement.html,/جبران خسارات قابل انتساب/);
  assert.match(replacement.html,/تقصیر، تخلف یا تکالیف آمره قانونی/);
  assert.match(replacement.html,/امضاء و اثر انگشت متقاضی/);
  assert.match(replacement.html,/&lt;TEST&gt;/);
});

test('croquis placement geometry is rejected when any edge leaves the main parcel', () => {
  const source = read('nezam-croquis-enhancements.js');
  const start = source.indexOf('  function placementPointInPolygon');
  const end = source.indexOf('  function croquisPlacementStatus', start);
  assert.ok(start >= 0 && end > start);
  const helpers = source.slice(start, end);
  const api = new Function('window', helpers + '\nreturn window.isCroquisPlacementShapeInsideParcel;')({});
  const parcel = [{x:0,y:0},{x:30,y:0},{x:30,y:20},{x:0,y:20}];
  const inside = [{x:5,y:5},{x:15,y:5},{x:15,y:15},{x:5,y:15}];
  const outside = [{x:5,y:5},{x:35,y:5},{x:35,y:15},{x:5,y:15}];
  assert.equal(api(inside,parcel),true);
  assert.equal(api(outside,parcel),false);
  // All shape vertices lie inside this concave parcel, but the long top
  // edge crosses a narrow notch between sampling positions.
  const concave=[{x:0,y:0},{x:200,y:0},{x:200,y:10},{x:100.4,y:10},{x:100.4,y:7},{x:100.2,y:7},{x:100.2,y:10},{x:0,y:10}];
  const crossing=[{x:1,y:5},{x:199,y:5},{x:199,y:8},{x:1,y:8}];
  const boundary=[{x:1,y:5},{x:199,y:5},{x:199,y:7},{x:1,y:7}];
  assert.equal(api(crossing,concave),false,'a narrow concave notch cannot be skipped by coarse sampling');
  assert.equal(api(boundary,concave),true,'a segment along the parcel boundary is allowed');
  const utm = points=>points.map(p=>({x:p.x+700000,y:p.y+3200000}));
  assert.equal(api(utm(crossing),utm(concave)),false,'UTM-scale coordinates preserve narrow crossings');
  assert.equal(api(utm(boundary),utm(concave)),true);
  const almostCrossing=[{x:1,y:5},{x:199,y:5},{x:199,y:7.10},{x:1,y:6.98}];
  const almostTouching=[{x:1,y:5},{x:199,y:5},{x:199,y:7.01},{x:1,y:6.99}];
  assert.equal(api(almostCrossing,concave),false,'slanted near-tangent crossing beyond tolerance');
  assert.equal(api(almostTouching,concave),true,'centimetre-tolerance contact is retained');
  assert.equal(api(utm(almostCrossing),utm(concave)),false);
  assert.equal(api(utm(almostTouching),utm(concave)),true);
});
