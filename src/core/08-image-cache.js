/* ---------- 8) Images cache ---------- */
const ImgCache=new Map();
const ImgLayers=new Map();
function getImg(src){
  let o=ImgCache.get(src);
  if(!o){
    const img=new Image();
    o={img,loaded:false};
    img.onload=()=>{o.loaded=true;Renderer.request();};
    img.onerror=()=>{o.loaded=false;Renderer.request();};
    img.src=src;
    ImgCache.set(src,o);
  }
  return o;
}
function getImageLayer(el,img){
  const key=hashStr(el.src)+'_'+el.src.length+'|'+el.w+'|'+el.h+'|'+el.fit+'|'+(+el.zoom||1)+'|'+(+el.offX||0)+'|'+(+el.offY||0)+'|'+(+el.imgRadius||0)+'|'+(img.naturalWidth||0)+'x'+(img.naturalHeight||0);
  if(ImgLayers.has(key))return ImgLayers.get(key);
  const S=2;
  const cv=document.createElement('canvas');
  cv.width=Math.max(1,Math.round(el.w*S));cv.height=Math.max(1,Math.round(el.h*S));
  const c=cv.getContext('2d');c.scale(S,S);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.save();
  const rad=Math.min(+el.imgRadius||0,el.w/2,el.h/2);
  if(rad>0){rr(c,0,0,el.w,el.h,rad);c.clip();}
  const iw=img.naturalWidth||img.width||1,ih=img.naturalHeight||img.height||1;
  const cover=el.fit==='cover';
  let s=(cover?Math.max(el.w/iw,el.h/ih):Math.min(el.w/iw,el.h/ih))*(+el.zoom||1);
  const dw=iw*s,dh=ih*s;
  const dx=(el.w-dw)/2+(+el.offX||0)*el.w/2;
  const dy=(el.h-dh)/2+(+el.offY||0)*el.h/2;
  try{c.drawImage(img,dx,dy,dw,dh);}catch(e){}
  c.restore();
  if(ImgLayers.size>48)ImgLayers.delete(ImgLayers.keys().next().value);
  ImgLayers.set(key,cv);
  return cv;
}
function ensureImages(project){
  const srcs=new Set();
  (project.elements||[]).forEach(e=>{if(e.type==='image'&&e.src)srcs.add(e.src);});
  (project.assets||[]).forEach(a=>{if(a.src)srcs.add(a.src);});
  return Promise.all([...srcs].map(src=>new Promise(res=>{
    const o=getImg(src);
    if(o.loaded)return res();
    let done=false;
    const fin=()=>{if(done)return;done=true;res();};
    o.img.addEventListener('load',fin,{once:true});
    o.img.addEventListener('error',fin,{once:true});
    setTimeout(fin,4000);
  })));
}

