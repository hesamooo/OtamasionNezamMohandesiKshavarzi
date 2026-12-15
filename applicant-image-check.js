(function (w) {
  "use strict";
  // Reject only a clearly blank/near-solid render; an image with even one visible detail is for human review.
  function isClearlyBlank(rgba) {
    if(!rgba||rgba.length<16||rgba.length%4!==0)return false;
    let nearWhite=true,nearBlack=true;
    for(let i=0;i<rgba.length;i+=4){
      if(rgba[i+3]===0){nearBlack=false;continue;}
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2];
      if(Math.min(r,g,b)<249)nearWhite=false;
      if(Math.max(r,g,b)>5)nearBlack=false;
      if(!nearWhite&&!nearBlack)return false;
    }
    return nearWhite||nearBlack;
  }
  w.NezamUploadImageCheck={isClearlyBlank};
})(window);
