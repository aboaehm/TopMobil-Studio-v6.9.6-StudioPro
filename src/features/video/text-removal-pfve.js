
/* PFVE-TXT — مزيل النصوص بمناطق مستطيلة داخل محرر الفيديو (v6.19) */
(function(){
'use strict';
var TXT={zones:[],drawing:false,drawMode:false,start:null,cur:null,lastFrame:null};
function $(s){return document.querySelector(s);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function status(m){var e=$('#ve-status');if(e)e.textContent=m||'';}
function toast2(m){try{toast(m);}catch(e){}}
function hexRgb(hex){hex=String(hex||'#000').replace('#','');if(hex.length===3)hex=hex.split('').map(function(c){return c+c;}).join('');var n=parseInt(hex,16);return{r:(n>>16)&255,g:(n>>8)&255,b:n&255};}
function renderList(){
  var el=$('#ve-txt-list');if(!el)return;
  if(!TXT.zones.length){el.textContent='لا توجد مناطق نصوص حاليًا.';return;}
  el.innerHTML=TXT.zones.map(function(z,i){
    return 'منطقة '+(i+1)+': '+Math.round(z.x*100)+'% , '+Math.round(z.y*100)+'% — '+Math.round(z.w*100)+'% × '+Math.round(z.h*100)+'% <button type="button" data-ve-del="'+i+'" style="margin-inline-start:6px">حذف</button>';
  }).join('<br>');
  el.querySelectorAll('[data-ve-del]').forEach(function(b){
    b.addEventListener('click',function(){TXT.zones.splice(+b.getAttribute('data-ve-del'),1);renderList();redraw();});
  });
}
function captureFrame(){
  var src=$('#ve-canvas');var v=$('#ve-preview');
  if(src&&src.width>0){var c=document.createElement('canvas');c.width=src.width;c.height=src.height;c.getContext('2d').drawImage(src,0,0);return c;}
  if(!v||!v.videoWidth)return null;
  var c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;
  c.getContext('2d').drawImage(v,0,0);
  return c;
}
function redraw(){
  var out=$('#ve-canvas');var v=$('#ve-preview');if(!out||!out.width)return;
  var base=TXT.lastFrame||captureFrame();if(!base)return;
  TXT.lastFrame=base;
  out.width=base.width;out.height=base.height;
  var x=out.getContext('2d');x.drawImage(base,0,0);
  x.strokeStyle='#ff4757';x.lineWidth=Math.max(2,Math.round(base.width/320));x.fillStyle='rgba(255,71,87,0.18)';
  TXT.zones.forEach(function(z){
    var rx=z.x*base.width,ry=z.y*base.height,rw=z.w*base.width,rh=z.h*base.height;
    x.fillRect(rx,ry,rw,rh);x.strokeRect(rx,ry,rw,rh);
  });
  if(TXT.drawing&&TXT.start&&TXT.cur){
    var x1=TXT.start.x*base.width,y1=TXT.start.y*base.height,x2=TXT.cur.x*base.width,y2=TXT.cur.y*base.height;
    x.strokeRect(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1),Math.abs(y2-y1));
  }
}
/* لون تعبئة منطقة = متوسط حدّها الخارجي (أقرب لون خلفية) */
function zoneFillColor(ctx,W,H,z){
  var x1=clamp(Math.round(z.x*W),0,W-1),y1=clamp(Math.round(z.y*H),0,H-1);
  var x2=clamp(Math.round((z.x+z.w)*W),1,W),y2=clamp(Math.round((z.y+z.h)*H),1,H);
  var pts=[[x1,y1],[x2-1,y1],[x1,y2-1],[x2-1,y2-1],[Math.round((x1+x2)/2),y1],[Math.round((x1+x2)/2),y2-1],[x1,Math.round((y1+y2)/2)],[x2-1,Math.round((y1+y2)/2)]];
  var sr=0,sg=0,sb=0,n=0;
  pts.forEach(function(p){try{var d=ctx.getImageData(clamp(p[0],0,W-1),clamp(p[1],0,H-1),1,1).data;sr+=d[0];sg+=d[1];sb+=d[2];n++;}catch(e){}});
  if(!n)return{r:0,g:0,b:0};
  return{r:Math.round(sr/n),g:Math.round(sg/n),b:Math.round(sb/n)};
}
/* إزالة منطقة واحدة من كانفس: تعبئة بلون الحافة ثم تنعيم بسيط عند الحدود */
function eraseZone(canvas,z){
  var ctx=canvas.getContext('2d',{willReadFrequently:true});
  var W=canvas.width,H=canvas.height;
  var col=zoneFillColor(ctx,W,H,z);
  var x1=clamp(Math.round(z.x*W),0,W),y1=clamp(Math.round(z.y*H),0,H);
  var x2=clamp(Math.round((z.x+z.w)*W),0,W),y2=clamp(Math.round((z.y+z.h)*H),0,H);
  if(x2<=x1||y2<=y1)return;
  ctx.fillStyle='rgb('+col.r+','+col.g+','+col.b+')';
  ctx.fillRect(x1,y1,x2-x1,y2-y1);
  /* مزج حواف ناعم: إعادة رسم صف/عمود الحدود بلون بين الداخل والخارج */
  try{
    var img=ctx.getImageData(x1,y1,x2-x1,y2-y1),d=img.data;
    for(var i=0;i<d.length;i+=4){d[i]=Math.round(d[i]*0.85+col.r*0.15);d[i+1]=Math.round(d[i+1]*0.85+col.g*0.15);d[i+2]=Math.round(d[i+2]*0.85+col.b*0.15);}
    ctx.putImageData(img,x1,y1);
  }catch(e){}
}
function applyZonesToCanvas(canvas){
  TXT.zones.forEach(function(z){eraseZone(canvas,z);});
  return canvas;
}
function wire(){
  var v=$('#ve-preview'),out=$('#ve-canvas');if(!v||!out)return;
  function rel(ev){
    var r=out.getBoundingClientRect();
    return {x:clamp((ev.clientX-r.left)/Math.max(1,r.width),0,1),y:clamp((ev.clientY-r.top)/Math.max(1,r.height),0,1)};
  }
  out.addEventListener('pointerdown',function(ev){
    if(!TXT.drawMode)return;
    ev.preventDefault();
    TXT.drawing=true;TXT.start=rel(ev);TXT.cur=TXT.start;
    try{out.setPointerCapture(ev.pointerId);}catch(e){}
    redraw();
  });
  out.addEventListener('pointermove',function(ev){
    if(!TXT.drawing)return;
    TXT.cur=rel(ev);redraw();
  });
  function finish(ev){
    if(!TXT.drawing)return;
    TXT.drawing=false;
    var a=TXT.start,b=rel(ev);
    var z={x:Math.min(a.x,b.x),y:Math.min(a.y,b.y),w:Math.abs(b.x-a.x),h:Math.abs(b.y-a.y)};
    if(z.w>0.01&&z.h>0.01){TXT.zones.push(z);status('أُضيفت منطقة نص ('+TXT.zones.length+'). تُزال في «معالجة المقطع كاملًا».');}
    TXT.start=null;TXT.cur=null;
    renderList();redraw();
  }
  out.addEventListener('pointerup',finish);
  out.addEventListener('pointercancel',function(){TXT.drawing=false;TXT.start=null;TXT.cur=null;redraw();});
  var add=$('#ve-txt-add');
  add&&add.addEventListener('click',function(){
    TXT.drawMode=!TXT.drawMode;
    add.textContent=TXT.drawMode?'✏️ الرسم مفعّل — اسحب على المعاينة':'✏️ تفعيل رسم منطقة نص';
    out.style.touchAction=TXT.drawMode?'none':'';
    out.style.outline=TXT.drawMode?'3px solid #ff4757':'';
    status(TXT.drawMode?'اسحب على المعاينة لرسم مستطيل حول النص الخارجي.':'توقف الرسم.');
    if(TXT.drawMode){TXT.lastFrame=captureFrame();if(TXT.lastFrame)redraw();}
  });
  var clr=$('#ve-txt-clear');
  clr&&clr.addEventListener('click',function(){TXT.zones=[];renderList();redraw();status('مُسحت كل مناطق النصوص.');});
  v.addEventListener('timeupdate',function(){if(TXT.zones.length&&!TXT.drawing){TXT.lastFrame=captureFrame();redraw();}});
  renderList();
}
/* ربط بمحرر الفيديو: نلفّ processAll لتمرير المناطق — عبر PFVE إن وُجدت دوالها الداخلية
   نستخدم حدثًا عامًا: نضيف خاصية على window ليقرأها PFVE المعدّل إن توفر، وإلا نعالج عبر MutationObserver على زر المعالجة */
window.PFVE_TEXTZONES=TXT;
window.PFVE_ERASE=applyZonesToCanvas;
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(wire,600);});
else setTimeout(wire,600);
})();
