
/* TopMobile v6.9 — integrated scene object editor and safe AI JSON bridge */
(function(){
'use strict';
var $=function(s){return document.querySelector(s);}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
var TYPE_NAMES={box:'مكعب',sphere:'كرة',cylinder:'أسطوانة',cone:'مخروط',torus:'حلقة',plane:'سطح',tree:'شجرة',gift:'هدية',lamp:'مصباح',projectElement:'طبقة من 2D',imagePlane:'لوحة صورة',text3d:'نص 3D',imageBox:'صندوق صور 3D',spinVideo:'فيديو دوّار',model3d:'نموذج 3D مستورد'};
var selectedId=null, syncing=false,cachedProject=null,cachedScene=null;
var css=document.createElement('style');css.textContent=`
#tab-3d .pf69-card{border:1px solid #d5e4ef;border-radius:10px;padding:9px;margin:10px 0;background:#fff}
#tab-3d .pf69-list{display:flex;flex-direction:column;gap:4px;max-height:210px;overflow:auto;margin:7px 0}
#tab-3d .pf69-item{display:flex;align-items:center;gap:6px;text-align:right;background:#f5f9fc;border:1px solid #dbe7ef;border-radius:7px;padding:6px 8px;font-size:11px;color:#17354b;cursor:pointer}
#tab-3d .pf69-item.active{border-color:#1388bd;background:#eaf7fd;box-shadow:inset 0 0 0 1px #1388bd}
#tab-3d .pf69-item .pf69-eye{margin-inline-start:auto;color:#657b8b}
#tab-3d .pf69-inspector{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px}
#tab-3d .pf69-inspector .wide{grid-column:1/-1}
#tab-3d .pf69-inspector label{font-size:10px;color:#627887;display:flex;flex-direction:column;gap:3px}
#tab-3d .pf69-inspector input{width:100%;min-width:0;box-sizing:border-box;border:1px solid #d5e2ea;border-radius:6px;padding:5px;font-size:11px}
#tab-3d .pf69-inspector input[type=checkbox]{width:auto;align-self:flex-start}
#tab-3d .pf69-inspector .pf69-axis{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#tab-3d #pf69-ai-outprompt,#tab-3d #pf69-ai-json{width:100%;box-sizing:border-box;direction:ltr;text-align:left;font:11px/1.4 monospace;border:1px solid #d5e2ea;border-radius:7px;padding:7px;margin-top:5px}
#tab-3d #pf69-ai-brief{width:100%;box-sizing:border-box}
`;document.head.appendChild(css);
function scene(){var p=State.project;if(!p)return null;if(p!==cachedProject||p.scene3d!==cachedScene||!p.scene3d||!Array.isArray(p.scene3d.objects)||!p.scene3d.objectEdits){PF68.ensureScene();cachedProject=p;cachedScene=p.scene3d;}return p.scene3d;}
function catalog(){
 var s=scene(),a=[
  {id:'builtin:ground',name:'الأرض الثلجية',type:'builtin',d:{x:0,y:0,z:-8,rx:-90,ry:0,rz:0,sx:1,sy:1,sz:1}},
  {id:'builtin:path',name:'الممر المرصوف بالحصى والثلج',type:'builtin',d:{x:0,y:0,z:0,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}},
  {id:'builtin:gift',name:'صندوق الهدية الأحمر',type:'builtin',d:{x:-.95,y:0,z:2.75,rx:0,ry:23,rz:0,sx:.92,sy:.92,sz:.92}}
 ];
 (s.lamps||[]).forEach(function(l,i){a.push({id:'builtin:lamp-'+i,name:'مصباح '+(i+1),type:'builtin',d:{x:l.x,y:0,z:l.z,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}});});
 if(s.template==='christmas'){a.push({id:'builtin:pine-road',name:'شجرة التنوب الجانبية',type:'builtin',d:{x:2.6,y:0,z:-2.3,rx:0,ry:0,rz:0,sx:.85,sy:.85,sz:.85}});a.push({id:'builtin:parcel',name:'الطرد الأحمر',type:'builtin',d:{x:2.15,y:0,z:-1.55,rx:0,ry:29,rz:0,sx:1,sy:1,sz:1}});}
 if(s.house){a.push({id:'builtin:house',name:'المنزل والبابان',type:'builtin',d:{x:s.house.x,y:0,z:s.house.z,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}});a.push({id:'builtin:pine-main',name:'شجرة عيد الميلاد الداخلية',type:'builtin',d:{x:s.house.x+1.9,y:0,z:s.house.z-1.7,rx:0,ry:0,rz:0,sx:.72,sy:.72,sz:.72}});}
 var pp=s.productPos||{x:0,z:-15.1};a.push({id:'builtin:product',name:'القاعدة الذهبية والمنتج',type:'builtin',d:{x:pp.x,y:0,z:pp.z,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1}});
 return a;
}
function dataFor(id){var s=scene(),live=PF68.anim&&PF68.anim.editables&&PF68.anim.editables.find(function(x){return x.id===id;});
 if(live){var o=live.obj;return {x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x*180/Math.PI,ry:o.rotation.y*180/Math.PI,rz:o.rotation.z*180/Math.PI,sx:o.scale.x,sy:o.scale.y,sz:o.scale.z,visible:o.visible};}
 var custom=(s.objects||[]).find(function(x){return x.id===id;});if(custom)return custom;
 var edit=s.objectEdits&&s.objectEdits[id]||{},def=catalog().find(function(x){return x.id===id;});return Object.assign({},def?def.d:{},edit);
}
function selected(){var s=scene(),o=(s.objects||[]).find(function(x){return x.id===selectedId;});if(o){o.custom=true;return o;}return catalog().find(function(x){return x.id===selectedId;})||null;}
function setDefaults(){var s=scene();s.objects=s.objects||[];s.objectEdits=s.objectEdits||{};}
function listHTML(){
 var box=$('#pf69-list');if(!box)return;setDefaults();var items=catalog().concat(scene().objects.map(function(o){return {id:o.id,name:o.name,type:o.type,custom:true};}));
 box.innerHTML=items.map(function(o){var d=dataFor(o.id),vis=d.visible!==false;return '<button type="button" class="pf69-item'+(selectedId===o.id?' active':'')+'" data-pf69-id="'+esc(o.id)+'"><span>'+(o.custom?'◇':'◆')+'</span><span>'+esc(o.name)+'</span><span class="pf69-eye">'+(vis?'●':'○')+'</span></button>';}).join('')||'<div class="muted">لا توجد عناصر.</div>';
 box.querySelectorAll('[data-pf69-id]').forEach(function(b){b.addEventListener('click',function(){selectedId=b.getAttribute('data-pf69-id');listHTML();inspectorHTML();});});
}
function labelField(title,key,val,type,extra){return '<label>'+title+'<input data-pf69-prop="'+key+'" type="'+(type||'number')+'" value="'+esc(val==null?'':val)+'" '+(type==='number'?'step="0.1"':'')+' '+(extra||'')+'></label>';}
function axis(title,keys,vals){return '<label class="wide">'+title+'<span class="pf69-axis">'+keys.map(function(k,i){return '<input aria-label="'+k+'" data-pf69-prop="'+k+'" type="number" step="0.1" value="'+esc(vals[i])+'">';}).join('')+'</span></label>';}
function inspectorHTML(){
 var box=$('#pf69-inspector');if(!box)return;var o=selected();if(!o){box.innerHTML='<div class="muted wide">اختر عنصرًا من القائمة لتعديل موضعه وحجمه. العناصر ◆ جزء من القالب، و◇ عناصر أضفتها ويمكن حذفها.</div>';return;}
 var d=dataFor(o.id),isCustom=!!o.custom;
 box.innerHTML=(isCustom?labelField('الاسم','name',o.name,'text','class="wide"'):'<div class="wide muted">'+esc(o.name)+' — عنصر من القالب؛ يمكن تحريكه أو إخفاؤه، ثم إضافة بديل.</div>')+
  axis('الموضع X / Y / Z',['x','y','z'],[Number(d.x||0).toFixed(2),Number(d.y||0).toFixed(2),Number(d.z||0).toFixed(2)])+
  axis('الدوران X / Y / Z (درجة)',['rx','ry','rz'],[Number(d.rx||0).toFixed(1),Number(d.ry||0).toFixed(1),Number(d.rz||0).toFixed(1)])+
  axis('الحجم X / Y / Z',['sx','sy','sz'],[Number(d.sx||1).toFixed(2),Number(d.sy||1).toFixed(2),Number(d.sz||1).toFixed(2)])+
  (isCustom?labelField('اللون','color',o.color,'color','class="wide"'):'')+
  (isCustom?'<div class="wide"><div class="insp-title">صورة العنصر</div>'+
    '<label class="field"><span>رفع صورة (هاتف / ملف)</span><input type="file" id="pf69-obj-img" accept="image/*"></label>'+
    '<div class="grid2"><button type="button" id="pf69-obj-img2d">من طبقة 2D محددة</button><button type="button" id="pf69-obj-imgclear">بدون صورة</button></div>'+
    '<div class="grid2"><button type="button" id="pf69-obj-flipH">⇋ قلب أفقي</button><button type="button" id="pf69-obj-flipV">⇅ قلب عمودي</button></div>'+
    '<div class="grid2"><button type="button" id="pf69-obj-rot90">⟳ تدوير 90°</button><button type="button" id="pf69-obj-rotReset">تصفير التدوير</button></div>'+
    '<label class="field"><span>الخامة</span><select id="pf69-obj-material">'+['matte:مطفية','glossy:لامعة','metal:معدنية','gold:ذهبية','neon:نيون مضيء','glass:زجاجية','crystal:كريستال'].map(function(z){var p=z.split(':');return '<option value="'+p[0]+'"'+(((o.material||'matte')===p[0])?' selected':'')+'>'+p[1]+'</option>';}).join('')+'</select></label>'+
    '<div class="grid2">'+labelField('خشونة','roughness',o.roughness==null?0.55:o.roughness)+labelField('معدنية','metalness',o.metalness==null?0:o.metalness)+'</div>'+
    '<div class="grid2">'+labelField('توهج','emissiveIntensity',o.emissiveIntensity||0)+labelField('شفافية','opacity',o.opacity==null?1:o.opacity)+'</div>'+
    '<label class="field"><span>تأثير بصري</span><select id="pf69-obj-fx">'+['none:بدون تأثير','glow:هالة متوهجة','pulse:نبض','spin:دوران بطيء','float:طفو','orbit:مدار حول العنصر','ring:حلقة مضيئة'].map(function(z){var p=z.split(':');return '<option value="'+p[0]+'"'+(((o.fx||'none')===p[0])?' selected':'')+'>'+p[1]+'</option>';}).join('')+'</select></label>'+
    '<div class="grid2">'+labelField('سرعة التأثير','fxSpeed',o.fxSpeed||1)+'<label>لون التأثير<input data-pf69-prop="fxColor" type="color" value="'+esc(o.fxColor||'#26b5dc')+'"></label></div>'+
    '<div class="grid2"><button type="button" id="pf69-obj-duplicate">⧉ مضاعفة</button><button type="button" id="pf69-obj-merge">⊕ دمج مع الكل</button></div>'+
    '<div class="grid2"><button type="button" id="pf69-obj-center">توسيط أفقي</button><button type="button" id="pf69-obj-ground">إنزال للأرض</button></div></div>':'')+
  (isCustom&&o.type==='imageBox'?'<div class="wide"><div class="insp-title">صور صندوق المنتج (٦ جهات)</div>'+['front:الأمام','right:اليمين','back:الخلف','left:اليسار','top:الأعلى','bottom:الأسفل'].map(function(z){var pp=z.split(':');return '<label class="field"><span>'+pp[1]+'</span><input type="file" accept="image/*" data-pf69-face="'+pp[0]+'"></label>';}).join('')+'<div class="grid2"><button type="button" id="pf69-face-flip">⇋ قلب كل الوجوه</button><button type="button" id="pf69-face-clear">مسح الوجوه</button></div><label class="field"><span>العمق</span><input type="number" step="0.1" min="0.1" max="10" id="pf69-box-depth" value="'+(+o.depth||+o.width||1.6)+'"></label></div>':'')+
  (isCustom&&o.type==='spinVideo'?'<div class="wide"><div class="insp-title">فيديو دوّار للمنتج</div><label class="field"><span>رفع مقطع فيديو (MP4/WebM)</span><input type="file" id="pf69-spin-file" accept="video/*"></label><div class="grid2"><button type="button" id="pf69-spin-play">▶ تشغيل/إيقاف</button><button type="button" id="pf69-spin-clear">إزالة الفيديو</button></div><div class="muted">يُزامَن الفيديو مع زمن المشروع: بداية المشروع = بداية الفيديو، ونهايته = نهاية الفيديو.</div></div>':'')+
  (isCustom&&o.type==='model3d'?'<div class="wide"><div class="insp-title">نموذج 3D مستورد</div><label class="field"><span>استبدال الملف (GLB/STL/OBJ/PLY)</span><input type="file" id="pf69-model-replace" accept=".glb,.gltf,.stl,.obj,.ply"></label><div class="grid2"><button type="button" id="pf69-model-fit">ملاءمة للمشهد</button><button type="button" id="pf69-model-clear">إزالة النموذج</button></div><label class="field"><span>حجم النموذج</span><input type="number" step="0.1" min="0.05" max="50" id="pf69-model-scale" value="'+(+o.modelScale||1)+'"></label><label class="field"><span>توسيط تلقائي</span><select id="pf69-model-center"><option value="1"'+((o.modelCenter==null||+o.modelCenter!==0)?' selected':'')+'>نعم — توسيط وإسناد للأرض</option><option value="0"'+((o.modelCenter!=null&&+o.modelCenter===0)?' selected':'')+'>لا — كما هو في الملف</option></select></label><div class="muted">'+esc(o.modelName||'لم يُرفع ملف بعد')+'</div><div class="insp-title">خرائط PBR مخصصة (اختياري — تُطبق على كل النموذج)</div><label class="field"><span>خريطة عادية Normal</span><input type="file" accept="image/*" id="pf69-pbr-normal"></label><label class="field"><span>خريطة معدنية/خشونة MetallicRoughness</span><input type="file" accept="image/*" id="pf69-pbr-mr"></label><label class="field"><span>خريطة انبعاث Emissive</span><input type="file" accept="image/*" id="pf69-pbr-emissive"></label><div class="grid2"><label class="field"><span>تكرار الخرائط Scale</span><input type="number" id="pf69-pbr-scale" min="0.05" max="30" step="0.5" value="'+(o.pbrScale||1)+'"></label><button type="button" id="pf69-pbr-clear">مسح الخرائط المخصصة</button></div></div>':'')+
  '<label class="wide">ظاهر في المشهد<input data-pf69-prop="visible" type="checkbox" '+(d.visible===false?'':'checked')+'></label>'+
  (isCustom&&o.type==='projectElement'?'<div class="wide muted">مرتبط بطبقة 2D: '+esc(o.sourceElementId||'')+'. تُقرأ محتويات الطبقة عند إعادة بناء المشهد.</div>':'');
 box.querySelectorAll('[data-pf69-prop]').forEach(function(input){input.addEventListener('change',saveInspector);});
 try{renderAISlots();}catch(e){}
 (function wireObjExtra(){
  var oo=selected();if(!oo||!oo.custom)return;
  function upd(patch,rebuild){History.snap(true);Object.assign(oo,patch);if(rebuild)commitScene(true);else{var a=PF68.anim&&PF68.anim.editables&&PF68.anim.editables.find(function(x){return x.id===oo.id;});if(a&&a.obj&&a.obj.userData.pf69Redraw)a.obj.userData.pf69Redraw();if(PF68.enabled)PF68.renderAt(PF68.currentTime());Autosave.schedule();listHTML();inspectorHTML();}}
  var fi=$('#pf69-obj-img');if(fi)fi.addEventListener('change',function(ev){var f=ev.target.files&&ev.target.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){oo.type='imagePlane';upd({imgSrc:String(rd.result||''),aiSlot:oo.aiSlot||''},true);toast('طُبّقت الصورة على العنصر');};rd.readAsDataURL(f);ev.target.value='';});
  var b2=$('#pf69-obj-img2d');if(b2)b2.addEventListener('click',function(){var el=primaryEl&&primaryEl();if(!el||!el.src){toast('حدّد طبقة صورة 2D فيها صورة أولاً');return;}oo.type='imagePlane';upd({imgSrc:el.src,flipH:!!el.flipH,flipV:!!el.flipV,imgRot:+el.imgRot||0},true);});
  var bc=$('#pf69-obj-imgclear');if(bc)bc.addEventListener('click',function(){upd({imgSrc:'',type:oo.type==='imagePlane'?'box':oo.type},true);});
  var fh=$('#pf69-obj-flipH');if(fh)fh.addEventListener('click',function(){upd({flipH:!oo.flipH},oo.type==='imagePlane');});
  var fv=$('#pf69-obj-flipV');if(fv)fv.addEventListener('click',function(){upd({flipV:!oo.flipV},oo.type==='imagePlane');});
  var r9=$('#pf69-obj-rot90');if(r9)r9.addEventListener('click',function(){upd({imgRot:(((+oo.imgRot||0)+90)%360)},oo.type==='imagePlane');});
  var rr0=$('#pf69-obj-rotReset');if(rr0)rr0.addEventListener('click',function(){upd({imgRot:0},oo.type==='imagePlane');});
  var mt=$('#pf69-obj-material');if(mt)mt.addEventListener('change',function(){upd({material:mt.value},true);});
  var fxS=$('#pf69-obj-fx');if(fxS)fxS.addEventListener('change',function(){upd({fx:fxS.value},true);});
  var dup=$('#pf69-obj-duplicate');if(dup)dup.addEventListener('click',function(){duplicateSelected();});
  var mg=$('#pf69-obj-merge');if(mg)mg.addEventListener('click',function(){mergeSelectedIntoOne();});
  var ct=$('#pf69-obj-center');if(ct)ct.addEventListener('click',function(){upd({x:0},false);});
  var gr=$('#pf69-obj-ground');if(gr)gr.addEventListener('click',function(){upd({y:0},false);});
  $$('#pf69-inspector [data-pf69-face]').forEach(function(inp){inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){var faces=Object.assign({},oo.faces||{});faces[inp.getAttribute('data-pf69-face')]=String(rd.result||'');upd({faces:faces},true);toast('حُفظت صورة الوجه');};rd.readAsDataURL(f);inp.value='';});});
  var ff=$('#pf69-face-flip');if(ff)ff.addEventListener('click',function(){upd({faceFlipH:!oo.faceFlipH},true);});
  var fc=$('#pf69-face-clear');if(fc)fc.addEventListener('click',function(){upd({faces:{front:'',right:'',back:'',left:'',top:'',bottom:''}},true);});
  var bd=$('#pf69-box-depth');if(bd)bd.addEventListener('change',function(){var v=parseFloat(bd.value);if(isFinite(v))upd({depth:Math.max(.1,Math.min(10,v))},true);});
  var sf=$('#pf69-spin-file');if(sf)sf.addEventListener('change',function(){var f=sf.files&&sf.files[0];if(!f)return;if(f.size>60*1024*1024){toast('الفيديو كبير جدًا (الحد 60MB)');return;}var rd=new FileReader();rd.onload=function(){upd({videoSrc:String(rd.result||'')},true);toast('حُفظ الفيديو الدوّار داخل المشروع');};rd.readAsDataURL(f);sf.value='';});
  var spb=$('#pf69-spin-play');if(spb)spb.addEventListener('click',function(){var a=PF68.anim&&PF68.anim.editables&&PF68.anim.editables.find(function(x){return x.id===oo.id;});var vv=a&&a.obj&&a.obj.userData&&a.obj.userData.pf69Video;if(vv){if(vv.paused){var p0=vv.play();if(p0&&p0.catch)p0.catch(function(){});}else vv.pause();}});
  var scl=$('#pf69-spin-clear');if(scl)scl.addEventListener('click',function(){upd({videoSrc:''},true);});
  var mr=$('#pf69-model-replace');if(mr)mr.addEventListener('change',function(){var f=mr.files&&mr.files[0];if(!f)return;PF694.importModelFile(f,oo);mr.value='';});
  var mf=$('#pf69-model-fit');if(mf)mf.addEventListener('click',function(){upd({modelCenter:1},true);});
  var mc=$('#pf69-model-clear');if(mc)mc.addEventListener('click',function(){upd({modelSrc:'',modelName:''},true);});
  var ms=$('#pf69-model-scale');if(ms)ms.addEventListener('change',function(){var v=parseFloat(ms.value);if(isFinite(v))upd({modelScale:Math.max(.05,Math.min(50,v))},true);});
  var mct=$('#pf69-model-center');if(mct)mct.addEventListener('change',function(){upd({modelCenter:+mct.value},true);});
  function wirePBR(id,key){var elx=$(id);if(elx)elx.addEventListener('change',function(){var f=elx.files&&elx.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){var patch={};patch[key]=String(rd.result||'');upd(patch,true);toast('طُبقت الخريطة المخصصة');};rd.readAsDataURL(f);elx.value='';});}
  wirePBR('#pf69-pbr-normal','pbrNormal');wirePBR('#pf69-pbr-mr','pbrMR');wirePBR('#pf69-pbr-emissive','pbrEmissive');
  var pbc=$('#pf69-pbr-clear');if(pbc)pbc.addEventListener('click',function(){upd({pbrNormal:'',pbrMR:'',pbrEmissive:''},true);});var pbs=$('#pf69-pbr-scale');if(pbs)pbs.addEventListener('change',function(){var v=parseFloat(pbs.value);if(isFinite(v))upd({pbrScale:Math.min(30,Math.max(.05,v))},true);});
 })();
}
function applyRoot(id,objData){var a=PF68.anim&&PF68.anim.editables&&PF68.anim.editables.find(function(x){return x.id===id;});if(!a)return false;var o=a.obj;
 ['x','y','z'].forEach(function(k){if(objData[k]!=null)o.position[k]=+objData[k];});['rx','ry','rz'].forEach(function(k){if(objData[k]!=null)o.rotation[k]=(+objData[k])*Math.PI/180;});['sx','sy','sz'].forEach(function(k){if(objData[k]!=null)o.scale[k]=+objData[k];});if(objData.visible!=null)o.visible=!!objData.visible;
 if(objData.color&&a.obj.userData.pf68UserObject)o.traverse(function(m){if(m.isMesh&&m.material&&m.material.color)m.material.color.set(objData.color);});return true;
}
function saveInspector(ev){if(syncing)return;var o=selected();if(!o)return;var s=scene();History.snap(true);var d=dataFor(o.id),custom=!!o.custom;
 $$('#pf69-inspector [data-pf69-prop]').forEach(function(i){var k=i.getAttribute('data-pf69-prop');if(k==='visible'){d.visible=i.checked;return;}var v=i.type==='number'?parseFloat(i.value):i.value;if(i.type==='number'&&!isFinite(v))return;if(custom)o[k]=v;d[k]=v;});
 if(custom){['x','y','z','rx','ry','rz','sx','sy','sz','visible','color'].forEach(function(k){if(d[k]!=null)o[k]=d[k];});}else{s.objectEdits[o.id]=Object.assign({},s.objectEdits[o.id]||{},d);}
 applyRoot(o.id,d);if(PF68.enabled)PF68.renderAt(PF68.currentTime());Autosave.schedule();listHTML();inspectorHTML();
}
function commitScene(rebuild){if(rebuild&&PF68.enabled){PF68.productSrcLoaded='';PF68.build();}listHTML();inspectorHTML();Autosave.schedule();if(typeof Render!=='undefined')Render.all();}
function addObject(type,opts){var s=scene();setDefaults();History.snap(true);var labels=TYPE_NAMES;var o=Object.assign({id:uid(),name:labels[type]||'عنصر 3D',type:type,x:0,y:0,z:-3,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,width:1.6,height:1.2,depth:1.6,color:'#26b5dc',visible:true,sourceElementId:''},opts||{});s.objects.push(o);selectedId=o.id;commitScene(true);return o;}
function addFrom2D(){
 var ids=Array.isArray(State.sel)?State.sel.slice():[];
 if(!ids.length){var one=primaryEl&&primaryEl();if(one)ids=[one.id];}
 var seen={},els=ids.map(function(id){return(State.project.elements||[]).find(function(e){return e.id===id;});}).filter(function(e){if(!e||seen[e.id])return false;seen[e.id]=true;return true;});
 if(!els.length){toast('حدّد عنصراً أو أكثر في محرر 2D أولاً');return;}
 var s=scene(),worldPerPixel=4/Math.max(1,State.project.width),made=[];
 History.snap(true);setDefaults();
 els.forEach(function(el){
  var ew=Math.max(.08,(+el.w||100)*worldPerPixel),eh=Math.max(.08,(+el.h||100)*worldPerPixel);
  var cx=(+el.x||0)+(+el.w||100)/2,cy=(+el.y||0)+(+el.h||100)/2;
  var o={id:uid(),name:'2D · '+(el.name||el.text||el.imgName||el.type),type:'projectElement',sourceElementId:el.id,
   width:ew,height:eh,x:(cx-State.project.width/2)*worldPerPixel,y:(State.project.height/2-cy)*worldPerPixel,z:-3.5,
   rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,color:'#ffffff',visible:true,sourceStart:+el.start||0,sourceDuration:+el.duration||State.project.duration};
  s.objects.push(o);made.push(o);
  State.project.duration=Math.min(300,Math.max(State.project.duration||1,(+el.start||0)+(+el.duration||0)));
 });
 s.durationPinned=false;selectedId=made[made.length-1].id;
 var tl=$('#tlDuration'),d3=$('#pf68-duration');if(tl)tl.value=State.project.duration;if(d3)d3.value=State.project.duration;
 commitScene(true);
 try{ensureImages({elements:els,assets:[]}).then(function(){if(State.project&&PF68.enabled){PF68.productSrcLoaded='';PF68.build();}});}catch(e){}
 toast('أُدرج '+made.length+' عنصر 2D مرتبطاً؛ ستتبّع الحركة والمؤثرات والمدة الأصلية');
}
function duplicateSelected(){var o=selected();if(!o)return;if(!o.custom){toast('اختر عنصرًا أضفته بنفسك لنسخه؛ عناصر القالب يمكن إخفاؤها أو تعديلها');return;}History.snap(true);var c=JSON.parse(JSON.stringify(o));c.id=uid();c.name=(o.name||'عنصر')+' — نسخة';c.x=(+c.x||0)+.55;c.z=(+c.z||0)-.35;scene().objects.push(c);selectedId=c.id;commitScene(true);}
function mergeSelectedIntoOne(){var o=selected();if(!o||!o.custom){toast('اختر عنصرًا مضافًا لدمجه');return;}var s=scene();History.snap(true);var c=JSON.parse(JSON.stringify(o));c.id=uid();c.name=(o.name||'عنصر')+' — مدمج';var others=(s.objects||[]).filter(function(x){return x.id!==o.id;});s.objects=[c].concat(others);selectedId=c.id;commitScene(true);toast('تم الدمج في عنصر واحد أعلى القائمة');}
function deleteSelected(){var o=selected();if(!o)return;History.snap(true);if(o.custom){scene().objects=scene().objects.filter(function(x){return x.id!==o.id;});}else{scene().objectEdits[o.id]=Object.assign({},scene().objectEdits[o.id]||{}, {visible:false});}selectedId=null;commitScene(true);}
function promptText(){
 var brief=($('#pf69-ai-brief')||{}).value||'';if(!brief.trim()){toast('اكتب وصفاً للمشهد أولاً');return;}
 var p=State.project,s=scene(),dur=(p&&p.duration)||7;
 var pts=s.points||[];
 var txt=[
  'أنت مخرج فني ومهندس مشاهد Three.js/WebGL داخل TopMobile Studio. أعد JSON بيانات فقط، بلا Markdown أو شرح أو JavaScript أو روابط خارجية.',
  '',
  'المطلوب: '+brief,
  'خصائص المشروع الحالية: '+(p.format||'9:16')+'، '+(p.width||540)+'×'+(p.height||960)+'، '+dur+' ثانية. المدة يختارها المستخدم بحرية من 1 إلى 300 ثانية؛ غيّرها فقط إن طلب ذلك صراحةً وأرسل duration بالثواني.',
  'مسار الكاميرا الحالي يحتوي '+pts.length+' نقاط. لا تغيّر الكاميرا أو تحذف نقاطها ما لم يطلب الوصف صراحةً تعديل مسارها. عند طلب الحركة: مسار واحد متصل بلا قطع. إذا طلب المستخدم مدة جديدة فاكتب duration معها، ووحّد نقاط الكاميرا على تلك المدة.',
  'أنشئ أو عدّل عناصر 3D فقط. لا تستبدل صورة المنتج أو ملصقه أو نسبه، ولا تحذف القالب. أعد العناصر المطلوب إضافتها فقط؛ الحذف/الاستبدال اليدوي يحدده المستخدم في لوحة المحرر.',
  'التكوين: بطل واضح، عمق منظور وإضاءة مقصودة، ألوان متباينة غير باهتة، تفاصيل مساندة قليلة، وأحجام/مواضع متوازنة. لا تضع نصوصاً داخل أجسام 3D؛ يمكن إضافة النص من طبقات 2D الأصلية.',
  'الأنواع المسموحة: box, sphere, cylinder, cone, torus, plane, tree, gift, lamp. اللون بصيغة HEX. الإحداثيات X/Y/Z، والدوران بالدرجات. لا تضف type أو خاصية تنفيذية أخرى.',
  'إذا احتاج المشهد صوراً خارجية (صور رفعها المستخدم)، أخرج مفتاح "aiImages":[{"slot":"product","label":"صورة 1 — المنتج"},{"slot":"bg","label":"صورة 2 — الخلفية"}] بعدد الصور المطلوبة كما يشاء الوصف، واربط كل عنصر صورته عبر "aiSlot":"product" مع type:"imagePlane". لا تضع روابط أو بيانات Base64 في الرد؛ الخانات ستظهر للمستخدم لرفع الصور من الهاتف أو الحاسوب أو من طبقة 2D محددة.',
  'أخرج كائناً بالشكل التالي، مع حتى 100 عنصر. صيغ transforms المسطحة (x,y,z,rx,ry,rz,sx,sy,sz) أو المتداخلة (position,rotation,scale) مقبولة: {"objects":[{"type":"tree","name":"شجرة مضاءة","x":2,"y":0,"z":-4,"rx":0,"ry":0,"rz":0,"sx":1,"sy":1,"sz":1,"color":"#287447","visible":true}]}',
  'أضف مفتاح camera.points فقط إذا طلب الوصف تغيير الكاميرا؛ لا تعِد النقاط الحالية من عندك ولا تكتب مدة أخرى. إذا أُدرجت نقاط كاميرا، استخدم {"camera":{"points":[{"time":0,"name":"البداية","x":0,"y":3,"z":7},{"time":'+dur+',"name":"النهاية","x":0,"y":1,"z":-12}]}}؛ يقبل المستورد الوقت بالثواني ويحوّله إلى نسبة من مدة المشروع. أضف نقاطاً وسطية عند الحاجة لاستمرار الحركة.',
  'أعد JSON صالحاً فقط. لا تغيّر المقاس أو عناصر 2D. لا تكتب duration إلا إذا طلب المستخدم تغيير المدة صراحةً.'
 ].join('\n');
 $('#pf69-ai-outprompt').value=txt;toast('تم إنشاء Prompt 3D بمدة مرنة ومسار كاميرا محفوظ');
}
function copyPrompt(){var e=$('#pf69-ai-outprompt');if(!e||!e.value){toast('أنشئ Prompt أولاً');return;}if(navigator.clipboard&&location.protocol!=='file:'){navigator.clipboard.writeText(e.value).then(function(){toast('تم نسخ Prompt');}).catch(function(){e.select();document.execCommand('copy');toast('تم النسخ');});}else{e.select();try{document.execCommand('copy');}catch(x){}toast('تم النسخ');}}
function renderAISlots(){
 var box=$('#pf69-ai-slots');if(!box)return;var sc=null;try{sc=scene();}catch(e){}var slots=(sc&&sc.aiImageSlots)||[];var imgs=(sc&&sc.aiImages)||{};
 if(!slots.length){box.innerHTML='<div class="muted">خانات الصور: ستظهر هنا بعد تطبيق JSON فيه aiImages أو عناصر aiSlot. لكل خانة زر رفع من الهاتف/الملف وزر من طبقة 2D.</div>';return;}
 box.innerHTML='<div class="insp-title">صور مطلوبة لهذا المشهد ('+slots.length+')</div>'+slots.map(function(q,i){var has=!!imgs[q.slot];return '<div class="pf69-card" style="margin:6px 0;padding:8px"><div><b>'+esc(q.label)+'</b> <span class="muted">'+(has?'✓ جاهزة':'— بانتظار الرفع')+'</span></div><div class="grid2"><label class="field"><span>رفع من الهاتف / ملف</span><input type="file" data-pf69-slotfile="'+esc(q.slot)+'" accept="image/*"></label><button type="button" data-pf69-slot2d="'+esc(q.slot)+'">من طبقة 2D محددة</button></div></div>';}).join('');
 box.querySelectorAll('[data-pf69-slotfile]').forEach(function(inp){inp.addEventListener('change',function(ev){var f=ev.target.files&&ev.target.files[0];var slot=inp.getAttribute('data-pf69-slotfile');if(!f)return;var rd=new FileReader();rd.onload=function(){var s2=scene();s2.aiImages=s2.aiImages||{};s2.aiImages[slot]=String(rd.result||'');(s2.objects||[]).forEach(function(o){if(o.aiSlot===slot){o.imgSrc=s2.aiImages[slot];if(o.type==='box')o.type='imagePlane';}});History.snap(true);commitScene(true);renderAISlots();toast('حُفظت الصورة في خانة: '+slot);};rd.readAsDataURL(f);ev.target.value='';});});
 box.querySelectorAll('[data-pf69-slot2d]').forEach(function(b){b.addEventListener('click',function(){var slot=b.getAttribute('data-pf69-slot2d');var el=primaryEl&&primaryEl();if(!el||!el.src){toast('حدّد طبقة صورة 2D فيها صورة أولاً');return;}var s2=scene();s2.aiImages=s2.aiImages||{};s2.aiImages[slot]=el.src;(s2.objects||[]).forEach(function(o){if(o.aiSlot===slot){o.imgSrc=el.src;if(o.type==='box')o.type='imagePlane';}});History.snap(true);commitScene(true);renderAISlots();toast('أُخذت الصورة من طبقة 2D إلى خانة: '+slot);});});
}
function applyAI(){
 var raw=($('#pf69-ai-json')||{}).value||'';if(!raw.trim()){toast('الصق ناتج JSON أولاً');return;}
 try{
  raw=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  var data=JSON.parse(raw);
  if(!data||typeof data!=='object')throw new Error('يجب أن يكون الناتج كائناً بصيغة JSON');
  if(data.scene3d)data=data.scene3d;else if(data.project&&data.project.scene3d)data=data.project.scene3d;
  var list=Array.isArray(data)?data:(Array.isArray(data.objects)?data.objects:null);
  var points=(data.camera&&data.camera.points)||data.points;
  if(!list&&!Array.isArray(points))throw new Error('المخطط يحتاج objects أو camera.points');
  var allowed=['box','sphere','cylinder','cone','torus','plane','tree','gift','lamp','imagePlane','text3d','projectElement','imageBox','spinVideo','model3d'];
  function num(direct,nested,key,fallback){
   if(direct&&direct[key]!==undefined&&direct[key]!==null&&isFinite(Number(direct[key])))return Number(direct[key]);
   if(nested&&nested[key]!==undefined&&nested[key]!==null&&isFinite(Number(nested[key])))return Number(nested[key]);
   return fallback;
  }
  var fresh=[];
  (list||[]).slice(0,100).forEach(function(x){
   if(!x||allowed.indexOf(x.type)<0)return;
   var pos=x.position||{},rot=x.rotation||{},sc=x.scale||{};
   var col=/^#[0-9a-f]{6}$/i.test(String(x.color||''))?x.color:'#26b5dc';
   fresh.push({id:uid(),name:String(x.name||TYPE_NAMES[x.type]||'عنصر 3D').slice(0,60),type:x.type,
    x:num(x,pos,'x',0),y:num(x,pos,'y',0),z:num(x,pos,'z',-3),
    rx:num(x,rot,'rx',num(rot,null,'x',0)),ry:num(x,rot,'ry',num(rot,null,'y',0)),rz:num(x,rot,'rz',num(rot,null,'z',0)),
    sx:num(x,sc,'sx',num(sc,null,'x',1)),sy:num(x,sc,'sy',num(sc,null,'y',1)),sz:num(x,sc,'sz',num(sc,null,'z',1)),
    width:num(x,null,'width',1.6),height:num(x,null,'height',1.2),color:col,visible:x.visible!==false,sourceElementId:String(x.sourceElementId||''),imgSrc:(typeof x.imgSrc==='string'&&/^(data:image\/|blob:)/.test(x.imgSrc))?x.imgSrc:'',aiSlot:String(x.aiSlot||x.slot||'').slice(0,40),material:typeof x.material==='string'?x.material:'matte',metalness:num(x,null,'metalness',0),roughness:num(x,null,'roughness',0.55),emissiveIntensity:num(x,null,'emissiveIntensity',0),fx:typeof x.fx==='string'?x.fx:'none',fxSpeed:num(x,null,'fxSpeed',1),fxColor:/^#[0-9a-f]{6}$/i.test(String(x.fxColor||''))?x.fxColor:'#26b5dc',opacity:num(x,null,'opacity',1),flipH:x.flipH===true,flipV:x.flipV===true,imgRot:num(x,null,'imgRot',0),text:String(x.text||'').slice(0,80),fontSize:num(x,null,'fontSize',0.35)});
  });
  var slotDefs=[];function regSlot(sl,lb){sl=String(sl||'').trim().slice(0,40);if(!sl)return;if(!slotDefs.some(function(q){return q.slot===sl;}))slotDefs.push({slot:sl,label:String(lb||sl).slice(0,60)});}
  (Array.isArray(data.aiImages)?data.aiImages:[]).forEach(function(q){if(typeof q==='string')regSlot(q,q);else if(q&&typeof q==='object')regSlot(q.slot||q.id||q.name,q.label||q.slot||q.name);});
  fresh.forEach(function(q){if(q.aiSlot)regSlot(q.aiSlot,q.name);});
  var incomingImgs=(data.aiImages&&!Array.isArray(data.aiImages)&&typeof data.aiImages==='object')?data.aiImages:{};
  if((list&&list.length&&!fresh.length)&&!Array.isArray(points))throw new Error('لم أتعرف على أي عنصر مدعوم؛ الأنواع: '+allowed.join(', '));
  if(!fresh.length&&!Array.isArray(points))throw new Error('لم توجد عناصر صالحة لإضافتها');
  var s=scene(),mode=$('#pf69-ai-mode').value;
  var requested=Number(data.duration),newDuration=State.project.duration||5;
  if(isFinite(requested)&&requested>0)newDuration=clamp(requested,1,300);
  (State.project.elements||[]).forEach(function(e){newDuration=Math.max(newDuration,(+e.start||0)+(+e.duration||0));});
  var parsed=null;
  if(Array.isArray(points)&&points.length>=2){
   parsed=points.map(function(p,i){var sec=isFinite(+p.time)?+p.time:(isFinite(+p.t)?(+p.t<=1?+p.t*newDuration:+p.t):(i/(points.length-1))*newDuration);return{id:uid(),name:String(p.name||('نقطة '+(i+1))),t:clamp(sec/Math.max(.1,newDuration),0,1),x:isFinite(+p.x)?+p.x:0,y:isFinite(+p.y)?+p.y:0,z:isFinite(+p.z)?+p.z:0};}).sort(function(a,b){return a.t-b.t;});
   parsed[0].t=0;parsed[parsed.length-1].t=1;
  }
  History.snap(true);setDefaults();
  if(fresh.length){if(mode==='replace')s.objects=fresh;else s.objects=s.objects.concat(fresh);}
  if(parsed)s.points=parsed;
  State.project.duration=clamp(newDuration,1,300);s.durationPinned=false;
  var tl=$('#tlDuration'),d3=$('#pf68-duration');if(tl)tl.value=State.project.duration;if(d3)d3.value=State.project.duration;
  State.time=clamp(State.time,0,State.project.duration);
  s.aiImageSlots=slotDefs;s.aiImages=s.aiImages||{};slotDefs.forEach(function(q){var v=incomingImgs[q.slot];if(typeof v==='string'&&/^(data:image\/|blob:)/.test(v))s.aiImages[q.slot]=v;});  fresh.forEach(function(q){if(q.aiSlot&&s.aiImages[q.aiSlot]&&!q.imgSrc)q.imgSrc=s.aiImages[q.aiSlot];});
  State.project.scene3d=s;PF68.ensureScene();selectedId=fresh.length?fresh[fresh.length-1].id:null;
  PF68.productSrcLoaded='';commitScene(true);if(typeof syncHeader==='function')syncHeader();
  toast('تم التحقق وإضافة '+fresh.length+' عنصر'+(parsed?' وتطبيق مسار الكاميرا':'')+'؛ المدة '+State.project.duration+' ث');setTimeout(renderAISlots,60);
 }catch(e){toast('لم يُطبّق JSON: '+e.message);}
}
var directEdit={raycaster:null,plane:null,drag:null,helper:null,canvas:null};
function projectContentEnd(){
 var p=State.project||{},end=0;
 function scan(els){(els||[]).forEach(function(e){var st=Math.max(0,+e.start||0),du=Math.max(0,+e.duration||0);end=Math.max(end,st+du);});}
 scan(p.elements||[]);
 var scenes=Array.isArray(p.scenes)?p.scenes:[],sceneTotal=0;
 scenes.forEach(function(sc){scan(sc.elements||[]);sceneTotal+=Math.max(0,+sc.duration||0);});
 end=Math.max(end,sceneTotal);
 (p.scene3d&&p.scene3d.objects||[]).forEach(function(o){if(o.type==='projectElement')end=Math.max(end,Math.max(0,+o.sourceStart||0)+Math.max(0,+o.sourceDuration||0));});
 return end;
}
window.PF69ContentEnd=projectContentEnd;
function setProjectDuration(v){
 var d=clamp(Math.max(+v||5,projectContentEnd()),1,300);History.snap(true);State.project.duration=d;
 if(State.project.scene3d)State.project.scene3d.durationPinned=false;
 State.time=clamp(State.time,0,d);
 var a=$('#tlDuration'),b=$('#pf68-duration');if(a)a.value=d;if(b)b.value=d;
 if(typeof syncHeader==='function')syncHeader();if(typeof Render!=='undefined')Render.all();
 if(PF68.enabled)PF68.renderAt(State.time);Autosave.schedule();
 return d;
}
window.PF69SetDuration=setProjectDuration;
function syncSelectionVisual(){
 if(!PF68.scene||typeof THREE==='undefined')return;
 var live=(PF68.anim&&PF68.anim.editables||[]).find(function(a){return a.id===selectedId;});
 if(directEdit.helper&&(!live||directEdit.helper.userData.pf69Target!==live.obj||!PF68.editorMode)){
  if(directEdit.helper.parent)directEdit.helper.parent.remove(directEdit.helper);
  directEdit.helper.geometry.dispose();directEdit.helper.material.dispose();directEdit.helper=null;
 }
 if(PF68.editorMode&&live){
  if(!directEdit.helper){directEdit.helper=new THREE.BoxHelper(live.obj,0x26b5dc);directEdit.helper.userData.pf69Target=live.obj;directEdit.helper.userData.pf69NoPick=true;PF68.scene.add(directEdit.helper);}
  directEdit.helper.update();
 }
}
window.__PF69SyncSelection=syncSelectionVisual;
function rootForHit(obj){
 while(obj){var id=obj.userData&&obj.userData.pf68EditorId;if(id){var a=(PF68.anim&&PF68.anim.editables||[]).find(function(x){return x.id===id;});if(a)return a;}obj=obj.parent;}
 return null;
}
function rayFromEvent(e){
 var cv=directEdit.canvas;if(!cv||!PF68.camera)return null;
 var r=cv.getBoundingClientRect();if(!r.width||!r.height)return null;
 var ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
 directEdit.raycaster.setFromCamera(ndc,PF68.camera);return directEdit.raycaster.ray;
}
function persistRoot(a){
 if(!a||!a.obj)return;var o=a.obj,s=scene(),d={x:o.position.x,y:o.position.y,z:o.position.z,rx:o.rotation.x*180/Math.PI,ry:o.rotation.y*180/Math.PI,rz:o.rotation.z*180/Math.PI,sx:o.scale.x,sy:o.scale.y,sz:o.scale.z,visible:o.visible};
 var custom=(s.objects||[]).find(function(x){return x.id===a.id;});
 if(custom)Object.keys(d).forEach(function(k){custom[k]=d[k];});
 else s.objectEdits[a.id]=Object.assign({},s.objectEdits[a.id]||{},d);
}
function installDirectEdit(){
 if(!PF68.initGL())return false;
 var cv=document.getElementById('pf68gl');if(!cv)return false;
 directEdit.canvas=cv;if(cv.__pf69DirectEdit)return true;cv.__pf69DirectEdit=true;
 directEdit.raycaster=new THREE.Raycaster();directEdit.plane=new THREE.Plane();
 cv.addEventListener('pointerdown',function(e){
  if(!PF68.editorMode||e.button!==0)return;
  var ray=rayFromEvent(e);if(!ray)return;
  var roots=(PF68.anim&&PF68.anim.editables||[]).filter(function(a){return a.obj&&a.obj.visible;});
  var hits=directEdit.raycaster.intersectObjects(roots.map(function(a){return a.obj;}),true),hit=null,entry=null;
  for(var i=0;i<hits.length;i++){entry=rootForHit(hits[i].object);if(entry){hit=hits[i];break;}}
  if(!entry){selectedId=null;syncSelectionVisual();listHTML();inspectorHTML();return;}
  selectedId=entry.id;syncSelectionVisual();listHTML();inspectorHTML();
  PF68.camera.updateMatrixWorld(true);entry.obj.updateMatrixWorld(true);
  var normal=PF68.camera.getWorldDirection(new THREE.Vector3());
  directEdit.plane.setFromNormalAndCoplanarPoint(normal,entry.obj.position.clone());
  var p=ray.intersectPlane(directEdit.plane,new THREE.Vector3());if(!p)p=hit.point.clone();
  var dist=PF68.camera.position.distanceTo(entry.obj.position),rect=cv.getBoundingClientRect();
  directEdit.drag={entry:entry,startPoint:p.clone(),startPosition:entry.obj.position.clone(),startScale:entry.obj.scale.clone(),startRotation:entry.obj.rotation.clone(),startX:e.clientX,startY:e.clientY,worldPerPixel:2*dist*Math.tan(PF68.camera.fov*Math.PI/360)/Math.max(1,rect.height),moved:false,pointerId:e.pointerId};
  try{cv.setPointerCapture(e.pointerId);}catch(x){}e.preventDefault();
 });
 cv.addEventListener('pointermove',function(e){
  var d=directEdit.drag;if(!PF68.editorMode||!d||e.pointerId!==d.pointerId)return;
  var dx=e.clientX-d.startX,dy=e.clientY-d.startY;if(!d.moved&&Math.hypot(dx,dy)<3)return;
  if(!d.moved){History.snap(true);d.moved=true;}
  var o=d.entry.obj;
  if(e.altKey){var f=clamp(Math.exp((d.startY-e.clientY)*.008),.05,20);o.scale.set(d.startScale.x*f,d.startScale.y*f,d.startScale.z*f);}
  else if(e.ctrlKey||e.metaKey){o.rotation.y=d.startRotation.y+dx*Math.PI/180*.6;}
  else if(e.shiftKey){o.position.copy(d.startPosition);o.position.y+=(d.startY-e.clientY)*d.worldPerPixel;}
  else{var ray=rayFromEvent(e),p=ray&&ray.intersectPlane(directEdit.plane,new THREE.Vector3());if(p)o.position.copy(d.startPosition).add(p.sub(d.startPoint));}
  persistRoot(d.entry);syncSelectionVisual();PF68.renderAt(PF68.currentTime());e.preventDefault();
 });
 function finish(e){var d=directEdit.drag;if(!d)return;if(e&&e.pointerId!==d.pointerId)return;directEdit.drag=null;if(d.moved){persistRoot(d.entry);Autosave.schedule();listHTML();inspectorHTML();toast('تم تعديل '+(d.entry.name||'العنصر')+' مباشرة في شاشة 3D');}}
 cv.addEventListener('pointerup',finish);cv.addEventListener('pointercancel',finish);return true;
}
function setDirectEdit(on){
 var b=$('#pf68bar-obj-edit');
 if(on){
  if(!PF68.enabled)PF68.enable(true);
  if(!installDirectEdit()){toast('تعذر تجهيز تحرير WebGL المباشر');return;}
  if(State.playing&&Playback&&Playback.pause)Playback.pause();
  PF68.editorMode=true;State.live=true;document.body.classList.add('pf68-editing');
  if(b)b.textContent='✓ إيقاف التحرير المباشر';
  PF68.renderAt(PF68.currentTime());syncSelectionVisual();
  toast('انقر مجسماً ثم اسحبه؛ Shift للارتفاع، Alt للتحجيم، Ctrl للدوران');
 }else{
  PF68.editorMode=false;document.body.classList.remove('pf68-editing');directEdit.drag=null;
  if(b)b.textContent='✎ تحرير مباشر 3D';syncSelectionVisual();
  if(PF68.enabled)PF68.renderAt(PF68.currentTime());
 }
}
window.PF69SetDirectEdit=setDirectEdit;

function boot(){
 var tab=$('#tab-3d');if(!tab)return;
 if(window.__PF69_BOOTED)return;
 // Panel was inserted by the PF68 panel builder. Bind once after that builder runs.
 var add=$('#pf69-add');if(!add){setTimeout(boot,60);return;}window.__PF69_BOOTED=true;
/* ---------- PF694: استيراد نماذج 3D (GLB/STL/OBJ/PLY) بلا إنترنت ---------- */
window.PF694=(function(){
 function dataUrlToBuf(src){var i=String(src||'').indexOf(',');if(i<0)return new ArrayBuffer(0);var meta=src.slice(0,i),data=src.slice(i+1);if(/;base64/i.test(meta)){var bin=atob(data);var u=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);return u.buffer;}return new TextEncoder().encode(decodeURIComponent(data)).buffer;}
 function extOf(name){var m=/\.([a-z0-9]+)$/i.exec(String(name||''));return m?m[1].toLowerCase():'';}
 function finishModel(obj,rec,holder){
   var g=new THREE.Group();
   if(obj&&obj.isScene)g.add(obj);
   else if(obj)g.add(obj);
   g.traverse(function(n){if(n.isMesh){n.castShadow=true;n.receiveShadow=true;if(!n.material)n.material=new THREE.MeshStandardMaterial({color:new THREE.Color(rec.color||'#26b5dc'),roughness:.55,metalness:.12});}});
   if(rec.modelCenter==null||+rec.modelCenter!==0){
     try{
       var box=new THREE.Box3().setFromObject(g);
       if(isFinite(box.min.x)){
         var size=new THREE.Vector3();box.getSize(size);
         var center=new THREE.Vector3();box.getCenter(center);
         var maxDim=Math.max(size.x,size.y,size.z)||1;
         var target=2.2*(+rec.modelScale||1);
         var k=target/maxDim;
         g.scale.multiplyScalar(k);
         box=new THREE.Box3().setFromObject(g);box.getCenter(center);
         g.position.x-=center.x;g.position.z-=center.z;g.position.y-=box.min.y;
       }
     }catch(e){}
   }else{
     var sc=+rec.modelScale||1;if(sc!==1)g.scale.setScalar(sc);
   }
   holder.add(g);
   return g;
 }
 function loadModelInto(rec,holder){
   try{
     if(!rec.modelSrc)return null;
     var ext=extOf(rec.modelName)||extOf(rec.modelSrc.split(';')[0]);
     var buf=dataUrlToBuf(rec.modelSrc);
     var obj=null;
     if(ext==='stl'){obj=parseSTL(buf,rec);}
     else if(ext==='obj'){obj=parseOBJ(new TextDecoder('utf-8').decode(new Uint8Array(buf)),rec);}
     else if(ext==='ply'){obj=parsePLY(buf,rec);}
     else if(ext==='glb'){obj=parseGLB(buf,rec);}
     else if(ext==='gltf'){throw new Error('ملفات glTF النصية تحتاج ملفات مرافقة؛ استخدم GLB بدلًا منها.');}
     else throw new Error('صيغة غير مدعومة: '+(ext||'؟'));
     if(!obj)throw new Error('لم أقرأ أي هندسة من الملف.');
     return finishModel(obj,rec,holder);
   }catch(e){try{toast('خطأ في النموذج: '+e.message);}catch(_){} return null;}
 }
 function parseSTL(buf,rec){
   var dv=new DataView(buf);
   var str=String.fromCharCode.apply(null,new Uint8Array(buf.slice(0,5)));
   var isBinary=false;
   if(buf.byteLength>=84){var n=dv.getUint32(80,true);isBinary=(84+n*50===buf.byteLength&&n>0);}
   var posArr=[];var normArr=[];
   function addTri(a,b,c,nrm){
     posArr.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
     for(var i=0;i<3;i++)normArr.push(nrm[0],nrm[1],nrm[2]);
   }
   if(isBinary){
     for(var t=0;t<n;t++){var o=84+t*50;var nx=dv.getFloat32(o,true),ny=dv.getFloat32(o+4,true),nz=dv.getFloat32(o+8,true);
       var a=[dv.getFloat32(o+12,true),dv.getFloat32(o+16,true),dv.getFloat32(o+20,true)];
       var b=[dv.getFloat32(o+24,true),dv.getFloat32(o+28,true),dv.getFloat32(o+32,true)];
       var c=[dv.getFloat32(o+36,true),dv.getFloat32(o+40,true),dv.getFloat32(o+44,true)];
       addTri(a,b,c,[nx,ny,nz]);}
   }else{
     var text=new TextDecoder('utf-8').decode(new Uint8Array(buf));
     var verts=[];var curN=[0,0,1];
     text.split(/\r?\n/).forEach(function(line){
       var p=line.trim().split(/\s+/);
       if(p[0]==='facet'&&p[1]==='normal')curN=[+p[2]||0,+p[3]||0,+p[4]||0];
       else if(p[0]==='vertex')verts.push([+p[1]||0,+p[2]||0,+p[3]||0]);
       else if(p[0]==='endfacet'&&verts.length===3){addTri(verts[0],verts[1],verts[2],curN);verts=[];}
     });
   }
   if(!posArr.length)return null;
   var geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(posArr,3));
   geo.setAttribute('normal',new THREE.Float32BufferAttribute(normArr,3));
   geo.computeVertexNormals();
   var mat=new THREE.MeshStandardMaterial({color:new THREE.Color(rec.color||'#26b5dc'),roughness:.55,metalness:.15});
   return new THREE.Mesh(geo,mat);
 }
 function parseOBJ(text,rec){
   var positions=[],normals=[],uvs=[],faces=[];
   text.split(/\r?\n/).forEach(function(line){
     var p=line.trim().split(/\s+/);
     if(p[0]==='v')positions.push([+p[1]||0,+p[2]||0,+p[3]||0]);
     else if(p[0]==='vn')normals.push([+p[1]||0,+p[2]||0,+p[3]||0]);
     else if(p[0]==='vt')uvs.push([+p[1]||0,+p[2]||0]);
     else if(p[0]==='f'){var idx=p.slice(1).map(function(tok){var q=tok.split('/');return {v:parseInt(q[0],10),vt:q[1]?parseInt(q[1],10):0,vn:q[2]?parseInt(q[2],10):0};});for(var i=1;i<idx.length-1;i++)faces.push([idx[0],idx[i],idx[i+1]]);}
   });
   if(!faces.length)return null;
   var pa=[],na=[],ua=[];
   function vi(v,n,total){return v<0?total+v+1:v;}
   faces.forEach(function(f){f.forEach(function(c){var vi2=vi(c.v,0,positions.length);var p=positions[vi2-1]||[0,0,0];pa.push(p[0],p[1],p[2]);
     if(c.vn){var ni=vi(c.vn,0,normals.length);var nn=normals[ni-1]||[0,0,1];na.push(nn[0],nn[1],nn[2]);}
     if(c.vt){var ti=vi(c.vt,0,uvs.length);var tt=uvs[ti-1]||[0,0];ua.push(tt[0],tt[1]);}});});
   var geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(pa,3));
   if(na.length===pa.length)geo.setAttribute('normal',new THREE.Float32BufferAttribute(na,3));
   if(ua.length===pa.length/3*2)geo.setAttribute('uv',new THREE.Float32BufferAttribute(ua,2));
   geo.computeVertexNormals();
   var mat=new THREE.MeshStandardMaterial({color:new THREE.Color(rec.color||'#26b5dc'),roughness:.55,metalness:.15});
   return new THREE.Mesh(geo,mat);
 }
 function parsePLY(buf,rec){
   var headBytes=new Uint8Array(buf.slice(0,4096));
   var headText=new TextDecoder('ascii').decode(headBytes);
   var endIdx=headText.indexOf('end_header');
   if(endIdx<0)throw new Error('رأس PLY غير صالح.');
   var header=headText.slice(0,endIdx);
   var headerLen=headText.indexOf('\n',endIdx)+1;
   var fmt=/format\s+(ascii|binary_little_endian|binary_big_endian)/.exec(header);
   var format=fmt?fmt[1]:'ascii';
   var verts=[],faces=[],curEl=null,vc=0,fc=0;
   header.split(/\r?\n/).forEach(function(line){var p=line.trim().split(/\s+/);if(p[0]==='element'){curEl=p[1];if(p[1]==='vertex')vc=+p[2];if(p[1]==='face')fc=+p[2];}});
   if(format==='ascii'){
     var body=new TextDecoder('utf-8').decode(new Uint8Array(buf.slice(headerLen)));
     var lines=body.split(/\r?\n/);
     for(var i=0;i<vc&&i<lines.length;i++){var p=lines[i].trim().split(/\s+/);verts.push([+p[0]||0,+p[1]||0,+p[2]||0]);}
     for(var j=vc;j<vc+fc&&j<lines.length;j++){var q=lines[j].trim().split(/\s+/);var n=+q[0]||0;var idx=q.slice(1,1+n).map(function(v){return +v;});for(var k=1;k<idx.length-1;k++)faces.push([idx[0],idx[k],idx[k+1]]);}
   }else{
     var le=format==='binary_little_endian';
     var dv=new DataView(buf);var off=headerLen;
     for(var a=0;a<vc;a++){verts.push([dv.getFloat32(off,le),dv.getFloat32(off+4,le),dv.getFloat32(off+8,le)]);off+=12;}
     for(var b=0;b<fc;b++){var n2=dv.getUint8(off);off+=1;var idx2=[];for(var m=0;m<n2;m++){idx2.push(dv.getUint32(off,le));off+=4;}for(var k2=1;k2<idx2.length-1;k2++)faces.push([idx2[0],idx2[k2],idx2[k2+1]]);}
   }
   if(!faces.length)return null;
   var pa=[];
   faces.forEach(function(f){f.forEach(function(ix){var p=verts[ix]||[0,0,0];pa.push(p[0],p[1],p[2]);});});
   var geo=new THREE.BufferGeometry();
   geo.setAttribute('position',new THREE.Float32BufferAttribute(pa,3));
   geo.computeVertexNormals();
   var mat=new THREE.MeshStandardMaterial({color:new THREE.Color(rec.color||'#26b5dc'),roughness:.55,metalness:.15});
   return new THREE.Mesh(geo,mat);
 }
 function parseGLB(buf,rec){
   var dv=new DataView(buf);
   if(buf.byteLength<20)throw new Error('ملف GLB قصير جدًا.');
   var magic=dv.getUint32(0,true);
   if(magic!==0x46546C67)throw new Error('ليس ملف GLB صالحًا (magic خاطئ).');
   var len=dv.getUint32(8,true);
   var off=12;var json=null;var bin=null;
   while(off+8<=Math.min(len,buf.byteLength)){
     var clen=dv.getUint32(off,true);var ctype=dv.getUint32(off+4,true);
     var chunk=new Uint8Array(buf.slice(off+8,off+8+clen));
     if(ctype===0x4E4F534A)json=JSON.parse(new TextDecoder('utf-8').decode(chunk));
     else if(ctype===0x004E4942)bin=chunk.buffer;
     off+=8+clen;
   }
   if(!json)throw new Error('GLB بلا JSON.');
   var group=new THREE.Group();
   var accCache={};
   function accessorData(idx){
     if(accCache[idx])return accCache[idx];
     var acc=json.accessors[idx];if(!acc)throw new Error('accessor مفقود '+idx);
     var bv=json.bufferViews[acc.bufferView];if(!bv)throw new Error('bufferView مفقود');
     var compSize={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[acc.componentType]||4;
     var nComp={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16}[acc.type]||1;
     var elemSize=compSize*nComp;
     var stride=bv.byteStride||elemSize;
     var base=(bv.byteOffset||0)+(acc.byteOffset||0);
     var view=new DataView(bin);
     var out=new Float32Array(acc.count*nComp);
     for(var i=0;i<acc.count;i++){var o=base+i*stride;for(var c=0;c<nComp;c++){var oo=o+c*compSize;var v=0;
       if(acc.componentType===5126)v=view.getFloat32(oo,true);
       else if(acc.componentType===5125)v=view.getUint32(oo,true);
       else if(acc.componentType===5123)v=view.getUint16(oo,true);
       else if(acc.componentType===5121)v=view.getUint8(oo);
       else if(acc.componentType===5122)v=view.getInt16(oo,true);
       else v=view.getInt8(oo);
       if(acc.normalized){if(acc.componentType===5121)v=v/255;else if(acc.componentType===5123)v=v/65535;else if(acc.componentType===5122)v=v/32767;else if(acc.componentType===5120)v=Math.max(v/127,-1);}
       out[i*nComp+c]=v;}}
     accCache[idx]=out;return out;
   }
   var texCache695={};
   function glbTexture(texInfo){
     if(!texInfo||texInfo.index==null)return null;
     var key=texInfo.index+'_'+(texInfo.texCoord||0);
     if(texCache695[key])return texCache695[key];
     try{
       var texDef=json.textures[texInfo.index];if(!texDef)return null;
       var imgDef=json.images[texDef.source];if(!imgDef)return null;
       var t=null;
       if(imgDef.bufferView!=null){
         var bv=json.bufferViews[imgDef.bufferView];
         var bytes=new Uint8Array(bin,bv.byteOffset||0,bv.byteLength);
         var blob=new Blob([bytes],{type:imgDef.mimeType||'image/png'});
         var url=URL.createObjectURL(blob);
         var im=new Image();
         t=new THREE.Texture(im);
         im.onload=function(){t.needsUpdate=true;};
         im.src=url;
       }else if(imgDef.uri&&imgDef.uri.indexOf('data:')===0){
         var im2=new Image();
         t=new THREE.Texture(im2);
         im2.onload=function(){t.needsUpdate=true;};
         im2.src=imgDef.uri;
       }
       if(t){
         t.encoding=THREE.sRGBEncoding;
         t.wrapS=t.wrapT=THREE.RepeatWrapping;
         t.flipY=false;
         t.anisotropy=8;
         texCache695[key]=t;
       }
       return t;
     }catch(e){return null;}
   }
   function makeMat(mi){
     var mdef=(json.materials&&json.materials[mi])||{};
     var pbr=mdef.pbrMetallicRoughness||{};
     var col=[1,1,1,1];
     if(pbr.baseColorFactor)col=pbr.baseColorFactor;
     var mat=new THREE.MeshStandardMaterial({color:new THREE.Color(col[0],col[1],col[2]),roughness:pbr.roughnessFactor==null?.6:pbr.roughnessFactor,metalness:pbr.metallicFactor==null?.1:pbr.metallicFactor,transparent:col[3]<1,opacity:col[3]});
     if(mdef.doubleSided)mat.side=THREE.DoubleSide;
     if(mdef.alphaMode==='BLEND'){mat.transparent=true;}
     var baseTex=glbTexture(pbr.baseColorTexture);
     if(baseTex)mat.map=baseTex;
     var mrTex=glbTexture(pbr.metallicRoughnessTexture);
     if(mrTex){mat.metalnessMap=mrTex;mat.roughnessMap=mrTex;}
     if(mdef.normalTexture){var nt=glbTexture(mdef.normalTexture);if(nt){nt.encoding=THREE.LinearEncoding;mat.normalMap=nt;mat.normalScale=new THREE.Vector2(1,1);}}
     if(mdef.emissiveTexture){var et=glbTexture(mdef.emissiveTexture);if(et){mat.emissiveMap=et;}}
     if(mdef.emissive){mat.emissive=new THREE.Color(mdef.emissive[0],mdef.emissive[1],mdef.emissive[2]);}
     if(mdef.occlusionTexture){var ot=glbTexture(mdef.occlusionTexture);if(ot){ot.encoding=THREE.LinearEncoding;mat.aoMap=ot;}}
     return mat;
   }
   function buildNode(ni){
     var node=json.nodes[ni];if(!node)return new THREE.Group();
     var g=new THREE.Group();
     if(node.matrix){var mtx=new THREE.Matrix4().fromArray(node.matrix);mtx.decompose(g.position,g.quaternion,g.scale);}
     else{
       if(node.translation)g.position.fromArray(node.translation);
       if(node.rotation){var q=node.rotation;g.quaternion.set(q[0],q[1],q[2],q[3]);}
       if(node.scale)g.scale.fromArray(node.scale);
     }
     if(node.mesh!=null){
       var meshDef=json.meshes[node.mesh];
       (meshDef.primitives||[]).forEach(function(prim){
         var pos=accessorData(prim.attributes.POSITION);
         var nor=prim.attributes.NORMAL!=null?accessorData(prim.attributes.NORMAL):null;
         var uv=prim.attributes.TEXCOORD_0!=null?accessorData(prim.attributes.TEXCOORD_0):null;
         var geo=new THREE.BufferGeometry();
         geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
         if(nor)geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
         if(uv)geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
         if(prim.indices!=null){var idx=accessorData(prim.indices);var ia=[];for(var i2=0;i2<idx.length;i2++)ia.push(Math.round(idx[i2]));geo.setIndex(ia);}
         if(!nor)geo.computeVertexNormals();
         var mesh=new THREE.Mesh(geo,makeMat(prim.material));
         mesh.castShadow=true;mesh.receiveShadow=true;
         g.add(mesh);
       });
     }
     (node.children||[]).forEach(function(ci){g.add(buildNode(ci));});
     return g;
   }
   var scenes=json.scenes||[];
   var rootIdx=json.scene!=null?json.scene:0;
   var sceneDef=scenes[rootIdx]||scenes[0];
   if(sceneDef&&(sceneDef.nodes||[]).length)sceneDef.nodes.forEach(function(ni){group.add(buildNode(ni));});
   else (json.nodes||[]).forEach(function(_,ni){group.add(buildNode(ni));});
   return group;
 }
 function importModelFile(file,targetRec){
   if(!file)return;
   var ext=extOf(file.name);
   if(['glb','stl','obj','ply'].indexOf(ext)<0){toast('الصيغ المدعومة: GLB وSTL وOBJ وPLY');return;}
   if(file.size>80*1024*1024){toast('الملف كبير جدًا (الحد 80MB)');return;}
   var rd=new FileReader();
   rd.onload=function(){
     var dataUrl=String(rd.result||'');
     function applyTo(rec){
       rec.type='model3d';rec.modelSrc=dataUrl;rec.modelName=file.name;
       if(rec.modelScale==null)rec.modelScale=1;
       if(rec.modelCenter==null)rec.modelCenter=1;
       try{commitScene(true);}catch(e){}
       try{inspectorHTML();}catch(e){}
       toast('تم استيراد النموذج: '+file.name);
     }
     if(targetRec){History.snap(true);applyTo(targetRec);}
     else{
       var o=addObject('model3d',{name:file.name.replace(/\.[^.]+$/,''),modelSrc:dataUrl,modelName:file.name,modelScale:1,modelCenter:1,x:0,y:0,z:-3});
       toast('تمت إضافة النموذج: '+file.name);
     }
   };
   rd.onerror=function(){toast('تعذر قراءة الملف');};
   rd.readAsDataURL(file);
 }
 function applyCustomPBR(rec,holder){
   if(!rec||!holder)return;
   function loadTex(src,srgb,cb){if(!src)return;var im=new Image();im.onload=function(){try{var t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=srgb?THREE.sRGBEncoding:THREE.LinearEncoding;t.needsUpdate=true;cb(t);}catch(e){}};im.src=src;}
   var rep=+rec.pbrScale||1;
   holder.traverse(function(n){
     if(!n.isMesh||!n.material)return;
     var mats=Array.isArray(n.material)?n.material:[n.material];
     mats.forEach(function(m){
       if(rec.pbrNormal)loadTex(rec.pbrNormal,false,function(t){t.repeat.set(rep,rep);m.normalMap=t;m.needsUpdate=true;});
       if(rec.pbrMR)loadTex(rec.pbrMR,false,function(t){t.repeat.set(rep,rep);m.metalnessMap=t;m.roughnessMap=t;m.needsUpdate=true;});
       if(rec.pbrEmissive)loadTex(rec.pbrEmissive,true,function(t){t.repeat.set(rep,rep);m.emissiveMap=t;if(m.emissive&&m.emissive.getHex&&m.emissive.getHex()===0)m.emissive.set(0xffffff);m.needsUpdate=true;});
     });
   });
 }
 return {loadModelInto:loadModelInto,importModelFile:importModelFile,parseGLB:parseGLB,parseSTL:parseSTL,parseOBJ:parseOBJ,parsePLY:parsePLY,applyCustomPBR:applyCustomPBR};
})();

add.addEventListener('click',function(){addObject($('#pf69-type').value);});
  var impB=$('#pf69-import-model'),impF=$('#pf69-model-file');if(impB&&impF){impB.addEventListener('click',function(){impF.click();});impF.addEventListener('change',function(){var f=impF.files&&impF.files[0];if(f)PF694.importModelFile(f,null);impF.value='';});}
 var from=$('#pf69-from2d');if(from)from.addEventListener('click',addFrom2D);
 window.PF69AddFrom2D=addFrom2D;
 window.PF69ProductCommit=commitScene;
 window.PF69ProductSelect=function(id){selectedId=id;listHTML();inspectorHTML();};
 var dup=$('#pf69-duplicate');if(dup)dup.addEventListener('click',duplicateSelected);
 var del=$('#pf69-delete');if(del)del.addEventListener('click',deleteSelected);
 var gp=$('#pf69-ai-prompt');if(gp)gp.addEventListener('click',promptText);
 var cp=$('#pf69-ai-copy');if(cp)cp.addEventListener('click',copyPrompt);
 var ap=$('#pf69-ai-apply');if(ap)ap.addEventListener('click',applyAI);var flb=$('#pf69-falcon-lib');if(flb)flb.addEventListener('click',function(){if(window.PF695FalconLibrary)PF695FalconLibrary();});
 var editBtn=$('#pf68bar-obj-edit');if(editBtn)editBtn.addEventListener('click',function(){setDirectEdit(!PF68.editorMode);});
 var duration3d=$('#pf68-duration');if(duration3d)duration3d.addEventListener('change',function(){setProjectDuration(duration3d.value);});
 var pnew=Project.newProject,pload=Project.load;
 Project.newProject=function(){var r=pnew.apply(Project,arguments);setTimeout(function(){selectedId=null;listHTML();inspectorHTML();},80);return r;};
 Project.load=function(){var r=pload.apply(Project,arguments);setTimeout(function(){selectedId=null;listHTML();inspectorHTML();},80);return r;};
 var undo=History.doUndo,redo=History.doRedo;
 History.doUndo=function(){var r=undo.apply(History,arguments);setTimeout(function(){if(State.project&&State.project.scene3d){PF68.productSrcLoaded='';if(PF68.enabled)PF68.build();listHTML();inspectorHTML();}},0);return r;};
 History.doRedo=function(){var r=redo.apply(History,arguments);setTimeout(function(){if(State.project&&State.project.scene3d){PF68.productSrcLoaded='';if(PF68.enabled)PF68.build();listHTML();inspectorHTML();}},0);return r;};
 listHTML();inspectorHTML();
 var btn=document.querySelector('#leftTabs [data-tab="3d"]');if(btn)btn.addEventListener('click',function(){setTimeout(function(){listHTML();inspectorHTML();},40);});
 document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#pf68-apply,#pf68-rebuild,#pf68-dur7,#pf68-pclear'))setTimeout(function(){listHTML();inspectorHTML();},80);});
 console.info('[PF69] Integrated 3D object editor and offline AI JSON bridge ready.');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0);});else setTimeout(boot,0);
	})();
	