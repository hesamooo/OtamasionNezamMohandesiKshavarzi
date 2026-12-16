// Local document tools and reviewed handoff to the office's Dot. No API credentials.
'use strict';
function toEnglishDigits(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
    .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
}

function wgs84LatLonToUtm(latDeg, lonDeg, elevation, forceZone) {
  var lat = parseFloat(latDeg);
  var lon = parseFloat(lonDeg);
  var z = (elevation !== undefined && elevation !== null && !isNaN(parseFloat(elevation)))
    ? Math.round(parseFloat(elevation) * 100) / 100
    : 0;

  if (isNaN(lat) || isNaN(lon)) return null;

  // اگر اعداد ورودی از قبل در محدوده متریک UTM باشند، مستقیماً برگردان
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    var uX = lat < lon ? lat : lon;
    var uY = lat < lon ? lon : lat;
    return {
      x: Math.round(uX * 100) / 100,
      y: Math.round(uY * 100) / 100,
      z: z,
      zone: forceZone || 39
    };
  }

  var a = 6378137.0; // شعاع استوایی بیضوی WGS84
  var f = 1 / 298.257223563;
  var k0 = 0.9996;
  var e2 = 2 * f - f * f;
  var ep2 = e2 / (1 - e2);

  var zone = forceZone || (Math.floor((lon + 180) / 6) + 1);
  var lonOrigin = (zone - 1) * 6 - 180 + 3;

  var latRad = (lat * Math.PI) / 180.0;
  var lonRad = (lon * Math.PI) / 180.0;
  var lonOriginRad = (lonOrigin * Math.PI) / 180.0;

  var N = a / Math.sqrt(1 - e2 * Math.sin(latRad) * Math.sin(latRad));
  var T = Math.tan(latRad) * Math.tan(latRad);
  var C = ep2 * Math.cos(latRad) * Math.cos(latRad);
  var A = Math.cos(latRad) * (lonRad - lonOriginRad);

  var M =
    a *
    ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256) * latRad -
      ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * e2 * e2 * e2) / 1024) * Math.sin(2 * latRad) +
      ((15 * e2 * e2) / 256 + (45 * e2 * e2 * e2) / 1024) * Math.sin(4 * latRad) -
      ((35 * e2 * e2 * e2) / 3072) * Math.sin(6 * latRad));

  var easting =
    k0 *
      N *
      (A +
        ((1 - T + C) * A * A * A) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5)) / 120) +
    500000.0;

  var northing =
    k0 *
    (M +
      N *
        Math.tan(latRad) *
        ((A * A) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4)) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6)) / 720));

  if (lat < 0) {
    northing += 10000000.0;
  }

  return {
    x: Math.round(easting * 100) / 100,
    y: Math.round(northing * 100) / 100,
    z: z,
    zone: zone
  };
}

// محاسبه مساحت چندضلعی از روی نقاط UTM (فرمول شولیس - مترمربع)
function calculateUtmPolygonAreaSqm(pointsList) {
  if (!pointsList || pointsList.length < 3) return 0;
  var area = 0;
  var n = pointsList.length;
  for (var i = 0; i < n; i++) {
    var j = (i + 1) % n;
    area += pointsList[i].x * pointsList[j].y;
    area -= pointsList[j].x * pointsList[i].y;
  }
  return Math.round(Math.abs(area) / 2.0);
}

// نرمال‌ساز مقاوم مختصات UTM و جغرافیایی (ورودی متن، JSON، آرایه و آبجکت)
function formatUtmCoordinatesLTR(rawInput, defaultZone) {
  var zoneDefault=parseInt(String(defaultZone||39).replace(/[^0-9]/g,''),10)||39;
  var output=[],seen={};
  function n(v){if(v===null||v===undefined||v==='')return NaN;var q=toEnglishDigits(String(v)).replace(/[٫]/g,'.').replace(/[−–—]/g,'-').trim();var z=Number(q);return isFinite(z)?z:NaN;}
  function pick(obj,keys){if(!obj||typeof obj!=='object')return undefined;var names=Object.keys(obj);for(var i=0;i<keys.length;i++)for(var j=0;j<names.length;j++)if(names[j].toLowerCase()===keys[i].toLowerCase()&&obj[names[j]]!==''&&obj[names[j]]!==null&&obj[names[j]]!==undefined)return obj[names[j]];return undefined;}
  function addUtm(x,y,elev,zone){
    x=n(x);y=n(y);if(isNaN(x)||isNaN(y))return false;
    if(x>=2000000&&x<=5000000&&y>=100000&&y<=900000){var sw=x;x=y;y=sw;}
    if(x<100000||x>900000||y<2000000||y>5000000)return false;
    var z=n(elev);if(isNaN(z)||z< -500||z>10000)z=0;
    var zn=parseInt(String(zone===undefined||zone===null||zone===''?zoneDefault:zone).replace(/[^0-9]/g,''),10);if(!zn||zn<1||zn>60)zn=zoneDefault;
    x=Math.round(x*100)/100;y=Math.round(y*100)/100;z=Math.round(z*100)/100;
    var key=x.toFixed(2)+'_'+y.toFixed(2);if(seen[key])return true;seen[key]=true;output.push(x+','+y+','+z+','+zn);return true;
  }
  function addGeo(lat,lon,elev,zone,allowGlobal){
    lat=n(lat);lon=n(lon);if(isNaN(lat)||isNaN(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return false;
    if(!allowGlobal){var local=(lat>=20&&lat<=42&&lon>=44&&lon<=64)||(lon>=20&&lon<=42&&lat>=44&&lat<=64);if(!local)return false;}
    if(lat>=44&&lat<=64&&lon>=20&&lon<=42){var sw=lat;lat=lon;lon=sw;}
    var forced=parseInt(String(zone||'').replace(/[^0-9]/g,''),10)||undefined;
    var converted=wgs84LatLonToUtm(lat,lon,elev,forced);
    return converted?addUtm(converted.x,converted.y,converted.z,converted.zone||zoneDefault):false;
  }
  function processTuple(arr){
    if(!arr||arr.length<2)return false;var x=n(arr[0]),y=n(arr[1]);if(isNaN(x)||isNaN(y))return false;
    if(addUtm(x,y,arr[2],arr[3]))return true;return addGeo(x,y,arr[2],arr[3],false);
  }
  function processObject(obj,depth){
    if(!obj||depth>7)return;
    if(Array.isArray(obj)){if(obj.length>=2&&typeof obj[0]!=='object')processTuple(obj);else for(var i=0;i<obj.length;i++)processObject(obj[i],depth+1);return;}
    if(typeof obj!=='object'){if(typeof obj==='string')processText(obj);return;}
    var x=pick(obj,['x','easting','utmEasting','utm_x','east','eastings']),y=pick(obj,['y','northing','utmNorthing','utm_y','north','northings']);
    var z=pick(obj,['z','elevation','altitude','height','elev']),zone=pick(obj,['zone','utmZone','utm_zone']);
    if(x!==undefined&&y!==undefined&&addUtm(x,y,z,zone))return;
    var lat=pick(obj,['latitude','lat']),lon=pick(obj,['longitude','lon','lng','long']);
    if(lat!==undefined&&lon!==undefined&&addGeo(lat,lon,z,zone,true))return;
    var keys=['utmCoordinates','utm_coordinates','utm','utmPoints','utm_points','utmCoords','utmVertices','geographicCoordinates','geographic_coordinates','geoCoordinates','latLon','latLng','coordinates','coordinateList','coordinateTable','points','vertices','boundaryPoints','parcelCoordinates','landCoordinates','locationCoordinates','geometry','coordinateData','extractedData','extraction','result','data','parcel','property','land','map','features'];
    for(var k=0;k<keys.length;k++){var nested=pick(obj,[keys[k]]);if(nested!==undefined)processObject(nested,depth+1);}
  }
  function processText(source){
    var clean=toEnglishDigits(String(source||'')).replace(/[\u200E\u200F\u202A-\u202E]/g,'').replace(/[٫]/g,'.').replace(/[−–—]/g,'-');
    // نقطه‌ویرگول جداکننده ستون است، نه مرز مستقل ردیف؛ برچسب‌های یک ردیف کنار هم می‌مانند.
    var rows=clean.split(/[\r\n]+/);
    for(var r=0;r<rows.length;r++){
      var line=rows[r].trim();if(!line)continue;
      var zm=line.match(/(?:zone|زون)\s*[:=]?\s*(\d{1,2})\s*[RrNnSs]?/i)||line.match(/\b(38|39|40|41)\s*[RrNn]\b/i);
      var rowZone=zm?parseInt(zm[1],10):zoneDefault;
      var em=line.match(/(?:elevation|altitude|height|elev|ارتفاع|\bz\b)\s*[:=]?\s*(-?\d+(?:\.\d+)?)/i);
      var rowElev=em?n(em[1]):0;
      var xm=line.match(/(?:easting|east|x|شرقی|مختصات\s*شرقی)\s*(?:\([^)]*\))?\s*[:=]\s*(-?\d+(?:\.\d+)?)/i);
      var ym=line.match(/(?:northing|north|y|شمالی|مختصات\s*شمالی)\s*(?:\([^)]*\))?\s*[:=]\s*(-?\d+(?:\.\d+)?)/i);
      if(xm&&ym&&addUtm(xm[1],ym[1],rowElev,rowZone))continue;
      var latm=line.match(/(?:latitude|\blat\b|عرض\s*جغرافیایی)\s*[:=]\s*(-?\d+(?:\.\d+)?)/i);
      var lonm=line.match(/(?:longitude|\blon\b|\blng\b|طول\s*جغرافیایی)\s*[:=]\s*(-?\d+(?:\.\d+)?)/i);
      if(latm&&lonm&&addGeo(latm[1],lonm[1],rowElev,rowZone,true))continue;
      var tokens=line.match(/-?\d+(?:\.\d+)?/g);if(!tokens||tokens.length<2)continue;
      for(var i=0;i<tokens.length-1;i++){
        var v1=n(tokens[i]),v2=n(tokens[i+1]);if(isNaN(v1)||isNaN(v2))continue;
        var v3=tokens[i+2]!==undefined?n(tokens[i+2]):NaN,v4=tokens[i+3]!==undefined?n(tokens[i+3]):NaN;
        var elev=rowElev,zone=rowZone;
        if(!isNaN(v3)){if(v3>=1&&v3<=60&&(isNaN(v4)||v4<1||v4>60))zone=v3;else if(v3>=-500&&v3<=10000){elev=v3;if(!isNaN(v4)&&v4>=1&&v4<=60)zone=v4;}}
        var ok=false;
        if((v1>=100000&&v1<=900000&&v2>=2000000&&v2<=5000000)||(v2>=100000&&v2<=900000&&v1>=2000000&&v1<=5000000))ok=addUtm(v1,v2,elev,zone);
        else if((v1>=20&&v1<=42&&v2>=44&&v2<=64)||(v2>=20&&v2<=42&&v1>=44&&v1<=64))ok=addGeo(v1,v2,elev,zone,false);
        if(ok)i++;
      }
    }
  }
  if(!rawInput)return '';
  if(typeof rawInput==='string'){
    var raw=rawInput.trim();
    if((raw.charAt(0)==='['&&raw.charAt(raw.length-1)===']')||(raw.charAt(0)==='{'&&raw.charAt(raw.length-1)==='}')){try{processObject(JSON.parse(raw),0);}catch(e){processText(rawInput);}}
    else processText(rawInput);
  }else processObject(rawInput,0);
  if(output.length>3){var first=output[0].split(','),last=output[output.length-1].split(',');if(first[0]===last[0]&&first[1]===last[1])output.pop();}
  return output.join('\n');
}

/* ==========================================================================
   موتورهای خوانش مستقیم فایل‌های نقشه‌برداری: KML, KMZ, GPX, AutoCAD DXF/DWG
   ========================================================================== */

// ۱. استخراج فایل KML از داخل آرشیو فشرده KMZ (بدون نیاز به کتابخانه خارجی)
async function extractKmlTextFromKmzBuffer(arrayBuffer) {
  var bytes = new Uint8Array(arrayBuffer);
  var view = new DataView(arrayBuffer);
  var offset = 0;

  while (offset + 30 < bytes.length) {
    var sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break; // Local File Header signature

    var compression = view.getUint16(offset + 8, true);
    var compressedSize = view.getUint32(offset + 18, true);
    var fileNameLen = view.getUint16(offset + 26, true);
    var extraLen = view.getUint16(offset + 28, true);

    var nameBytes = bytes.subarray(offset + 30, offset + 30 + fileNameLen);
    var fileName = new TextDecoder('utf-8').decode(nameBytes);
    var dataStart = offset + 30 + fileNameLen + extraLen;
    var compressedData = bytes.subarray(dataStart, dataStart + compressedSize);

    if (/\.kml$/i.test(fileName)) {
      if (compression === 0) {
        return new TextDecoder('utf-8').decode(compressedData);
      } else if (compression === 8 && typeof DecompressionStream !== 'undefined') {
        var reader = new Blob([compressedData]).stream().pipeThrough(ds).getReader();
        var parts = [], size = 0;
        for (;;) {
          var part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > 5000000) { await reader.cancel(); throw new Error('فایل بزرگ است.'); }
          parts.push(part.value);
        }
        return await new Blob(parts).text();
      }
    }
    offset = dataStart + compressedSize;
  }
  throw new Error('فایل KML معتبری در بسته KMZ یافت نشد.');
}

// ۲. تجزیه فایل KML (گوگل ارث) و تبدیل به نقاط X,Y,Z,Zone
function parseKmlContentToUtm(kmlText) {
  var parser = new DOMParser();
  var xmlDoc = parser.parseFromString(kmlText, 'text/xml');
  var points = [];
  var docName = '';
  var docDesc = '';

  var nameNodes = xmlDoc.getElementsByTagName('name');
  if (nameNodes.length > 0 && nameNodes[0].textContent) {
    docName = nameNodes[0].textContent.trim();
  }
  var descNodes = xmlDoc.getElementsByTagName('description');
  if (descNodes.length > 0 && descNodes[0].textContent) {
    docDesc = descNodes[0].textContent.trim();
  }

  var coordNodes = xmlDoc.getElementsByTagName('coordinates');
  for (var i = 0; i < coordNodes.length; i++) {
    var rawCoords = (coordNodes[i].textContent || '').trim();
    if (!rawCoords) continue;
    var tuples = rawCoords.split(/\s+/);
    for (var t = 0; t < tuples.length; t++) {
      var parts = tuples[t].split(',');
      if (parts.length >= 2) {
        var lon = parseFloat(parts[0]);
        var lat = parseFloat(parts[1]);
        var elev = parts.length >= 3 ? parseFloat(parts[2]) : 0;
        if (!isNaN(lat) && !isNaN(lon)) {
          var utm = wgs84LatLonToUtm(lat, lon, elev);
          if (utm) points.push(utm);
        }
      }
    }
  }

  var utmString = formatUtmCoordinatesLTR(points, 39);
  var areaSqm = calculateUtmPolygonAreaSqm(points);

  return {
    utmCoordinates: utmString,
    pointCount: utmString ? utmString.split('\n').length : 0,
    landArea: areaSqm > 0 ? String(areaSqm) : '',
    planTitle: docName,
    fullSummary: 'استخراج از فایل KML/KMZ گوگل ارث' + (docName ? ' (' + docName + ')' : '') + (docDesc ? ' - ' + docDesc : '')
  };
}

// ۳. تجزیه فایل GPX (دستگاه‌های GPS دستی گارمین و غیره) و تبدیل به X,Y,Z,Zone
function parseGpxContentToUtm(gpxText) {
  var parser = new DOMParser();
  var xmlDoc = parser.parseFromString(gpxText, 'text/xml');
  var points = [];
  var trackName = '';

  var nameEl = xmlDoc.getElementsByTagName('name')[0];
  if (nameEl && nameEl.textContent) trackName = nameEl.textContent.trim();

  var tagTypes = ['wpt', 'rtept', 'trkpt'];
  for (var tt = 0; tt < tagTypes.length; tt++) {
    var nodes = xmlDoc.getElementsByTagName(tagTypes[tt]);
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var lat = parseFloat(node.getAttribute('lat'));
      var lon = parseFloat(node.getAttribute('lon'));
      var eleNode = node.getElementsByTagName('ele')[0];
      var elev = eleNode && eleNode.textContent ? parseFloat(eleNode.textContent) : 0;

      if (!isNaN(lat) && !isNaN(lon)) {
        var utm = wgs84LatLonToUtm(lat, lon, elev);
        if (utm) points.push(utm);
      }
    }
  }

  var utmString = formatUtmCoordinatesLTR(points, 39);
  var areaSqm = calculateUtmPolygonAreaSqm(points);

  return {
    utmCoordinates: utmString,
    pointCount: utmString ? utmString.split('\n').length : 0,
    landArea: areaSqm > 0 ? String(areaSqm) : '',
    planTitle: trackName,
    fullSummary: 'استخراج مستقیم از فایل GPX دستگاه GPS' + (trackName ? ' (' + trackName + ')' : '')
  };
}

// ۴. تجزیه فایل اتوکد DXF و DWG و استخراج رئوس (X,Y,Z,39)
function parseAutoCadContentToUtm(rawTextOrBuffer, ext) {
  var points = [];
  var textContent = typeof rawTextOrBuffer === 'string'
    ? rawTextOrBuffer
    : new TextDecoder('utf-8', { fatal: false }).decode(new Uint8Array(rawTextOrBuffer));

  if (ext === 'dxf' || textContent.indexOf('SECTION') !== -1 || textContent.indexOf('ENTITIES') !== -1) {
    var lines = textContent.split(/\r?\n/);
    var inEntities = textContent.indexOf('ENTITIES') === -1; // اگر سکشن‌بندی نداشت، کل فایل را بررسی کن
    var curX = null;
    var curY = null;
    var curZ = 0;
    var layerElevation = 0;

    for (var i = 0; i + 1 < lines.length; i += 2) {
      var code = parseInt(lines[i].trim(), 10);
      var val = lines[i + 1].trim();

      if (code === 2 && val === 'ENTITIES') {
        inEntities = true;
        continue;
      }
      if (code === 0 && val === 'ENDSEC' && inEntities) {
        break;
      }
      if (!inEntities) continue;

      if (code === 0) {
        layerElevation = 0;
      } else if (code === 38) {
        var elv = parseFloat(val);
        if (!isNaN(elv)) layerElevation = elv;
      } else if (code === 10) {
        curX = parseFloat(val);
      } else if (code === 20 && curX !== null) {
        curY = parseFloat(val);
        // بررسی اینکه آیا خط بعدی کد 30 (ارتفاع Z رأس) است یا خیر
        if (i + 3 < lines.length && parseInt(lines[i + 2].trim(), 10) === 30) {
          curZ = parseFloat(lines[i + 3].trim()) || layerElevation || 0;
          i += 2;
        } else {
          curZ = layerElevation || 0;
        }

        if (!isNaN(curX) && !isNaN(curY)) {
          // اگر مختصات در محدوده UTM یا Lat/Lon باشد
          var conv = wgs84LatLonToUtm(curY, curX, curZ, 39);
          if (conv && conv.x >= 100000 && conv.x <= 900000 && conv.y >= 2000000 && conv.y <= 5000000) {
            points.push(conv);
          }
        }
        curX = null;
        curY = null;
      }
    }
  }

  var utmString = formatUtmCoordinatesLTR(points, 39);
  var areaSqm = calculateUtmPolygonAreaSqm(points);

  return {
    utmCoordinates: utmString,
    pointCount: utmString ? utmString.split('\n').length : 0,
    landArea: areaSqm > 0 ? String(areaSqm) : '',
    fullSummary: 'استخراج مهندسی از فایل نقشه اتوکد (' + ext.toUpperCase() + ')'
  };
}

function localOfflineExtractFields(rawText) {
  const clean=toEnglishDigits(rawText).normalize('NFKC').replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/٫/g,'.');
  const result={name:'',nid:'',mobile:'',loc:'',land:'',count:'',utm:'',mainGroup:'',actType:''};
  const match=re=>(clean.match(re)||[])[1]?.trim()||'';
  result.name=match(/^(?:نام(?: و نام خانوادگی)?(?: متقاضی)?|متقاضی|نام شرکت)\s*[:：]\s*([^\n،,\d:]{3,70})$/m);
  result.nid=match(/(?:کد\s*ملی|شناسه\s*ملی)\s*[:：]?\s*(\d{10,11})(?!\d)/);
  result.mobile=match(/(?:^|[\s:،])((?:09|\+989|00989|989)\d{9})(?!\d)/).replace(/^(?:\+98|0098|98)/,'0');
  result.loc=match(/^(?:محل اجرای طرح|نشانی محل طرح|موقعیت طرح)\s*[:：]\s*([^\n]{3,180})$/m);
  result.land=match(/^(?:مساحت(?: واقعی)?(?: زمین| عرصه)?|متراژ زمین)\s*[:：]?\s*((?:\d{1,3}(?:[,٬،]\d{3})+|\d+)(?:\.\d+)?)\s*(?:متر\s*مربع|m2)(?:\s|$)/im).replace(/[,٬،]/g,'');
  result.count=match(/^ظرفیت(?: طرح| درخواستی)?\s*[:：]\s*(\d+(?:\.\d+)?)\s*(?:رأس|راس|قطعه|متر\s*مربع|تن|واحد)?\s*$/m);
  if(!Number(result.land)) result.land='';
  if(!Number(result.count)) result.count='';
  const subject=match(/^(?:موضوع طرح|نوع فعالیت)\s*[:：]\s*([^\n]{2,100})$/m);
  const known=[
    [/گاو.*شیری/,'cow','LIVESTOCK_POULTRY_FISHERIES'],
    [/بره.*پرواربندی|پرواربندی.*بره/,'lamb','LIVESTOCK_POULTRY_FISHERIES'],
    [/گوساله.*پرواربندی|پرواربندی.*گوساله/,'calf','LIVESTOCK_POULTRY_FISHERIES'],
    [/بز.*(?:شیری|مولد)/,'goat','LIVESTOCK_POULTRY_FISHERIES'],
    [/داروخانه/,'pharmacy','CLINIC_PHARMACY'],
    [/قارچ.*دکمه/,'mushroom_button','GREENHOUSE_MUSHROOM'],
    [/قارچ.*صدفی/,'mushroom_oyster','GREENHOUSE_MUSHROOM'],
    [/گلخانه.*(?:سبزی|صیفی)/,'greenhouse_veg','GREENHOUSE_MUSHROOM']
  ].filter(row=>row[0].test(subject));
  if(known.length===1){result.actType=known[0][1];result.mainGroup=known[0][2];}
  const tuples=clean.split(/\r?\n/).filter(s=>/^\s*\d{6}(?:\.\d+)?\s*[,،\t ]\s*\d{7}(?:\.\d+)?(?:[,،\t ]+[-.\d]+){0,2}\s*$/.test(s));
  if(tuples.length)result.utm=formatUtmCoordinatesLTR(tuples.join('\n'),39);
  return result;
}

// نمایش وضعیت فایل غیرتصویری و انتقال کنترل‌شده به فرم
function setUtmFieldValueAndSync(field,value){
  if(!field||!value)return 0;
  var rows=String(value).replace(/[\u200E\u200F\u202A-\u202E]/g,'').split(/\r?\n/).map(function(v){return v.trim();}).filter(Boolean);
  if(!rows.length)return 0;
  if(typeof window.setCoordInputMode==='function')window.setCoordInputMode('UTM');
  field.setAttribute('dir','ltr');field.style.direction='ltr';field.style.textAlign='left';field.style.fontFamily='Consolas, Monaco, monospace';
  field.value=rows.join('\n');
  try{var ev=typeof Event==='function'?new Event('input',{bubbles:true}):document.createEvent('Event');if(typeof Event!=='function')ev.initEvent('input',true,true);field.dispatchEvent(ev);}
  catch(error){if(typeof window.syncCaseTextareaToPointsTable==='function')window.syncCaseTextareaToPointsTable();}
  if(typeof window.syncCaseTextareaToPointsTable==='function')window.syncCaseTextareaToPointsTable();
  if(typeof window.renderCaseSegmentedPointsTable==='function')window.renderCaseSegmentedPointsTable();
  var first=rows[0].split(','),zone=first.length>=4?parseInt(String(first[3]).replace(/[^0-9]/g,''),10):39;
  var select=document.getElementById('case-pt-zone'),zoneValue=zone+'R';
  if(select&&zone>=1&&zone<=60&&Array.prototype.some.call(select.options,function(o){return o.value===zoneValue;}))select.value=zoneValue;
  return rows.length;
}

(function(root){
  'use strict';
  const $=id=>document.getElementById('dots-'+id);
  if (!$('mode')) return; // Dashboard retired; retain local coordinate and document helpers above.
  const context=()=>root.NezamRegulatoryRules.activeSummary();
  const current=()=>String(root.getActiveCase()?.id||'');
  const say=text=>{$('status').textContent=text;};
  const feedback=text=>{$('result').textContent=text;};
  const prompt=$('prompt'), answer=$('answer'), options=$('options'), mode=$('mode');
  const topics={
    review:'مدارک این مرحله را به ضروری و مشروط تفکیک کن و سؤال‌های لازم برای تشخیص کسری را فهرست کن. وضعیت دریافت مدارک معلوم نیست.',
    rules:'برآوردها را با مبنا تطبیق بده. برآورد داخلی را از ضابطه مستند تفکیک و موارد نیازمند استعلام را مشخص کن.',
    letter:'برای استعلام مرتبط با این مرحله نامه اداری کوتاه با جای خالی نام، شماره پرونده، تاریخ و مخاطب بنویس.',
    sms:'متن پیامکی فارسی در حد ۱۳۴ نویسه بنویس. درباره مرحله بعدی راهنمایی کن. هیچ وعده صدور یا ادعای نقص قطعی مطرح نکن.',
    tasks:'برای کارهای باز دفتر بر اساس فوریت و تاریخ، ترتیب پیگیری پیشنهاد کن. فقط از شماره ردیف استفاده کن.',
    fields:'از سندی که پس از حذف داده‌های خصوصی ارائه می‌کنم فقط اطلاعات صریح را استخراج کن. هر مقدار در یک خط با عنوان و دونقطه بیاید. عنوان‌ها عبارت‌اند از موضوع طرح، ظرفیت، مساحت زمین با واحد مترمربع، محل اجرای طرح. نقاط UTM در سطرهای مجزا به ترتیب X,Y,Z,Zone باشند. هر مورد نامعلوم را حذف کن.'
  };
  let bound='', previewId='', revision=0;
  function resetPreview(){
    options.replaceChildren();$('apply').hidden=true;previewId='';feedback('');
  }
  function clear(){
    revision++;resetPreview();prompt.value='';answer.value='';$('file').value='';say('');bound=current();
  }
  function refresh(){
    if(bound!==current())clear();
    const c=root.getActiveCase();
    $('context').textContent=c?'پروندهٔ انتخابی • '+(c.code||'بدون کلاسه')+' • '+(context()?.request||''):
      'برای بررسی مجوز، ابتدا پرونده‌ای را انتخاب کنید. پیگیری‌های دفتر و خواندن متن مستقل هستند.';
    $('sms').disabled=!c;
  }
  function ensureCurrent(){
    if(bound===current())return true;
    refresh();say('پرونده تغییر کرده است. دوباره درخواست بسازید.');return false;
  }
  const taskDates=()=>{
    const tasks=(root.tasksDB||[]).filter(t=>t&&t.status!=='انجام شده');
    const categories=Array.from(document.getElementById('tsk-cat').options,o=>o.value);
    return tasks.map((t,i)=>{
      const due=toEnglishDigits(t.due||'');
      return (i+1)+'. '+(categories.includes(t.cat)?t.cat:'پیگیری')+' • '+(/^\d{4}[/.-]\d{1,2}[/.-]\d{1,2}$/.test(due)?due:'بدون تاریخ معتبر');
    });
  };
  function build(){
    if(!ensureCurrent())return;
    const topic=mode.value;
    const lines=['Keshavarzi، '+topics[topic],'اطلاعات ساختگی اضافه نکن. هر استناد قانونی باید منبع، تاریخ و محل ارجاع داشته باشد.'];
    if(topic==='tasks'){
      const dates=taskDates();
      if(!dates.length)return say('پیگیری باز ثبت نشده است.');
      lines.push('امروز '+new Date().toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran'}),...dates);
    }else if(topic!=='fields'){
      const s=context();
      if(!s)return say('ابتدا از بخش پرونده‌ها یک متقاضی را انتخاب کنید.');
      const m=s.metrics;
      lines.push('موضوع • '+m.title,'درخواست • '+s.request);
      if(m.capacity>0)lines.push('ظرفیت • '+m.capacity+' '+m.unit);
      if(m.capacity>0 && ['rules','review'].includes(topic)){
        const labels={land:'زمین (مترمربع)',water:'آب (لیتر در روز)',covered:'مسقف (مترمربع)',open:'غیرمسقف (مترمربع)'};
        for(const [k,label] of Object.entries(labels)){
          if(m.values[k]>0) lines.push(label+' • '+m.values[k]+' • '+m.basis[k]);
        }
        if(m.reference)lines.push(m.reference);
      }
      const states=Object.values(root.getActiveCase()?.inquiries||{});
      if(states.length)lines.push('استعلام با پاسخ مثبت '+states.filter(v=>v==='OK').length+' از '+states.length);
      const refs=new Map();
      for(const d of s.documents){
        if(d.reference&&!refs.has(d.reference))refs.set(d.reference,refs.size+1);
        lines.push((d.optional?'حسب مورد':'چک‌لیست دفتر')+' • '+d.title+(d.reference?' ['+refs.get(d.reference)+']':''));
      }
      refs.forEach((v,k)=>lines.push('['+v+'] '+k));
    }
    if(prompt.value.trim()&&!confirm('متن درخواست قبلی جایگزین شود؟'))return;
    prompt.value=lines.join('\n');say('متن آمادهٔ بازبینی است. هنوز چیزی ارسال نشده است.');
  }
  $('build').onclick=build;
  $('library').onclick=()=>root.Nezaam636Knowledge.open();
  $('docs').onclick=()=>{
    if(!current()){root.switchMainPane('pane-cases');root.switchCaseSubTab('sub-list');return;}
    root.switchMainPane('pane-cases');root.switchCaseSubTab('sub-guide');
    document.getElementById('nrc-document-list')?.scrollIntoView({block:'center'});
  };
  $('clear').onclick=clear;
  $('copy').onclick=async()=>{
    if(!ensureCurrent()||!prompt.value.trim())return say('ابتدا درخواست بسازید.');
    try{await navigator.clipboard.writeText(prompt.value);say('کپی شد. در Dots، دستیار Keshavarzi را انتخاب و متن را وارد کنید.');}
    catch{prompt.select();say('برای کپی متن انتخاب‌شده Ctrl+C بزنید.');}
  };
  $('compose').onclick=()=>{
    if(!ensureCurrent()||!prompt.value.trim())return say('درخواست خالی است.');
    const address=$('address').value.trim().toLowerCase();
    if(!/^[a-z0-9][a-z0-9._+-]{0,62}@(?!-)(?:[a-z0-9-]{1,63}\.)?dotmail\.com$/.test(address))return say('نشانی Dotmail را از تنظیمات همان دستیار وارد کنید.');
    const url='mailto:'+address+'?subject=Keshavarzi%20-%20636&body='+encodeURIComponent(prompt.value);
    if(url.length>1900)return say('درخواست برای پیوند ایمیل طولانی است. از کپی متن و باز کردن Dots استفاده کنید.');
    if(confirm('پیش‌نویس ایمیل برای '+address+' در برنامهٔ ایمیل باز شود؟'))root.location.href=url;
  };
  const labels={name:'نام متقاضی',nid:'شناسه یا کد ملی',mobile:'همراه',loc:'محل طرح',count:'ظرفیت',land:'مساحت واقعی به مترمربع',utm:'UTM'};
  const field=k=>document.getElementById(k==='land'?'c-actual-land':'c-'+k);
  const blank=k=>field(k)&&!field(k).disabled&&!field(k).readOnly&&!field(k).value.trim();
  function preview(){
    resetPreview();if(!ensureCurrent())return;
    const data=localOfflineExtractFields(answer.value);
    previewId=current();
    if(data.actType)options.append('موضوع پیشنهادی • '+(root.ACT_SPECS?.[data.actType]?.title||data.actType)+' (انتخاب فعالیت در فرم)');
    let found=0;
    for(const k of Object.keys(labels)){
      if(!data[k])continue;
      const label=document.createElement('label'), box=document.createElement('input');
      box.type='checkbox';box.dataset.key=k;box.value=data[k];
      box.disabled=!previewId||!blank(k);
      const value=document.createElement('bdi');value.textContent=data[k];
      label.append(box,' '+labels[k]+' • ',value,box.disabled?' (فقط نمایش)':'');
      options.append(label);if(!box.disabled)found++;
    }
    $('apply').hidden=!found;
    feedback(found?'فقط فیلدهای خالی را انتخاب کنید. واحد ظرفیت و زون را کنترل کنید.':
      !previewId?'برای درج اطلاعات یک پرونده ذخیره‌شده را انتخاب کنید.':'فیلد خالی متناسب پیدا نشد. عنوان و واحدها را بررسی کنید.');
  }
  $('preview').onclick=preview;
  answer.oninput=()=>{revision++;resetPreview();};
  $('apply').onclick=()=>{
    if(!previewId||!ensureCurrent()||previewId!==current())return;
    const selected=Array.from(options.querySelectorAll('input:checked:not(:disabled)'));
    if(!selected.length)return feedback('حداقل یک پیشنهاد را انتخاب کنید.');
    if(selected.some(b=>!blank(b.dataset.key)))return feedback('محتوای فرم تغییر کرده است. پیشنهادها را دوباره بررسی کنید.');
    if(!confirm('درج '+selected.length+' مورد در فرم پروندهٔ فعلی بدون ذخیره نهایی؟'))return;
    root.switchMainPane('pane-cases');root.switchCaseSubTab('sub-info');
    for(const box of selected){
      const k=box.dataset.key, el=field(k);
      if(!blank(k))continue;
      if(k==='utm')setUtmFieldValueAndSync(el,box.value);
      else{el.value=box.value;el.dispatchEvent(new Event('input',{bubbles:true}));}
    }
    field(selected[0].dataset.key).scrollIntoView({block:'center'});
    resetPreview();root.showToastMsg?.('موارد به فرم منتقل شد. پس از بررسی، پرونده را ذخیره کنید.');
  };
  $('task').onclick=()=>{
    if(!ensureCurrent()||!answer.value.trim())return feedback('ابتدا پاسخ را وارد کنید.');
    const title=document.getElementById('tsk-title');
    if(title.value.trim()&&!confirm('پیش‌نویس پیگیری قبلی جایگزین شود؟'))return;
    title.value=answer.value.trim().split('\n')[0].slice(0,200);
    root.switchMainPane('pane-office');title.scrollIntoView({block:'center'});title.focus();
  };
  $('sms').onclick=()=>{
    if(!ensureCurrent()||!answer.value.trim())return feedback('ابتدا متن پاسخ را وارد کنید.');
    root.NezamSms.open(current(),answer.value.trim());
  };
  $('file').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    if(f.size>5000000)return feedback('حجم فایل باید کمتر از ۵ مگابایت باشد.');
    if(answer.value.trim()&&!confirm('متن یا پاسخ فعلی جایگزین شود؟'))return;
    const version=++revision,ext=f.name.split('.').pop().toLowerCase();
    try{
      let content='';
      if(ext==='kml'||ext==='kmz')content=parseKmlContentToUtm(ext==='kmz'?await extractKmlTextFromKmzBuffer(await f.arrayBuffer()):await f.text()).utmCoordinates;
      else if(ext==='gpx')content=parseGpxContentToUtm(await f.text()).utmCoordinates;
      else if(ext==='dxf')content=parseAutoCadContentToUtm(await f.text(),ext).utmCoordinates;
      else if(ext==='txt')content=await f.text();
      else if(ext==='json')content=formatUtmCoordinatesLTR(JSON.parse(await f.text()),39);
      if(version!==revision||!ensureCurrent())return;
      if(!content||content.length>200000)throw new Error();
      answer.value=content;preview();
    }catch{if(version===revision)feedback('متن یا مختصات قابل استفاده پیدا نشد. قالب و حجم فایل را بررسی کنید.');}
  };
  root.addEventListener('nezam-pane-changed',e=>{if(e.detail==='pane-ai')refresh();});
  root.addEventListener('nezam-session-cleared',()=>{clear();$('address').value='';$('context').textContent='';});
  root.addEventListener('nezam-applicant-portal-case-change',()=>{if(bound!==current())clear();});
  refresh();
})(window);
