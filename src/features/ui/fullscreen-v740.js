
/* =====================================================================
   PF740 — شاشة عرض لمس كاملة + تنظيم الواجهة (v6.15.0، غير هادم)
   - ينقل عقدة الشاشة الحقيقية (#fitbox) داخل حاوية ملء شاشة:
     تحرير/سحب/مقابض/معاينة 3D تبقى حيّة لأن الكانفس نفسه ينتقل.
   - قوائم منسدلة كبيرة اللمس + شريط تحكم سفلي + ورقة مفتش حقيقية.
   - زوم يدوي وتمرير باللمس، ومزامنة زمن/سرعة مع شريط الوقت الأصلي.
   ===================================================================== */
(function(){
'use strict';
if(window.__PF740__)return; window.__PF740__=true;
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function toast2(m){try{if(typeof toast==='function')toast(m);else console.info('[PF740] '+m);}catch(e){}}
function sceneEls(){
  try{var pr=State.project;if(!pr)return [];
    if(pr.scenes&&pr.scenes.length){var sc=pr.activeScene?pr.scenes.filter(function(s){return s.id===pr.activeScene;})[0]:null;sc=sc||pr.scenes[0];if(sc){sc.elements=sc.elements||[];return sc.elements;}}
    pr.elements=pr.elements||[];return pr.elements;}catch(e){return [];}
}
function findEl740(id){return sceneEls().filter(function(e){return e.id===id;})[0]||null;}
function prim740(){var sel=State.sel||[];for(var i=sel.length-1;i>=0;i--){var e=findEl740(sel[i]);if(e)return e;}return sceneEls().slice(-1)[0]||null;}
function snap740(){try{if(typeof History!=='undefined'&&History.snap)History.snap(true);}catch(e){}}
function refresh740(){try{if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();}catch(e){}
  try{if(typeof Overlay!=='undefined'&&Overlay.update)Overlay.update();}catch(e){}
  try{if(typeof Inspector!=='undefined'&&Inspector.render)Inspector.render();}catch(e){}
  try{if(typeof Layers!=='undefined'&&Layers.render)Layers.render();}catch(e){}
  try{if(typeof Timeline!=='undefined'&&Timeline.render)Timeline.render();}catch(e){}
  try{if(typeof Autosave!=='undefined'&&Autosave.schedule)Autosave.schedule();}catch(e){}}
function callFn(name){try{if(typeof window[name]==='function')return window[name].apply(null,Array.prototype.slice.call(arguments,1));}catch(e){}return null;}

/* ---------------- حالة الشاشة ---------------- */
var S={open:false,zoom:null,fitbox:null,fitboxHome:null,inspector:null,inspectorHome:null,inspectorNext:null,bar:null,origFit:null,ro:null,timer:null,sheetOpen:false};
var CSS740=[
'#pf740Root{position:fixed;inset:0;z-index:2147482000;background:#0b1c30;display:none;flex-direction:column;direction:rtl;font-family:Tahoma,Arial,sans-serif;color:#eaf6fc}',
'#pf740Root.on{display:flex}',
'#pf740Top{display:flex;gap:6px;align-items:center;padding:8px;background:#092b55;flex-wrap:wrap;flex-shrink:0}',
'#pf740Top .t740{font-weight:800;font-size:14px;color:#fff;margin-inline-end:4px;white-space:nowrap}',
'.b740{padding:11px 13px;border-radius:10px;border:1px solid #2f6f9f;background:#0e3a63;color:#fff;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;min-height:44px}',
'.b740:active{background:#087fbd}',
'.b740.danger{background:#7a2b2b;border-color:#a34a4a}',
'.b740.go{background:#087fbd;border-color:#53d3f2}',
'.b740:disabled{opacity:.45}',
'.menu740{position:relative}',
'.drop740{position:absolute;top:calc(100% + 6px);inset-inline-start:0;min-width:230px;max-width:88vw;background:#fff;color:#102c49;border-radius:12px;box-shadow:0 16px 44px #0009;padding:6px;display:none;z-index:50;max-height:64vh;overflow:auto}',
'.drop740.on{display:block}',
'.drop740 button{display:flex;width:100%;text-align:right;gap:8px;align-items:center;padding:11px 10px;margin:2px 0;border:1px solid #d7e6ef;border-radius:9px;background:#f7fbfe;color:#102c49;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;min-height:44px}',
'.drop740 button:active{background:#eaf6fc}',
'.drop740 .sep740{border-top:1px solid #d7e6ef;margin:6px 2px}',
'.drop740 .hd740{font-size:11px;color:#6b8296;font-weight:700;padding:4px 8px 2px}',
'#pf740View{flex:1;overflow:auto;position:relative;background:#33475e;background-image:radial-gradient(#3d556f 1px,transparent 1px);background-size:22px 22px;-webkit-overflow-scrolling:touch}',
'#pf740Host{margin:0 auto;padding:10px;width:max-content;min-width:100%;display:flex;justify-content:center}',
'#pf740Root #fitbox{flex-shrink:0}',
'#pf740Root #stageWrap{box-shadow:0 18px 60px #000a}',
'body.pf740-open #pfv4Toggle,body.pf740-open #pf6-btn,body.pf740-open #pf63-btn,body.pf740-open #pf64-scene-bar{display:none!important}',
'#pf740Root .handle{min-width:30px!important;min-height:30px!important;border-width:2.5px!important;background:#fff!important;z-index:9}',
'#pf740Root .selbox{border-width:2.5px!important}',
'#pf740Bar{display:flex;gap:6px;align-items:center;padding:8px;background:#092b55;flex-wrap:wrap;flex-shrink:0;direction:rtl}',
'#pf740Bar .grp740{display:flex;gap:4px;align-items:center;background:#0b3560;border:1px solid #2f6f9f;border-radius:12px;padding:5px}',
'#pf740Bar .lab740{font-size:11px;color:#9fd0e4;font-weight:700;padding:0 2px;white-space:nowrap}',
'#pf740Time{font-size:12px;color:#fff;min-width:74px;text-align:center;font-weight:800;direction:ltr}',
'#pf740Range{flex:1;min-width:130px;height:34px;accent-color:#53d3f2}',
'#pf740Speed,#pf740ZoomSel{padding:9px;border-radius:9px;border:1px solid #2f6f9f;background:#0e3a63;color:#fff;font-family:inherit;font-size:12px;font-weight:700;min-height:42px}',
'#pf740Sheet{position:absolute;inset-inline-end:0;top:52px;bottom:104px;width:min(92vw,380px);background:#fff;color:#102c49;border-inline-start:1px solid #9fd0e4;box-shadow:-14px 0 40px #0007;z-index:40;display:none;flex-direction:column}',
'#pf740Sheet.on{display:flex}',
'#pf740SheetHead{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#f0f9fd;border-bottom:1px solid #d7e6ef;font-weight:800;font-size:13px;color:#092b55;flex-shrink:0}',
'#pf740SheetBody{overflow:auto;flex:1;padding:8px}',
'#pf740SheetBody .handle{min-width:0!important;min-height:0!important}',
'#pf740Layers{position:absolute;inset-inline-start:0;top:52px;bottom:104px;width:min(92vw,340px);background:#fff;color:#102c49;border-inline-end:1px solid #9fd0e4;box-shadow:14px 0 40px #0007;z-index:40;display:none;flex-direction:column}',
'#pf740Layers.on{display:flex}',
'#pf740LayerList{overflow:auto;flex:1;padding:6px}',
'.lay740{display:flex;gap:6px;align-items:center;width:100%;text-align:right;padding:10px;margin:3px 0;border:1px solid #d7e6ef;border-radius:9px;background:#f7fbfe;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;min-height:44px}',
'.lay740.act{border-color:#087fbd;background:#eaf6fc}',
'.lay740 .eye740{margin-inline-start:auto;font-size:15px}',
'@media (max-width:760px){.b740{padding:11px 10px;font-size:12px}#pf740Top .t740{font-size:12px}}'
].join('\n');

/* ---------------- بناء الواجهة ---------------- */
function menu740(title,items){
  return '<div class="menu740"><button type="button" class="b740" data-menu>'+esc(title)+' ▾</button><div class="drop740">'+items+'</div></div>';
}
function mi740(label,act,extra){return '<button type="button" data-act="'+esc(act)+'"'+(extra||'')+'>'+esc(label)+'</button>';}
function buildRoot(){
  if($('#pf740Root'))return $('#pf740Root');
  var st=document.createElement('style');st.id='pf740Css';st.textContent=CSS740;document.head.appendChild(st);
  var root=document.createElement('div');root.id='pf740Root';
  root.innerHTML=
   '<div id="pf740Top"><span class="t740">📺 شاشة اللمس الكاملة</span>'+
    menu740('➕ إضافة',
      mi740('＋ نص','addText')+mi740('▰ مستطيل','addRect')+mi740('● دائرة','addCircle')+mi740('／ خط','addLine')+mi740('⬭ كبسولة','addPill')+
      '<div class="sep740"></div>'+mi740('🖼 صورة من ملف/هاتف','addImageFile')+mi740('🎬 فيديو من ملف','addVideoFile')+
      '<div class="sep740"></div>'+mi740('✦ مؤثر موجات','addFx')+mi740('🎨 SVG (ملف أو محرر)','openSvg')+
      '<div class="sep740"></div><div class="hd740">من مكتبات البرنامج</div>'+
      mi740('🧳 حقيبة/شخصية/ماسح (PF720)','openKit')+mi740('✏️ رسم حي وتقدم (PF710)','openLive')+mi740('🔊 صوت وترجمة وترمنال (PF700)','openVoice')+mi740('🧩 مركز الروابط والمؤثرات (PF699)','openHub'))+
    menu740('✏️ العنصر',
      mi740('⧉ نسخ العنصر','duplicate')+mi740('🗑 حذف','delete')+mi740('🔒 قفل/فتح','lock')+
      '<div class="sep740"></div>'+mi740('⬆ تقديم','front')+mi740('⬇ تأخير','back')+mi740('🎯 توسيط في الشاشة','center')+
      '<div class="sep740"></div>'+mi740('⇋ قلب أفقي','flipH')+mi740('⇅ قلب عمودي','flipV')+mi740('⟳ تدوير 90°','rot90')+
      '<div class="sep740"></div>'+mi740('🎨 خصائص العنصر (المفتش)','sheet')+mi740('🧊 تحويل/نسخ إلى 3D','to3d'))+
    menu740('🧊 ثلاثي الأبعاد',
      mi740('🎥 فتح تبويب كاميرا 3D','tab3d')+mi740('▶ معاينة 3D','prev3d')+mi740('⬆ طبقة 2D المحددة → 3D','to3d')+
      mi740('⬇ لقطة 3D → عنصر 2D','snap3d')+mi740('🖼 خلفية 3D بصورة (PF730)','bg3d')+mi740('📦 مكتبة Falcon الجاهزة','falcon'))+
    menu740('🎬 المشهد',
      mi740('＋ مشهد جديد','sceneAdd')+mi740('📋 الطبقات','layers')+mi740('🎨 خلفية المشروع','bg2d')+
      '<div class="sep740"></div>'+mi740('💾 حفظ JSON','saveJson')+mi740('📦 حفظ ZIP','saveZip')+mi740('📂 فتح مشروع','openProj')+
      '<div class="sep740"></div>'+mi740('📤 تصدير فيديو','exportVideo'))+
    menu740('🛠 أدوات',
      mi740('↩ تراجع','undo')+mi740('↪ إعادة','redo')+mi740('🔀 توزيع المتزاحم','spread')+
      '<div class="sep740"></div>'+mi740('✏️ تحرير عند موضع الزمن','editAtTime')+mi740('🕒 تعديل سرعة مقطع','speedSeg')+
      '<div class="sep740"></div>'+mi740('🧭 خريطة الوحدات وتنظيم الكود','map')+mi740('🔍 فحص الصحة','health'))+
    '<span style="flex:1"></span>'+
    '<button type="button" class="b740" id="pf740SheetBtn">🎛 الخصائص</button>'+
    '<button type="button" class="b740 go" id="pf740PlayBtn">▶ تشغيل</button>'+
    '<button type="button" class="b740 danger" id="pf740Close">✕ خروج</button>'+
   '</div>'+
   '<div id="pf740View"><div id="pf740Host"></div>'+
    '<div id="pf740Sheet"><div id="pf740SheetHead"><span>🎛 خصائص العنصر المحدد</span><button type="button" class="b740" id="pf740SheetClose" style="background:#fff;color:#102c49;border-color:#d7e6ef">✕</button></div><div id="pf740SheetBody"></div></div>'+
    '<div id="pf740Layers"><div id="pf740SheetHead" style="border-bottom:1px solid #d7e6ef"><span>📋 طبقات المشهد الحالي</span><button type="button" class="b740" id="pf740LayersClose" style="background:#fff;color:#102c49;border-color:#d7e6ef">✕</button></div><div id="pf740LayerList"></div></div>'+
   '</div>'+
   '<div id="pf740Bar">'+
    '<div class="grp740"><button type="button" class="b740" data-mv="left">◀</button><button type="button" class="b740" data-mv="up">▲</button><button type="button" class="b740" data-mv="down">▼</button><button type="button" class="b740" data-mv="right">▶</button><span class="lab740">نقل 10px</span></div>'+
    '<div class="grp740"><button type="button" class="b740" data-act="bigger">＋ تكبير</button><button type="button" class="b740" data-act="smaller">－ تصغير</button><button type="button" class="b740" data-act="rotL">⟲</button><button type="button" class="b740" data-act="rotR">⟳</button></div>'+
    '<div class="grp740"><button type="button" class="b740" data-act="duplicate">⧉ نسخ</button><button type="button" class="b740" data-act="delete">🗑 حذف</button><button type="button" class="b740" data-act="lock">🔒</button><button type="button" class="b740" data-act="front">⬆</button><button type="button" class="b740" data-act="back">⬇</button></div>'+
    '<div class="grp740"><span class="lab740">الزمن</span><button type="button" class="b740" id="pf740T0">⏮</button><input type="range" id="pf740Range" min="0" max="1000" value="0"><span id="pf740Time">0.0s</span><button type="button" class="b740" id="pf740TEnd">⏭</button>'+
    '<select id="pf740Speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option><option value="4">4×</option></select></div>'+
    '<div class="grp740"><span class="lab740">تكبير الشاشة</span><select id="pf740ZoomSel"><option value="fit">ملاءمة</option><option value="0.5">50%</option><option value="1">100%</option><option value="1.5">150%</option><option value="2">200%</option></select></div>'+
   '</div>';
  document.body.appendChild(root);
  wireRoot(root);
  return root;
}
function closeDrops(except){$$('.drop740').forEach(function(d){if(d!==except)d.classList.remove('on');});}
function wireRoot(root){
  $$('[data-menu]',root).forEach(function(b){
    b.addEventListener('click',function(e){
      e.stopPropagation();
      var d=b.parentNode.querySelector('.drop740'),was=d.classList.contains('on');
      closeDrops(null);if(!was)d.classList.add('on');
    });
  });
  root.addEventListener('click',function(e){if(!e.target.closest('.menu740'))closeDrops(null);});
  $$('[data-act]',root).forEach(function(b){b.addEventListener('click',function(){closeDrops(null);doAct(b.getAttribute('data-act'));});});
  $$('[data-mv]',root).forEach(function(b){b.addEventListener('click',function(){moveSel(b.getAttribute('data-mv'));});});
  $('#pf740Close').addEventListener('click',closeTouch);
  $('#pf740PlayBtn').addEventListener('click',function(){try{if(typeof Playback!=='undefined'&&Playback.toggle)Playback.toggle();}catch(e){}syncBar();});
  $('#pf740SheetBtn').addEventListener('click',function(){toggleSheet();});
  $('#pf740SheetClose').addEventListener('click',function(){toggleSheet(false);});
  $('#pf740LayersClose').addEventListener('click',function(){$('#pf740Layers').classList.remove('on');});
  var rg=$('#pf740Range');rg.addEventListener('input',function(){seek740((+rg.value)/1000);});
  $('#pf740T0').addEventListener('click',function(){seek740(0);});
  $('#pf740TEnd').addEventListener('click',function(){seek740(1);});
  var sp=$('#pf740Speed');sp.addEventListener('change',function(){setSpeed740(parseFloat(sp.value)||1);});
  var zs=$('#pf740ZoomSel');zs.addEventListener('change',function(){applyZoom740(zs.value);});
  $('#pf740View').addEventListener('scroll',function(){/* تمرير حر */});
  /* قرصتا اللمس: إصبعان للتكبير حول المنتصف */
  var view=$('#pf740View'),pinch=null;
  view.addEventListener('touchstart',function(e){
    if(e.touches.length===2){var a=e.touches[0],b=e.touches[1];pinch={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),z:S.zoom||fitZoom()};e.preventDefault();}
  },{passive:false});
  view.addEventListener('touchmove',function(e){
    if(pinch&&e.touches.length===2){var a=e.touches[0],b=e.touches[1];var d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(d>0)applyZoom740(Math.max(.15,Math.min(4,pinch.z*d/pinch.d)));e.preventDefault();}
  },{passive:false});
  view.addEventListener('touchend',function(){pinch=null;});
}
function fitZoom(){
  try{var p=State.project,view=$('#pf740View');if(!p||!view)return 1;
    return Math.max(.08,Math.min((view.clientWidth-24)/p.width,(view.clientHeight-24)/p.height,2.5));}catch(e){return 1;}
}
function applyZoom740(z){
  var fb=S.fitbox,sw=$('#stageWrap');if(!fb||!sw||!State.project)return;
  var sc=(z==='fit')?fitZoom():parseFloat(z);
  if(!isFinite(sc)||sc<=0)sc=fitZoom();
  S.zoom=sc;State.scale=sc;
  var p=State.project;
  fb.style.width=(p.width*sc)+'px';fb.style.height=(p.height*sc)+'px';
  sw.style.width=p.width+'px';sw.style.height=p.height+'px';
  sw.style.transform='scale('+sc+')';sw.style.transformOrigin='0 0';sw.style.margin='0';
  var sel=$('#pf740ZoomSel');if(sel&&z!=='fit'&&isFinite(parseFloat(z)))sel.value=[0.5,1,1.5,2].indexOf(Math.round(sc*10)/10)>=0?String(Math.round(sc*10)/10):sel.value;
  try{if(typeof Overlay!=='undefined'&&Overlay.update)Overlay.update();}catch(e){}
}
function seek740(u){
  try{var d=(State.project&&State.project.duration)||5,t=Math.max(0,Math.min(1,+u||0))*d;
    State.time=t;if(typeof Playback!=='undefined'&&Playback.seek&&State.live)Playback.seek(t);
    if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();
    if(typeof PF68!=='undefined'&&PF68.enabled&&PF68.renderAt)PF68.renderAt(t);
  }catch(e){}
  syncBar();
}
function setSpeed740(v){
  try{State.speed=v;
    var tl=$('#tlSpeed');if(tl){tl.value=String(v);tl.dispatchEvent(new Event('change',{bubbles:true}));}
    var ps=$('#pf68bar-speed');if(ps){ps.value=String(v);ps.dispatchEvent(new Event('change',{bubbles:true}));}
  }catch(e){}
  toast2('سرعة العرض: '+v+'×');
}
function syncBar(){
  try{
    var rg=$('#pf740Range'),tm=$('#pf740Time'),pb=$('#pf740PlayBtn');if(!rg)return;
    var d=(State.project&&State.project.duration)||5,t=(typeof State.time==='number')?State.time:0;
    rg.value=String(Math.round(1000*Math.max(0,Math.min(1,t/Math.max(.001,d)))));
    if(tm)tm.textContent=t.toFixed(1)+'s / '+d.toFixed(1)+'s';
    if(pb)pb.textContent=State.playing?'⏸ إيقاف':'▶ تشغيل';
  }catch(e){}
}
function moveSel(dir){
  var el=prim740();if(!el||el.locked){toast2('حدّد عنصراً غير مقفل أولاً');return;}
  snap740();var st=dir==='left'?-10:dir==='right'?10:0,stY=dir==='up'?-10:dir==='down'?10:0;
  (State.sel||[]).forEach(function(id){var e=findEl740(id);if(e&&!e.locked){e.x=(+e.x||0)+st;e.y=(+e.y||0)+stY;}});
  refresh740();
}
function scaleSel(f){
  var el=prim740();if(!el||el.locked){toast2('حدّد عنصراً غير مقفل أولاً');return;}
  snap740();var cx=el.x+el.w/2,cy=el.y+el.h/2;
  el.w=Math.max(8,Math.round(el.w*f));el.h=Math.max(8,Math.round(el.h*f));
  el.x=Math.round(cx-el.w/2);el.y=Math.round(cy-el.h/2);refresh740();
}
function rotSel(deg){
  var el=prim740();if(!el||el.locked){toast2('حدّد عنصراً غير مقفل أولاً');return;}
  snap740();el.rotation=Math.round((((+el.rotation||0)+deg+180)%360+360)%360-180);refresh740();
}
function quickAct(act){
  try{
    if(act==='delete'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('delete');}
    else if(act==='duplicate'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('duplicate');}
    else if(act==='lock'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('lock');}
    else if(act==='front'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('front');}
    else if(act==='back'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('back');}
    else if(act==='center'){if(typeof Inspector!=='undefined'&&Inspector.quick)Inspector.quick('center');}
    else return false;
    return true;
  }catch(e){return false;}
}
function openTab740(id){
  try{var b=document.querySelector('button[data-tab="'+id+'"]');if(b)b.click();
    var p=document.getElementById('tab-'+id);if(p)p.classList.remove('hidden');
  }catch(e){}
}
function renderLayers740(){
  var box=$('#pf740LayerList');if(!box)return;
  var els=sceneEls().slice().reverse();
  if(!els.length){box.innerHTML='<div style="padding:10px;color:#6b8296;font-size:12px">لا عناصر في هذا المشهد بعد — أضف من قائمة «إضافة».</div>';return;}
  box.innerHTML=els.map(function(e){
    var act=(State.sel||[]).indexOf(e.id)>=0?' act':'';
    var icon=e.type==='text'?'T':e.type==='image'?'🖼':e.type==='fx'?'✦':'▰';
    return '<button type="button" class="lay740'+act+'" data-layer="'+esc(e.id)+'"><span>'+icon+'</span><span>'+esc(e.name||e.type)+'</span><span style="color:#6b8296;font-size:10px">'+esc(e.type)+'</span><span class="eye740">'+(e.visible===false?'○':'●')+'</span></button>';
  }).join('');
  $$('[data-layer]',box).forEach(function(b){b.addEventListener('click',function(){
    State.sel=[b.getAttribute('data-layer')];State.live=false;
    try{if(typeof Playback!=='undefined'&&Playback.pause)Playback.pause();}catch(e){}
    try{if(typeof syncMode==='function')syncMode();}catch(e){}
    refresh740();renderLayers740();
    toast2('حُدّد: '+(findEl740(State.sel[0])||{}).name);
  });});
}
function toggleSheet(force){
  var sheet=$('#pf740Sheet');if(!sheet)return;
  var on=(typeof force==='boolean')?force:!sheet.classList.contains('on');
  sheet.classList.toggle('on',on);S.sheetOpen=on;
  if(on){try{if(typeof Inspector!=='undefined'&&Inspector.render)Inspector.render();}catch(e){}}
}
function toggleLayers(force){
  var l=$('#pf740Layers');if(!l)return;
  var on=(typeof force==='boolean')?force:!l.classList.contains('on');
  l.classList.toggle('on',on);if(on)renderLayers740();
}
function pickImageFile(kind){
  var inp=document.createElement('input');inp.type='file';inp.accept=kind==='video'?'video/*':'image/*';
  inp.onchange=function(){
    var f=inp.files&&inp.files[0];if(!f)return;
    var rd=new FileReader();rd.onload=function(){
      snap740();
      var el=(typeof defaultEl==='function')?defaultEl(kind==='video'?'video':'image'):{id:'e'+Date.now(),type:kind==='video'?'video':'image',name:f.name,x:0,y:0,w:300,h:200,rotation:0,opacity:1,visible:true,locked:false,start:0,duration:5,kf:[]};
      el.type=kind==='video'?'video':'image';el.src=String(rd.result||'');el.name=f.name.replace(/\.[^.]+$/,'');
      var p=State.project;el.w=Math.round(Math.min(p.width*.6,420));el.h=Math.round(el.w*.66);
      el.x=Math.round((p.width-el.w)/2);el.y=Math.round((p.height-el.h)/2);
      el.start=0;el.duration=+p.duration||5;el.kf=[];
      sceneEls().push(el);State.sel=[el.id];State.live=false;
      refresh740();toast2('أُضيف: '+el.name);
    };rd.readAsDataURL(f);
  };inp.click();
}
function doAct(act){
  var el;
  switch(act){
    case 'addText': callFn('addText');break;
    case 'addRect': callFn('addShape','rect');break;
    case 'addCircle': callFn('addShape','circle');break;
    case 'addLine': callFn('addShape','line');break;
    case 'addPill': callFn('addShape','pill');break;
    case 'addFx': callFn('addFx','waves');break;
    case 'addImageFile': pickImageFile('image');return;
    case 'addVideoFile': pickImageFile('video');return;
    case 'openSvg': try{if(window.PF730&&PF730.openEditor)PF730.openEditor();}catch(e){}return;
    case 'openKit': toast2('افتح لوحة PF720 من اللوحة الجانبية (عدة المشاهد الحية)');return;
    case 'openLive': toast2('افتح لوحة PF710 من اللوحة الجانبية (الرسم الحي)');return;
    case 'openVoice': toast2('افتح لوحة PF700 من اللوحة الجانبية (الصوت والترجمة)');return;
    case 'openHub': toast2('افتح مركز PF699 من اللوحة الجانبية');return;
    case 'duplicate': if(!quickAct('duplicate')){el=prim740();if(el){snap740();var c=JSON.parse(JSON.stringify(el));c.id='e'+Date.now();c.x+=18;c.y+=18;c.name=(c.name||'عنصر')+' نسخة';sceneEls().push(c);State.sel=[c.id];}}break;
    case 'delete': if(!quickAct('delete')){el=prim740();if(el){snap740();var all=sceneEls();for(var i=all.length-1;i>=0;i--)if(all[i].id===el.id)all.splice(i,1);State.sel=[];}}break;
    case 'lock': if(!quickAct('lock')){el=prim740();if(el){snap740();el.locked=!el.locked;}}break;
    case 'front': if(!quickAct('front')){el=prim740();if(el){snap740();var a1=sceneEls();a1.splice(a1.indexOf(el),1);a1.push(el);}}break;
    case 'back': if(!quickAct('back')){el=prim740();if(el){snap740();var a2=sceneEls();a2.splice(a2.indexOf(el),1);a2.unshift(el);}}break;
    case 'center': if(!quickAct('center')){el=prim740();if(el){snap740();el.x=Math.round((State.project.width-el.w)/2);el.y=Math.round((State.project.height-el.h)/2);}}break;
    case 'flipH': el=prim740();if(el){snap740();el.flipH=!el.flipH;}break;
    case 'flipV': el=prim740();if(el){snap740();el.flipV=!el.flipV;}break;
    case 'rot90': rotSel(90);return;
    case 'bigger': scaleSel(1.15);return;
    case 'smaller': scaleSel(1/1.15);return;
    case 'rotL': rotSel(-15);return;
    case 'rotR': rotSel(15);return;
    case 'sheet': toggleSheet(true);return;
    case 'layers': toggleLayers(true);return;
    case 'to3d': {var b=$('#pf69-from2d');if(b)b.click();else toast2('افتح تبويب 3D أولاً ثم استخدم «إدراج من 2D»');}return;
    case 'snap3d': try{if(window.PF730&&PF730.snapshot3D)PF730.snapshot3D(State.time||0);}catch(e){toast2('لقطة 3D غير متاحة الآن');}return;
    case 'bg3d': openTab740('3d');toast2('اختر صورة الخلفية من لوحة PF730 داخل تبويب 3D');return;
    case 'tab3d': openTab740('3d');return;
    case 'prev3d': {var tg=$('#pf68-toggle');if(tg)tg.click();}break;
    case 'falcon': {var fb=$('#pf69-falcon-lib');if(fb)fb.click();else toast2('مكتبة Falcon داخل تبويب 3D');}break;
    case 'sceneAdd': callFn('addScene');break;
    case 'bg2d': {var bb=document.querySelector('button[data-tab="bg"]');if(bb)bb.click();try{if(typeof LeftTabs!=='undefined'&&LeftTabs.show)LeftTabs.show('bg');}catch(e){}toast2('اختر خلفية المشروع من تبويب الخلفيات');}return;
    case 'saveJson': {var sj=$('#btnJson')||document.querySelector('[onclick*="save"]');if(sj)sj.click();else toast2('استخدم زر حفظ JSON أعلى الشاشة');}return;
    case 'saveZip': {var sz=$('#btnZip');if(sz)sz.click();else toast2('استخدم زر حفظ ZIP أعلى الشاشة');}return;
    case 'openProj': {var of=$('#btnOpen')||$('#fileOpen');if(of)of.click();else toast2('استخدم زر فتح أعلى الشاشة');}return;
    case 'exportVideo': {var ex=$('#btnExport')||$('#pf68-export');if(ex)ex.click();else toast2('استخدم زر تصدير أعلى الشاشة');}return;
    case 'undo': try{if(typeof History!=='undefined'&&History.doUndo)History.doUndo();}catch(e){}break;
    case 'redo': try{if(typeof History!=='undefined'&&History.doRedo)History.doRedo();}catch(e){}break;
    case 'spread': callFn('spreadElements');break;
    case 'editAtTime': try{if(window.PF698&&PF698.editAtTime)PF698.editAtTime();}catch(e){toast2('التحرير عند موضع الزمن غير متاح');}return;
    case 'speedSeg': {var sb=$('#pf68bar-addseg');if(sb)sb.click();else toast2('حدّد زمناً على الشريط ثم أضف سرعة');}return;
    case 'map': toast2('خريطة الوحدات في لوحة PF740 الجانبية وملف CODE-MAP');return;
    case 'health': health740();return;
    default: return;
  }
  refresh740();syncBar();
  if($('#pf740Layers').classList.contains('on'))renderLayers740();
}
function health740(){
  var issues=[];
  try{
    if(!State.project)issues.push('لا مشروع مفتوح');
    else{
      var els=sceneEls();
      els.forEach(function(e,i){if(!e.id)issues.push('عنصر بلا id #'+i);if(+e.w<=0||+e.h<=0)issues.push('حجم غير صالح: '+(e.name||e.type));});
      if(!$('#view'))issues.push('كانفس المعاينة غير موجود');
      if(!$('#fitbox'))issues.push('حاوية الشاشة غير موجودة');
    }
  }catch(e){issues.push('خطأ فحص: '+e.message);}
  toast2(issues.length?('⚠️ '+issues.slice(0,4).join(' • ')):'✅ فحص الصحة: سليم');
  return issues;
}
/* ---------------- فتح/إغلاق ---------------- */
function openTouch(){
  var root=buildRoot(),fb=$('#fitbox')||$('#stageWrap');
  if(!fb){toast2('تعذر العثور على شاشة العرض');return;}
  if(!S.fitbox){
    S.fitbox=fb;S.fitboxHome=fb.parentNode;S.fitboxNext=fb.nextSibling;
    S.origFit=(typeof Renderer!=='undefined')?Renderer.fit:null;
    /* نقل المفتش الحقيقي داخل الورقة (نفس العقدة — روابطه تبقى حيّة) */
    var insp=$('#inspector');
    if(insp){S.inspector=insp;S.inspectorHome=insp.parentNode;S.inspectorNext=insp.nextSibling;
      var body=$('#pf740SheetBody');if(body)body.appendChild(insp);}
  }
  var host=$('#pf740Host');if(host)host.appendChild(S.fitbox);
  root.classList.add('on');S.open=true;
  document.body.classList.add('pf740-open');
  document.body.style.overflow='hidden';
  try{State.live=false;if(typeof Playback!=='undefined'&&Playback.pause)Playback.pause();}catch(e){}
  try{if(typeof syncMode==='function')syncMode();}catch(e){}
  setTimeout(function(){
    applyZoom740('fit');
    try{if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();}catch(e){}
    try{if(typeof Overlay!=='undefined'&&Overlay.update)Overlay.update();}catch(e){}
    try{if(typeof Inspector!=='undefined'&&Inspector.render)Inspector.render();}catch(e){}
    renderLayers740();syncBar();
  },60);
  clearInterval(S.timer);
  S.timer=setInterval(function(){if(S.open){syncBar();if(S.sheetOpen){try{if(typeof Inspector!=='undefined'&&Inspector.render)Inspector.render();}catch(e){}}}},900);
  toast2('شاشة اللمس الكاملة: اسحب العناصر، كبر من المقابض، وافتح الخصائص من الأعلى');
}
function closeTouch(){
  var root=$('#pf740Root');if(root)root.classList.remove('on');
  S.open=false;clearInterval(S.timer);
  document.body.classList.remove('pf740-open');
  document.body.style.overflow='';
  /* إعادة المفتش أولاً */
  try{if(S.inspector&&S.inspectorHome){
    if(S.inspectorNext&&S.inspectorNext.parentNode===S.inspectorHome)S.inspectorHome.insertBefore(S.inspector,S.inspectorNext);
    else S.inspectorHome.appendChild(S.inspector);
  }}catch(e){}
  try{if(S.fitbox&&S.fitboxHome){
    if(S.fitboxNext&&S.fitboxNext.parentNode===S.fitboxHome)S.fitboxHome.insertBefore(S.fitbox,S.fitboxNext);
    else S.fitboxHome.appendChild(S.fitbox);
  }}catch(e){}
  /* إعادة ملاءمة الأصل */
  try{if(S.origFit&&(typeof Renderer!=='undefined')){Renderer.fit=S.origFit;Renderer.fit();}}catch(e){}
  try{if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();}catch(e){}
  try{if(typeof Overlay!=='undefined'&&Overlay.update)Overlay.update();}catch(e){}
  try{if(typeof Inspector!=='undefined'&&Inspector.render)Inspector.render();}catch(e){}
  toast2('عدت لشاشة الاستوديو العادية');
}
window.addEventListener('resize',function(){if(S.open)applyZoom740(S.zoom||'fit');});
document.addEventListener('keydown',function(e){
  if(!S.open)return;
  if(e.key==='Escape'){closeDrops(null);var sh=$('#pf740Sheet');if(sh&&sh.classList.contains('on'))toggleSheet(false);else closeTouch();}
});
/* ---------------- لوحة جانبية: خريطة الوحدات + فتح الشاشة ---------------- */
function panel740HTML(){
  var row='display:flex;justify-content:space-between;gap:8px;padding:5px 7px;border:1px solid #d7e6ef;border-radius:8px;background:#f7fbfe;margin:3px 0;font-size:11px';
  function r(a,b){return '<div style="'+row+'"><b>'+esc(a)+'</b><span style="color:#6b8296;text-align:left;direction:ltr">'+esc(b)+'</span></div>';}
  return '<div style="font-weight:bold;font-size:14px;margin-bottom:4px">📺 شاشة اللمس وخريطة الوحدات (PF740)</div>'+
   '<button type="button" id="pf740OpenSide" style="width:100%;padding:11px;background:#092b55;color:#fff;border:0;border-radius:10px;cursor:pointer;font-family:inherit;font-weight:800;font-size:13px">📺 فتح شاشة اللمس الكاملة</button>'+
   '<div style="margin-top:7px">'+
   r('النواة والرندر','S0 · Renderer/Overlay')+
   r('ملاءمة الشاشة','S1 · fitbox')+
   r('المشاهد والحركة','S2–S8 · Motion/Director')+
   r('ثلاثي الأبعاد','S9–S11 · PF68/PF69')+
   r('SVG الحي والمنتج','S12–S15 · PF696/697')+
   r('الروابط والكاميرا','S17 · PF699')+
   r('الصوت والترجمة','S18 · PF700')+
   r('الرسم الحي','S19 · PF710')+
   r('عدة المشاهد','S20 · PF720')+
   r('الخلفية واللقطات','S21 · PF730')+
   r('شاشة اللمس','S22 · PF740')+
   '</div><div class="muted" style="margin-top:5px">التكرارات الداخلية داخل كل وحدة معزولة ولا تتعارض؛ العوامة المكررة pf65 مخفية، وباقي العوائم وظيفية داخل التايملاين والشاشة.</div>';
}
function mount740(){
  try{
    var host=document.querySelector('.right-panel .scroll')||document.querySelector('.right-panel')||document.querySelector('aside.panel')||$('tlWrap')||document.body;
    if(host&&!$('#pf740Panel')){
      var d=document.createElement('div');d.id='pf740Panel';
      d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #092b55;border-radius:12px;padding:9px;margin:8px 0;background:rgba(255,255,255,.96);font-size:12px';
      d.innerHTML=panel740HTML();
      var ref=$('pf730Panel')||$('pf720Panel')||$('pf710Panel')||$('pf700Panel');
      if(ref&&ref.parentNode===host&&ref.nextSibling)host.insertBefore(d,ref.nextSibling);
      else if(host.firstChild)host.insertBefore(d,host.firstChild);
      else host.appendChild(d);
      var ob=$('#pf740OpenSide');if(ob)ob.addEventListener('click',openTouch);
    }
    var acts=$('.top-actions');
    if(acts&&!$('#pf740Btn')){
      var b=document.createElement('button');b.type='button';b.id='pf740Btn';b.textContent='📺 شاشة اللمس';
      b.title='شاشة عرض كاملة باللمس';b.onclick=function(e){e.preventDefault();openTouch();};
      acts.appendChild(b);
    }
    /* إخفاء العوامة المكررة pf65 (أدواتها موجودة في PF699 والمفتش) */
    ['pf65-mini','pf65-mini-panel'].forEach(function(id){var n=document.getElementById(id);if(n)n.style.display='none';});
  }catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount740);else mount740();
setTimeout(mount740,700);setTimeout(mount740,2000);setTimeout(mount740,4500);
setInterval(function(){try{['pf65-mini','pf65-mini-panel'].forEach(function(id){var n=document.getElementById(id);if(n&&n.style.display!=='none')n.style.display='none';});if(!$('#pf740Btn'))mount740();}catch(e){}},1200);
window.PF740={open:openTouch,close:closeTouch,mount:mount740,health:health740,doAct:doAct};
console.info('[PF740] Full touch screen + organized modules ready.');
})();

