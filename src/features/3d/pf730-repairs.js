
/* =====================================================================
   PF730 — إصلاحات v6.14.0 (غير هادمة)
   1) خلفية مشهد 3D بصورة (ملف / رابط / طبقة 2D) مع ملء/احتواء
   2) دمج ثنائي الاتجاه: 2D→3D (موجود) + لقطة 3D→2D جديدة
   3) خرائط PBR للعناصر الأساسية (box/sphere/...) وليس model3d فقط
   4) محرر SVG أمين: النص الأصلي هو المصدر، فك base64 بترميز UTF-8 صحيح،
      تجريد أنماط المعاينة عند التصدير، وحفظ نسبة العرض عند الإدراج
   ===================================================================== */
(function(){
'use strict';
if(window.__PF730__)return; window.__PF730__=true;
function $(s,r){return (r||document).querySelector(s);}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function toast2(m){try{if(typeof toast==='function')toast(m);else console.info('[PF730] '+m);}catch(e){}}

/* ---------- ترميز/فك ترميز SVG أمين (UTF-8 صحيح للعربية) ---------- */
function b64ToUtf8(b64){
  var bin=atob(b64),bytes=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}
function utf8ToB64(str){
  var bytes=new TextEncoder().encode(str),bin='',CH=0x8000;
  for(var i=0;i<bytes.length;i+=CH)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+CH));
  return btoa(bin);
}
function decodeSrc(src){
  if(!src||typeof src!=='string')return '';
  if(src.indexOf('<svg')===0||src.indexOf('<?xml')===0)return src;
  if(src.indexOf('data:image/svg+xml;base64,')===0){try{return b64ToUtf8(src.substring(26));}catch(e){return '';}}
  if(src.indexOf('data:image/svg+xml;charset=utf-8;base64,')===0){try{return b64ToUtf8(src.substring(40));}catch(e){return '';}}
  if(src.indexOf('data:image/svg+xml;utf8,')===0){try{return decodeURIComponent(src.substring(24));}catch(e){return '';}}
  if(src.indexOf('data:image/svg+xml;charset=utf-8,')===0){try{return decodeURIComponent(src.substring(33));}catch(e){return '';}}
  if(src.indexOf('data:image/svg+xml,')===0){try{return decodeURIComponent(src.substring(19));}catch(e){return '';}}
  return '';
}
function encodeClean(svg){return 'data:image/svg+xml;base64,'+utf8ToB64(svg);}

/* تجريد كل ما أضافته المعاينة (أنماط/تظليل/pointer-events) قبل الحفظ أو التصدير */
function cleanSerialize(root){
  if(!root)return '';
  var clone=root.cloneNode(true);
  clone.querySelectorAll('.pf-hl').forEach(function(n){n.remove();});
  function stripStyle(node){
    if(!node.style)return;
    ['max-width','max-height','width','height','display','outline','cursor'].forEach(function(p){if(node===clone||p==='outline'||p==='cursor')node.style.removeProperty(p);});
    if(node.style.pointerEvents==='all')node.style.removeProperty('pointer-events');
    if(!node.getAttribute('style'))node.removeAttribute('style');
  }
  stripStyle(clone);
  clone.querySelectorAll('*').forEach(stripStyle);
  /* الحفاظ على الحجم الطبيعي عند غياب width/height رغم وجود viewBox */
  var vb=clone.getAttribute('viewBox');
  if(vb&&(!clone.getAttribute('width')||!clone.getAttribute('height'))){
    var parts=vb.trim().split(/[\s,]+/);
    if(parts.length===4){if(!clone.getAttribute('width'))clone.setAttribute('width',parts[2]);if(!clone.getAttribute('height'))clone.setAttribute('height',parts[3]);}
  }
  return new XMLSerializer().serializeToString(clone);
}
function parseSvg(str){
  var doc=new DOMParser().parseFromString(str,'image/svg+xml');
  if(doc.querySelector('parsererror'))return null;
  var root=doc.documentElement;
  if(!root||root.nodeName.toLowerCase()!=='svg')return null;
  root=document.importNode(root,true);
  if(!root.getAttribute('xmlns'))root.setAttribute('xmlns','http://www.w3.org/2000/svg');
  return root;
}
function svgAspect(strOrRoot){
  var root=typeof strOrRoot==='string'?parseSvg(strOrRoot):strOrRoot;
  if(!root)return 1;
  var vb=root.getAttribute('viewBox');
  if(vb){var p=vb.trim().split(/[\s,]+/);if(p.length===4&&+p[3]>0)return (+p[2])/(+p[3]);}
  var w=parseFloat(root.getAttribute('width')),h=parseFloat(root.getAttribute('height'));
  if(w>0&&h>0)return w/h;
  return 1;
}


function sceneElements(){
  try{
    var pr=State.project;if(!pr)return [];
    if(pr.scenes&&pr.scenes.length){
      var sc=null;
      if(pr.activeScene)sc=pr.scenes.filter(function(s){return s.id===pr.activeScene;})[0];
      sc=sc||pr.scenes[0];
      if(sc){sc.elements=sc.elements||[];return sc.elements;}
    }
    pr.elements=pr.elements||[];return pr.elements;
  }catch(e){return [];}
}

/* ---------- إدراج صورة/SVG كعنصر 2D مع حفظ النسبة ---------- */
function insertImage2D(src,name,aspect){
  var p=State.project;if(!p)return null;
  if(typeof History!=='undefined'&&History.snap)History.snap(true);
  var el=(typeof defaultEl==='function')?defaultEl('image'):{id:'e'+Date.now(),type:'image',name:'',x:0,y:0,w:100,h:100,rotation:0,opacity:1,visible:true,locked:false,start:0,duration:5,kf:[],fit:'contain',zoom:1,offX:0,offY:0,imgRadius:0};
  el.type='image';el.src=src;el.name=name||('عنصر '+(sceneElements().length+1));
  var asp=(aspect&&aspect>0)?aspect:(p.width/Math.max(1,p.height));
  el.w=Math.round(Math.min(p.width*0.6,420));el.h=Math.round(el.w/asp);
  if(el.h>p.height*0.6){el.h=Math.round(p.height*0.6);el.w=Math.round(el.h*asp);}
  el.x=Math.round((p.width-el.w)/2);el.y=Math.round((p.height-el.h)/2);
  el.fit='contain';el.zoom=1;el.offX=0;el.offY=0;el.imgRadius=0;
  el.start=0;el.duration=+p.duration||5;el.kf=el.kf||[];
  sceneElements().push(el);State.sel=[el.id];State.live=false;
  if(typeof refreshAll==='function')refreshAll();
  return el;
}
function insertSvgAs2D(raw,name){
  var root=parseSvg(raw);if(!root){toast2('⚠️ SVG غير صالح');return null;}
  var clean=cleanSerialize(root);
  var el=insertImage2D(encodeClean(clean),name||('SVG '+(sceneElements().length+1)),svgAspect(root));
  if(el)toast2('تمت إضافة SVG بنسبة أبعاده الأصلية');
  return el;
}

/* ---------- خلفية 3D بصورة ---------- */
function currentScene3D(){try{return (typeof PF68!=='undefined'&&PF68.ensureScene)?PF68.ensureScene():null;}catch(e){return null;}}
function setBgImage(src,fit){
  var s=currentScene3D();if(!s){toast2('تعذر الوصول لمشهد 3D');return;}
  if(typeof History!=='undefined'&&History.snap)History.snap(true);
  s.bgImage=src||'';s.bgImageFit=['cover','contain','stretch'].indexOf(fit)>=0?fit:'cover';
  State.project.scene3d=s;
  try{PF68.productSrcLoaded='';}catch(e){}
  if(typeof PF68!=='undefined'&&PF68.build)PF68.build();
  if(src){setTimeout(function(){applyBgToScene(s);},350);setTimeout(function(){applyBgToScene(s);},1200);}
  if(typeof Autosave!=='undefined'&&Autosave.schedule)Autosave.schedule();
  refreshBgStatus();
  toast2(src?'طُبّقت صورة الخلفية على مشهد 3D':'أُزيلت صورة الخلفية (اللون فقط)');
}
function fitBgTexture(tex,s){
  tex.encoding=THREE.sRGBEncoding;tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  var fit=s.bgImageFit||'cover';
  tex.repeat.set(1,1);tex.offset.set(0,0);
  if(fit==='stretch'||!tex.image||!State.project)return;
  var ia=tex.image.width/Math.max(1,tex.image.height),sa=State.project.width/Math.max(1,State.project.height);
  if(fit==='cover'){
    if(ia>sa){tex.repeat.x=sa/ia;tex.offset.x=(1-tex.repeat.x)/2;}
    else{tex.repeat.y=ia/sa;tex.offset.y=(1-tex.repeat.y)/2;}
  }else{ /* contain */
    if(ia>sa){tex.repeat.y=sa/ia;tex.offset.y=(1-tex.repeat.y)/2;}
    else{tex.repeat.x=ia/sa;tex.offset.x=(1-tex.repeat.x)/2;}
  }
  tex.needsUpdate=true;
}
function applyBgToScene(s){
  try{
    if(typeof PF68==='undefined'||typeof THREE==='undefined')return;
    if(!s.bgImage)return;
    var applyTex=function(tex){try{if(PF68.scene){fitBgTexture(tex,s);PF68.scene.background=tex;if(PF68.renderer)PF68.renderAt(PF68.currentTime?PF68.currentTime():(State.time||0));}}catch(e){}};
    var im=new Image();im.crossOrigin='anonymous';
    im.onload=function(){try{var tex=new THREE.Texture(im);tex.needsUpdate=true;applyTex(tex);}catch(e){}};
    im.onerror=function(){
      try{var tex2=new THREE.TextureLoader().load(s.bgImage,function(tx){applyTex(tx);});}catch(e){toast2('تعذر تحميل صورة الخلفية');}
    };
    im.src=s.bgImage;
  }catch(e){}
}
function refreshBgStatus(){
  var st=$('#pf730BgStatus');if(!st)return;
  var s=currentScene3D();
  st.textContent=s?(s.bgImage?('صورة مفعّلة — '+(s.bgImageFit||'cover')):'لون فقط (من حقل لون الخلفية بالأسفل)'):'—';
}

/* ---------- خرائط PBR للعناصر الأساسية ---------- */
var BASIC_TYPES=['box','sphere','cylinder','cone','torus','plane','tree','gift','lamp','imagePlane','imageBox','text3d'];
function applyPbrBasics(s){
  try{
    if(!window.PF694||!PF68.anim||!PF68.anim.editables)return;
    PF68.anim.editables.forEach(function(en){
      var rec=(s.objects||[]).filter(function(o){return o.id===en.id;})[0];
      if(!rec||rec.type==='model3d'||!en.obj)return;
      if(!rec.pbrNormal&&!rec.pbrMR&&!rec.pbrEmissive)return;
      if(rec.pbrMR)en.obj.traverse(function(m){if(m.isMesh&&m.material){if('metalness' in m.material)m.material.metalness=1;if('roughness' in m.material)m.material.roughness=1;}});
      PF694.applyCustomPBR(rec,en.obj);
    });
  }catch(e){}
}
function patchSceneObject(rec,patch){
  if(typeof History!=='undefined'&&History.snap)History.snap(true);
  Object.assign(rec,patch);
  try{PF68.productSrcLoaded='';PF68.build();}catch(e){}
  if(typeof Autosave!=='undefined'&&Autosave.schedule)Autosave.schedule();
}
function selected3DRec(){
  var btn=$('.pf69-item.active');if(!btn)return null;
  var id=btn.getAttribute('data-pf69-id');
  var s=currentScene3D();if(!s||!s.objects)return null;
  return s.objects.filter(function(o){return o.id===id;})[0]||null;
}
var inspObsTimer=null;
function enhanceInspector(){
  var box=$('#pf69-inspector');if(!box||$('#pf730PbrBasic'))return;
  var rec=selected3DRec();
  if(!rec||BASIC_TYPES.indexOf(rec.type)<0)return;
  var d=document.createElement('div');d.id='pf730PbrBasic';d.className='wide';
  d.innerHTML='<div class="insp-title">خرائط PBR لهذا العنصر الأساسي (PF730)</div>'+
    '<div class="muted" style="margin-bottom:4px">تنطبق على المجسم كله. مع خريطة المعدنية/الخشونة اضبط الخشونة والمعدنية أعلاه على 1 لتأثير كامل.</div>'+
    '<label class="field"><span>خريطة عادية Normal</span><input type="file" accept="image/*" id="pf730-pbr-normal"></label>'+
    '<label class="field"><span>خريطة معدنية/خشونة MetallicRoughness</span><input type="file" accept="image/*" id="pf730-pbr-mr"></label>'+
    '<label class="field"><span>خريطة انبعاث Emissive</span><input type="file" accept="image/*" id="pf730-pbr-emissive"></label>'+
    '<div class="grid2"><label class="field"><span>تكرار الخرائط Scale</span><input type="number" id="pf730-pbr-scale" min="0.05" max="30" step="0.5" value="'+(+rec.pbrScale||1)+'"></label><button type="button" id="pf730-pbr-clear">مسح الخرائط</button></div>'+
    '<div class="muted">'+(rec.pbrNormal?'Normal ✓ ':'Normal — ')+(rec.pbrMR?'MR ✓':'MR — ')+(rec.pbrEmissive?' Emissive ✓':' Emissive — ')+'</div>';
  box.appendChild(d);
  function wire(id,key){var elx=$(id,d);if(elx)elx.addEventListener('change',function(){var f=elx.files&&elx.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){var patch={};patch[key]=String(rd.result||'');patchSceneObject(rec,patch);toast2('طُبّقت الخريطة على العنصر الأساسي');};rd.readAsDataURL(f);elx.value='';});}
  wire('#pf730-pbr-normal','pbrNormal');wire('#pf730-pbr-mr','pbrMR');wire('#pf730-pbr-emissive','pbrEmissive');
  var sc=$('#pf730-pbr-scale',d);if(sc)sc.addEventListener('change',function(){var v=parseFloat(sc.value);if(isFinite(v))patchSceneObject(rec,{pbrScale:Math.min(30,Math.max(.05,v))});});
  var cl=$('#pf730-pbr-clear',d);if(cl)cl.addEventListener('click',function(){patchSceneObject(rec,{pbrNormal:'',pbrMR:'',pbrEmissive:''});toast2('مُسحت الخرائط');});
}
function watchInspector(){
  var box=$('#pf69-inspector');if(!box||box.__pf730obs)return;
  box.__pf730obs=true;
  new MutationObserver(function(){clearTimeout(inspObsTimer);inspObsTimer=setTimeout(enhanceInspector,250);}).observe(box,{childList:true,subtree:true});
}

/* ---------- لقطة 3D إلى 2D ---------- */
function snapshot3D(t){
  try{
    var s=currentScene3D();if(!s)return;
    if(!PF68.renderer&&PF68.initGL)PF68.initGL();
    if(!PF68.renderer){toast2('WebGL غير متاح في هذا المتصفح');return;}
    PF68.build();
    setTimeout(function(){
      try{PF68.renderAt(+t||0);}catch(e){}
      setTimeout(function(){
        var cv=PF68.renderer&&PF68.renderer.domElement;if(!cv){toast2('تعذر التقاط اللقطة');return;}
        var url;try{url=cv.toDataURL('image/png');}catch(e){toast2('تعذر التقاط اللقطة');return;}
        insertImage2D(url,'لقطة 3D @'+(+t||0)+'s',State.project.width/State.project.height);
      },80);
    },480);
  }catch(e){toast2('خطأ لقطة 3D: '+e.message);}
}

/* ---------- هوكات البناء ---------- */
function installHooks(){
  if(window.__PF730hooks)return true;
  if(typeof PF68==='undefined'||!PF68.buildNow)return false;
  var orig=PF68.buildNow.bind(PF68);
  PF68.buildNow=function(s){
    var r=orig(s);
    try{applyBgToScene(s);applyPbrBasics(s);refreshBgStatus();}catch(e){}
    return r;
  };
  window.__PF730hooks=true;return true;
}

/* ---------- محرر SVG الأمين ---------- */
function openSvgEditor730(){
  var old=document.getElementById('pf730-svg-modal');if(old)old.remove();
  var modal=document.createElement('div');modal.id='pf730-svg-modal';
  modal.style.cssText='position:fixed;inset:0;background:#04182caa;display:flex;align-items:center;justify-content:center;z-index:2147483600;padding:10px;direction:rtl';
  modal.innerHTML='<div style="background:#fff;border-radius:14px;max-width:1120px;width:100%;max-height:96vh;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 20px 60px #0005;font-family:Tahoma,Arial,sans-serif;font-size:12px">'+
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #d7e6ef;background:#f7fbfe">'+
      '<h2 style="margin:0;font-size:14px;color:#092b55">🎨 محرر SVG الأمين (PF730) — النص الأصلي يُحفظ كما هو</h2>'+
      '<button type="button" id="pf730-close" style="padding:6px 10px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;color:#c04545">✕</button></div>'+
    '<div style="display:flex;gap:5px;flex-wrap:wrap;padding:8px 12px;border-bottom:1px solid #d7e6ef;background:#fff">'+
      '<button type="button" id="pf730-upfile" style="padding:7px 10px;border:1px solid #d7e6ef;border-radius:7px;background:#f7fbfe;cursor:pointer;font-family:inherit;font-size:11px">📄 رفع ملف SVG</button>'+
      '<input type="file" id="pf730-svg-file" accept=".svg,image/svg+xml" style="display:none">'+
      '<button type="button" id="pf730-fromsel" style="padding:7px 10px;border:1px solid #d7e6ef;border-radius:7px;background:#f7fbfe;cursor:pointer;font-family:inherit;font-size:11px">📥 من العنصر المحدد</button>'+
      '<select id="pf730-tpl" style="padding:7px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px"></select>'+
      '<button type="button" id="pf730-savetpl" style="padding:7px 10px;border:1px solid #d7e6ef;border-radius:7px;background:#f7fbfe;cursor:pointer;font-family:inherit;font-size:11px">💾 حفظ كقالب</button>'+
      '<button type="button" id="pf730-download" style="padding:7px 10px;border:1px solid #d7e6ef;border-radius:7px;background:#f7fbfe;cursor:pointer;font-family:inherit;font-size:11px">⬇ تنزيل SVG</button>'+
      '<button type="button" id="pf730-togglecode" style="padding:7px 10px;border:1px solid #d7e6ef;border-radius:7px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px">📝 الكود</button></div>'+
    '<div style="display:flex;flex:1;overflow:hidden;min-height:0">'+
      '<div style="flex:1;display:flex;flex-direction:column;overflow:hidden;padding:10px;min-width:0">'+
        '<div id="pf730-prev" style="flex:1;min-height:200px;border:1px solid #d7e6ef;border-radius:8px;padding:10px;background:repeating-conic-gradient(#dfe7ef 0% 25%, #fff 0% 50%) 50%/14px 14px;overflow:auto;display:flex;align-items:flex-start;justify-content:center"></div>'+
        '<div id="pf730-code-wrap" style="display:none;margin-top:6px"><textarea id="pf730-code" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:7px;padding:7px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left;background:#0b1f3a;color:#e6f6ff"></textarea>'+
        '<button type="button" id="pf730-applycode" style="width:100%;padding:7px;margin-top:4px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">تطبيق الكود على المعاينة</button></div></div>'+
      '<div style="width:288px;border-inline-start:1px solid #d7e6ef;padding:10px;overflow:auto;background:#f7fbfe;flex-shrink:0">'+
        '<div id="pf730-panel"><div style="color:#6b8296;font-size:11px;text-align:center;padding:24px 8px">انقر عنصراً في المعاينة أو اختره من القائمة</div></div>'+
        '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #d7e6ef"><div style="font-weight:700;font-size:11px;color:#087fbd;margin-bottom:4px">🎯 كل العناصر</div><div id="pf730-elem-list" style="max-height:190px;overflow:auto;border:1px solid #d7e6ef;border-radius:6px;padding:4px;background:#fff;font-size:10px"></div></div></div></div>'+
    '<div style="display:flex;gap:5px;padding:10px 14px;border-top:1px solid #d7e6ef;background:#f7fbfe;flex-wrap:wrap">'+
      '<button type="button" id="pf730-apply" style="flex:1;min-width:120px;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700">تطبيق على المحدد</button>'+
      '<button type="button" id="pf730-insert" style="flex:1;min-width:120px;padding:9px;background:#092b55;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700">➕ عنصر جديد 2D</button>'+
      '<button type="button" id="pf730-insert3d" style="flex:1;min-width:140px;padding:9px;background:#7c3aed;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700">🧊 لوحة 3D حية</button></div>'+
    '<div id="pf730-info" style="padding:5px 14px;font-size:11px;color:#6b8296;background:#f7fbfe;border-top:1px solid #d7e6ef;min-height:20px"></div></div>';
  document.body.appendChild(modal);
  var prev=$('#pf730-prev'),panel=$('#pf730-panel'),elemLst=$('#pf730-elem-list'),codeTa=$('#pf730-code'),codeWrap=$('#pf730-code-wrap'),info=$('#pf730-info'),tplSel=$('#pf730-tpl');
  var svgEl=null,selNode=null,rawStr='';
  var SKIP=['defs','lineargradient','radialgradient','stop','filter','title','desc','metadata','clippath','mask','pattern'];
  function cleanNow(){return svgEl?cleanSerialize(svgEl):rawStr;}
  function fillTpl(){
    tplSel.innerHTML='<option value="">— قوالب محفوظة —</option>';
    var c={};try{c=JSON.parse(localStorage.getItem('pf64_svg_tpls')||'{}');}catch(e){}
    Object.keys(c).forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent='💾 '+n;tplSel.appendChild(o);});
  }
  fillTpl();
  function renderList(){
    elemLst.innerHTML='';
    if(!svgEl)return;
    var nodes=Array.prototype.slice.call(svgEl.querySelectorAll('*')).filter(function(n){return SKIP.indexOf(n.nodeName.toLowerCase())<0;});
    nodes.forEach(function(n){
      var b=document.createElement('button');b.type='button';
      b.style.cssText='display:block;width:100%;text-align:right;padding:4px 6px;margin:2px 0;border:1px solid '+(n===selNode?'#087fbd':'#d7e6ef')+';border-radius:6px;background:'+(n===selNode?'#eaf6fc':'#fff')+';cursor:pointer;font-family:inherit;font-size:10px';
      var label=n.nodeName.toLowerCase()+(n.id?' #'+n.id:'')+(n.getAttribute('class')?' .'+n.getAttribute('class'):'');
      if(n.textContent&&n.nodeName.toLowerCase()==='text')label+=' "'+n.textContent.slice(0,18)+'"';
      b.textContent=label;
      b.onclick=function(){selectNode(n);};
      elemLst.appendChild(b);
    });
    if(!nodes.length)elemLst.innerHTML='<div style="color:#6b8296;padding:4px">لا عناصر</div>';
  }
  function markSel(){
    if(svgEl)svgEl.querySelectorAll('*').forEach(function(n){n.style.outline='';});
    if(selNode){try{selNode.style.outline='2px solid #087fbd';}catch(e){}}
  }
  function renderPanel(){
    if(!selNode){panel.innerHTML='<div style="color:#6b8296;font-size:11px;text-align:center;padding:24px 8px">انقر عنصراً في المعاينة أو اختره من القائمة</div>';return;}
    var tag=selNode.nodeName.toLowerCase();
    var fields=['x','y','width','height','cx','cy','r','fill','stroke','stroke-width','opacity','transform'];
    var h='<div style="font-weight:700;font-size:12px;color:#092b55;margin-bottom:6px">✏️ '+esc(tag)+(selNode.id?' #'+esc(selNode.id):'')+'</div>';
    fields.forEach(function(k){
      var v=selNode.getAttribute(k);if(v==null&&['x','y','width','height','cx','cy','r'].indexOf(k)>=0)return;
      h+='<label style="display:block;font-size:10px;color:#6b8296;margin:5px 0">'+k+'<input data-k="'+k+'" type="text" value="'+esc(v==null?'':v)+'" style="width:100%;padding:5px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;direction:ltr;text-align:left"></label>';
    });
    if(tag==='text')h+='<label style="display:block;font-size:10px;color:#6b8296;margin:5px 0">النص<textarea data-k="__text" rows="2" style="width:100%;padding:5px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px">'+esc(selNode.textContent)+'</textarea></label>';
    h+='<div style="font-size:10px;color:#6b8296;margin-top:6px">أي تغيير يُحفظ في النص المصدّر مباشرة، وتُزال أنماط المعاينة عند التصدير.</div>';
    panel.innerHTML=h;
    panel.querySelectorAll('[data-k]').forEach(function(inp){
      inp.addEventListener('change',function(){
        var k=inp.getAttribute('data-k');
        if(k==='__text')selNode.textContent=inp.value;
        else{selNode.setAttribute(k,inp.value);try{selNode.style.removeProperty(k);}catch(e){}}
        rawStr=cleanNow();codeTa.value=rawStr;
        info.textContent='✅ طُبّق التعديل على النص (بلا أنماط معاينة)';
      });
    });
  }
  function selectNode(n){selNode=n;markSel();renderPanel();renderList();}
  function setSvg(str,label){
    str=String(str||'').trim();
    if(!str||str.indexOf('<svg')<0){info.textContent='⚠️ لا يوجد وسم <svg> صالح';return false;}
    var root=parseSvg(str);
    if(!root){info.textContent='⚠️ خطأ في صيغة SVG';return false;}
    prev.innerHTML='';svgEl=root;selNode=null;rawStr=str;
    root.style.maxWidth='100%';root.style.maxHeight='460px';root.style.width='auto';root.style.height='auto';root.style.display='block';
    root.addEventListener('click',function(ev){
      var t=ev.target;
      if(t===root){selectNode(null);return;}
      var tag=t.nodeName.toLowerCase();
      if(SKIP.indexOf(tag)>=0)return;
      selectNode(t);ev.stopPropagation();
    });
    prev.appendChild(root);
    codeTa.value=str;
    renderPanel();renderList();
    var vb=root.getAttribute('viewBox')||'—',asp=svgAspect(root);
    info.textContent='✅ جاهز'+(label?' — '+label:'')+' | viewBox: '+vb+' | النسبة: '+asp.toFixed(3)+' | الأصل محفوظ حرفياً حتى تعدّل عنصراً';
    return true;
  }
  $('#pf730-close').onclick=function(){modal.remove();};
  $('#pf730-togglecode').onclick=function(){var show=codeWrap.style.display==='none';codeWrap.style.display=show?'block':'none';if(show)codeTa.value=cleanNow();};
  $('#pf730-applycode').onclick=function(){if(setSvg(codeTa.value,'من الكود'))info.textContent='✅ طُبّق الكود على المعاينة';};
  $('#pf730-upfile').onclick=function(){$('#pf730-svg-file').click();};
  $('#pf730-svg-file').onchange=function(ev){
    var f=ev.target.files&&ev.target.files[0];if(!f)return;
    var rd=new FileReader();rd.onload=function(){setSvg(String(rd.result||''),'ملف: '+f.name);};rd.readAsText(f,'UTF-8');ev.target.value='';
  };
  $('#pf730-fromsel').onclick=function(){
    var els=(State.sel||[]).map(function(id){return sceneElements().filter(function(e){return e.id===id;})[0];}).filter(Boolean);
    if(!els.length){info.textContent='⚠️ حدد عنصر صورة أولاً';return;}
    var s=decodeSrc(els[0].src);
    if(!s){info.textContent='⚠️ العنصر المحدد ليس SVG';return;}
    setSvg(s,'من العنصر المحدد');
  };
  tplSel.onchange=function(){
    var n=tplSel.value;if(!n)return;
    var c={};try{c=JSON.parse(localStorage.getItem('pf64_svg_tpls')||'{}');}catch(e){}
    if(c[n])setSvg(c[n],'قالب: '+n);
  };
  $('#pf730-savetpl').onclick=function(){
    var c=cleanNow();if(!c||c.indexOf('<svg')<0){info.textContent='⚠️ لا SVG لحفظه';return;}
    var n=prompt('اسم القالب:');if(!n)return;
    var all={};try{all=JSON.parse(localStorage.getItem('pf64_svg_tpls')||'{}');}catch(e){}
    all[n]=c;try{localStorage.setItem('pf64_svg_tpls',JSON.stringify(all));}catch(e){info.textContent='⚠️ امتلأت مساحة التخزين';return;}
    fillTpl();info.textContent='✅ حُفظ القالب: '+n;
  };
  $('#pf730-download').onclick=function(){
    var c=cleanNow();if(!c){info.textContent='⚠️ لا SVG لتنزيله';return;}
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([c],{type:'image/svg+xml;charset=utf-8'}));a.download='topmobile.svg';document.body.appendChild(a);a.click();a.remove();
    info.textContent='✅ نُزّل الملف بنفس نص التعديلات';
  };
  $('#pf730-apply').onclick=function(){
    var c=cleanNow();if(!c){info.textContent='⚠️ لا SVG';return;}
    var els=(State.sel||[]).map(function(id){return sceneElements().filter(function(e){return e.id===id;})[0];}).filter(Boolean);
    if(!els.length||els[0].type!=='image'){info.textContent='⚠️ حدد عنصر صورة 2D أولاً';return;}
    if(typeof History!=='undefined'&&History.snap)History.snap(true);
    els[0].src=encodeClean(c);
    if(typeof refreshAll==='function')refreshAll();
    toast2('تم تطبيق SVG على العنصر المحدد');modal.remove();
  };
  $('#pf730-insert').onclick=function(){var c=cleanNow();if(!c){info.textContent='⚠️ لا SVG';return;}if(insertSvgAs2D(c)){modal.remove();}};
  $('#pf730-insert3d').onclick=function(){
    var c=cleanNow();if(!c){info.textContent='⚠️ لا SVG';return;}
    var s=currentScene3D();if(!s){toast2('تعذر الوصول لمشهد 3D');return;}
    if(typeof History!=='undefined'&&History.snap)History.snap(true);
    var asp=svgAspect(svgEl||c);
    s.objects=s.objects||[];
    var rec={id:'o'+Date.now(),name:'SVG 3D '+(s.objects.length+1),type:'imagePlane',x:0,y:0.4,z:-3,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,width:2.2,height:2.2/Math.max(.2,asp),depth:1,color:'#ffffff',visible:true,imgSrc:encodeClean(c),material:'matte',metalness:0,roughness:0.55,emissiveIntensity:0,opacity:1,fx:'none',fxSpeed:1,fxColor:'#26b5dc',flipH:false,flipV:false,imgRot:0};
    s.objects.push(rec);State.project.scene3d=s;
    try{PF68.productSrcLoaded='';PF68.build();}catch(e){}
    if(typeof Autosave!=='undefined'&&Autosave.schedule)Autosave.schedule();
    toast2('أُضيف SVG كلوحة 3D حية بنسبة أبعاده');modal.remove();
  };
  /* تحميل تلقائي من المحدد عند الفتح */
  try{
    var els0=(State.sel||[]).map(function(id){return sceneElements().filter(function(e){return e.id===id;})[0];}).filter(Boolean);
    if(els0.length){var s0=decodeSrc(els0[0].src);if(s0)setSvg(s0,'من العنصر المحدد');}
  }catch(e){}
  document.addEventListener('keydown',function escH(e){if(e.key==='Escape'){modal.remove();document.removeEventListener('keydown',escH);}});
}

/* ---------- لوحة PF730 المنظمة داخل تبويب 3D ---------- */
function panelHTML730(){
  var sec='border:1px solid #d7e6ef;border-radius:8px;padding:7px 9px;margin:6px 0;background:#f7fbfe';
  var btn='padding:7px 9px;border:1px solid #9fd0e4;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700';
  return '<div style="font-weight:bold;font-size:14px;margin-bottom:2px">🧊 مركز 3D المنظم (PF730)</div>'+
  '<div class="muted" style="margin-bottom:4px">خلفية بالصور • دمج 2D↔3D • خامات PBR للأساسي • SVG أمين. الأقسام الأصلية بالأسفل كما هي.</div>'+
  '<details open style="'+sec+'"><summary style="font-weight:700;cursor:pointer">🖼 خلفية مشهد 3D بصورة</summary>'+
    '<div style="margin-top:6px;display:flex;flex-direction:column;gap:5px">'+
    '<label class="field"><span>صورة من ملف/هاتف</span><input type="file" id="pf730BgFile" accept="image/*"></label>'+
    '<div style="display:flex;gap:5px"><input type="text" id="pf730BgUrl" placeholder="أو رابط صورة https://…" style="flex:1;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:11px;direction:ltr;text-align:left"><button type="button" id="pf730BgUrlBtn" style="'+btn+'">تطبيق الرابط</button></div>'+
    '<div style="display:flex;gap:5px;align-items:center"><label style="font-size:11px;color:#6b8296">الاحتواء <select id="pf730BgFit" style="padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px"><option value="cover">ملء وقص (Cover)</option><option value="contain">احتواء كامل (Contain)</option><option value="stretch">تمدد (Stretch)</option></select></label>'+
    '<button type="button" id="pf730BgFrom2d" style="'+btn+'">من طبقة 2D</button><button type="button" id="pf730BgClear" style="'+btn+'">إزالة الصورة</button></div>'+
    '<div id="pf730BgStatus" class="muted">—</div></div></details>'+
  '<details open style="'+sec+'"><summary style="font-weight:700;cursor:pointer">🔗 الدمج بين 2D و3D</summary>'+
    '<div style="margin-top:6px;display:flex;flex-direction:column;gap:5px">'+
    '<button type="button" id="pf730To3d" style="'+btn+'">⬆ طبقة 2D المحددة → لوحة 3D حية (تتبع الحركة)</button>'+
    '<button type="button" id="pf730SnapNow" style="'+btn+'">⬇ لقطة معاينة 3D الآن → عنصر 2D</button>'+
    '<div style="display:flex;gap:5px;align-items:center"><label style="font-size:11px;color:#6b8296">عند زمن (ث) <input type="number" id="pf730SnapT" value="0" step="0.1" min="0" style="width:76px;padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px"></label>'+
    '<button type="button" id="pf730SnapAt" style="'+btn+'">التقاط عند هذا الزمن</button></div>'+
    '<button type="button" id="pf730SnapBg" style="'+btn+'">📸 لقطة 3D الحالية كخلفية للمشهد</button></div></details>'+
  '<details style="'+sec+'"><summary style="font-weight:700;cursor:pointer">🎨 خامات PBR للعناصر الأساسية</summary>'+
    '<div class="muted" style="margin-top:5px">اختر مكعباً/كرة/أسطوانة من قائمة العناصر بالأسفل — ستظهر خرائط Normal وMetallicRoughness وEmissive داخل «مفتش العنصر» مباشرة، وتُحفظ داخل المشروع.</div></details>'+
  '<details open style="'+sec+'"><summary style="font-weight:700;cursor:pointer">✏️ محرر SVG الأمين</summary>'+
    '<div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap"><button type="button" id="pf730OpenSvg" style="'+btn+'">فتح المحرر</button>'+
    '<button type="button" id="pf730QuickSvg" style="'+btn+'">رفع ملف SVG كعنصر 2D مباشرة</button>'+
    '<input type="file" id="pf730SvgQuickFile" accept=".svg,image/svg+xml" style="display:none"></div>'+
    '<div class="muted" style="margin-top:4px">النص الأصلي يُحفظ حرفياً، والعربية تُفك بترميز UTF-8 صحيح، وتُزال أنماط المعاينة عند التصدير.</div></details>'+
  '<details style="'+sec+'"><summary style="font-weight:700;cursor:pointer">🧭 تنقّل سريع داخل القسم</summary>'+
    '<div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap">'+
    ['pf69-type:إضافة عنصر','pf69-inspector:مفتش العنصر','pf69-ai-brief:مساعد AI','pf68-tpl:القالب والخلفية','pf68-points:مسار الكاميرا'].map(function(z){var p=z.split(':');return '<button type="button" data-goto="'+p[0]+'" style="'+btn+'">'+p[1]+'</button>';}).join('')+'</div></details>';
}
function wire730(){
  var bf=$('#pf730BgFile');if(bf)bf.addEventListener('change',function(){var f=bf.files&&bf.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){setBgImage(String(rd.result||''),($('#pf730BgFit')||{}).value||'cover');};rd.readAsDataURL(f);bf.value='';});
  var bu=$('#pf730BgUrlBtn');if(bu)bu.addEventListener('click',function(){var u=($('#pf730BgUrl')||{}).value||'';if(!/^https?:\/\//i.test(u)){toast2('الصق رابط صورة يبدأ بـ https://');return;}setBgImage(u,($('#pf730BgFit')||{}).value||'cover');});
  var fit=$('#pf730BgFit');if(fit)fit.addEventListener('change',function(){var s=currentScene3D();if(s&&s.bgImage)setBgImage(s.bgImage,fit.value);});
  var b2=$('#pf730BgFrom2d');if(b2)b2.addEventListener('click',function(){
    var els=(State.sel||[]).map(function(id){return sceneElements().filter(function(e){return e.id===id;})[0];}).filter(Boolean);
    if(!els.length||!els[0].src){toast2('حدد طبقة صورة 2D أولاً');return;}
    setBgImage(els[0].src,(fit||{}).value||'cover');
  });
  var bc=$('#pf730BgClear');if(bc)bc.addEventListener('click',function(){setBgImage('','cover');});
  var t3=$('#pf730To3d');if(t3)t3.addEventListener('click',function(){var b=$('#pf69-from2d');if(b)b.click();else toast2('زر الإدراج من 2D غير موجود حالياً');});
  var sn=$('#pf730SnapNow');if(sn)sn.addEventListener('click',function(){snapshot3D(State.time||0);});
  var sa=$('#pf730SnapAt');if(sa)sa.addEventListener('click',function(){snapshot3D(parseFloat(($('#pf730SnapT')||{}).value)||0);});
  var sb=$('#pf730SnapBg');if(sb)sb.addEventListener('click',function(){
    try{
      if(!PF68.renderer&&PF68.initGL)PF68.initGL();PF68.build();
      setTimeout(function(){try{PF68.renderAt(State.time||0);}catch(e){}
        setTimeout(function(){var cv=PF68.renderer&&PF68.renderer.domElement;if(cv)setBgImage(cv.toDataURL('image/png'),(fit||{}).value||'cover');},80);
      },480);
    }catch(e){toast2('تعذر التقاط الخلفية: '+e.message);}
  });
  var os=$('#pf730OpenSvg');if(os)os.addEventListener('click',openSvgEditor730);
  var qs=$('#pf730QuickSvg'),qf=$('#pf730SvgQuickFile');
  if(qs&&qf){qs.addEventListener('click',function(){qf.click();});qf.addEventListener('change',function(){var f=qf.files&&qf.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){insertSvgAs2D(String(rd.result||''),'SVG '+f.name.replace(/\.svg$/i,''));};rd.readAsText(f,'UTF-8');qf.value='';});}
  $$('#tab-3d [data-goto]').forEach(function(b){b.addEventListener('click',function(){var el=document.getElementById(b.getAttribute('data-goto'));if(el){el.scrollIntoView({behavior:'smooth',block:'center'});if(el.focus)try{el.focus({preventScroll:true});}catch(e){}}});});
  refreshBgStatus();
}
function mount730(){
  try{installHooks();}catch(e){}
  try{
    var tab=$('#tab-3d');
    if(tab&&!$('#pf730Panel')){
      var d=document.createElement('div');d.id='pf730Panel';
      d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #7c3aed;border-radius:12px;padding:9px;margin:8px 0;background:rgba(255,255,255,.96);font-size:12px';
      d.innerHTML=panelHTML730();
      if(tab.firstChild)tab.insertBefore(d,tab.firstChild);else tab.appendChild(d);
      wire730();
    }
    var acts=$('.top-actions');
    if(acts&&!$('#pf730SvgBtn')){
      var b=document.createElement('button');b.type='button';b.id='pf730SvgBtn';b.textContent='🎨 SVG';
      b.title='محرر SVG PF730';b.onclick=function(e){e.preventDefault();openSvgEditor730();};
      acts.appendChild(b);
    }
    watchInspector();
  }catch(e){}
}
/* اعتراض أي زر SVG قديم ليفتح المحرر الأمين دائماً */
document.addEventListener('click',function(e){
  var btn=e.target&&e.target.closest?e.target.closest('button'):null;
  if(btn&&(btn.title||'').indexOf('محرر SVG')===0){e.preventDefault();e.stopPropagation();openSvgEditor730();}
},true);
setInterval(function(){
  try{
    $$('button[title="محرر SVG"],button[title="محرر SVG v6.6"]').forEach(function(b){if(b.id!=='pf730SvgBtn')b.title='محرر SVG PF730';});
    if(!$('#pf730SvgBtn'))mount730();
  }catch(e){}
},700);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount730);else mount730();
setTimeout(mount730,700);setTimeout(mount730,2000);setTimeout(mount730,4500);
window.PF730={decodeSrc:decodeSrc,encodeClean:encodeClean,cleanSerialize:cleanSerialize,insertSvgAs2D:insertSvgAs2D,setBgImage:setBgImage,snapshot3D:snapshot3D,openEditor:openSvgEditor730,mount:mount730};
console.info('[PF730] Organized 3D center + image bg + 2D<->3D bridge + basic PBR + faithful SVG editor ready.');
})();

