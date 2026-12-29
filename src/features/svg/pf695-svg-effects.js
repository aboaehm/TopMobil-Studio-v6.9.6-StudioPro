/* ---------- PF695: مؤثرات SVG متحركة + مكتبة Falcon + قفل المؤثر على الصورة ---------- */
function pf695AddFxEl(fxType,props,name){
  History.snap(true);
  const e=defaultEl('fx');
  e.fx=fxType;e.name=name||fxType;
  Object.assign(e,props||{});
  if(e.start==null)e.start=0;
  if(e.duration==null||+e.duration<=0)e.duration=State.project.duration-(+e.start||0);
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();Autosave.schedule();
  toast('أُضيف المؤثر: '+e.name);
  return e;
}
function pf695LockFxToImage(fxEl,imageEl){
  if(!fxEl||!imageEl)return;
  fxEl.lockTo=imageEl.id;fxEl.linkFxId=imageEl.id;
  fxEl.x=imageEl.x;fxEl.y=imageEl.y;fxEl.w=imageEl.w;fxEl.h=imageEl.h;
  fxEl.start=imageEl.start;fxEl.duration=imageEl.duration;
  Render.all();Autosave.schedule();
  toast('قُفل المؤثر على الصورة: '+fxEl.name+' ← '+imageEl.name);
}
function pf695AddAnimSvg(svgText,w,h,name,props){
  const r=sanitizeSVG(String(svgText||''));
  if(!r||!r.svg){toast('SVG غير صالح');return null;}
  const e=pf695AddFxEl('gauge',{x:Math.round((State.project.width-(w||420))/2),y:Math.round((State.project.height-(h||300))/2),w:w||420,h:h||300,animSvg:r.svg,color:'#26e0ff',color2:'#087fbd',intensity:.9,speed:1},name||'SVG متحرك');
  if(props)Object.assign(e,props);
  Render.all();Autosave.schedule();
  return e;
}
window.PF695FalconLibrary=function(){
  const W=State.project.width,H=State.project.height,D=State.project.duration||17.3;
  History.snap(true);
  const added=[],seg=D/6;
  function M(){return {in:{type:'fade',duration:.5,easing:'easeOut'},out:{type:'fade',duration:.4,easing:'easeIn'}};}
  function T(txt,x,y,w2,h2,fs,col,extra){const e=defaultEl('text');e.text=txt;e.x=x;e.y=y;e.w=w2;e.h=h2;e.fontSize=fs;e.color=col;e.align='center';e.direction='ltr';e.motion=M();Object.assign(e,extra||{});State.project.elements.push(e);added.push(e);return e;}
  function F(fx,x,y,w2,h2,start,dur,extra){const e=defaultEl('fx');e.fx=fx;e.x=x;e.y=y;e.w=w2;e.h=h2;e.start=start;e.duration=dur;Object.assign(e,extra||{});State.project.elements.push(e);added.push(e);return e;}
  function IMG(nm,x,y,w2,h2,start,dur){const e=defaultEl('image');e.name=nm;e.x=x;e.y=y;e.w=w2;e.h=h2;e.start=start;e.duration=dur;e.src='';State.project.elements.push(e);added.push(e);return e;}
  function lock(fxEl,imgEl){if(fxEl&&imgEl){fxEl.lockTo=imgEl.id;fxEl.linkFxId=imgEl.id;}}
  /* المشهد 1: الهوائي الخارجي */
  T('EXTERNAL ANTENNA',30,40,W-60,64,44,'#ffffff',{start:0,duration:seg});
  T('weak coverage areas',30,104,W-60,36,22,'#bfefff',{start:0,duration:seg});
  const fx1=F('antRings',Math.round(W*.18),70,Math.round(W*.64),Math.round(H*.42),0,seg,{color:'#5ff2d6',color2:'#26b5dc',intensity:1,speed:1.2});
  const im1=IMG('صورة 1 — الهوائي والمنتج (استبدلني)',Math.round(W*.30),Math.round(H*.16),Math.round(W*.40),Math.round(H*.62),0,seg);lock(fx1,im1);
  /* المشهد 2: هدية 15GB */
  T('FREE 15 GB',30,40,W-60,64,52,'#ffffff',{start:seg,duration:seg});
  const fx2=F('giftGlow',Math.round(W*.22),Math.round(H*.22),Math.round(W*.56),Math.round(H*.48),seg,seg,{color:'#5ff2d6',color2:'#26b5dc',gaugeText:'15',intensity:1,speed:1});
  const im2=IMG('صورة 2 — علبة الهدية (استبدلني)',Math.round(W*.26),Math.round(H*.28),Math.round(W*.48),Math.round(H*.40),seg,seg);lock(fx2,im2);
  /* المشهد 3: شعار Falcon والمودمان */
  T('FALCON',30,36,W-60,72,56,'#ffffff',{start:seg*2,duration:seg});
  T('FAST 4G PRO MAX',30,104,W-60,56,40,'#ffffff',{start:seg*2,duration:seg});
  T('CHANGE THE GAME',30,158,W-60,36,22,'#bfefff',{start:seg*2,duration:seg});
  IMG('صورة 3 — المودمان الأبيض والأسود (استبدلني)',Math.round(W*.16),Math.round(H*.24),Math.round(W*.68),Math.round(H*.62),seg*2,seg);
  /* المشهد 4: مودم + باور بانك 13,000mAh */
  T('4G MODEM + POWER BANK',20,40,W-40,56,38,'#ffffff',{start:seg*3,duration:seg});
  const fx4=F('battBar',Math.round(W*.14),Math.round(H*.60),Math.round(W*.72),Math.round(H*.22),seg*3,seg,{color:'#5ff2d6',color2:'#26b5dc',battPct:100,gaugeText:'13,000 mAh',intensity:1,speed:1});
  const im4=IMG('صورة 4 — المودم وبطارية 13,000 (استبدلني)',Math.round(W*.24),Math.round(H*.13),Math.round(W*.52),Math.round(H*.46),seg*3,seg);lock(fx4,im4);
  /* المشهد 5: شحن سريع 22.5W */
  T('FAST CHARGING',30,40,W-60,60,44,'#ffffff',{start:seg*4,duration:seg});
  T('22.5W',30,100,W-60,52,38,'#5ff2d6',{start:seg*4,duration:seg});
  const fx5=F('stream',Math.round(W*.14),Math.round(H*.34),Math.round(W*.72),Math.round(H*.30),seg*4,seg,{color:'#26e0ff',color2:'#5ff2d6',intensity:.85,speed:1.1});
  const im5=IMG('صورة 5 — المودم والشحن السريع (استبدلني)',Math.round(W*.24),Math.round(H*.40),Math.round(W*.52),Math.round(H*.52),seg*4,seg);lock(fx5,im5);
  /* المشهد 6: 120+ ساعة */
  T('120+ HOURS',30,44,W-60,64,52,'#ffffff',{start:seg*5,duration:D-seg*5});
  T('STANDBY TIME',30,108,W-60,40,24,'#bfefff',{start:seg*5,duration:D-seg*5});
  const fx6=F('powerRing',Math.round(W*.28),Math.round(H*.30),Math.round(W*.44),Math.round(H*.30),seg*5,D-seg*5,{color:'#5ff2d6',color2:'#26b5dc',intensity:.7,speed:.9});
  const im6=IMG('صورة 6 — المودم والبطارية (استبدلني)',Math.round(W*.24),Math.round(H*.42),Math.round(W*.52),Math.round(H*.50),seg*5,D-seg*5);lock(fx6,im6);
  State.sel=[im4.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();Autosave.schedule();
  toast('أُضيفت مكتبة Falcon (6 مشاهد) — استبدل الصور الست بصور منتجك وستبقى المؤثرات مقفلة فوقها');
  return added;
};
/* زر لصق SVG متحرك في تبويب 3D/المؤثرات: يُربط بأي عنصر يحمل id=pf695-animsvg-btn إن وُجد، وإلا عبر PF695 */
window.PF695={addFxEl:pf695AddFxEl,lockFxToImage:pf695LockFxToImage,addAnimSvg:pf695AddAnimSvg,falconLibrary:window.PF695FalconLibrary};

/* template element helpers */
function tEl(text,p,d){const e=defaultEl('text');Object.assign(e,p||{});e.text=text;e.start=0;e.duration=d;return e;}
function sEl(shape,p,d){const e=defaultEl('shape');Object.assign(e,p||{});e.shape=shape;e.start=0;e.duration=d;return e;}
function fxEl(p,d){const e=defaultEl('fx');Object.assign(e,p||{});e.start=0;e.duration=d;return e;}
const FULLSHADOW={on:true,color:'#0a3a5f33',blur:30,x:0,y:14};

const Templates={
  list:{
    hero:{name:'Hero Product',desc:'المنتج في مركز المشهد مع عنوان علوي — 4:5',format:'4:5',duration:5,bg:{type:'gradient'},build:(p,d)=>[
      fxEl({fx:'signal',x:0,y:0,w:p.width,h:p.height,color:'#26b5dc',intensity:.3,speed:.7},d),
      tEl('PrimoFi',{x:40,y:44,w:460,h:84,fontSize:60,color:'#092b55',motion:{in:{type:'rise',duration:.8,easing:'backOut'},out:{type:'none',duration:.4,easing:'easeIn'}}},d),
      tEl('اتصال أسرع... بثقة أكبر',{x:40,y:132,w:460,h:44,fontSize:26,color:'#087fbd',fontWeight:'600',motion:{in:{type:'fade',duration:.6,easing:'easeOut'},out:{type:'none',duration:.4,easing:'easeIn'}}},d),
      sEl('rect',{x:120,y:200,w:300,h:300,radius:28,color:'#ffffff',shadow:FULLSHADOW},d),
      tEl('أضف صورة المودم هنا',{x:150,y:332,w:240,h:40,fontSize:18,color:'#6b8296',fontWeight:'normal'},d),
      tEl('CAT6 | 4G',{x:40,y:540,w:460,h:36,fontSize:20,color:'#092b55',fontWeight:'600'},d),
      sEl('pill',{x:170,y:596,w:200,h:48,color:'#087fbd'},d),
      tEl('اطلب الآن',{x:170,y:604,w:200,h:32,fontSize:20,color:'#ffffff'},d)
    ]},
    compare:{name:'Technical Compare',desc:'مقارنة تقنية CAT4 وCAT6 — 1:1',format:'1:1',duration:5,bg:{type:'network'},build:(p,d)=>[
      tEl('CAT4 أم CAT6؟',{x:30,y:30,w:480,h:64,fontSize:40,color:'#092b55'},d),
      sEl('rect',{x:36,y:120,w:220,h:220,radius:20,color:'#ffffff',shadow:FULLSHADOW},d),
      sEl('rect',{x:284,y:120,w:220,h:220,radius:20,color:'#ffffff',shadow:FULLSHADOW},d),
      tEl('CAT4',{x:56,y:138,w:180,h:40,fontSize:26,color:'#6b8296'},d),
      tEl('حتى 150 Mbps',{x:56,y:184,w:180,h:36,fontSize:20,color:'#6b8296',fontWeight:'600'},d),
      tEl('CAT6',{x:304,y:138,w:180,h:40,fontSize:26,color:'#087fbd'},d),
      tEl('حتى 300 Mbps',{x:304,y:184,w:180,h:36,fontSize:20,color:'#087fbd',fontWeight:'600'},d),
      tEl('تجميع الترددات عند دعم الشبكة',{x:30,y:378,w:480,h:40,fontSize:20,color:'#092b55',fontWeight:'600'},d),
      sEl('pill',{x:180,y:450,w:180,h:44,color:'#26b5dc'},d),
      tEl('قارن قبل أن تختار',{x:180,y:457,w:180,h:30,fontSize:17,color:'#06243f'},d)
    ]},
    feature:{name:'Feature Spotlight',desc:'ميزة واحدة مع مساحة بصرية واضحة — 4:5',format:'4:5',duration:5,bg:{type:'waves'},build:(p,d)=>[
      tEl('ميزة تستحق الاختيار',{x:30,y:44,w:480,h:70,fontSize:42,color:'#092b55'},d),
      tEl('تجميع الترددات',{x:30,y:128,w:480,h:56,fontSize:32,color:'#087fbd',fontWeight:'600'},d),
      sEl('circle',{x:170,y:230,w:200,h:200,color:'#26b5dc',grad:{on:true,c1:'#26b5dc',c2:'#087fbd',angle:135},glow:{on:true,color:'#26b5dc',size:36},shadow:{on:false,color:'#092b5533',blur:14,x:0,y:6}},d),
      tEl('سعة اتصال أكبر عند توفر التوافق والتغطية',{x:40,y:500,w:460,h:70,fontSize:21,color:'#092b55'},d),
      tEl('PrimoFi | CAT6',{x:40,y:600,w:460,h:30,fontSize:16,color:'#6b8296',fontWeight:'600'},d)
    ]},
    cinematic:{name:'PrimoFi Cinematic Product',desc:'إعلان منتج متعدد الطبقات مع مشهد افتتاحي وختامي — 9:16',format:'9:16',duration:8,bg:{type:'gradient'},build:(p,d)=>[
      fxEl({fx:'rays',x:0,y:0,w:p.width,h:p.height,color:'#26b5dc',intensity:.32,speed:.7},d),
      tEl('PRIMOFI',{x:30,y:50,w:480,h:65,fontSize:48,color:'#092b55',fontWeight:'800',motion:{in:{type:'fade',duration:.8,easing:'easeOut'}}},d),
      tEl('اتصال أقوى. تجربة أذكى.',{x:30,y:125,w:480,h:50,fontSize:27,color:'#087fbd',motion:{in:{type:'rise',duration:.7,easing:'backOut'}}},d),
      sEl('rect',{x:95,y:230,w:350,h:330,radius:32,color:'#dff3fc',glow:{on:true,color:'#26b5dc',size:24}},d),
      tEl('ضع صورة المنتج هنا',{x:115,y:365,w:310,h:45,fontSize:22,color:'#6b8296'},d),
      tEl('CAT6 • 4G',{x:35,y:610,w:470,h:55,fontSize:42,color:'#087fbd',fontWeight:'800'},d),
      tEl('اكتشف المزيد الآن',{x:35,y:700,w:470,h:40,fontSize:22,color:'#092b55'},d)
    ]},
    reel:{name:'Reel Story',desc:'مشهد افتتاحي عمودي للريلز — 9:16',format:'9:16',duration:5,bg:{type:'gradient'},build:(p,d)=>[
      fxEl({fx:'signal',x:60,y:420,w:420,h:300,color:'#26b5dc',intensity:.55,speed:1},d),
      tEl('PrimoFi',{x:30,y:60,w:480,h:70,fontSize:52,color:'#092b55'},d),
      tEl('CAT6',{x:30,y:230,w:480,h:150,fontSize:120,color:'#087fbd',fontWeight:'800',motion:{in:{type:'zoomIn',duration:.8,easing:'backOut'},out:{type:'none',duration:.4,easing:'easeIn'}}},d),
      tEl('قوة الاتصال تبدأ من التقنية',{x:40,y:760,w:460,h:80,fontSize:28,color:'#092b55',fontWeight:'600'},d),
      sEl('pill',{x:150,y:866,w:240,h:54,color:'#092b55'},d),
      tEl('اكتشف الفرق',{x:150,y:877,w:240,h:32,fontSize:20,color:'#ffffff'},d)
    ]},
    offer:{name:'عرض تسويقي',desc:'بانر عرض وخصم — 4:5',format:'4:5',duration:5,bg:{type:'adclean'},build:(p,d)=>[
      sEl('circle',{x:170,y:70,w:200,h:200,color:'#087fbd',shadow:FULLSHADOW},d),
      tEl('عرض',{x:170,y:120,w:200,h:44,fontSize:32,color:'#ffffff'},d),
      tEl('50%',{x:170,y:166,w:200,h:70,fontSize:54,color:'#ffffff',fontWeight:'800'},d),
      tEl('على باقة الإنترنت المنزلي',{x:30,y:320,w:480,h:50,fontSize:28,color:'#092b55',fontWeight:'600'},d),
      tEl('لفترة محدودة • اشترك الآن',{x:30,y:390,w:480,h:40,fontSize:20,color:'#087fbd',fontWeight:'600'},d),
      sEl('pill',{x:160,y:480,w:220,h:52,color:'#092b55'},d),
      tEl('تواصل معنا',{x:160,y:492,w:220,h:30,fontSize:20,color:'#ffffff'},d)
    ]},
    square:{name:'Square Promo',desc:'منشور مربع بثلاث ميزات — 1:1',format:'1:1',duration:5,bg:{type:'mesh'},build:(p,d)=>[
      tEl('إنترنت أسرع لكل أفراد المنزل',{x:30,y:46,w:480,h:110,fontSize:38,color:'#092b55'},d),
      sEl('pill',{x:40,y:200,w:460,h:64,color:'#ffffff',opacity:.92,shadow:{on:true,color:'#0a3a5f22',blur:18,x:0,y:8}},d),
      tEl('اتصال مستقر',{x:70,y:214,w:400,h:36,fontSize:22,color:'#087fbd',fontWeight:'600',align:'right'},d),
      sEl('pill',{x:40,y:280,w:460,h:64,color:'#ffffff',opacity:.92,shadow:{on:true,color:'#0a3a5f22',blur:18,x:0,y:8}},d),
      tEl('تغطية أوسع',{x:70,y:294,w:400,h:36,fontSize:22,color:'#087fbd',fontWeight:'600',align:'right'},d),
      sEl('pill',{x:40,y:360,w:460,h:64,color:'#ffffff',opacity:.92,shadow:{on:true,color:'#0a3a5f22',blur:18,x:0,y:8}},d),
      tEl('تركيب سهل',{x:70,y:374,w:400,h:36,fontSize:22,color:'#087fbd',fontWeight:'600',align:'right'},d),
      tEl('PrimoFi',{x:40,y:470,w:460,h:36,fontSize:18,color:'#092b55',fontWeight:'600'},d)
    ]},
    speed:{name:'Speed Test',desc:'بطاقة سرعة — 4:5',format:'4:5',duration:5,bg:{type:'grid'},build:(p,d)=>[
      fxEl({fx:'rays',x:0,y:0,w:p.width,h:p.height,color:'#26b5dc',intensity:.4,speed:.6},d),
      tEl('سرعة تصل إلى',{x:40,y:90,w:460,h:50,fontSize:26,color:'#092b55',fontWeight:'600'},d),
      tEl('300 Mbps',{x:40,y:150,w:460,h:110,fontSize:76,color:'#087fbd',fontWeight:'800'},d),
      tEl('على شبكة CAT6 المدعومة',{x:40,y:280,w:460,h:40,fontSize:20,color:'#6b8296',fontWeight:'600'},d),
      sEl('line',{x:40,y:340,w:460,h:10,color:'#26b5dc',lineWidth:6},d),
      tEl('PrimoFi | CAT6',{x:40,y:590,w:460,h:30,fontSize:16,color:'#6b8296',fontWeight:'600'},d)
    ]},
    coverage:{name:'Coverage / Home',desc:'تغطية المنزل — 9:16',format:'9:16',duration:5,bg:{type:'dark'},build:(p,d)=>[
      fxEl({fx:'signal',x:40,y:560,w:460,h:380,color:'#26b5dc',intensity:.6,speed:1},d),
      tEl('تغطية أقوى في كل زاوية',{x:30,y:90,w:480,h:120,fontSize:44,color:'#ffffff'},d),
      tEl('شبكة منزلية بثبات أعلى',{x:30,y:790,w:480,h:60,fontSize:26,color:'#bfe9fb',fontWeight:'600'},d),
      tEl('PrimoFi',{x:30,y:880,w:480,h:40,fontSize:22,color:'#26b5dc',fontWeight:'700'},d)
    ]},
    specs:{name:'Tech Specs',desc:'بطاقة مواصفات — 1:1',format:'1:1',duration:5,bg:{type:'soft'},build:(p,d)=>[
      tEl('مواصفات PrimoFi CAT6',{x:30,y:36,w:480,h:60,fontSize:34,color:'#092b55'},d),
      sEl('rect',{x:40,y:112,w:460,h:340,radius:22,color:'#ffffff',shadow:FULLSHADOW},d),
      tEl('• سرعة حتى 300 Mbps\n• ترددات 2.4/5 GHz\n• تجميع الترددات\n• تغطية أوسع\n• إعداد سهل',{x:78,y:140,w:392,h:280,fontSize:24,color:'#092b55',fontWeight:'600',align:'right',lineHeight:1.9},d),
      tEl('PrimoFi',{x:40,y:480,w:460,h:36,fontSize:18,color:'#087fbd',fontWeight:'700'},d)
    ]},
    story:{name:'Story Ad',desc:'قصة إعلانية عمودية — 9:16',format:'9:16',duration:5,bg:{type:'rays'},build:(p,d)=>[
      tEl('هل تعاني من بطء الإنترنت؟',{x:40,y:120,w:460,h:120,fontSize:40,color:'#092b55'},d),
      tEl('الحل في تقنية CAT6',{x:40,y:280,w:460,h:70,fontSize:32,color:'#087fbd',fontWeight:'700'},d),
      sEl('pill',{x:150,y:800,w:240,h:56,color:'#092b55'},d),
      tEl('اكتشف الفرق',{x:150,y:812,w:240,h:32,fontSize:20,color:'#ffffff'},d),
      tEl('PrimoFi',{x:40,y:900,w:460,h:40,fontSize:20,color:'#092b55',fontWeight:'600'},d)
    ]}
  }
};
function applyTemplate(name){
  const t=Templates.list[name];if(!t)return;
  if(State.project.elements.length&&!confirm('سيتم استبدال محتوى اللوحة الحالي بالقالب. هل تريد المتابعة؟'))return;
  History.snap(true);
  const p=newProjectData();
  p.name='PrimoFi - '+t.name;
  p.format=t.format;
  const dims=FORMATS[t.format]||[540,675];
  p.width=dims[0];p.height=dims[1];
  p.duration=t.duration||5;
  p.bg={...BG_DEFAULTS,...(t.bg||{})};
  p.brandLock=State.project.brandLock;
  p.elements=t.build(p,p.duration);
  State.project=migrate(p);
  State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;
  Render.all();
  toast('تم تطبيق القالب: '+t.name);
}

