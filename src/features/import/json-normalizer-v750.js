
/* =====================================================================
   PF750 — مُصلح JSON الذكي + تعاقد AI مصغّر (v6.16.0، غير هادم)
   المشكلة: أي AI خارجي ينتج JSON بصيغ مختلفة (objects/elements/project،
   حقول x/y بصيغ 3D، ألوان مسماة، أزمنة نسبية...) فيفشل اللصق أو ينتج صفر.
   الحل: مُحوّل خوارزمي يقرأ أي صيغة معقولة ويحوّلها لصيغة البرنامج،
   ثم يزرعها في خانة الاستيراد الرسمية #videoJSON ويشغّلها.
   + ملف تعاقد نصي مصغّر (زر نسخ) يغني أي AI عن قراءة ملف البرنامج كاملًا.
   ===================================================================== */
(function(){
'use strict';
if(window.__PF750__)return; window.__PF750__=true;
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function toast2(m){try{if(typeof toast==='function')toast(m);else console.info('[PF750] '+m);}catch(e){}}
var NAMED_COLORS={white:'#ffffff',black:'#111111',red:'#e04848',green:'#2fa84f',blue:'#087fbd',cyan:'#26b5dc',purple:'#8b5cf6',violet:'#7c3aed',orange:'#f2992e',yellow:'#ffd84d',pink:'#f472b6',gray:'#8a9ba8',grey:'#8a9ba8',silver:'#c9d4dd',gold:'#d9a441',teal:'#0e9b8a',lavender:'#c4b5fd',navy:'#092b55',sky:'#7dd3f0'};
var MOTION_IN=['none','fade','rise','pop','zoomIn','slideRight','slideLeft','slideUp','slideDown','typewriter','wordReveal','charReveal','float','pulse','orbit','impact'];
var TYPES3D={plane:'shape',box:'shape',cylinder:'shape',sphere:'shape',torus:'fx',cone:'shape',lamp:'fx',model:'image',mesh:'shape'};
function fixColor750(c,def){
  if(typeof c!=='string')return def||'#092b55';
  c=c.trim();
  if(NAMED_COLORS[c.toLowerCase()])return NAMED_COLORS[c.toLowerCase()];
  if(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))return c;
  var m=c.match(/^rgba?\(([^)]+)\)$/i);
  if(m){var p=m[1].split(',').map(function(x){return parseInt(x,10);});
    if(p.length>=3&&p.slice(0,3).every(function(n){return isFinite(n);}))
      return '#'+p.slice(0,3).map(function(n){return Math.max(0,Math.min(255,n)).toString(16).padStart(2,'0');}).join('');}
  return def||'#092b55';
}
function num750(v,d){var n=+v;return isFinite(n)?n:d;}
function pick750(obj,keys,d){for(var i=0;i<keys.length;i++){if(obj&&obj[keys[i]]!==undefined&&obj[keys[i]]!==null)return obj[keys[i]];}return d;}
/* تحويل عنصر واحد من أي صيغة إلى صيغة البرنامج */
function convertEl750(raw,idx,W,H,dur){
  if(!raw||typeof raw!=='object')return null;
  var notes=[];
  var type=pick750(raw,['type','kind','elementType'],'text');
  type=String(type).toLowerCase();
  var is3d=false;
  if(TYPES3D[type]){is3d=true;type=TYPES3D[type];notes.push('3D→2D');}
  if(['text','label','title','heading'].indexOf(type)>=0)type='text';
  if(['rect','rectangle','circle','ellipse','line','pill','star','polygon'].indexOf(type)>=0)type='shape';
  if(['img','picture','photo','asset','svg','icon'].indexOf(type)>=0)type='image';
  if(['effect','particle','particles','wave','waves','animation'].indexOf(type)>=0)type='fx';
  if(['text','shape','image','fx'].indexOf(type)<0)type='text';
  var e={};
  e.type=type;
  e.name=String(pick750(raw,['name','label','title','imgName'],'عنصر '+(idx+1))).slice(0,60);
  /* الموضع: نسبي 0..1 أو بكسلات أو إحداثيات 3D */
  var X=num750(pick750(raw,['x','left','cx'],60),60),Y=num750(pick750(raw,['y','top','cy'],60),60);
  var Wd=num750(pick750(raw,['w','width','sx','size'],360),360),Ht=num750(pick750(raw,['h','height','sy'],80),80);
  if(Math.abs(X)<=1.5&&Math.abs(Y)<=1.5&&Wd<=2&&Ht<=2){X=X*W;Y=Y*H;Wd=Wd*W;Ht=Ht*H;notes.push('نسب→بكسل');}
  if(is3d){ /* إسقاط تقريبي: x,z عالميان، y ارتفاع */
    var x3=num750(pick750(raw,['x'],0),0),y3=num750(pick750(raw,['y'],0),0),z3=num750(pick750(raw,['z'],0),0);
    var sx3=num750(pick750(raw,['sx','w','width'],1),1),sy3=num750(pick750(raw,['sy','h','height'],1),1);
    X=W/2+(x3*70)- (sx3*35); Y=H/2-(y3*70+z3*26)-(sy3*35); Wd=Math.max(40,sx3*70); Ht=Math.max(30,sy3*70);
  }
  e.x=Math.round(Math.max(-W,X));e.y=Math.round(Math.max(-H,Y));
  e.w=Math.max(8,Math.round(Math.min(W*1.6,Wd)));e.h=Math.max(8,Math.round(Math.min(H*1.6,Ht)));
  e.rotation=num750(pick750(raw,['rotation','rotate','rz','angle'],0),0);
  e.opacity=Math.max(0,Math.min(1,num750(pick750(raw,['opacity','alpha'],1),1)));
  e.visible=raw.visible!==false&&raw.hidden!==true;
  e.locked=!!raw.locked;
  /* الزمن: مطلق ثوانٍ أو نسبي 0..1 أو بدء/نهاية */
  var st=pick750(raw,['start','t0','from','begin','delay'],undefined);
  var du=pick750(raw,['duration','dur','length','len'],undefined);
  var en=pick750(raw,['end','t1','to'],undefined);
  if(st===undefined)st=0;
  st=num750(st,0);du=(du===undefined)?undefined:num750(du,undefined);en=(en===undefined)?undefined:num750(en,undefined);
  if(st<=1&&du!==undefined&&du<=1&&dur>1){st=st*dur;du=du*dur;notes.push('زمن نسبي');}
  if(en!==undefined&&du===undefined)du=en-st;
  if(du===undefined)du=Math.max(1,dur-st);
  e.start=Math.round(Math.max(0,Math.min(dur-0.2,st))*10)/10;
  e.duration=Math.round(Math.max(0.2,Math.min(dur-e.start,du))*10)/10;
  /* المحتوى حسب النوع */
  if(type==='text'){
    e.text=String(pick750(raw,['text','content','value','body'],'نص')).slice(0,400);
    e.fontSize=Math.max(8,Math.min(160,num750(pick750(raw,['fontSize','size','font-size'],32),32)));
    e.fontWeight=String(pick750(raw,['fontWeight','weight'],'bold'));
    e.color=fixColor750(pick750(raw,['color','fill','fg'],'#092b55'),'#092b55');
    e.align=['left','center','right'].indexOf(String(pick750(raw,['align','alignment'],'center')).toLowerCase())>=0?String(pick750(raw,['align'],'center')).toLowerCase():'center';
    e.direction=/[\u0600-\u06FF]/.test(e.text)?'rtl':(pick750(raw,['direction','dir'],'rtl')==='ltr'?'ltr':'rtl');
  }
  if(type==='shape'){
    e.shape=String(pick750(raw,['shape','kind'],'rect')).toLowerCase();
    if(['rectangle','box'].indexOf(e.shape)>=0)e.shape='rect';
    if(e.shape==='ellipse')e.shape='circle';
    if(['rect','circle','line','pill'].indexOf(e.shape)<0)e.shape='rect';
    e.color=fixColor750(pick750(raw,['color','fill','bg'],'#26b5dc'),'#26b5dc');
    e.radius=num750(pick750(raw,['radius','rx'],14),14);
  }
  if(type==='image'){
    var src=String(pick750(raw,['src','url','href','data'],''));
    if(/^data:image\//i.test(src))e.src=src;
    else if(/^https?:\/\//i.test(src))e.src=''; /* البرنامج يقبل data: فقط للاستيراد — يُستبدل من الواجهة */
    else e.src='';
    e.imgName=String(pick750(raw,['imgName','name'],e.name));
    e.fit=['cover','contain','stretch'].indexOf(String(pick750(raw,['fit','objectFit'],'contain')).toLowerCase())>=0?String(pick750(raw,['fit'],'contain')).toLowerCase():'contain';
    if(/^<svg/i.test(src)||raw.animSvg)e.animSvg=String(raw.animSvg||src).slice(0,200000);
  }
  if(type==='fx'||raw.animSvg){
    e.fx=String(pick750(raw,['fx','effect'],'svgOnly'));
    if(raw.animSvg)e.animSvg=String(raw.animSvg).slice(0,200000);
    else if(raw.svg)e.animSvg=String(raw.svg).slice(0,200000);
    else if(type==='fx'&&!e.animSvg)e.animSvg='';
  }
  /* الحركة */
  var mot=raw.motion||{};
  var inT=String(pick750(raw,['in','enter','animIn'],pick750(mot.in||{},['type'],'fade')));
  if(MOTION_IN.indexOf(inT)<0)inT='fade';
  var inD=num750(pick750(mot.in||{},['duration'],pick750(raw,['animDuration'],0.7)),0.7);
  var outT=String(pick750(raw,['out','exit'],pick750(mot.out||{},['type'],'fade')));
  if(MOTION_IN.indexOf(outT)<0)outT='fade';
  var outD=num750(pick750(mot.out||{},['duration'],0.5),0.5);
  e.motion={in:{type:inT,duration:Math.max(0.1,Math.min(3,inD)),easing:'easeOut'},out:{type:outT,duration:Math.max(0.1,Math.min(3,outD)),easing:'easeIn'}};
  e.__notes=notes;
  return e;
}
/* استخراج قائمة العناصر من أي غلاف */
function extractList750(obj){
  if(Array.isArray(obj))return obj;
  if(!obj||typeof obj!=='object')return null;
  var cand=[obj.elements,obj.items,obj.objects,obj.layers,obj.scenes,obj.project&&obj.project.elements,obj.data&&obj.data.elements,obj.video&&obj.video.elements];
  for(var i=0;i<cand.length;i++)if(Array.isArray(cand[i]))return cand[i];
  /* مشاهد متعددة: اجمع عناصرها مع إزاحة زمنية */
  if(Array.isArray(obj.scenes)&&obj.scenes.length){
    var out=[],t=0;
    obj.scenes.forEach(function(sc){
      var els=sc.elements||sc.items||[];
      var sd=num750(pick750(sc,['duration','dur'],8),8);
      els.forEach(function(e2){
        var c=JSON.parse(JSON.stringify(e2));
        var s0=num750(pick750(c,['start','t0'],0),0);
        c.start=t+s0;out.push(c);
      });
      t+=sd;
    });
    return out;
  }
  return null;
}
/* تحويل أي ناتج إلى مشروع البرنامج */
function convert750(rawObj,opts){
  opts=opts||{};
  var list=extractList750(rawObj);
  if(!list)return {ok:false,error:'لم أجد مصفوفة عناصر (elements/objects/items) داخل الناتج'};
  var meta=(rawObj&&rawObj.project)||rawObj||{};
  var W=num750(pick750(meta,['width','w'],540),540),H=num750(pick750(meta,['height','h'],960),960);
  if(W<=2&&H<=2){W=540;H=960;}
  var dur=num750(pick750(meta,['duration','dur','length'],30),30);
  if(dur<=1.5)dur=30;
  dur=Math.max(3,Math.min(120,dur));
  var out={version:2,name:String(pick750(meta,['name','title'],'مشروع AI — PrimoFi')).slice(0,80),
    format:pick750(meta,['format'],'9:16'),width:Math.round(W),height:Math.round(H),duration:dur,
    bg:{type:'gradient',c1:'#ffffff',c2:'#eaf6fc',accent:'#26b5dc',intensity:.7,angle:135,animate:true},elements:[]};
  if(meta.bg&&typeof meta.bg==='object')out.bg=Object.assign({},out.bg,meta.bg);
  var fixed=0,notesAll={};
  list.forEach(function(r,i){
    var e=convertEl750(r,i,out.width,out.height,dur);
    if(!e)return;
    (e.__notes||[]).forEach(function(n){notesAll[n]=(notesAll[n]||0)+1;});
    delete e.__notes;
    out.elements.push(e);fixed++;
  });
  if(!fixed)return {ok:false,error:'لا عناصر صالحة بعد التحويل — راجع الأنواع (text/shape/image/fx)'};
  return {ok:true,project:out,count:fixed,notes:notesAll};
}
/* زرع في خانة الاستيراد الرسمية وتشغيلها */
function apply750(rawText){
  var txt=String(rawText||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  var obj;
  try{obj=JSON.parse(txt);}catch(e){return {ok:false,error:'JSON غير صالح: '+e.message};}
  var res=convert750(obj);
  if(!res.ok)return res;
  var ta=$('#videoJSON');
  if(!ta)return {ok:false,error:'خانة الاستيراد غير موجودة في هذه النسخة'};
  ta.value=JSON.stringify(res.project);
  try{if(typeof importGeneratedVideo==='function')importGeneratedVideo();}
  catch(e){return {ok:false,error:'فشل الاستيراد الرسمي: '+e.message};}
  return res;
}
/* ---------------- ملف التعاقد المصغّر ---------------- */
var CONTRACT750=[
'=== تعاقد TopMobile Studio — انسخ هذا النص لأي AI قبل طلب الفيديو ===',
'أنت تنتج JSON واحدًا فقط بصيغة مشروع TopMobile Studio v2، دون أي شرح حوله.',
'الصيغة: {"version":2,"name":"...","format":"9:16","width":540,"height":960,"duration":30,"elements":[...]}',
'المدة القصوى 120 ثانية. المقاسات: 9:16 = 540x960 | 4:5 = 540x675 | 1:1 = 540x540 | 16:9 = 960x540.',
'كل عنصر إلزامي: {"type":"text|shape|image|fx","name":"اسم عربي واضح","x":0,"y":0,"w":300,"h":80,"rotation":0,"opacity":1,"visible":true,"start":0,"duration":5}',
'الإحداثيات بكسلات من الزاوية العلوية اليسرى. الزمن بالثواني المطلقة من بداية الفيديو.',
'نص: أضف "text","fontSize":40,"fontWeight":"900","color":"#092b55","align":"center","direction":"rtl"',
'شكل: أضف "shape":"rect|circle|line|pill","color":"#26b5dc","radius":14',
'صورة: أضف "fit":"contain" واترك "src":"" — المستخدم يضع الصورة من هاتفه. سمّها: "صورة 1 — المنتج" لكل صورة.',
'مؤثر متحرك: {"type":"fx","fx":"svgOnly","animSvg":"<svg ...>...</svg>"} — SVG ذاتي الحركة بـ SMIL (<animate>/<animateMotion>)، viewBox مطابق لحجم العنصر.',
'حركة دخول/خروج (اختياري): "motion":{"in":{"type":"fade|rise|pop|zoomIn|typewriter|float|pulse|orbit|impact","duration":0.8,"easing":"easeOut"},"out":{"type":"fade","duration":0.5,"easing":"easeIn"}}',
'مشاهد متسلسلة: اجعل start كل عنصر داخل نطاق مشاهده، ومدته لا تتجاوز نهاية المشهد. لا تكدّس كل شيء عند start=0.',
'ألوان مقترحة: كحلي #092b55، سماوي #087fbd، فيروزي #26b5dc، خلفية بيضاء لؤلؤية متدرجة #ffffff→#dff3fb.',
'ممنوع: كود HTML، روابط خارجية في src، مفاتيح غير المذكورة، شرح قبل/بعد JSON. JSON فقط.'
].join('\n');
/* ---------------- الواجهة ---------------- */
function panel750HTML(){
  return '<div style="font-weight:bold;font-size:14px;margin-bottom:4px">🧩 مُصلح JSON الذكي (PF750)</div>'+
  '<div class="muted" style="margin-bottom:6px">الصق أي ناتج AI — حتى لو كان بصيغة مختلفة أو ناقصًا — وسيُحوَّل تلقائيًا لصيغة البرنامج ويُنشأ كمشروع قابل للتعديل.</div>'+
  '<textarea id="pf750Input" rows="6" style="width:100%;box-sizing:border-box;font-family:monospace;font-size:11px;direction:ltr;text-align:left" placeholder=\'{"objects":[...]}  أو  {"elements":[...]}  أو أي صيغة AI معروفة...\'>'+esc(CONTRACT750.split('\n')[0])+'</textarea>'+
  '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'+
  '<button type="button" id="pf750Apply" style="flex:1;padding:11px;background:#087fbd;color:#fff;border:0;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:800">🔧 تحويل وإنشاء المشروع</button>'+
  '<button type="button" id="pf750CopyContract" style="padding:11px;background:#092b55;color:#fff;border:0;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:800">📋 نسخ تعاقد AI</button>'+
  '</div><div id="pf750Result" class="muted" style="margin-top:6px">يدعم: elements / objects / items / layers / scenes متعددة / project مغلف — نسب 0..1، إحداثيات 3D، ألوان مسماة، أزمنة نسبية.</div>';
}
function run750(){
  var ta=$('#pf750Input'),res=$('#pf750Result');
  if(!ta)return;
  var r=apply750(ta.value);
  if(r.ok){
    var notes=Object.keys(r.notes||{}).map(function(k){return k+' ×'+r.notes[k];}).join(' • ');
    if(res)res.innerHTML='✅ تم إنشاء <b>'+r.count+'</b> عنصر'+(notes?' — أُصلح: '+esc(notes):'')+'. افتح تبويب «إضافة» لوضع الصور مكان النائبات.';
    toast2('✅ PF750: أُنشئ '+r.count+' عنصر');
  }else{
    if(res)res.innerHTML='⚠️ '+esc(r.error||'تعذر التحويل');
    toast2('⚠️ '+(r.error||'تعذر'));
  }
}
function copyContract750(){
  var done=function(){toast2('نُسخ تعاقد AI — الصقه لأي نموذج ذكاء قبل الطلب');};
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(CONTRACT750).then(done,function(){fallback();});
    else fallback();
  }catch(e){fallback();}
  function fallback(){var ta=$('#pf750Input');if(ta){ta.value=CONTRACT750;ta.select();try{document.execCommand('copy');}catch(e){}done();}}
}
function mount750(){
  try{
    var host=document.querySelector('.right-panel .scroll')||document.querySelector('.right-panel')||document.querySelector('aside.panel');
    if(host&&!$('#pf750Panel')){
      var d=document.createElement('div');d.id='pf750Panel';
      d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #087fbd;border-radius:12px;padding:9px;margin:8px 0;background:rgba(255,255,255,.96);font-size:12px';
      d.innerHTML=panel750HTML();
      var ref=$('pf740Panel')||$('pf730Panel')||$('pf720Panel')||$('pf710Panel')||$('pf700Panel');
      if(ref&&ref.parentNode===host&&ref.nextSibling)host.insertBefore(d,ref.nextSibling);
      else if(host.firstChild)host.insertBefore(d,host.firstChild);
      else host.appendChild(d);
      var ab=$('#pf750Apply');if(ab)ab.addEventListener('click',run750);
      var cb=$('#pf750CopyContract');if(cb)cb.addEventListener('click',copyContract750);
    }
  }catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount750);else mount750();
setTimeout(mount750,700);setTimeout(mount750,2000);setTimeout(mount750,4500);
setInterval(function(){if(!$('#pf750Panel'))mount750();},2500);
window.PF750={convert:convert750,apply:apply750,contract:CONTRACT750,mount:mount750};
console.info('[PF750] Smart JSON fixer + AI contract ready.');
})();

