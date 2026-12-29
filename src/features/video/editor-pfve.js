
/* ============================================================
   PFVE — محرر الفيديو (v6.18): إزالة خلفية/نصوص من فيديو داخل المتصفح
   - إزالة لونية لكل إطار مع تتبّع اللون من الزوايا + التقاط بالنقر
   - إدراج الناتج الشفاف في 2D (عنصر video) أو 3D (spinVideo)
   ============================================================ */
(function(){
'use strict';
function $(s){return document.querySelector(s);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
var VE={video:null,url:null,fileName:'',frames:null,processed:null,working:false,lastBlob:null,lastName:''};
function status(msg){var el=$('#ve-status');if(el)el.textContent=msg||'';}
function toast2(m){try{toast(m);}catch(e){}}

function drawToCanvas(source,w,h){
  var c=document.createElement('canvas');c.width=w;c.height=h;
  var x=c.getContext('2d',{willReadFrequently:true});
  x.drawImage(source,0,0,w,h);
  return c;
}
function hexToRgb(hex){
  hex=String(hex||'#000000').replace('#','');
  if(hex.length===3)hex=hex.split('').map(function(ch){return ch+ch;}).join('');
  var n=parseInt(hex,16);
  return {r:(n>>16)&255,g:(n>>8)&255,b:n&255};
}
function rgbToHex(r,g,b){
  function h(v){return ('0'+clamp(Math.round(v),0,255).toString(16)).slice(-2);}
  return '#'+h(r)+h(g)+h(b);
}
/* لون الخلفية = متوسط الزوايا الأربع */
function cornerColor(ctx,w,h){
  var pts=[[2,2],[w-3,2],[2,h-3],[w-3,h-3]];
  var sr=0,sg=0,sb=0,n=0;
  pts.forEach(function(p){
    try{var d=ctx.getImageData(p[0],p[1],1,1).data;sr+=d[0];sg+=d[1];sb+=d[2];n++;}catch(e){}
  });
  if(!n)return null;
  return {r:sr/n,g:sg/n,b:sb/n};
}
/* إزالة اللون: alpha = clamp(dist/tol) مع تنعيم */
function removeColor(canvas,target,tol,feather){
  var ctx=canvas.getContext('2d',{willReadFrequently:true});
  var w=canvas.width,h=canvas.height;
  var img=ctx.getImageData(0,0,w,h),d=img.data;
  var tr=target.r,tg=target.g,tb=target.b;
  var T=Math.max(8,tol),F=Math.max(0,feather||0);
  var maxD=Math.sqrt(255*255*3);
  for(var i=0;i<d.length;i+=4){
    var dr=d[i]-tr,dg=d[i+1]-tg,db=d[i+2]-tb;
    var dist=Math.sqrt(dr*dr+dg*dg+db*db);
    var a;
    if(dist<=T)a=0;
    else if(dist>=T+F+1)a=255;
    else a=Math.round(255*(dist-T)/(F+1));
    if(a<255)d[i+3]=Math.min(d[i+3],a);
    if(d[i+3]===0){d[i]=tr;d[i+1]=tg;d[i+2]=tb;}
  }
  ctx.putImageData(img,0,0);
  return canvas;
}
function settings(){
  var colEl=$('#ve-color');
  var target=colEl?hexToRgb(colEl.value):{r:11,g:18,b:32};
  var tol=clamp(+($('#ve-tol')&&$('#ve-tol').value||60),0,300);
  var feather=clamp(+($('#ve-feather')&&$('#ve-feather').value||1),0,20);
  return {target:target,tol:tol,feather:feather};
}
function ensureSettingsFromFrame(){
  var v=$('#ve-preview');if(!v||!v.videoWidth)return null;
  var c=drawToCanvas(v,v.videoWidth,v.videoHeight);
  var ctx=c.getContext('2d',{willReadFrequently:true});
  var cc=cornerColor(ctx,c.width,c.height);
  if(cc){
    var colEl=$('#ve-color');
    if(colEl)colEl.value=rgbToHex(cc.r,cc.g,cc.b);
    return cc;
  }
  return null;
}
function previewCurrentFrame(){
  var v=$('#ve-preview');if(!v||!v.videoWidth)return;
  var out=$('#ve-canvas');if(!out)return;
  var s=settings();
  var c=drawToCanvas(v,v.videoWidth,v.videoHeight);
  removeColor(c,s.target,s.tol,s.feather);
  out.width=c.width;out.height=c.height;
  out.getContext('2d').drawImage(c,0,0);
  status('معاينة الإطار الحالي عند '+((v.currentTime||0).toFixed(2))+' ثانية — الخلفية على المعاينة داكنة لتوضيح الشفافية.');
}
/* التقاط لون بالنقر على المعاينة */
function wirePicker(){
  var v=$('#ve-preview');if(!v)return;
  v.addEventListener('click',function(ev){
    if(!v.videoWidth)return;
    var r=v.getBoundingClientRect();
    var px=clamp(Math.round((ev.clientX-r.left)/Math.max(1,r.width)*v.videoWidth),0,v.videoWidth-1);
    var py=clamp(Math.round((ev.clientY-r.top)/Math.max(1,r.height)*v.videoHeight),0,v.videoHeight-1);
    var c=drawToCanvas(v,v.videoWidth,v.videoHeight);
    var d=c.getContext('2d',{willReadFrequently:true}).getImageData(px,py,1,1).data;
    var colEl=$('#ve-color');
    if(colEl)colEl.value=rgbToHex(d[0],d[1],d[2]);
    status('تم التقاط اللون '+rgbToHex(d[0],d[1],d[2])+' — اضغط «تطبيق على هذا الإطار» للمعاينة.');
    previewCurrentFrame();
  });
}
function seekTo(v,t){
  return new Promise(function(res){
    var done=false;
    function fin(){if(done)return;done=true;res();}
    v.addEventListener('seeked',fin,{once:true});
    setTimeout(fin,2500);
    try{v.currentTime=t;}catch(e){fin();}
  });
}
function waitEvent(el,name,timeout){
  return new Promise(function(res){
    var done=false;
    function fin(ok){if(done)return;done=true;res(ok);}
    el.addEventListener(name,function(){fin(true);},{once:true});
    el.addEventListener('error',function(){fin(false);},{once:true});
    setTimeout(function(){fin(false);},timeout||8000);
  });
}
/* استخراج كل الإطارات ثم معالجتها (بحد أقصى 900 إطار) */
async function extractFrames(v){
  var dur=v.duration||0;
  var fps=24;
  var total=Math.min(900,Math.max(1,Math.floor(dur*fps)));
  var frames=[];
  status('جارٍ استخراج الإطارات ('+total+' إطارًا)...');
  for(var i=0;i<total;i++){
    var t=(i+0.5)/fps;
    if(t>dur)t=dur-0.01;
    await seekTo(v,Math.max(0,t));
    frames.push(drawToCanvas(v,v.videoWidth,v.videoHeight));
    if(i%24===0)status('استخراج الإطارات: '+(i+1)+' / '+total);
  }
  return {frames:frames,fps:fps};
}
/* ترميز WebM مع ألفا: VP9 بخيار alpha_mode عبر MediaRecorder على كانفس */
async function encodeAlphaWebM(frames,fps){
  var w=frames[0].width,h=frames[0].height;
  var c=document.createElement('canvas');c.width=w;c.height=h;
  var x=c.getContext('2d');
  var stream=c.captureStream(fps);
  var mime='';
  var candidates=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  for(var i=0;i<candidates.length;i++){
    try{if(MediaRecorder.isTypeSupported(candidates[i])){mime=candidates[i];break;}}catch(e){}
  }
  if(!mime)throw new Error('المتصفح لا يدعم تسجيل WebM');
  var rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:12000000});
  var chunks=[];
  rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
  var stopped=new Promise(function(r){rec.onstop=r;});
  rec.start();
  var track=stream.getVideoTracks()[0];
  for(var f=0;f<frames.length;f++){
    x.clearRect(0,0,w,h);
    x.drawImage(frames[f],0,0);
    if(track&&track.requestFrame)track.requestFrame();
    await new Promise(function(r){setTimeout(r,1000/fps);});
    if(f%24===0)status('ترميز الفيديو الشفاف: '+(f+1)+' / '+frames.length);
  }
  x.clearRect(0,0,w,h);
  if(track&&track.requestFrame)track.requestFrame();
  await new Promise(function(r){setTimeout(r,150);});
  rec.stop();await stopped;
  return new Blob(chunks,{type:mime});
}
function blobToDataURL(blob){
  return new Promise(function(res,rej){
    var r=new FileReader();
    r.onload=function(){res(String(r.result||''));};
    r.onerror=function(){rej(new Error('تعذّرت قراءة الفيديو الناتج'));};
    r.readAsDataURL(blob);
  });
}
async function processAll(dest){
  if(VE.working)return;
  var v=$('#ve-preview');
  if(!v||!v.videoWidth){toast2('حمّل مقطع فيديو أولًا');return;}
  VE.working=true;
  try{
    var s=settings();
    var ext=await extractFrames(v);
    status('إزالة الخلفية من '+ext.frames.length+' إطارًا...');
    var processed=[];
    for(var i=0;i<ext.frames.length;i++){
      var fc=document.createElement('canvas');
      fc.width=ext.frames[i].width;fc.height=ext.frames[i].height;
      fc.getContext('2d').drawImage(ext.frames[i],0,0);
      removeColor(fc,s.target,s.tol,s.feather);
      try{ if(window.PFVE_ERASE)window.PFVE_ERASE(fc); }catch(eT){}
      processed.push(fc);
    }
    VE.processed=processed;
    var blob=await encodeAlphaWebM(processed,ext.fps);
    VE.lastBlob=blob;
    VE.lastName=(VE.fileName||'video').replace(/\.[^.]+$/,'')+'-transparent.webm';
    var dataUrl=await blobToDataURL(blob);
    var durSec=processed.length/ext.fps;
    if(dest==='3d'){
      var sc3=null;
      try{sc3=(typeof PF68!=='undefined'&&PF68.ensureScene)?PF68.ensureScene():null;}catch(e){}
      if(!sc3||!sc3.objects){toast2('فعّل مشهد 3D أولًا أو افتح لوحة 3D');status('تعذّر إنشاء كائن 3D — فعّل وضع 3D ثم أعد المحاولة.');return;}
      sc3.objects.push({
        id:'ve-spin-'+Date.now(),name:'فيديو: '+VE.lastName,type:'spinVideo',
        x:0,y:0,z:-1,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,
        width:5.2,height:5.2*v.videoHeight/Math.max(1,v.videoWidth),depth:1,
        color:'#26b5dc',visible:true,videoSrc:dataUrl,videoFrames:processed.length,
        opacity:1,material:'matte',fx:'none',fxSpeed:1,fxColor:'#26b5dc',
        sourceStart:0,sourceDuration:durSec
      });
      try{Autosave.schedule();}catch(e){}
      toast2('أُدرج الفيديو الشفاف في مشهد 3D كفيديو دوّار');
      status('تم: أُدرج الفيديو الشفاف في 3D ('+processed.length+' إطارًا). حرّكه من لوحة 3D.');
    }else{
      if(typeof State==='undefined'||!State.project){toast2('لا يوجد مشروع مفتوح');return;}
      History.snap(true);
      var e=defaultEl('image');
      e.type='video';
      e.src=dataUrl;
      e.name=VE.lastName;
      e.imgName=VE.lastName;
      e.w=Math.round(State.project.width*0.85);
      e.h=Math.round(e.w*v.videoHeight/Math.max(1,v.videoWidth));
      e.x=Math.round((State.project.width-e.w)/2);
      e.y=Math.round((State.project.height-e.h)/2);
      e.start=Math.round(((State.time||0)*100))/100;
      e.duration=Math.round(durSec*100)/100;
      e.trimStart=0;e.volume=0;
      if(e.start+e.duration>State.project.duration)State.project.duration=e.duration+e.start;
      State.project.elements.push(e);
      try{State.sel=[e.id];}catch(err){}
      Render.all();Inspector.render();
      try{Autosave.schedule();}catch(err){}
      toast2('أُدرج الفيديو الشفاف في المشهد 2D');
      status('تم: أُدرج الفيديو الشفاف في 2D ('+processed.length+' إطارًا، '+durSec.toFixed(1)+' ثانية).');
    }
  }catch(err){
    status('خطأ: '+(err&&err.message?err.message:err));
  }finally{
    VE.working=false;
  }
}
function wire(){
  var file=$('#ve-file'),loadBtn=$('#ve-load'),playBtn=$('#ve-play'),v=$('#ve-preview');
  if(!v||!file)return;
  wirePicker();
  loadBtn&&loadBtn.addEventListener('click',async function(){
    var f=file.files&&file.files[0];
    if(!f){toast2('اختر ملف فيديو أولًا');return;}
    if(VE.url)URL.revokeObjectURL(VE.url);
    VE.url=URL.createObjectURL(f);
    VE.fileName=f.name||'video';
    VE.processed=null;VE.lastBlob=null;
    v.src=VE.url;
    var ok=await waitEvent(v,'loadeddata',10000);
    if(!ok){status('تعذّر تحميل هذا المقطع في المتصفح.');return;}
    ensureSettingsFromFrame();
    status('حُمّل المقطع ('+(v.videoWidth||0)+'×'+(v.videoHeight||0)+'، '+(v.duration||0).toFixed(1)+' ثانية). اسحب شريط التمرير لأي لحظة، التقط لون الخلفية، ثم عاين أو عالج الكل.');
    previewCurrentFrame();
  });
  playBtn&&playBtn.addEventListener('click',function(){
    if(v.paused){var p=v.play();if(p&&p.catch)p.catch(function(){});}else v.pause();
  });
  var cf=$('#ve-corners');
  cf&&cf.addEventListener('click',function(){ensureSettingsFromFrame();previewCurrentFrame();});
  var af=$('#ve-apply-frame');
  af&&af.addEventListener('click',previewCurrentFrame);
  var rs=$('#ve-reset');
  rs&&rs.addEventListener('click',function(){
    var out=$('#ve-canvas');
    if(out){var x=out.getContext('2d');x&&x.clearRect(0,0,out.width,out.height);}
    status('أُعيد تعيين المعاينة.');
  });
  var p2=$('#ve-process-2d');
  p2&&p2.addEventListener('click',function(){processAll('2d');});
  var p3=$('#ve-process-3d');
  p3&&p3.addEventListener('click',function(){processAll('3d');});
  var dl=$('#ve-download');
  dl&&dl.addEventListener('click',function(){
    if(!VE.lastBlob){toast2('عالج مقطعًا أولًا ليصبح التنزيل متاحًا');return;}
    var a=document.createElement('a');
    a.href=URL.createObjectURL(VE.lastBlob);
    a.download=VE.lastName||'video-transparent.webm';
    document.body.appendChild(a);a.click();a.remove();
  });
  ['ve-tol','ve-feather'].forEach(function(id){
    var el=document.getElementById(id);
    el&&el.addEventListener('change',previewCurrentFrame);
  });
  v.addEventListener('timeupdate',function(){if(!VE.working)previewCurrentFrame();});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(wire,400);});
else setTimeout(wire,400);
window.PFVE=VE;
})();
