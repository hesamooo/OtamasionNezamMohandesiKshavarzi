/* Crop, rotation and sizing are entirely local. No original or draft leaves the browser here. */
(function () {
  "use strict";
  const by = id => document.getElementById("photo-editor" + (id ? "-" + id : ""));
  const fa = n => String(n).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[+d]);
  const dialog = by(""), canvas = by("preview"), limit = by("limit");
  const ranges = [...dialog.querySelectorAll("[data-edge]")];
  let session = null;

  function cleanup() {
    if (!session) return;
    URL.revokeObjectURL(session.url);
    session = null;
    canvas.width = canvas.height = 1;
  }

  function settings(s) {
    const n = Object.fromEntries(ranges.map(el => [el.dataset.edge, Number(el.value) / 100]));
    const swapped = s.turns % 2 !== 0;
    const width = swapped ? s.image.naturalHeight : s.image.naturalWidth;
    const height = swapped ? s.image.naturalWidth : s.image.naturalHeight;
    const x = Math.floor(width * n.left), y = Math.floor(height * n.top);
    const w = Math.max(1, width - x - Math.floor(width * n.right));
    const h = Math.max(1, height - y - Math.floor(height * n.bottom));
    const max = Number(limit.value) || Math.max(w,h);
    const factor = Math.min(1, max / Math.max(w,h));
    return {x,y,w,h,width,height,outW:Math.max(1,Math.round(w*factor)),outH:Math.max(1,Math.round(h*factor))};
  }

  function draw(target, s, box, preview) {
    const scale = preview ? Math.min(1, 420 / Math.max(box.outW,box.outH)) : 1;
    target.width = Math.max(1, Math.round(box.outW * scale));
    target.height = Math.max(1, Math.round(box.outH * scale));
    const ctx = target.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,target.width,target.height);
    ctx.imageSmoothingQuality = "high";
    ctx.scale(target.width/box.w,target.height/box.h);
    ctx.translate(-box.x,-box.y);
    if (s.turns === 1) ctx.translate(box.width,0);
    if (s.turns === 2) ctx.translate(box.width,box.height);
    if (s.turns === 3) ctx.translate(0,box.height);
    ctx.rotate(s.turns * Math.PI / 2);
    ctx.drawImage(s.image,0,0);
  }

  function display() {
    const s = session;
    if (!s || !s.ready) return;
    const box = settings(s);
    draw(canvas,s,box,true);
    by("size").textContent = "اندازهٔ خروجی: " + fa(box.outW) + " × " + fa(box.outH) + " پیکسل";
    ranges.forEach(el => {el.nextElementSibling.textContent = fa(el.value) + "٪";});
    const tooBig = box.outW * box.outH > 28000000;
    by("status").textContent = tooBig ? "برای این عکس بزرگ، حداکثر ضلع بلند کوچک‌تری انتخاب کن." : "";
    by("apply").disabled = tooBig || s.saving;
  }
  function reset() {
    if (!session || session.saving) return;
    session.turns = 0;
    ranges.forEach(el => {el.value = "0";});
    limit.value = "0";
    display();
  }
  function open(original,apply) {
    if (dialog.open) return;
    cleanup();
    const s = {image:new Image(),url:URL.createObjectURL(original),apply,ready:false,saving:false,turns:0};
    session = s;
    by("size").textContent = "";
    by("status").textContent = "در حال آماده‌سازی پیش‌نمایش…";
    by("apply").disabled = true;
    reset();
    dialog.showModal();
    s.image.onload = () => {if(session===s){s.ready=true;display();}};
    s.image.onerror = () => {if(session===s)by("status").textContent="ویرایش این تصویر ممکن نیست؛ یک عکس دیگر انتخاب کن.";};
    s.image.src = s.url;
  }
  ranges.forEach(el => el.addEventListener("input", display));
  limit.addEventListener("change", display);
  by("rotate").addEventListener("click",()=>{
    if(!session || !session.ready || session.saving)return;
    session.turns=(session.turns+1)%4;
    ranges.forEach(el=>{el.value="0";});
    display();
  });
  by("reset").addEventListener("click",reset);
  by("cancel").addEventListener("click",()=>dialog.close());
  dialog.addEventListener("close",()=>{if(!dialog.open)cleanup();});
  by("apply").addEventListener("click",()=>{
    const s = session;
    if (!s || !s.ready || s.saving) return;
    const box=settings(s);
    if (box.outW*box.outH>28000000) return;
    s.saving=true;by("apply").disabled=true;
    const output=document.createElement("canvas");
    function fail() {
      output.width=output.height=1;
      if(session!==s || !dialog.open)return;
      s.saving=false;by("apply").disabled=false;
      by("status").textContent="ذخیرهٔ ویرایش ممکن نشد؛ اندازهٔ کوچک‌تری انتخاب کن یا عکس اصلی را نگه دار.";
    }
    try {
      draw(output,s,box,false);
      output.toBlob(blob=>{
        if(!blob || blob.size<1 || blob.size>10*1024*1024){fail();return;}
        output.width=output.height=1;
        if(session!==s || !dialog.open)return;
        s.apply(blob);
        dialog.close();
      },"image/jpeg",0.95);
    } catch (_) {fail();}
  });
  window.NezamPhotoEditor = {open};
})();
