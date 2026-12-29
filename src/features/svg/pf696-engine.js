
/* ================= PF696: محرك SVG/أشكال/رسومات ذكي (غير هادم) =================
   - يضيف أنواع مؤثرات جديدة فوق FX دون تعديل النواة.
   - أيقونات SVG ملونة مرسومة بالكود: برج شبكة، هوائي، بطارية، واي فاي، سرعة، هدية، صاعقة شحن.
   - خانة لصق ذكية: SVG أو JSON بأي صيغة شائعة -> مشهد/مقطع كامل.
   - إنتاج فيديو فعلي من البرنامج عبر Exporter.video الأصلي. */
(function pf696Module(){
'use strict';
function $(s){return document.querySelector(s);}
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function rr(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function mix(ctx,el,t){
  var w=Math.max(1,+el.w||1),h=Math.max(1,+el.h||1),tt=+t||0;
  var col=el.color||'#26e0ff',col2=el.color2||'#5ff2d6';
  var it=el.intensity==null?.85:+el.intensity, sp=el.speed==null?1:+el.speed;
  var cx=w/2,cy=h/2,u=Math.min(w,h)/100;
  ctx.save();ctx.translate(el.x,el.y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
  ctx.lineCap='round';ctx.lineJoin='round';
  var type=el.fx;
  if(type==='tower'){
    /* برج شبكة + موجات صاعدة + سيل نقاط نحو الأعلى */
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(2,u*3);
    ctx.beginPath();ctx.moveTo(cx-u*16,cy+u*38);ctx.lineTo(cx,cy-u*34);ctx.lineTo(cx+u*16,cy+u*38);ctx.stroke();
    ctx.beginPath();ctx.moveTo(cx-u*10,cy+u*14);ctx.lineTo(cx+u*10,cy+u*14);ctx.moveTo(cx-u*13,cy+u*26);ctx.lineTo(cx+u*13,cy+u*26);ctx.stroke();
    ctx.beginPath();ctx.moveTo(cx,cy-u*34);ctx.lineTo(cx,cy+u*38);ctx.stroke();
    for(var i=0;i<4;i++){var ph=((tt*sp*.5+i/4)%1);ctx.beginPath();ctx.arc(cx,cy-u*34,Math.max(2,u*(6+ph*26)),-Math.PI*.78,-Math.PI*.22);ctx.globalAlpha=(1-ph)*it;ctx.strokeStyle=i%2?col2:col;ctx.lineWidth=Math.max(1.5,u*(4-ph*2));ctx.stroke();}
    ctx.globalAlpha=1;
    for(var j=0;j<8;j++){var p=((tt*sp*.35+j/8)%1);var x=cx+Math.sin(j*2.3)*u*10,y=cy+u*36-p*u*62;ctx.beginPath();ctx.arc(x,y,Math.max(1.5,u*2.2),0,6.283);ctx.fillStyle=col2;ctx.globalAlpha=(1-p)*it;ctx.fill();}
    ctx.globalAlpha=1;
  }else if(type==='antenna'){
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(2,u*3);
    ctx.beginPath();ctx.moveTo(cx,cy+u*40);ctx.lineTo(cx,cy-u*30);ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy-u*34,u*5,0,6.283);ctx.fillStyle='#ffffff';ctx.fill();
    for(var i2=0;i2<4;i2++){var ph2=((tt*sp*.45+i2/4)%1);ctx.beginPath();ctx.arc(cx,cy-u*34,Math.max(2,u*(8+ph2*34)),0,6.283);ctx.globalAlpha=(1-ph2)*it;ctx.strokeStyle=i2%2?col2:col;ctx.lineWidth=Math.max(1.5,u*(4-ph2*2));ctx.stroke();}
    ctx.globalAlpha=1;
    ctx.strokeStyle=col2;ctx.beginPath();ctx.moveTo(cx-u*18,cy+u*40);ctx.lineTo(cx+u*18,cy+u*40);ctx.stroke();
  }else if(type==='wifiIcon'){
    for(var i3=0;i3<3;i3++){var on=0.45+0.55*Math.abs(Math.sin(tt*sp*1.8-i3*.7));ctx.beginPath();ctx.arc(cx,cy+u*22,Math.max(3,u*(12+i3*13)),-Math.PI*.78,-Math.PI*.22);ctx.globalAlpha=on*it;ctx.strokeStyle=i3===2?col2:col;ctx.lineWidth=Math.max(2,u*5);ctx.stroke();}
    ctx.globalAlpha=1;ctx.beginPath();ctx.arc(cx,cy+u*22,Math.max(2,u*4),0,6.283);ctx.fillStyle='#ffffff';ctx.fill();
  }else if(type==='batteryIcon'){
    var bw=w*.62,bh=h*.34,bx=cx-bw/2,by=cy-bh/2;
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(2,u*3);rr(ctx,bx,by,bw,bh,bh*.28);ctx.stroke();
    rr(ctx,bx+bw+u*3,by+bh*.28,u*6,bh*.44,u*2);ctx.stroke();
    var pct=clamp((el.battPct==null?100:+el.battPct)/100,0,1);
    var fp=pct*(0.94+0.06*Math.sin(tt*sp*2.2));
    var g=ctx.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col2);g.addColorStop(1,col);
    ctx.fillStyle=g;rr(ctx,bx+u*3,by+u*3,Math.max(4,(bw-u*6)*fp),bh-u*6,(bh-u*6)/2);ctx.fill();
    if(el.gaugeText){ctx.direction='ltr';ctx.fillStyle='#ffffff';ctx.font='700 '+Math.round(h*.22)+'px Tahoma, Arial';ctx.textAlign='center';ctx.fillText(String(el.gaugeText),cx,by+bh+h*.34);}
  }else if(type==='bolt'){
    var pul=0.85+0.15*Math.sin(tt*sp*3);
    ctx.save();ctx.translate(cx,cy);ctx.scale(pul,pul);
    ctx.beginPath();ctx.moveTo(u*8,-u*42);ctx.lineTo(-u*16,u*4);ctx.lineTo(-u*1,u*4);ctx.lineTo(-u*8,u*42);ctx.lineTo(u*18,-u*6);ctx.lineTo(u*2,-u*6);ctx.closePath();
    var g2=ctx.createLinearGradient(0,-u*42,0,u*42);g2.addColorStop(0,col2);g2.addColorStop(1,col);
    ctx.fillStyle=g2;ctx.globalAlpha=it;ctx.fill();ctx.globalAlpha=1;
    ctx.strokeStyle='#ffffff';ctx.lineWidth=Math.max(1,u*1.6);ctx.stroke();
    ctx.restore();
  }else if(type==='giftIcon'){
    var s=Math.min(w,h)*.62,x0=cx-s/2,y0=cy-s*.18;
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(2,u*3.4);
    rr(ctx,x0,y0+s*.18,s,s*.62,s*.06);ctx.stroke();
    rr(ctx,x0-s*.07,y0,s*1.14,s*.2,s*.05);ctx.stroke();
    ctx.beginPath();ctx.moveTo(cx,y0);ctx.lineTo(cx,y0+s*.8);ctx.stroke();
    ctx.beginPath();ctx.ellipse(cx-s*.16,y0-s*.14,s*.17,s*.1,-.5,0,6.283);ctx.stroke();
    ctx.beginPath();ctx.ellipse(cx+s*.16,y0-s*.14,s*.17,s*.1,.5,0,6.283);ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,u*5,0,6.283);ctx.fillStyle=col2;ctx.fill();
  }else if(type==='gaugeIcon'){
    var R=Math.min(w,h)*.4,cy2=cy+u*10;
    ctx.lineWidth=Math.max(2,u*4);
    for(var i4=0;i4<20;i4++){var a=Math.PI*.75+(i4/19)*Math.PI*1.5;var lit=i4/19<(.55+.35*Math.sin(tt*sp*1.4));ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*R*.8,cy2+Math.sin(a)*R*.8);ctx.lineTo(cx+Math.cos(a)*R,cy2+Math.sin(a)*R);ctx.strokeStyle=lit?col:col2;ctx.globalAlpha=lit?it:.3;ctx.stroke();}
    ctx.globalAlpha=1;
    var na=Math.PI*.75+(.5+.32*Math.sin(tt*sp*2))*Math.PI*1.5;
    ctx.beginPath();ctx.moveTo(cx,cy2);ctx.lineTo(cx+Math.cos(na)*R*.72,cy2+Math.sin(na)*R*.72);ctx.strokeStyle='#ffffff';ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy2,Math.max(2,u*4),0,6.283);ctx.fillStyle=col2;ctx.fill();
    if(el.gaugeText){ctx.direction='ltr';ctx.fillStyle='#ffffff';ctx.font='700 '+Math.round(R*.42)+'px Tahoma, Arial';ctx.textAlign='center';ctx.fillText(String(el.gaugeText),cx,cy2+R*.55);}
    if(el.gaugeUnit){ctx.direction='ltr';ctx.fillStyle=col;ctx.font='600 '+Math.round(R*.2)+'px Tahoma, Arial';ctx.textAlign='center';ctx.fillText(String(el.gaugeUnit),cx,cy2+R*.82);}
  }else if(type==='shield'){
    ctx.beginPath();ctx.moveTo(cx,cy-u*38);ctx.quadraticCurveTo(cx+u*30,cy-u*30,cx+u*28,cy-u*4);ctx.quadraticCurveTo(cx+u*26,cy+u*26,cx,cy+u*40);ctx.quadraticCurveTo(cx-u*26,cy+u*26,cx-u*28,cy-u*4);ctx.quadraticCurveTo(cx-u*30,cy-u*30,cx,cy-u*38);ctx.closePath();
    ctx.strokeStyle=col;ctx.lineWidth=Math.max(2,u*3);ctx.stroke();
    ctx.beginPath();ctx.moveTo(cx-u*13,cy+u*2);ctx.lineTo(cx-u*4,cy+u*12);ctx.lineTo(cx+u*15,cy-u*12);ctx.strokeStyle=col2;ctx.stroke();
  }
  ctx.restore();
}
/* تسجيل الأنواع الجديدة فوق FX دون لمس النواة */
try{
  if(typeof FX!=='undefined'&&FX.list&&!FX._pf696){
    FX._pf696=true;
    Object.assign(FX.list,{tower:'برج شبكة SVG',antenna:'هوائي SVG',wifiIcon:'أيقونة واي فاي',batteryIcon:'أيقونة بطارية',bolt:'صاعقة شحن',giftIcon:'أيقونة هدية',gaugeIcon:'عداد SVG',shield:'درع حماية',svgOnly:'رسم SVG نقي (بدون مؤثر مدمج)'});
    var origDraw=FX.draw.bind(FX);
    FX.draw=function(ctx,el,t){
      var nt=el.fx;
      if(nt==='tower'||nt==='antenna'||nt==='wifiIcon'||nt==='batteryIcon'||nt==='bolt'||nt==='giftIcon'||nt==='gaugeIcon'||nt==='shield'){
        try{if(el.lockTo&&State.project){var host=State.project.elements.find(function(q){return q.id===el.lockTo;});if(host){el.x=host.x;el.y=host.y;el.w=host.w;el.h=host.h;el.start=host.start;el.duration=host.duration;}}}catch(eL){}
        if(el.animSvg)return origDraw(ctx,el,t);
        mix(ctx,el,t);return;
      }
      if(el.animSvg&&el.fx==='svgOnly')return origDraw(ctx,el,t);
      return origDraw(ctx,el,t);
    };
  }
}catch(eReg){}

function status(msg){var s=$('#pf696-status');if(s)s.textContent=msg;if(typeof toast==='function')toast(msg);}
function addEl(el){
  State.project.elements.push(el);
  return el;
}
function mkFx(fx,props,name){
  var e=defaultEl('fx');e.fx=fx;e.name=name||fx;
  Object.assign(e,props||{});
  if(e.start==null)e.start=0;
  if(e.duration==null||+e.duration<=0)e.duration=Math.max(.5,State.project.duration-(+e.start||0));
  return addEl(e);
}
function mkShape(shape,props,name){
  var e=defaultEl('shape');e.shape=shape;e.name=name||shape;
  Object.assign(e,props||{});
  if(e.start==null)e.start=0;
  if(e.duration==null||+e.duration<=0)e.duration=Math.max(.5,State.project.duration-(+e.start||0));
  return addEl(e);
}
function svgToFx(svgText,props,name){
  var r=(typeof sanitizeSVG==='function')?sanitizeSVG(String(svgText||'')):null;
  if(!r||!r.svg){status('SVG غير صالح');return null;}
  var p=Object.assign({},props||{});
  if(!p.w)p.w=Math.min(560,Math.max(180,Math.round(r.w||420)));
  if(!p.h)p.h=Math.min(560,Math.max(120,Math.round(r.h||300)));
  if(p.x==null)p.x=Math.round((State.project.width-p.w)/2);
  if(p.y==null)p.y=Math.round((State.project.height-p.h)/2);
  p.animSvg=r.svg;
  return mkFx(props&&props.fx?props.fx:'svgOnly',p,name||'رسمة SVG');
}
function num(v,d){var n=+v;return isFinite(n)?n:d;}
function colorOk(c,d){return (typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c))?c:(d||'#26b5dc');}
function applyShapeSpec(sp,base){
  /* sp: {kind|shape:'circle|rect|line|path|text|icon', x,y,w,h, cx,cy,r,rx,ry, fill/color, stroke, sw, text, fx, start,duration} */
  var b=Object.assign({},base||{});
  var kind=String(sp.kind||sp.shape||sp.icon||'').toLowerCase();
  var x=num(sp.x,b.x!=null?b.x:60),y=num(sp.y,b.y!=null?b.y:60);
  var w=num(sp.w,b.w!=null?b.w:200),h=num(sp.h,b.h!=null?b.h:120);
  var col=colorOk(sp.fill||sp.color,b.color||'#26b5dc');
  var common={x:Math.round(x),y:Math.round(y),w:Math.max(8,Math.round(w)),h:Math.max(8,Math.round(h)),
    start:sp.start!=null?+sp.start:(b.start||0),duration:sp.duration!=null?+sp.duration:(b.duration||State.project.duration),
    color:col,color2:colorOk(sp.color2||sp.stroke,b.color2||'#087fbd'),intensity:sp.intensity!=null?+sp.intensity:.85,speed:sp.speed!=null?+sp.speed:1,
    gaugeText:sp.gaugeText!=null?String(sp.gaugeText):'',gaugeUnit:sp.gaugeUnit!=null?String(sp.gaugeUnit):'',battPct:sp.battPct!=null?+sp.battPct:97};
  if((sp.text!=null&&sp.text!=='')||kind==='text'){
    if(kind!=='text'&&sp.text==null){/* شكل بدون نص: تابع للفروع التالية */}
    else{
    var e=defaultEl('text');e.text=String(sp.text||'نص');Object.assign(e,common);
    e.fontSize=num(sp.fontSize,36);e.fontWeight=sp.fontWeight||'bold';e.align=sp.align||'center';e.direction=sp.direction||'ltr';
    return addEl(e);
    }
  }
  if(kind==='circle'||kind==='ellipse'){
    var d=num(sp.r,null)!=null?num(sp.r,50)*2:num(sp.d,100);
    common.w=Math.max(8,Math.round(num(sp.w,d)));common.h=Math.max(8,Math.round(num(sp.h,d)));
    if(sp.cx!=null){common.x=Math.round(+sp.cx-common.w/2);common.y=Math.round(num(sp.cy,common.y+common.h/2)-common.h/2);}
    return mkShape('circle',common,sp.name||'دائرة SVG');
  }
  if(kind==='rect'||kind==='box'||kind==='pill'){
    common.radius=num(sp.radius,num(sp.rx,14));
    return mkShape(kind==='pill'?'pill':'rect',common,sp.name||'مستطيل SVG');
  }
  if(kind==='line'){
    common.h=Math.max(4,Math.round(num(sp.h,num(sp.sw,6))));
    return mkShape('line',common,sp.name||'خط SVG');
  }
  if(kind==='tower'||kind==='antenna'||kind==='wifi'||kind==='wifiIcon'||kind==='battery'||kind==='batteryIcon'||kind==='bolt'||kind==='gift'||kind==='giftIcon'||kind==='gauge'||kind==='gaugeIcon'||kind==='shield'||kind==='signal'){
    var map={wifi:'wifiIcon',battery:'batteryIcon',gift:'giftIcon',gauge:'gaugeIcon',signal:'antenna'};
    var fx=map[kind]||kind;
    if(FX.list&&FX.list[fx])return mkFx(fx,common,sp.name||fx);
  }
  if(kind==='path'){
    return mkShape('line',common,sp.name||'مسار SVG');
  }
  /* افتراضي: مستطيل ملوّن */
  common.radius=num(sp.radius,14);
  return mkShape('rect',common,sp.name||'شكل SVG');
}
function extractJson(text){
  var s=String(text||'');
  var i=s.indexOf('{'),j=s.indexOf('[');
  var st=-1;
  if(i>=0&&j>=0)st=Math.min(i,j);else st=Math.max(i,j);
  if(st<0)return null;
  var end=Math.max(s.lastIndexOf('}'),s.lastIndexOf(']'));
  if(end<=st)return null;
  try{return JSON.parse(s.slice(st,end+1));}catch(e){return null;}
}
function addImageSpec(im,base){
  var e=defaultEl('image');
  e.name=im.name||im.slot||'صورة AI';
  e.imgName=im.name||'';
  Object.assign(e,{x:Math.round(num(im.x,(base&&base.x)||60)),y:Math.round(num(im.y,(base&&base.y)||60)),
    w:Math.max(8,Math.round(num(im.w,360))),h:Math.max(8,Math.round(num(im.h,260))),
    start:im.start!=null?+im.start:0,duration:im.duration!=null?+im.duration:State.project.duration,
    src:(typeof im.src==='string'&&/^data:image\//i.test(im.src))?im.src:(typeof im.data==='string'&&/^data:image\//i.test(im.data)?im.data:''),
    fit:im.fit==='cover'?'cover':'contain'});
  return addEl(e);
}
function applyObject(obj,base){
  /* يفهم صيغ AI الشائعة: svg / shapes[] / images[] / elements[] / scenes[] / fx / text */
  var added=[];
  if(!obj||typeof obj!=='object')return added;
  var b=Object.assign({},base||{});
  if(typeof obj.duration==='number'&&obj.duration>0&&(!State.project._pf696DurSet)){State.project.duration=clamp(obj.duration,1,300);}
  if(typeof obj.width==='number'&&obj.width>0){/* لا نغيّر مقاس المشروع تلقائيًا حفاظًا على التخطيط */}
  if(obj.bg&&typeof obj.bg==='object'){try{State.project.bg=Object.assign({},State.project.bg,obj.bg);}catch(e){}}
  if(typeof obj.svg==='string'&&obj.svg.indexOf('<svg')>=0){
    var f=svgToFx(obj.svg,{x:obj.x,y:obj.y,w:obj.w,h:obj.h,start:obj.start,duration:obj.duration,color:obj.color,color2:obj.color2,fx:obj.fx,gaugeText:obj.gaugeText,gaugeUnit:obj.gaugeUnit,battPct:obj.battPct},obj.name||'رسمة SVG من AI');
    if(f)added.push(f);
  }
  if(Array.isArray(obj.shapes))obj.shapes.forEach(function(sp){if(sp&&typeof sp==='object')added.push(applyShapeSpec(sp,b));});
  if(Array.isArray(obj.images))obj.images.forEach(function(im){if(im&&typeof im==='object')added.push(addImageSpec(im,b));});
  if(Array.isArray(obj.elements))obj.elements.forEach(function(el){if(el&&typeof el==='object')added.push(applyObject(el,b));});
  if(obj.type==='shape'&&obj.shape&&!obj.fx&&added.length===0){added.push(applyShapeSpec(obj,b));}
  if(obj.type==='image'&&!obj.fx&&added.length===0){added.push(addImageSpec(obj,b));}
  if(Array.isArray(obj.scenes))obj.scenes.forEach(function(sc,idx){if(sc&&typeof sc==='object')added.push(applyObject(sc,Object.assign({},b,{start:sc.start!=null?sc.start:b.start})));});
  if(obj.fx&&typeof obj.fx==='string'&&FX.list&&FX.list[obj.fx]&&!obj.svg){
    added.push(mkFx(obj.fx,{x:num(obj.x,60),y:num(obj.y,60),w:num(obj.w,300),h:num(obj.h,200),start:obj.start,duration:obj.duration,color:obj.color,color2:obj.color2,intensity:obj.intensity,speed:obj.speed,gaugeText:obj.gaugeText,gaugeUnit:obj.gaugeUnit,battPct:obj.battPct},obj.name||obj.fx));
  }
  if(obj.type==='fx'&&obj.fx&&typeof obj.fx==='string'&&FX.list&&FX.list[obj.fx]&&!obj.svg&&added.length===0){
    added.push(mkFx(obj.fx,{x:num(obj.x,60),y:num(obj.y,60),w:num(obj.w,300),h:num(obj.h,200),start:obj.start,duration:obj.duration,color:obj.color,color2:obj.color2,intensity:obj.intensity,speed:obj.speed,gaugeText:obj.gaugeText,gaugeUnit:obj.gaugeUnit,battPct:obj.battPct},obj.name||obj.fx));
  }
  if(obj.text!=null&&typeof obj.text==='string'&&obj.text!==''&&obj.type!=='fx'){
    var te=defaultEl('text');te.text=obj.text;te.name=obj.name||'نص AI';
    Object.assign(te,{x:Math.round(num(obj.x,60)),y:Math.round(num(obj.y,60)),w:Math.max(8,Math.round(num(obj.w,400))),h:Math.max(8,Math.round(num(obj.h,80))),start:obj.start!=null?+obj.start:0,duration:obj.duration!=null?+obj.duration:State.project.duration,color:colorOk(obj.color,'#ffffff'),fontSize:num(obj.fontSize,36),align:obj.align||'center',direction:obj.direction||'ltr'});
    added.push(addEl(te));
  }
  return added;
}
function applyPasteText(text){
  var raw=String(text||'').trim();
  if(!raw){status('الصق ناتج AI أولًا في خانة الإنتاج الذكية');return 0;}
  History.snap(true);
  var before=State.project.elements.length;
  var svgMatch=raw.match(/<svg[\s\S]*<\/svg>/i);
  var obj=extractJson(raw);
  var added=[];
  if(obj&&(Array.isArray(obj.scenes)||Array.isArray(obj.elements)||Array.isArray(obj.shapes)||Array.isArray(obj.images)||typeof obj.svg==='string')){
    /* مشروع/مشهد كامل من AI: نمسح عناصر اللوحة الحالية فقط إن كان JSON مشروعًا كاملًا له scenes */
    if(Array.isArray(obj.scenes)){State.project.elements=[];}
    added=applyObject(obj,{});
  }else if(svgMatch){
    var f=svgToFx(svgMatch[0],{},'رسمة SVG ملصقة');
    if(f)added.push(f);
  }else if(obj){
    if(typeof importJSONObj==='function'){importJSONObj(obj);}
    added=State.project.elements.slice(before);
  }else{
    status('لم أتعرف على الصيغة. الصق SVG أو JSON فيه svg/shapes/images/scenes/elements');
    return 0;
  }
  State.live=false;State.time=0;
  Render.all();
  status('تم الإنتاج: أُضيف '+added.length+' عنصرًا (SVG/أشكال/صور) — عاين ثم صدّر الفيديو');
  return added.length;
}
function force2D(p){
  try{
    if(!p)return p;
    p.scene3d=null;
    if(typeof PF68!=='undefined'){
      PF68.enabled=false;
      if(PF68.setEnabled)PF68.setEnabled(false);
      if(PF68.raf)cancelAnimationFrame(PF68.raf);
    }
  }catch(e){}
  return p;
}
function produceVideo(){
  status('جارٍ إنتاج الفيديو من البرنامج نفسه...');
  try{
    force2D(State.project);
    if(typeof Exporter!=='undefined'&&Exporter.video){Exporter.video();}
    else status('زر التصدير غير متاح في هذه النسخة');
  }catch(e){status('خطأ في إنتاج الفيديو: '+e.message);}
}
try{
  if(typeof PF68!=='undefined'){
    if(PF68.ensureScene&&!PF68.__pf696){
      var _origEnsure696=PF68.ensureScene;
      PF68.ensureScene=function(){
        var pr=State.project;
        var expType=$('#expVType');
        if(pr&&pr.pf6962d&&!pr.scene3d&&!(expType&&expType.value==='3d')){pr.scene3d={objects:[],objectEdits:{},aiImages:{},fov:62,camera:{points:[]}};return pr.scene3d;}
        return _origEnsure696.apply(PF68,arguments);
      };
      PF68.__pf696=true;
    }
    if(PF68.exportVideo&&!PF68.__pf696ev){
      var _origExpV696=PF68.exportVideo;
      PF68.exportVideo=function(){
        var pr=State.project;
        var expType=$('#expVType');
        if(pr&&pr.pf6962d&&!(expType&&expType.value==='3d')&&typeof Exporter!=='undefined'&&Exporter.video){
          var savedScene=pr.scene3d,wasEnabled=PF68.enabled;
          pr.scene3d=null;PF68.enabled=false;
          var restore696=function(){pr.scene3d=savedScene;PF68.enabled=wasEnabled;};
          try{
            var r=Exporter.video();
            if(r&&typeof r.then==='function')r.then(restore696,restore696);else restore696();
            return r;
          }catch(eEv){restore696();throw eEv;}
        }
        return _origExpV696.apply(PF68,arguments);
      };
      PF68.__pf696ev=true;
    }
  }
  if(typeof Exporter!=='undefined'&&Exporter.video&&!Exporter.__pf696){
    var _origVideo696=Exporter.video.bind(Exporter);
    Exporter.video=function(){
      var type=$('#expVType');
      if(type&&type.value==='3d'){
        if(typeof PF68!=='undefined'&&PF68.exportVideo)return PF68.exportVideo();
        Exporter.status('محرك تصدير 3D غير متاح.');
        return;
      }
      force2D(State.project);
      return _origVideo696();
    };
    Exporter.__pf696=true;
  }
}catch(eGuard){}
window.PF696={
  applyPasteText:applyPasteText,
  applyPaste:function(){var ta=$('#pf696-paste');return applyPasteText(ta?ta.value:'');},
  produceVideo:produceVideo,
  svgToFx:svgToFx,
  addIcon:function(fx,props,name){return mkFx(fx,props,name||fx);},
  applyObject:applyObject,force2D:force2D
};
console.info('[PF696] SVG/shapes smart engine ready (non-destructive).');
})();
