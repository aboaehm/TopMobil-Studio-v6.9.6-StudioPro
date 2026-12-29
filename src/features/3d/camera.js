
/* ============================================================
   PrimoFi Studio — PF68 3D Camera Module
   WebGL / Three.js / منظور حقيقي / عمق / مسار كاميرا متواصل
   يُضاف كوحدة لاحقة دون تعديل محرك 2D الأصلي.
   ============================================================ */
(function pf68Module(){
'use strict';
var $=function(s){return document.querySelector(s);};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s));};
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function lerp(a,b,t){return a+(b-a)*t;}
function smooth(t){t=clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);}
function uid2(){return 'p'+Math.random().toString(36).slice(2,9);}
var __gToast=(typeof window!=='undefined')?window.toast:null;
function toast(msg){if(__gToast)return __gToast(msg);var s=$('#status');if(s)s.textContent=msg;}
function setStatus(msg){var s=$('#status');if(s)s.textContent=msg;}

var DUR_MAX=300;

/* ---------- مشاهد افتراضية ---------- */
function P(name,sec,x,y,z){return {id:uid2(),name:name,t:sec/7,x:x,y:y,z:z};}
function L(sec,x,y,z){return {t:sec/7,x:x,y:y,z:z};}

function presetChristmas(){
  return {
    version:1,template:'christmas',fov:62,fovEnd:47,bg:'#0e1d33',
    snowCount:900,snowSpeed:1.1,lampGlow:1.0,doorOpen:5.6/7,doorDur:1.1,
    productScale:1,productLift:0,productSrc:'',
    points:[
      P('فوق صندوق الهدية',0,    0,3.4,7.6),
      P('الغوص للممر',0.65,      0,1.7,4.2),
      P('بجانب المصباح الأيسر',1.6,-1.6,1.6,1.2),
      P('الانعطاف عند الغصن',2.8, 1.7,1.5,-1.8),
      P('بين المصباحين',3.9,     0.2,1.45,-5.2),
      P('الوصول للمنزل',5.0,     0,1.6,-9.6),
      P('عند البابين',5.6,       0,1.5,-11.0),
      P('الدخول البطيء',6.3,     0,1.32,-12.6),
      P('واجهة المنتج',7.0,      0,1.28,-12.7)
    ],
    looks:[
      L(0,0,0.35,3.2),L(0.65,0,0.8,0.4),L(1.6,-0.6,1.0,-2.6),L(2.8,0.4,1.0,-6),
      L(3.9,0,1.1,-9.5),L(5.0,0,1.4,-14.5),L(5.6,0,1.25,-15.6),L(7.0,0,1.02,-15.1)
    ],
    lamps:[{x:-2.3,z:0.8},{x:-2.1,z:-6.2},{x:2.3,z:-7.0},{x:-1.9,z:-10.5},{x:1.9,z:-10.5}],
    house:{x:0,z:-13.5},productPos:{x:0,z:-15.1}
  };
}
function presetPodium(){
  return {
    version:1,template:'podium',fov:55,fovEnd:42,bg:'#101c2c',
    snowCount:0,snowSpeed:1,lampGlow:0.7,doorOpen:0.8,doorDur:1,
    productScale:1,productLift:0,productSrc:'',
    points:[
      P('بداية واسعة',0,3.2,2.4,6.5),P('اقتراب',2.4,1.4,1.8,5.2),
      P('محاذاة',4.6,0,1.5,4.6),P('واجهة المنتج',7.0,0,1.35,4.1)
    ],
    looks:[L(0,0,1.1,-1),L(7.0,0,1.15,-1)],
    lamps:[{x:-3,z:-2},{x:3,z:-2}],house:null,productPos:{x:0,z:-1}
  };
}
function presetNightRoad(){
  var s=presetChristmas();
  s.template='night';s.house=null;s.productPos={x:0,z:-17};s.bg='#0a1424';
  s.points=[
    P('بداية الطريق',0,0,2.6,8),P('النزول للممر',0.7,0,1.6,4.5),
    P('منتصف الطريق',2.6,-0.8,1.5,-2),P('بين الأعمدة',4.4,0.8,1.45,-8),
    P('الاقتراب الأخير',5.8,0,1.4,-12.5),P('المنتج',7.0,0,1.3,-14.2)
  ];
  s.looks=[L(0,0,0.8,0),L(3,0,1,-10),L(7.0,0,1.15,-17)];
  s.lamps=[{x:-2.2,z:2},{x:2.2,z:-2},{x:-2.2,z:-6},{x:2.2,z:-10},{x:-2,z:-14}];
  return s;
}
var PRESETS={christmas:presetChristmas,podium:presetPodium,night:presetNightRoad};

function normalizeScene(s){
  if(!s||typeof s!=='object')return null;
  var d=presetChristmas();
  var out=Object.assign({},d,s);
  out.template=PRESETS[s.template]?s.template:'christmas';
  out.productionStyle=['standard','exploded','holographic','hybrid','isometric'].indexOf(s.productionStyle)>=0?s.productionStyle:'standard';
  out.hideBuiltInProduct=s.hideBuiltInProduct===true;
  out.fov=clamp(+s.fov||d.fov,30,100);out.fovEnd=clamp(+s.fovEnd||d.fovEnd,25,90);
  out.bg=/^#[0-9a-f]{6}$/i.test(String(s.bg||''))?s.bg:d.bg;
  out.bgImage=(typeof s.bgImage==='string'&&/^(data:image\/|blob:|https?:\/\/)/.test(s.bgImage))?s.bgImage:'';
  out.bgImageFit=['cover','contain','stretch'].indexOf(s.bgImageFit)>=0?s.bgImageFit:'cover';
  out.snowCount=clamp(Math.round(+s.snowCount||0),0,4000);
  out.snowSpeed=clamp(+s.snowSpeed==null?1.1:+s.snowSpeed,0,4);
  out.lampGlow=clamp(+s.lampGlow==null?1:+s.lampGlow,0,2.5);
  out.doorOpen=clamp(+s.doorOpen==null?d.doorOpen:+s.doorOpen,0,1);
  out.doorDur=clamp(+s.doorDur||1.1,0.1,5);
  out.productScale=clamp(+s.productScale||1,0.3,3);
  out.productLift=clamp(+s.productLift||0,-0.5,2);
  out.productSrc=(typeof s.productSrc==='string'&&/^(data:image\/|blob:)/.test(s.productSrc))?s.productSrc:'';
  function cleanPts(arr,isLook){
    if(!Array.isArray(arr))return null;
    var r=arr.filter(function(p){return p&&isFinite(+p.x)&&isFinite(+p.y)&&isFinite(+p.z);}).map(function(p,i){
      return {id:p.id||uid2(),name:isLook?'':String(p.name||('نقطة '+(i+1))),t:clamp(+p.t||0,0,1),x:+p.x,y:+p.y,z:+p.z};
    });
    if(r.length<2)return null;
    r.sort(function(a,b){return a.t-b.t;});
    r[0].t=0;r[r.length-1].t=1;
    for(var i=1;i<r.length;i++)if(r[i].t<=r[i-1].t)r[i].t=clamp(r[i-1].t+0.01,0,1);
    return r;
  }
  out.points=cleanPts(s.points,false)||d.points;
  out.looks=cleanPts(s.looks,true)||d.looks;
  out.lamps=Array.isArray(s.lamps)?s.lamps.filter(function(l){return l&&isFinite(+l.x)&&isFinite(+l.z);}).map(function(l){return{x:+l.x,z:+l.z};}).slice(0,12):d.lamps;
  out.house=(s.house&&isFinite(+s.house.x)&&isFinite(+s.house.z))?{x:+s.house.x,z:+s.house.z}:null;
  if(s.productPos&&isFinite(+s.productPos.x)&&isFinite(+s.productPos.z))out.productPos={x:+s.productPos.x,z:+s.productPos.z};
  var allowedTypes=['box','sphere','cylinder','cone','torus','plane','tree','gift','lamp','projectElement','imagePlane','text3d','imageBox','spinVideo','model3d'];
  function clampSpeedSegs(v){if(!Array.isArray(v))return [];var r=v.filter(function(q){return q&&isFinite(+q.t)&&isFinite(+q.speed);}).map(function(q){return{t:clamp(+q.t,0,1),speed:clamp(+q.speed,0.1,8)};});r.sort(function(a,b){return a.t-b.t;});if(r.length&&r[0].t>0)r.unshift({t:0,speed:r[0].speed});return r.slice(0,60);}
  out.speedSegments=clampSpeedSegs(s.speedSegments);
  out.aiImages=(s.aiImages&&typeof s.aiImages==='object')?Object.keys(s.aiImages).slice(0,40).reduce(function(a,k){var v=s.aiImages[k];a[String(k).slice(0,40)]=(typeof v==='string'&&/^(data:image\/|blob:)/.test(v))?v:'';return a;},{}):{};
  out.aiImageSlots=Array.isArray(s.aiImageSlots)?s.aiImageSlots.filter(function(q){return q&&q.slot;}).map(function(q){return{slot:String(q.slot).slice(0,40),label:String(q.label||q.slot).slice(0,60)};}).slice(0,40):[];
  out.durationPinned=false;
  out.objects=(Array.isArray(s.objects)?s.objects:[]).slice(0,100).map(function(o,i){
    if(!o||typeof o!=='object')return null;
    var type=allowedTypes.indexOf(o.type)>=0?o.type:'box';
    function v(k,fb,lo,hi){var n=Number(o[k]);return isFinite(n)?clamp(n,lo,hi):fb;}
    return {id:String(o.id||uid2()).slice(0,48),name:String(o.name||('عنصر 3D '+(i+1))).slice(0,60),type:type,
      x:v('x',0,-100,100),y:v('y',0,-100,100),z:v('z',-3,-100,100),
      rx:v('rx',0,-3600,3600),ry:v('ry',0,-3600,3600),rz:v('rz',0,-3600,3600),
      sx:v('sx',1,.05,20),sy:v('sy',1,.05,20),sz:v('sz',1,.05,20),
      width:v('width',1,.05,20),height:v('height',1,.05,20),depth:v('depth',1.6,.05,20),
      color:/^#[0-9a-f]{6}$/i.test(String(o.color||''))?o.color:'#26b5dc',
      visible:o.visible!==false,sourceElementId:type==='projectElement'?String(o.sourceElementId||'').slice(0,48):'',
      imgSrc:(typeof o.imgSrc==='string'&&/^(data:image\/|blob:)/.test(o.imgSrc))?o.imgSrc:'',aiSlot:String(o.aiSlot||'').slice(0,40),
      faces:(o.faces&&typeof o.faces==='object')?{front:o.faces.front||'',right:o.faces.right||'',back:o.faces.back||'',left:o.faces.left||'',top:o.faces.top||'',bottom:o.faces.bottom||''}:{front:'',right:'',back:'',left:'',top:'',bottom:''},
      faceFlipH:o.faceFlipH===true,videoSrc:(typeof o.videoSrc==='string'&&/^(data:video\/|blob:)/.test(o.videoSrc))?o.videoSrc:'',videoFrames:clamp(Math.round(+o.videoFrames||36),8,360),modelSrc:(typeof o.modelSrc==='string'&&o.modelSrc.indexOf('data:')===0)?o.modelSrc:'',modelName:String(o.modelName||'').slice(0,80),modelScale:v('modelScale',1,0.01,50),modelCenter:v('modelCenter',1,0,1),pbrNormal:(typeof o.pbrNormal==='string'&&/^(data:image\/|blob:)/.test(o.pbrNormal))?o.pbrNormal:'',pbrMR:(typeof o.pbrMR==='string'&&/^(data:image\/|blob:)/.test(o.pbrMR))?o.pbrMR:'',pbrEmissive:(typeof o.pbrEmissive==='string'&&/^(data:image\/|blob:)/.test(o.pbrEmissive))?o.pbrEmissive:'',pbrScale:v('pbrScale',1,0.05,30),
      material:typeof o.material==='string'?o.material:'matte',metalness:v('metalness',0,0,1),roughness:v('roughness',0.55,0.02,1),emissiveIntensity:v('emissiveIntensity',0,0,4),
      fx:typeof o.fx==='string'?o.fx:'none',fxSpeed:v('fxSpeed',1,0,6),fxColor:/^#[0-9a-f]{6}$/i.test(String(o.fxColor||''))?o.fxColor:'#26b5dc',opacity:v('opacity',1,0.05,1),
      flipH:o.flipH===true,flipV:o.flipV===true,imgRot:v('imgRot',0,0,360),text:String(o.text||'').slice(0,80),fontSize:v('fontSize',0.35,0.08,3),
      sourceStart:isFinite(+o.sourceStart)?Math.max(0,+o.sourceStart):0,sourceDuration:isFinite(+o.sourceDuration)?Math.max(.2,+o.sourceDuration):0};
  }).filter(Boolean);
  out.objectEdits={};
  if(s.objectEdits&&typeof s.objectEdits==='object')Object.keys(s.objectEdits).slice(0,100).forEach(function(id){
    var e=s.objectEdits[id];if(!e||typeof e!=='object')return;var z={};
    ['x','y','z'].forEach(function(k){if(isFinite(+e[k]))z[k]=clamp(+e[k],-100,100);});
    ['rx','ry','rz'].forEach(function(k){if(isFinite(+e[k]))z[k]=clamp(+e[k],-3600,3600);});
    ['sx','sy','sz'].forEach(function(k){if(isFinite(+e[k]))z[k]=clamp(+e[k],.05,20);});
    if(typeof e.visible==='boolean')z.visible=e.visible;
    if(typeof e.material==='string')z.material=e.material; if(typeof e.fx==='string')z.fx=e.fx;
    if(isFinite(+e.metalness))z.metalness=clamp(+e.metalness,0,1); if(isFinite(+e.roughness))z.roughness=clamp(+e.roughness,0.02,1);
    if(isFinite(+e.emissiveIntensity))z.emissiveIntensity=clamp(+e.emissiveIntensity,0,4); if(isFinite(+e.opacity))z.opacity=clamp(+e.opacity,0.05,1);
    if(typeof e.flipH==='boolean')z.flipH=e.flipH; if(typeof e.flipV==='boolean')z.flipV=e.flipV; if(isFinite(+e.imgRot))z.imgRot=clamp(+e.imgRot,0,360);
    out.objectEdits[String(id).slice(0,48)]=z;
  });
  return out;
} 

/* ---------- عينة زمنية على منحنى ---------- */
function sampleTimed(curve,times,u){
  var n=times.length;
  if(u<=0)return curve.getPoint(0);
  if(u>=1)return curve.getPoint(1);
  var i=0;
  while(i<n-2&&u>times[i+1])i++;
  var t0=times[i],t1=times[i+1];
  var local=t1>t0?(u-t0)/(t1-t0):0;
  local=lerp(local,smooth(local),0.45);
  return curve.getPoint(clamp((i+local)/(n-1),0,1));
}

/* ---------- صورة منتج افتراضية ---------- */
function defaultProductTexture(){
  var c=document.createElement('canvas');c.width=512;c.height=640;
  var x=c.getContext('2d');
  x.fillStyle='#ffffff';x.fillRect(0,0,512,640);
  x.strokeStyle='#092b55';x.lineWidth=10;x.strokeRect(14,14,484,612);
  x.fillStyle='#092b55';x.font='bold 64px Tahoma,Arial';x.textAlign='center';
  x.fillText('PrimoFi',256,120);
  x.fillStyle='#087fbd';x.font='bold 34px Tahoma,Arial';
  x.fillText('CAT6',256,172);
  x.fillStyle='#0b3455';
  x.beginPath();x.ellipse(256,330,150,78,0,0,Math.PI*2);x.fill();
  x.fillStyle='#26b5dc';
  x.beginPath();x.ellipse(256,318,150,72,0,Math.PI,Math.PI*2);x.fill();
  x.strokeStyle='#26b5dc';x.lineWidth=7;
  for(var i=0;i<3;i++){x.beginPath();x.arc(256,300,52+i*30,Math.PI*1.15,Math.PI*1.85);x.stroke();}
  x.fillStyle='#092b55';
  for(var j=-2;j<=2;j++)x.fillRect(256+j*44-9,470,18,54);
  x.fillRect(150,524,212,14);
  x.font='26px Tahoma,Arial';x.fillStyle='#5b7b96';
  x.fillText('4G LTE ROUTER',256,592);
  var tex=new THREE.CanvasTexture(c);
  tex.encoding=THREE.sRGBEncoding;
  return tex;
}
function radialTexture(inner,outer){
  var c=document.createElement('canvas');c.width=c.height=128;
  var x=c.getContext('2d');
  var g=x.createRadialGradient(64,64,2,64,64,62);
  g.addColorStop(0,inner);g.addColorStop(1,outer);
  x.fillStyle=g;x.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(c);
}

/* ---------- الوحدة ---------- */
var PF68={
  enabled:false,ready:false,failed:false,
  renderer:null,scene:null,camera:null,builtFor:null,
  pathCurve:null,lookCurve:null,anim:null,productTex:null,productSrcLoaded:'',
  lastT:-1,raf:null,exporting:false,

  scene3d:function(){
    var p=(typeof State!=='undefined'&&State.project)?State.project:null;
    if(!p)return presetChristmas();
    if(!p.scene3d){p.scene3d=presetChristmas();}
    return p.scene3d;
  },
  ensureScene:function(){
    var p=State.project;if(!p)return null;
    var n=normalizeScene(p.scene3d);
    p.scene3d=n||presetChristmas();
    return p.scene3d;
  },

  initGL:function(){
    if(this.renderer)return true;
    if(typeof THREE==='undefined'){this.failed=true;return false;}
    var stage=$('#stage');if(!stage)return false;
    var cv=document.getElementById('pf68gl');
    if(!cv){cv=document.createElement('canvas');cv.id='pf68gl';stage.appendChild(cv);}
    try{
      this.renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
    }catch(e){
      this.failed=true;
      if(typeof toast==='function')toast('WebGL غير متاح في هذا المتصفح');
      return false;
    }
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding=THREE.sRGBEncoding;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.08;
    this.camera=new THREE.PerspectiveCamera(62,9/16,0.08,140);
    this.resize();
    return true;
  },
  resize:function(){
    if(!this.renderer||!State.project)return;
    var p=State.project;
    this.renderer.setSize(Math.max(2,p.width),Math.max(2,p.height),false);
    if(this.camera){this.camera.aspect=p.width/p.height;this.camera.updateProjectionMatrix();}
  },

  loadProductTexture:function(cb){
    var s=this.scene3d();
    var src=s.productSrc||'';
    if(src===this.productSrcLoaded&&this.productTex){if(cb)cb();return;}
    if(!src){this.productTex=defaultProductTexture();this.productSrcLoaded='';if(cb)cb();return;}
    var loader=new THREE.TextureLoader();
    loader.load(src,function(tex){
      tex.encoding=THREE.sRGBEncoding;
      tex.anisotropy=4;
      PF68.productTex=tex;PF68.productSrcLoaded=src;
      if(cb)cb();
    },undefined,function(){
      PF68.productTex=defaultProductTexture();PF68.productSrcLoaded=src;
      if(cb)cb();
    });
  },

  build:function(){
    var s=this.ensureScene();if(!s||!this.renderer)return;
    var key=JSON.stringify(s)+ '|'+(s.productSrc===this.productSrcLoaded?'texok':'texnew');
    this.loadProductTexture(function(){ PF68.buildNow(s); });
    this.builtFor=key;
  },
  buildNow:function(s){
    var T=THREE;
    var scene=new T.Scene();
    scene.background=new T.Color(s.bg);
    scene.fog=new T.Fog(new T.Color(s.bg),16,44);
    var anim={lamps:[],twinkles:[],snow:null,snowData:null,doors:[],product:null,spot:null,editables:[],projectElements:[]};

    function mat(color,rough,metal){return new T.MeshStandardMaterial({color:color,roughness:rough==null?0.85:rough,metalness:metal||0});}
    function registerEditable(id,name,obj){
      obj.userData=obj.userData||{};obj.userData.pf68EditorId=id;
      var ed=(s.objectEdits||{})[id];
      if(ed){
        ['x','y','z'].forEach(function(k){if(ed[k]!=null)obj.position[k]=+ed[k];});
        ['rx','ry','rz'].forEach(function(k){if(ed[k]!=null)obj.rotation[k]=(+ed[k])*Math.PI/180;});
        ['sx','sy','sz'].forEach(function(k){if(ed[k]!=null)obj.scale[k]=+ed[k];});
        if(typeof ed.visible==='boolean')obj.visible=ed.visible;
      }
      anim.editables.push({id:id,name:name,obj:obj});return obj;
    }
    function projectElementTexture(id){
      var el=(State.project.elements||[]).find(function(e){return e.id===id;});
      if(!el||typeof Scene==='undefined')return null;
      var bw=Math.max(1,+el.w||240),bh=Math.max(1,+el.h||120);
      var w=Math.max(64,Math.min(1024,Math.round(bw))),h=Math.max(64,Math.min(1024,Math.round(bh)));
      var cv=document.createElement('canvas');cv.width=w;cv.height=h;
      var cx=cv.getContext('2d');
      var tx=new T.CanvasTexture(cv);tx.encoding=T.sRGBEncoding;tx.anisotropy=4;
      var rec={sourceId:id,canvas:cv,ctx:cx,texture:tx,root:null,mesh:null,lastT:-999,baseW:bw,baseH:bh,object:null};
      anim.projectElements.push(rec);return rec;
    }
    PF68.paintProjectElement=function(rec,t){
      var el=(State.project.elements||[]).find(function(e){return e.id===rec.sourceId;}),o=rec.object;
      if(!el){if(rec.root)rec.root.visible=false;return;}
      var active=el.visible!==false&&t>=Math.max(0,+el.start||0)-1e-4&&t<=(+el.start||0)+Math.max(.2,+el.duration||0)+1e-4;
      if(rec.root)rec.root.visible=active&&(!o||o.visible!==false);
      if(Math.abs(t-rec.lastT)<1/30)return;
      rec.lastT=t;
      var ctx=rec.ctx,cv=rec.canvas,w=Math.max(1,+el.w||rec.baseW),h=Math.max(1,+el.h||rec.baseH);
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
      if(!active){rec.texture.needsUpdate=true;return;}
      var st=Scene.stateFor(el,t);if(st.opacity<=0.002){rec.texture.needsUpdate=true;return;}
      ctx.save();ctx.scale(cv.width/w,cv.height/h);ctx.globalAlpha=clamp(st.opacity,0,1);
      var cx=st.w/2+st.dx,cy=st.h/2+st.dy;
      ctx.translate(cx,cy);ctx.rotate((st.rot||0)*Math.PI/180);ctx.scale(st.scale*(st.sx==null?1:st.sx),st.scale);ctx.translate(-st.w/2,-st.h/2);
      if(st.blur>0)ctx.filter='blur('+st.blur+'px)';
      var q=Object.assign({},el,{x:0,y:0});
      try{
        if(el.type==='text')Scene.drawText(ctx,q);
        else if(el.type==='shape')Scene.drawShape(ctx,q);
        else if(el.type==='image')Scene.drawImage(ctx,q);
        else if(el.type==='fx')FX.draw(ctx,q,t);
        else if(el.type==='video'&&el.src&&typeof getVideoObj==='function'){
          var vo=getVideoObj(el.src),localT=Math.max(0,t-(+el.start||0)+(+el.trimStart||0));
          if(vo&&vo.ready){if(Math.abs((vo.video.currentTime||0)-localT)>0.08)try{vo.video.currentTime=localT;}catch(e){}ctx.drawImage(vo.video,0,0,w,h);}
        }
      }catch(e){}
      ctx.restore();
      if(rec.mesh){rec.mesh.scale.set(w/rec.baseW,h/rec.baseH,1);}
      rec.texture.needsUpdate=true;
    };
    function makeEditorObject(o){
      var g=new T.Group(),m=mat(o.color,0.55,0.12),white=mat(0xf4f7fb,0.9,0),gold=mat(0xd9a441,0.35,0.55);
      function mesh(geo,material,x,y,z){var a=new T.Mesh(geo,material);a.position.set(x||0,y||0,z||0);a.castShadow=true;a.receiveShadow=true;g.add(a);return a;}
      if(o.type==='sphere')mesh(new T.SphereGeometry(.5,24,18),m,0,.5,0);
      else if(o.type==='cylinder')mesh(new T.CylinderGeometry(.42,.5,1,24),m,0,.5,0);
      else if(o.type==='cone')mesh(new T.ConeGeometry(.55,1,24),m,0,.5,0);
      else if(o.type==='torus'){var ring=mesh(new T.TorusGeometry(.42,.12,14,36),m,0,.55,0);ring.rotation.x=Math.PI/2;}
      else if(o.type==='plane'){
        var plane=mesh(new T.PlaneGeometry(o.width,o.height),new T.MeshStandardMaterial({color:o.color,roughness:.65,side:T.DoubleSide}),0,o.height/2,0);plane.castShadow=false;
      }else if(o.type==='gift'){
        mesh(new T.BoxGeometry(.9,.7,.9),m,0,.35,0);mesh(new T.BoxGeometry(.12,.73,.92),gold,0,.36,0);mesh(new T.BoxGeometry(.92,.73,.12),gold,0,.36,0);mesh(new T.BoxGeometry(1,.13,1),white,0,.77,0);
      }else if(o.type==='tree'){
        mesh(new T.CylinderGeometry(.08,.14,.62,10),mat(0x65432f,.9,0),0,.31,0);
        for(var i=0;i<3;i++){var c=mesh(new T.ConeGeometry(.55-i*.12,.88,18),mat(i%2?0x24613c:0x1c5034,.9,0),0,.65+i*.48,0);}
        mesh(new T.OctahedronGeometry(.16),gold,0,2.15,0);
      }else if(o.type==='lamp'){
        mesh(new T.CylinderGeometry(.045,.07,1.8,12),mat(0x27313d,.55,.4),0,.9,0);
        mesh(new T.ConeGeometry(.34,.24,16),mat(0x27313d,.55,.4),0,1.95,0);
        mesh(new T.SphereGeometry(.14,18,14),new T.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:1.8}),0,1.77,0);
      }else if(o.type==='projectElement'){
        var rec=projectElementTexture(o.sourceElementId),source=(State.project.elements||[]).find(function(e){return e.id===o.sourceElementId;});
        var aspect=source?Math.max(.2,Math.min(5,(+source.w||1)/(+source.h||1))):1;
        var w=o.width||1,h=o.height||Math.max(.25,w/aspect);
        var surface=mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:rec?rec.texture:null,color:rec?0xffffff:o.color,transparent:true,side:T.DoubleSide}),0,h/2,0);surface.castShadow=false;
        if(rec){rec.root=g;rec.mesh=surface;rec.object=o;}
      }else if(o.type==='imagePlane'||o.type==='text3d'){
        var iw2=(o.type==='text3d')?Math.max(.6,(o.width||2)):Math.max(.2,(o.width||1.6)),ih2=(o.type==='text3d')?Math.max(.3,(o.height||.6)):Math.max(.2,(o.height||1.2));
        var cv=document.createElement('canvas');var cw=512,ch=Math.max(64,Math.round(512*ih2/Math.max(.1,iw2)));cv.width=cw;cv.height=Math.min(1024,ch);
        var cx2=cv.getContext('2d');cx2.clearRect(0,0,cv.width,cv.height);
        function drawImgPlane(){
          var im=o._imgObj;
          if(o.type==='text3d'){cx2.clearRect(0,0,cv.width,cv.height);cx2.font='900 '+Math.round((+o.fontSize||.35)*180)+'px Tahoma, Arial';cx2.textAlign='center';cx2.textBaseline='middle';cx2.fillStyle=o.color||'#ffffff';cx2.fillText(String(o.text||o.name||'نص'),cv.width/2,cv.height/2);}
          else if(im&&im.complete&&im.naturalWidth){cx2.save();cx2.translate(cv.width/2,cv.height/2);var rr=((+o.imgRot||0)%360+360)%360;if(rr)cx2.rotate(rr*Math.PI/180);cx2.scale(o.flipH?-1:1,o.flipV?-1:1);cx2.drawImage(im,-cv.width/2,-cv.height/2,cv.width,cv.height);cx2.restore();}
        }
        drawImgPlane();
        var tex2=new T.CanvasTexture(cv);tex2.encoding=T.sRGBEncoding;tex2.anisotropy=8;
        var mat2=new T.MeshBasicMaterial({map:tex2,transparent:true,side:T.DoubleSide,opacity:o.opacity==null?1:+o.opacity});
        if(o.type==='imagePlane'&&o.fx&&o.fx!=='none'){mat2=new T.MeshStandardMaterial({map:tex2,transparent:true,side:T.DoubleSide,roughness:.5,metalness:.1,emissive:0xffffff,emissiveMap:tex2,emissiveIntensity:.35,opacity:o.opacity==null?1:+o.opacity});}
        var surf=mesh(new T.PlaneGeometry(iw2,ih2),mat2,0,ih2/2,0);surf.castShadow=false;
        g.userData.pf69Redraw=function(){drawImgPlane();tex2.needsUpdate=true;};
        if(o.type==='imagePlane'&&o.imgSrc&&typeof Image!=='undefined'){var im2=new Image();im2.onload=function(){o._imgObj=im2;if(g.userData.pf69Redraw)g.userData.pf69Redraw();};im2.src=o.imgSrc;}
       }else if(o.type==='imageBox'){
        var bw2=Math.max(.2,o.width||1.6),bh2=Math.max(.2,o.height||1.2),bd2=Math.max(.2,o.depth||bw2);
        var faceDefs=[
          {k:'right',rx:0,ry:Math.PI/2,x:bd2/2,y:0,z:0},
          {k:'left',rx:0,ry:-Math.PI/2,x:-bd2/2,y:0,z:0},
          {k:'top',rx:-Math.PI/2,ry:0,x:0,y:bh2/2,z:0},
          {k:'bottom',rx:Math.PI/2,ry:0,x:0,y:-bh2/2,z:0},
          {k:'front',rx:0,ry:0,x:0,y:0,z:bd2/2},
          {k:'back',rx:0,ry:Math.PI,x:0,y:0,z:-bd2/2}];
        var boxGroup=new T.Group();boxGroup.position.y=bh2/2;boxGroup.userData.pf69ImageBox=true;boxGroup.userData.pf69Object=o;g.add(boxGroup);
        var baseCol=new T.Color(o.color||'#26b5dc');
        faceDefs.forEach(function(fd){
          var src=(o.faces&&o.faces[fd.k])||o.imgSrc||'';
          var fm=new T.MeshBasicMaterial({color:src?0xffffff:baseCol,side:T.FrontSide});
          var fgeo;
          if(fd.k==='top'||fd.k==='bottom')fgeo=new T.PlaneGeometry(bw2,bd2);
          else fgeo=new T.PlaneGeometry(fd.k==='front'||fd.k==='back'?bw2:bd2,bh2);
          var fmesh=new T.Mesh(fgeo,fm);
          fmesh.position.set(fd.x,fd.y,fd.z);fmesh.rotation.set(fd.rx,fd.ry,0);
          if(o.faceFlipH){fmesh.scale.x=-1;}
          boxGroup.add(fmesh);
          if(src){(function(fmesh2,src2){var im3=new Image();im3.onload=function(){try{var tx3=new T.CanvasTexture(im3);tx3.encoding=T.sRGBEncoding;tx3.anisotropy=8;fmesh2.material.map=tx3;fmesh2.material.color.set(0xffffff);fmesh2.material.needsUpdate=true;}catch(e){}};im3.src=src2;})(fmesh,src);}
        });
        g.userData.pf69ImageBox=true;
      }else if(o.type==='spinVideo'){
        var sw2=Math.max(.4,o.width||1.8),sh2=Math.max(.3,o.height||1.35);
        var sv=document.createElement('video');sv.muted=true;sv.loop=true;sv.playsInline=true;sv.preload='auto';sv.crossOrigin='anonymous';
        if(o.videoSrc)sv.src=o.videoSrc;
        var stex=new T.VideoTexture(sv);stex.minFilter=T.LinearFilter;stex.generateMipmaps=false;
        var smat=new T.MeshBasicMaterial({map:stex,transparent:true,side:T.DoubleSide});
        var smesh=mesh(new T.PlaneGeometry(sw2,sh2),smat,0,sh2/2,0);smesh.castShadow=false;
        g.userData.pf69Video=sv;
        try{var pr=sv.play();if(pr&&pr.catch)pr.catch(function(){sv.pause();});}catch(e){}
      }else if(o.type==='model3d'){
        var mholder=new T.Group();g.add(mholder);
        g.userData.pf69ModelHolder=mholder;g.userData.pf69ModelObj=o;
        if(o.modelSrc){try{PF694.loadModelInto(o,mholder);PF694.applyCustomPBR(o,mholder);}catch(e){}}
        else{mesh(new T.BoxGeometry(1,1,1),m,0,.5,0);}
      }else mesh(new T.BoxGeometry(1,1,1),m,0,.5,0);
      /* خامات وتأثيرات العنصر */
      (function applyMaterialFx(){
        var kind=o.material||'matte';
        g.traverse(function(mm){
          if(!mm.isMesh||!mm.material||!mm.material.color)return;
          var mt=mm.material;
          if(mt.map&&(o.type==='imagePlane'||o.type==='imageBox'||o.type==='spinVideo'||o.type==='model3d'))return;
          if(kind==='metal'){mt.metalness=Math.max(mt.metalness||0,.85);mt.roughness=Math.min(mt.roughness==null?.55:mt.roughness,.28);}
          else if(kind==='glossy'){mt.metalness=.08;mt.roughness=.16;}
          else if(kind==='neon'){mt.metalness=.1;mt.roughness=.3;if(mt.emissive){mt.emissive.set(o.color);mt.emissiveIntensity=Math.max(mt.emissiveIntensity||0,.9);}}
          else if(kind==='glass'){mt.transparent=true;mt.opacity=Math.min(mt.opacity==null?1:mt.opacity,.45);mt.roughness=.08;mt.metalness=.15;}
          else if(kind==='gold'){mt.metalness=.95;mt.roughness=.22;if(!mt.map)mt.color.set('#d9a441');}
          else if(kind==='crystal'){mt.transparent=true;mt.opacity=.6;mt.roughness=.05;mt.metalness=.4;if(mt.emissive){mt.emissive.set(o.color);mt.emissiveIntensity=.35;}}
          if(isFinite(+o.metalness)&&kind==='matte')mt.metalness=+o.metalness;
          if(isFinite(+o.roughness)&&kind==='matte')mt.roughness=+o.roughness;
          if(isFinite(+o.emissiveIntensity)&&+o.emissiveIntensity>0&&mt.emissive){mt.emissive.set(o.fxColor||o.color);mt.emissiveIntensity=+o.emissiveIntensity;}
          if(isFinite(+o.opacity)&&+o.opacity<1){mt.transparent=true;mt.opacity=+o.opacity;}
        });
        if(o.fx&&o.fx!=='none'&&o.type!=='projectElement'){
          var glowTex2=radialTexture('rgba(255,255,255,0.9)','rgba(255,255,255,0)');
          var spr=new T.Sprite(new T.SpriteMaterial({map:glowTex2,color:new T.Color(o.fxColor||'#26b5dc'),transparent:true,opacity:.55,depthWrite:false}));
          spr.scale.set(2.6,2.6,1);spr.position.y=.8;g.add(spr);g.userData.pf69FxSprite=spr;
          if(o.fx==='orbit'){for(var oi=0;oi<3;oi++){var orb=new T.Mesh(new T.SphereGeometry(.07,10,8),new T.MeshBasicMaterial({color:o.fxColor||'#26b5dc'}));orb.position.set(Math.cos(oi*2.1)*1.1,.8,Math.sin(oi*2.1)*1.1);g.add(orb);}}
          if(o.fx==='ring'){var rg=new T.Mesh(new T.TorusGeometry(1.05,.035,10,48),new T.MeshBasicMaterial({color:o.fxColor||'#26b5dc',transparent:true,opacity:.8}));rg.rotation.x=Math.PI/2;rg.position.y=.55;g.add(rg);}
        }
      })();
      g.position.set(o.x,o.y,o.z);g.rotation.set(o.rx*Math.PI/180,o.ry*Math.PI/180,o.rz*Math.PI/180);g.scale.set(o.sx,o.sy,o.sz);g.visible=o.visible!==false;
      return g;
    }
    function seededRand(seed){var a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

    /* الإضاءة العامة */
    scene.add(new T.HemisphereLight(0xbdd7ee,0x2a3340,0.38));
    var moon=new T.DirectionalLight(0xdcecfb,0.45);
    moon.position.set(8,16,6);moon.castShadow=true;
    moon.shadow.mapSize.set(2048,2048);
    moon.shadow.camera.left=-22;moon.shadow.camera.right=22;
    moon.shadow.camera.top=22;moon.shadow.camera.bottom=-26;
    moon.shadow.camera.far=60;moon.shadow.bias=-0.0004;
    scene.add(moon);

    /* الأرض الثلجية */
    var ground=new T.Mesh(new T.PlaneGeometry(70,80),mat(0xd0deeb,1));
    ground.rotation.x=-Math.PI/2;ground.position.set(0,0,-8);ground.receiveShadow=true;
    scene.add(ground);registerEditable('builtin:ground','الأرض الثلجية',ground);

    /* منحنيات الكاميرا */
    var pts=s.points.map(function(p){return new T.Vector3(p.x,p.y,p.z);});
    var pathCurve=new T.CatmullRomCurve3(pts,false,'catmullrom',0.35);
    var lpts=s.looks.map(function(p){return new T.Vector3(p.x,p.y,p.z);});
    var lookCurve=new T.CatmullRomCurve3(lpts,false,'catmullrom',0.35);
    this.pathCurve=pathCurve;this.lookCurve=lookCurve;

    /* الممر المرصوف بالحصى على امتداد المسار */
    var stoneGeo=new T.CylinderGeometry(0.42,0.48,0.13,7);
    var stoneMats=[mat(0x76879a,0.95),mat(0x66788c,0.95),mat(0x8496a8,0.95)];
    var snowMat=mat(0xf4f9fd,1);
    var rnd=seededRand(12345);
    var pathGroup=new T.Group();
    var pathPts=pathCurve.getSpacedPoints(90);
    for(var i=0;i<pathPts.length;i++){
      var p=pathPts[i],q=pathPts[Math.min(i+1,pathPts.length-1)];
      var dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz)||1;
      var px=-dz/len,pz=dx/len;
      for(var k=-1;k<=1;k++){
        if(rnd()<0.12)continue;
        var st=new T.Mesh(stoneGeo,stoneMats[Math.floor(rnd()*3)]);
        var off=k*0.62+(rnd()-0.5)*0.16;
        st.position.set(p.x+px*off+(rnd()-0.5)*0.1,0.06,p.z+pz*off+(rnd()-0.5)*0.1);
        st.rotation.y=rnd()*Math.PI;
        var sc=0.8+rnd()*0.5;st.scale.set(sc,1,sc*(0.75+rnd()*0.4));
        st.receiveShadow=true;st.castShadow=false;
        pathGroup.add(st);
        if(rnd()<0.38){
          var sn=new T.Mesh(stoneGeo,snowMat);
          sn.position.set(st.position.x,0.12,st.position.z);
          sn.scale.set(sc*0.66,0.3,sc*0.5);
          sn.rotation.y=st.rotation.y;sn.receiveShadow=true;
          pathGroup.add(sn);
        }
      }
    }
    scene.add(pathGroup);registerEditable('builtin:path','الممر المرصوف بالحصى والثلج',pathGroup);

    /* صندوق الهدية الأحمر نصف المفتوح عند البداية */
    var gift=new T.Group();
    var gBody=new T.Mesh(new T.BoxGeometry(1.15,0.62,1.15),mat(0xb3232a,0.55));
    gBody.position.y=0.31;gBody.castShadow=true;gBody.receiveShadow=true;gift.add(gBody);
    var ribbonM=mat(0xd9a441,0.35,0.65);
    var r1=new T.Mesh(new T.BoxGeometry(1.19,0.64,0.2),ribbonM);r1.position.y=0.31;gift.add(r1);
    var r2=new T.Mesh(new T.BoxGeometry(0.2,0.64,1.19),ribbonM);r2.position.y=0.31;gift.add(r2);
    var lidPivot=new T.Group();lidPivot.position.set(-0.57,0.62,0);
    var lid=new T.Mesh(new T.BoxGeometry(1.2,0.16,1.2),mat(0xc62b33,0.5));
    lid.position.x=0.6;lid.castShadow=true;lidPivot.add(lid);
    var lidR=new T.Mesh(new T.BoxGeometry(0.2,0.18,1.22),ribbonM);lidR.position.set(0.6,0.01,0);lidPivot.add(lidR);
    lidPivot.rotation.z=0.6;gift.add(lidPivot);
    var glowIn=new T.Mesh(new T.PlaneGeometry(0.9,0.9),new T.MeshBasicMaterial({color:0xffd98a}));
    glowIn.rotation.x=-Math.PI/2;glowIn.position.y=0.63;gift.add(glowIn);
    gift.position.set(-0.95,0,2.75);gift.rotation.y=0.4;gift.scale.setScalar(0.92);
    scene.add(gift);registerEditable('builtin:gift','صندوق الهدية الأحمر',gift);
    var giftLight=new T.PointLight(0xffc46b,0.7,5,2);giftLight.position.set(-0.95,1.0,2.75);scene.add(giftLight);

    /* المصابيح */
    var glowTex=radialTexture('rgba(255,214,140,0.95)','rgba(255,214,140,0)');
    var lampIndex=0;
    function lamp(x,z,h){
      var g=new T.Group();
      var pole=new T.Mesh(new T.CylinderGeometry(0.05,0.07,h,10),mat(0x27313d,0.6,0.4));
      pole.position.y=h/2;pole.castShadow=true;g.add(pole);
      var cap=new T.Mesh(new T.ConeGeometry(0.34,0.26,12),mat(0x27313d,0.6,0.4));
      cap.position.y=h+0.34;cap.castShadow=true;g.add(cap);
      var snowCap=new T.Mesh(new T.ConeGeometry(0.3,0.16,12),snowMat);
      snowCap.position.y=h+0.46;g.add(snowCap);
      var bulbMat=new T.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:2.2,roughness:0.4});
      var bulb=new T.Mesh(new T.SphereGeometry(0.17,18,14),bulbMat);
      bulb.position.y=h+0.12;g.add(bulb);
      var spr=new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,opacity:0.75,depthWrite:false}));
      spr.scale.set(1.7,1.7,1);spr.position.y=h+0.12;g.add(spr);
      var li=new T.PointLight(0xffc46b,1.15*s.lampGlow,9,2);
      li.position.y=h+0.12;g.add(li);
      g.position.set(x,0,z);
      scene.add(g);registerEditable('builtin:lamp-'+lampIndex,'مصباح '+(lampIndex+1),g);lampIndex++;
      anim.lamps.push({light:li,bulb:bulbMat,spr:spr,phase:rnd()*10});
    }
    s.lamps.forEach(function(l){lamp(l.x,l.z,2.1);});

    /* غصن تنوب مع طرد أحمر */
    function pine(x,z,scale,big,editorId){
      var g=new T.Group();
      var trunk=new T.Mesh(new T.CylinderGeometry(0.12*scale,0.18*scale,1.1*scale,10),mat(0x5a4230,0.95));
      trunk.position.y=0.55*scale;trunk.castShadow=true;g.add(trunk);
      var greens=[0x1f5138,0x27633f,0x1a4630];
      var tiers=big?4:3;
      for(var i=0;i<tiers;i++){
        var r=(1.5-i*0.3)*scale,h=(1.5-i*0.12)*scale;
        var cone=new T.Mesh(new T.ConeGeometry(r,h,14),mat(greens[i%3],0.95));
        cone.position.y=(1.0+i*0.78)*scale+h/2-0.4*scale;
        cone.castShadow=true;g.add(cone);
        var sc2=new T.Mesh(new T.ConeGeometry(r*0.92,h*0.3,14),snowMat);
        sc2.position.y=cone.position.y+h*0.28;g.add(sc2);
      }
      var topY=(big?4.1:3.1)*scale;
      if(big){
        var star=new T.Mesh(new T.OctahedronGeometry(0.3),new T.MeshStandardMaterial({color:0xffd76a,emissive:0xffb52e,emissiveIntensity:1.6,roughness:0.3,metalness:0.6}));
        star.position.y=topY+0.35;star.castShadow=true;g.add(star);
        anim.twinkles.push({mat:star.material,phase:1.3,base:1.6,amp:0.7});
        var baubleCols=[0xc62b33,0xd9a441,0x3f8fd2,0xe8f2f8];
        for(var b=0;b<26;b++){
          var ang=rnd()*Math.PI*2,tierY=0.9+rnd()*2.6,rr=(1.55-(tierY-0.9)*0.34)*scale*(0.55+rnd()*0.45);
          var bm=new T.MeshStandardMaterial({color:baubleCols[b%4],emissive:baubleCols[b%4],emissiveIntensity:0.25,roughness:0.3,metalness:0.35});
          var ba=new T.Mesh(new T.SphereGeometry(0.09*scale,12,10),bm);
          ba.position.set(Math.cos(ang)*rr,tierY*scale,Math.sin(ang)*rr);
          g.add(ba);
          anim.twinkles.push({mat:bm,phase:rnd()*10,base:0.25,amp:0.35});
        }
      }
      g.position.set(x,0,z);
      scene.add(g);if(editorId)registerEditable(editorId,big?'شجرة عيد الميلاد الداخلية':'شجرة التنوب الجانبية',g);
      return g;
    }
    if(s.template==='christmas'){
      pine(2.6,-2.3,0.85,false,'builtin:pine-road');
      var parcel=new T.Group();
      var pb=new T.Mesh(new T.BoxGeometry(0.62,0.45,0.62),mat(0xb3232a,0.55));
      pb.position.y=0.23;pb.castShadow=true;parcel.add(pb);
      var pr1=new T.Mesh(new T.BoxGeometry(0.65,0.47,0.13),ribbonM);pr1.position.y=0.23;parcel.add(pr1);
      var pr2=new T.Mesh(new T.BoxGeometry(0.13,0.47,0.65),ribbonM);pr2.position.y=0.23;parcel.add(pr2);
      var plid=new T.Mesh(new T.BoxGeometry(0.68,0.1,0.68),mat(0xc62b33,0.5));
      plid.position.y=0.5;plid.castShadow=true;parcel.add(plid);
      parcel.position.set(2.15,0,-1.55);parcel.rotation.y=0.5;
      scene.add(parcel);registerEditable('builtin:parcel','الطرد الأحمر',parcel);
    }

    /* المنزل بأبواب مزدوجة */
    if(s.house){
      var hx=s.house.x,hz=s.house.z;
      var house=new T.Group();
      var wallM=mat(0xe9dcc4,0.9),woodM=mat(0x7a5233,0.8),roofM=mat(0x8e3436,0.8);
      var W=7,H=3.5,D=4.6,front=D/2;
      function wall(w,h,d,x,y,z,m){var ms=new T.Mesh(new T.BoxGeometry(w,h,d),m||wallM);ms.position.set(x,y,z);ms.castShadow=true;ms.receiveShadow=true;house.add(ms);return ms;}
      /* الواجهة حول فتحة الباب (عرض 1.7 ارتفاع 2.3) */
      wall((W-1.7)/2,H,0.3,-(0.85+(W-1.7)/4),H/2,front);
      wall((W-1.7)/2,H,0.3,(0.85+(W-1.7)/4),H/2,front);
      wall(1.7,H-2.3,0.3,0,2.3+(H-2.3)/2,front);
      wall(0.3,H,D,-W/2,H/2,0);wall(0.3,H,D,W/2,H/2,0);
      wall(W,H,0.3,0,H/2,-front);
      var floor=new T.Mesh(new T.BoxGeometry(W,0.12,D),woodM);
      floor.position.y=0.06;floor.receiveShadow=true;house.add(floor);
      var roofShape=new T.Shape();
      roofShape.moveTo(-(W/2+0.55),0);roofShape.lineTo(W/2+0.55,0);roofShape.lineTo(0,2.1);roofShape.closePath();
      var roofGeo=new T.ExtrudeGeometry(roofShape,{depth:D+1.0,bevelEnabled:false});
      var roof=new T.Mesh(roofGeo,roofM);
      roof.position.set(0,H,-(D+1.0)/2);roof.castShadow=true;roof.receiveShadow=true;house.add(roof);
      var ridgeSnow=new T.Mesh(new T.BoxGeometry(0.55,0.16,D+1.05),snowMat);
      ridgeSnow.position.set(0,H+2.1,0);house.add(ridgeSnow);
      [-1,1].forEach(function(sgn){
        var slopeLen=Math.hypot(W/2+0.55,2.1);
        var ang=Math.atan2(2.1,W/2+0.55);
        [1,-1].forEach(function(zsgn){
          var es=new T.Mesh(new T.BoxGeometry(slopeLen*0.5,0.09,0.55),snowMat);
          es.position.set(sgn*(W/2+0.05),H+0.62,zsgn*((D+1.0)/2-0.32));
          es.rotation.z=-sgn*ang;house.add(es);
        });
      });
      var chim=new T.Mesh(new T.BoxGeometry(0.55,1.3,0.55),mat(0x9a6a5a,0.9));
      chim.position.set(2.1,H+1.45,-0.6);chim.castShadow=true;house.add(chim);
      /* نوافذ مضيئة */
      var winMat=new T.MeshStandardMaterial({color:0xffd98a,emissive:0xffb84d,emissiveIntensity:1.5,roughness:0.4});
      [-2.2,2.2].forEach(function(wx){
        var win=new T.Mesh(new T.PlaneGeometry(1.05,1.25),winMat);
        win.position.set(wx,1.9,front+0.17);house.add(win);
        var fr=new T.Mesh(new T.BoxGeometry(1.2,1.4,0.06),woodM);
        fr.position.set(wx,1.9,front+0.13);house.add(fr);
        var barV=new T.Mesh(new T.BoxGeometry(0.07,1.25,0.03),woodM);barV.position.set(wx,1.9,front+0.19);house.add(barV);
        var barH=new T.Mesh(new T.BoxGeometry(1.05,0.07,0.03),woodM);barH.position.set(wx,1.9,front+0.19);house.add(barH);
      });
      /* بابان بمفصلات */
      var doorM=mat(0x8a5a33,0.65);
      function door(side){ /* side -1 يسار pivot عند -0.85 */
        var pivot=new T.Group();pivot.position.set(side*0.85,0,front+0.05);
        var panel=new T.Mesh(new T.BoxGeometry(0.85,2.3,0.09),doorM);
        panel.position.set(-side*0.425,1.15,0);panel.castShadow=true;pivot.add(panel);
        var inset=new T.Mesh(new T.BoxGeometry(0.55,0.85,0.03),mat(0x75502f,0.7));
        inset.position.set(-side*0.425,1.65,0.06);pivot.add(inset);
        var inset2=inset.clone();inset2.position.y=0.65;pivot.add(inset2);
        var knob=new T.Mesh(new T.SphereGeometry(0.06,12,10),mat(0xd9a441,0.3,0.8));
        knob.position.set(-side*0.12,1.15,0.1);pivot.add(knob);
        house.add(pivot);
        anim.doors.push({pivot:pivot,side:side});
      }
      door(-1);door(1);
      var step=new T.Mesh(new T.BoxGeometry(2.6,0.18,0.9),mat(0x8d99a6,0.95));
      step.position.set(0,0.09,front+0.55);step.receiveShadow=true;house.add(step);
      house.position.set(hx,0,hz);
      scene.add(house);registerEditable('builtin:house','المنزل والبابان',house);
      var inLight=new T.PointLight(0xffc98a,1.0,10,1.6);
      inLight.position.set(hx,2.4,hz);scene.add(inLight);
      anim.inLight=inLight;
    }

    /* الشجرة الداخلية */
    var prodPos=s.productPos||{x:0,z:-13.2};
    if(s.template==='christmas'){
      pine(s.house.x+1.9,s.house.z-1.7,0.72,true,'builtin:pine-main');
    }else if(s.template==='night'){
      pine(prodPos.x-2.4,prodPos.z-1.2,1.3,true);
      pine(prodPos.x+2.6,prodPos.z-0.6,0.9,false);
    }

    /* القاعدة الذهبية + المنتج */
    var prodGroup=new T.Group();
    var goldM=mat(0xc9a24a,0.32,0.85);
    var base=new T.Mesh(new T.CylinderGeometry(1.05,1.2,0.2,36),goldM);
    base.position.y=0.1;base.castShadow=true;base.receiveShadow=true;prodGroup.add(base);
    var trim=new T.Mesh(new T.TorusGeometry(1.12,0.045,10,48),mat(0xe3c36f,0.25,0.9));
    trim.rotation.x=Math.PI/2;trim.position.y=0.2;prodGroup.add(trim);
    var shadowTex=radialTexture('rgba(6,18,32,0.55)','rgba(6,18,32,0)');
    var contact=new T.Mesh(new T.PlaneGeometry(2.6,2.6),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));
    contact.rotation.x=-Math.PI/2;contact.position.y=0.015;prodGroup.add(contact);

    var tex=this.productTex||defaultProductTexture();
    var iw=tex.image?tex.image.width:512,ih=tex.image?tex.image.height:640;
    var aspect=iw/ih;
    var pw=1.35*s.productScale,ph=pw/aspect;
    if(ph>2.3*s.productScale){ph=2.3*s.productScale;pw=ph*aspect;}
    var body=new T.Mesh(new T.BoxGeometry(pw,ph,0.16),mat(0x1b2a3a,0.5,0.2));
    body.position.y=0.2+ph/2+s.productLift;body.castShadow=true;prodGroup.add(body);
    var face=new T.Mesh(new T.PlaneGeometry(pw*0.985,ph*0.985),
      new T.MeshStandardMaterial({map:tex,roughness:0.45,metalness:0.05}));
    face.position.set(0,body.position.y,0.085);prodGroup.add(face);
    prodGroup.position.set(prodPos.x,0,prodPos.z);
    prodGroup.visible=s.hideBuiltInProduct!==true;
    scene.add(prodGroup);registerEditable('builtin:product','القاعدة الذهبية والمنتج',prodGroup);
    anim.product=prodGroup;
    anim.productCenter=new T.Vector3(prodPos.x,0.2+ph/2+s.productLift,prodPos.z);

    var spot=new T.SpotLight(0xffe2ae,0,22,0.62,0.55,1.2);
    spot.position.set(prodPos.x+1.6,5.2,prodPos.z+3.4);
    spot.target.position.copy(anim.productCenter);
    spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);spot.shadow.bias=-0.0003;
    scene.add(spot);scene.add(spot.target);
    anim.spot=spot;

    /* عناصر 3D اليدوية أو المرتبطة بطبقات 2D */
    (s.objects||[]).forEach(function(o){try{var obj=makeEditorObject(o);obj.userData=obj.userData||{};obj.userData.pf68EditorId=o.id;obj.userData.pf68UserObject=true;scene.add(obj);anim.editables.push({id:o.id,name:o.name||'عنصر 3D',obj:obj});}catch(eObj){try{var fb=new T.Group();var fbm=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color:0xff5252,roughness:.6}));fbm.position.y=.5;fbm.castShadow=true;fb.add(fbm);fb.position.set(o.x||0,o.y||0,o.z||0);fb.rotation.set((o.rx||0)*Math.PI/180,(o.ry||0)*Math.PI/180,(o.rz||0)*Math.PI/180);fb.scale.set(o.sx||1,o.sy||1,o.sz||1);fb.visible=o.visible!==false;scene.add(fb);anim.editables.push({id:o.id,name:o.name||'عنصر 3D',obj:fb});}catch(e2){}}});

    /* ثلج متساقط */
    var count=s.snowCount;
    if(count>0){
      var pos=new Float32Array(count*3),dat=[];
      var r2=seededRand(999);
      for(var n2=0;n2<count;n2++){
        var bx=(r2()-0.5)*26,bz=8-r2()*30,by=r2()*9;
        dat.push({x:bx,y:by,z:bz,sp:(0.5+r2()*0.9)*s.snowSpeed,ph:r2()*10});
        pos[n2*3]=bx;pos[n2*3+1]=by;pos[n2*3+2]=bz;
      }
      var geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      var snowPts=new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:0.075,transparent:true,opacity:0.9,depthWrite:false}));
      snowPts.frustumCulled=false;
      scene.add(snowPts);
      anim.snow=snowPts;anim.snowData=dat;
    }

    this.scene=scene;this.anim=anim;this.ready=true;
    if(this.enabled)this.renderAt(this.currentTime());
  },

  currentTime:function(){
    var d=(State.project&&State.project.duration)||7;
    var t=(typeof State!=='undefined')?+State.time||0:0;
    return clamp(t,0,d);
  },

  renderAt:function(t){
    if(!this.renderer||!this.scene||!this.camera)return;
    var s=this.scene3d();
    var dur=(State.project&&State.project.duration)||7;
    var u=clamp(t/Math.max(0.001,dur),0,1);
    if(!this.editorMode){
      var times=s.points.map(function(p){return p.t;});
      var pos=sampleTimed(this.pathCurve,times,u);
      pos.y+=Math.sin(t*1.35)*0.03;pos.x+=Math.sin(t*0.9+1.7)*0.02;
      this.camera.position.copy(pos);
      var ltimes=s.looks.map(function(p){return p.t;});
      var look=sampleTimed(this.lookCurve,ltimes,u);this.camera.lookAt(look);
      var fov=lerp(s.fov,s.fovEnd,smooth(u));
      if(Math.abs(fov-this.camera.fov)>0.01){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
    }
    var a=this.anim;
    if(a){
      var doorT=s.doorOpen*dur;
      var open01=smooth(clamp((t-doorT)/Math.max(0.05,s.doorDur),0,1));
      a.doors.forEach(function(d){d.pivot.rotation.y=d.side*open01*1.95;});
      a.lamps.forEach(function(l,i){
        var fl=1+0.05*Math.sin(t*11+l.phase);
        l.light.intensity=1.15*s.lampGlow*fl;
        l.bulb.emissiveIntensity=2.2*s.lampGlow*fl;
        l.spr.material.opacity=0.72*s.lampGlow;
      });
      a.twinkles.forEach(function(tw){tw.mat.emissiveIntensity=tw.base+tw.amp*Math.sin(t*2.6+tw.phase);});
      if(a.spot)a.spot.intensity=lerp(0.25,2.4,smooth(clamp((u-0.68)/0.32,0,1)));
      if(a.inLight)a.inLight.intensity=0.9+0.15*Math.sin(t*7.3);
      if(a.snow&&a.snowData){
        var arr=a.snow.geometry.attributes.position.array;
        var H=9;
        for(var i=0;i<a.snowData.length;i++){
          var d=a.snowData[i];
          var y=((d.y-t*d.sp)%H+H)%H;
          arr[i*3]=d.x+Math.sin(t*0.8+d.ph)*0.35;
          arr[i*3+1]=y;
          arr[i*3+2]=d.z;
        }
        a.snow.geometry.attributes.position.needsUpdate=true;
      }
    }
    try{
      if(a&&a.editables){
        var fxT=t;
        var objs693=(this.scene3d().objects||[]);
        a.editables.forEach(function(en){
          var rec3=objs693.find(function(q){return q.id===en.id;});
          if(rec3&&rec3.fx&&rec3.fx!=='none'&&en.obj){
            var sp=+rec3.fxSpeed||1;
            if(rec3.fx==='float')en.obj.position.y=(+rec3.y||0)+0.12*Math.sin(fxT*1.6*sp);
            if(rec3.fx==='pulse'){var pu=1+0.06*Math.sin(fxT*2.6*sp);en.obj.scale.set((+rec3.sx||1)*pu,(+rec3.sy||1)*pu,(+rec3.sz||1)*pu);}
            if(rec3.fx==='spin')en.obj.rotation.y=(+rec3.ry||0)*Math.PI/180+fxT*0.5*sp;
          }
          var spr=en.obj&&en.obj.userData&&en.obj.userData.pf69FxSprite;
          if(spr){var sc=2.6+0.5*Math.sin(fxT*2.4);spr.scale.set(sc,sc,1);}
          var grp=en.obj;
          if(grp&&grp.children){grp.children.forEach(function(ch,i){if(ch.isMesh&&ch.geometry&&ch.geometry.type==='SphereGeometry'&&Math.abs(ch.position.y-.8)<.01&&ch.geometry.parameters&&ch.geometry.parameters.radius<.1){var ang=fxT*1.8+i*2.1;ch.position.set(Math.cos(ang)*1.1,.8+0.18*Math.sin(fxT*3+i),Math.sin(ang)*1.1);}});}
        });
      }
    }catch(fxErr){/* التأثيرات لا توقف رسم المشهد أبدًا */}
    try{(a&&a.projectElements||[]).forEach(function(rec){PF68.paintProjectElement(rec,t);});}catch(ePE){}
    try{if(a&&a.editables){var dur693=Math.max(.001,(State.project&&State.project.duration)||7);a.editables.forEach(function(en){var vv=en.obj&&en.obj.userData&&en.obj.userData.pf69Video;if(vv){try{var want=clamp(t/dur693,0,1)*(isFinite(vv.duration)&&vv.duration>0?vv.duration:0);if(Math.abs(vv.currentTime-want)>0.08){vv.currentTime=want;}if(vv.paused){var pr2=vv.play();if(pr2&&pr2.catch)pr2.catch(function(){});}}catch(eV){}}});}}catch(eV2){}
    try{if(window.__PF69SyncSelection)window.__PF69SyncSelection();}catch(eSS){}
    this.renderer.render(this.scene,this.camera);
  },

  loop:function(){
    if(!this.enabled)return;
    var t=this.currentTime();
    if(Math.abs(t-this.lastT)>0.0005||(typeof State!=='undefined'&&State.playing)){
      this.lastT=t;
      try{this.renderAt(t);}catch(eLoop){if(!this._loopErrShown){this._loopErrShown=true;try{toast('تنبيه 3D: '+eLoop.message);}catch(eT){}}}
    }
    var rg=$('#pf68bar-range');
    if(rg&&document.activeElement!==rg){
      var d=(State.project&&State.project.duration)||7;
      rg.value=String(Math.round(1000*clamp(t/Math.max(0.001,d),0,1)));
      var lb=$('#pf68bar-t');if(lb)lb.textContent=t.toFixed(1)+'s';
    }
    this.raf=requestAnimationFrame(function(){PF68.loop();});
  },

  enable:function(on){
    if(on===undefined)on=true;
    var toggle=$('#pf68-on');if(toggle)toggle.checked=on;
    if(on){
      if(!this.initGL()){this.setEnabled(false);return;}
      this.ensureScene();
      this.build();
      this.setEnabled(true);
      if(typeof State!=='undefined')State.live=true;
      this.lastT=-1;
      cancelAnimationFrame(this.raf);
      this.loop();
      if(typeof toast==='function')toast('تم تفعيل كاميرا WebGL ثلاثية الأبعاد');
    }else{
      this.setEnabled(false);
      cancelAnimationFrame(this.raf);
      if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();
    }
  },
  setEnabled:function(on){
    this.enabled=!!on;
    if(!this.enabled){this.editorMode=false;document.body.classList.remove('pf68-editing');var eb=$('#pf68bar-obj-edit');if(eb)eb.textContent='✎ تحرير مباشر 3D';}
    document.body.classList.toggle('pf68-on',this.enabled);
    var b=$('#pf68-toggle');if(b)b.textContent=this.enabled?'إيقاف 3D':'معاينة 3D';
    if(typeof syncMode==='function')syncMode();
  },

  /* تصدير فيديو من الكاميرا ثلاثية الأبعاد */
  exportVideo:function(){
    var self=this;
    return new Promise(function(resolve){
      function done(msg){if(typeof Exporter!=='undefined'&&Exporter.status)Exporter.status(msg);else if(typeof toast==='function')toast(msg);resolve();}
      try{
        if(typeof THREE==='undefined')return done('Three.js غير محمّل.');
        if(!self.initGL())return done('تعذر إنشاء WebGL للتصدير.');
        self.ensureScene();
        var p=State.project;
        var scaleEl=$('#expVScale');
        var scale=scaleEl?+scaleEl.value||2:2;
        scale=clamp(scale,1,3);
        var W=Math.max(2,Math.round(p.width*scale)),H=Math.max(2,Math.round(p.height*scale));
        if(!window.MediaRecorder)return done('المتصفح لا يدعم تسجيل الفيديو (MediaRecorder).');
        var mimes=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'];
        var mime=null;
        for(var i=0;i<mimes.length;i++){try{if(MediaRecorder.isTypeSupported(mimes[i])){mime=mimes[i];break;}}catch(e){}}
        if(!mime)return done('لا يوجد ترميز فيديو مدعوم في هذا المتصفح.');
        self.loadProductTexture(function(){
          self.buildNow(self.scene3d());
          var renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
          renderer.setSize(W,H,false);
          renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
          renderer.outputEncoding=THREE.sRGBEncoding;
          renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
          var cam=new THREE.PerspectiveCamera(self.scene3d().fov,p.width/p.height,0.08,140);
          var mainScene=self.scene,mainCam=self.camera;
          var stream=renderer.domElement.captureStream(30);
          var rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.min(60e6,Math.round(12e6*scale*scale/4))});
          var chunks=[];
          rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data);};
          var stopped=new Promise(function(res){rec.onstop=res;});
          done('جارٍ تسجيل فيديو 3D ('+p.duration+' ثانية) — لا تغلق النافذة...');
          renderer.render(mainScene,cam);
          try{
            var initialTrack=stream.getVideoTracks()[0];
            if(initialTrack&&typeof initialTrack.requestFrame==='function')initialTrack.requestFrame();
          }catch(e){}
          rec.start();
          var t0=performance.now();
          function frame(){
            var t=(performance.now()-t0)/1000;
            if(window.PFProduction&&PFProduction.cancelExportRequested){
              PFProduction.cancelExportRequested=false;
              try{rec.stop();}catch(e){}
              stopped.then(function(){
                try{stream.getTracks().forEach(function(track){track.stop();});}catch(e){}
                try{renderer.forceContextLoss();}catch(e){}
                self.scene=mainScene;self.camera=mainCam;self.resize();
                done('تم إلغاء تصدير 3D.');
              });
              return;
            }
            if(t>=p.duration){
              self.camera=cam;self.renderAt(p.duration);self.camera=mainCam;
              renderer.render(mainScene,cam);
              setTimeout(function(){
                try{rec.stop();}catch(e){}
                stopped.then(function(){
                  var blob=new Blob(chunks,{type:mime});
                  var ext=mime.indexOf('mp4')>=0?'mp4':'webm';
                  if(typeof download==='function')download(blob,fileName(ext));
                  try{renderer.forceContextLoss();}catch(e){}
                  self.scene=mainScene;self.camera=mainCam;self.resize();
                  done('تم تسجيل فيديو 3D ('+ext.toUpperCase()+') بمقاس '+W+'×'+H+'.');
                });
              },180);
              return;
            }
            self.camera=cam;self.renderAt(t);self.camera=mainCam;
            renderer.render(mainScene,cam);
            try{
              var frameTrack=stream.getVideoTracks()[0];
              if(frameTrack&&typeof frameTrack.requestFrame==='function')frameTrack.requestFrame();
            }catch(e){}
            setTimeout(frame,33);
          }
          frame();
        });
      }catch(e){done('خطأ تصدير 3D: '+e.message);}
    });
  }
};
window.PF68=PF68;

/* ---------- واجهة التبويب ---------- */
var CSS=[
'#pf68gl{position:absolute;inset:0;width:100%;height:100%;display:none;z-index:1;pointer-events:none}',
'body.pf68-editing #pf68gl{pointer-events:auto;cursor:grab}',
'body.pf68-editing #pf68gl:active{cursor:grabbing}',
'body.pf68-on #pf68gl{display:block}',
'#pf68bar{position:absolute;top:8px;left:8px;right:8px;z-index:9;display:none;gap:6px;flex-wrap:wrap;align-items:center}',
'body.pf68-on #pf68bar{display:flex}',
'#pf68bar button,#pf68bar label{background:#092b55ee;color:#fff;border:1px solid #26b5dc;border-radius:8px;padding:5px 9px;font-size:11px;cursor:pointer}',
'#pf68bar label{display:flex;gap:4px;align-items:center;cursor:default}',
'#pf68bar input[type=range]{width:110px;accent-color:#26b5dc}',
'#tab-3d .pf68-pt{border:1px solid #d7e6ef;border-radius:8px;padding:6px;margin:5px 0;background:#fbfdff}',
'#tab-3d .pf68-ptgrid{display:grid;grid-template-columns:52px 1fr 1fr 1fr;gap:4px}',
'#tab-3d .pf68-pt input{width:100%;border:1px solid #d7e6ef;border-radius:6px;padding:4px;font-size:11px;box-sizing:border-box}',
'#tab-3d .pf68-pthead{display:flex;gap:4px;align-items:center;margin-bottom:4px}',
'#tab-3d .pf68-pthead input{flex:1}'
].join('\n');

function field(label,inner){return '<label class="field"><span>'+label+'</span>'+inner+'</label>';}

function buildPanel(){
  if($('#tab-3d'))return;
  var st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  var tabs=$('#leftTabs');
  if(tabs){
    var b=document.createElement('button');b.dataset.tab='3d';b.textContent='كاميرا 3D';
    tabs.appendChild(b);
  }
  var host=$('#tab-add');
  var stage=$('#stage');
  if(stage&&!$('#pf68bar')){
    var bar=document.createElement('div');
    bar.id='pf68bar';
    bar.innerHTML='<button type="button" id="pf68bar-play">▶ تشغيل / إيقاف</button>'+
      '<button type="button" id="pf68bar-prev">⏮ بداية</button><button type="button" id="pf68bar-next">نهاية ⏭</button>'+
      '<label>سرعة العرض <select id="pf68bar-speed"><option value="0.25">0.25×</option><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="1.5">1.5×</option><option value="2">2×</option><option value="3">3×</option><option value="4">4×</option></select></label>'+
      '<button type="button" id="pf68bar-addseg">＋ سرعة عند الموضع الحالي</button><button type="button" id="pf68bar-clearseg">مسح السرعات</button><span id="pf68bar-segs" class="muted"></span>'+
      '<button type="button" id="pf68bar-stop">■ إيقاف</button>'+
      '<button type="button" id="pf68bar-obj-edit">✎ تحرير مباشر 3D</button>'+
      '<label>الزمن <input type="range" id="pf68bar-range" min="0" max="1000" value="0"> <span id="pf68bar-t">0.0s</span></label>'+
      '<button type="button" id="pf68bar-edit">✎ عودة للتحرير 2D</button>';
    stage.appendChild(bar);
  }
  var pane=document.createElement('div');
  pane.className='tabpane hidden';pane.id='tab-3d';
  pane.innerHTML=
   '<div class="insp-title">كاميرا ثلاثية الأبعاد — WebGL / Three.js</div>'+
   '<div class="notice">مسار كاميرا متواصل واحد بلا قطع: عمق ومنظور حقيقيان. إعدادات المشهد وكائناته محفوظة داخل المشروع نفسه وتنتقل معه عبر JSON وZIP.</div>'+
   '<label class="chk"><input type="checkbox" id="pf68-on"> تفعيل معاينة 3D على اللوحة</label>'+
   '<div class="grid2"><button id="pf68-toggle" class="primary">معاينة 3D</button><button id="pf68-export">تصدير فيديو 3D</button></div>'+
   field('مدة المشروع (ثانية، حتى 300)','<input id="pf68-duration" type="number" min="1" max="300" step="0.1" value="7">')+
   '<div class="notice">في معاينة 3D اختر «تحرير مباشر»، ثم انقر مجسماً واسحبه. Shift+سحب لتغيير الارتفاع، Alt+سحب للتحجيم، وCtrl+سحب للدوران.</div>'+
   '<section class="pf69-card"><div class="insp-title">محرر عناصر 3D — مرتبط بالمشروع</div><div class="muted">أضف عناصر، عدّلها من شاشة العرض أو الحقول، أو أخفِ عناصر القالب. طبقات 2D تبقى مرتبطة بأصلها وتتبّع الحركة والمؤثرات والتوقيت والحجم أثناء التشغيل.</div>'+ 
   '<div class="grid2"><select id="pf69-type"><option value="box">مكعب</option><option value="sphere">كرة</option><option value="cylinder">أسطوانة</option><option value="cone">مخروط</option><option value="torus">حلقة</option><option value="plane">سطح</option><option value="tree">شجرة</option><option value="gift">هدية</option><option value="lamp">مصباح</option><option value="imagePlane">لوحة صورة</option><option value="text3d">نص 3D</option><option value="imageBox">صندوق صور 3D (6 جهات)</option><option value="spinVideo">فيديو دوّار</option><option value="model3d">نموذج 3D مستورد</option></select><button type="button" id="pf69-add" class="primary">＋ إضافة</button></div>'+ 
   '<button type="button" id="pf69-from2d" style="width:100%;margin-top:5px">إدراج العناصر المحددة من 2D (مع الحركة والمدة)</button><button type="button" id="pf69-falcon-lib" style="width:100%;margin-top:5px">🎬 مكتبة إعلان Falcon 4G الجاهزة (6 مشاهد)</button><button type="button" id="pf69-import-model">⬇ استيراد نموذج 3D (GLB / STL / OBJ / PLY)</button><input type="file" id="pf69-model-file" accept=".glb,.gltf,.stl,.obj,.ply" style="display:none">'+ 
   '<div id="pf69-list" class="pf69-list"></div><div id="pf69-inspector" class="pf69-inspector"></div>'+ 
   '<div class="grid2" style="margin-top:5px"><button type="button" id="pf69-duplicate">نسخ</button><button type="button" id="pf69-delete">حذف / إخفاء</button></div></section>'+ 
   '<section class="pf69-card"><div class="insp-title">مساعد AI للمشهد</div><div class="notice">المرحلة الحالية: يولّد Prompt وقالب JSON آمن، ثم تتحقق منه الصفحة محلياً. لا يوجد اتصال AI أو API Key مخفي؛ اختر ChatGPT أو Claude أو Gemini بنفسك والصق الناتج هنا.</div>'+ 
   '<label class="field"><span>وصف المشهد المطلوب</span><textarea id="pf69-ai-brief" rows=3 placeholder="مثال: أضف شجرتين مضاءتين وطرداً أحمر على يمين الممر، واجعل الكاميرا تقترب بهدوء من المنتج..."></textarea></label>'+ 
	   '<div class="grid2"><button type="button" id="pf69-ai-prompt">إنشاء Prompt</button><button type="button" id="pf69-ai-copy">نسخ Prompt</button></div>'+ 
	   '<textarea id="pf69-ai-outprompt" rows=6 placeholder="سيظهر Prompt هنا للنسخ إلى نموذج AI خارجي..."></textarea>'+ 
	   '<label class="field"><span>إضافة ناتج JSON إلى المشهد</span><textarea id="pf69-ai-json" rows=5 placeholder=&quot;{&quot;objects&quot;:[{&quot;type&quot;:&quot;tree&quot;,&quot;name&quot;:&quot;شجرة&quot;}]}&quot;></textarea></label>'+ 
	   '<div class="grid2"><select id="pf69-ai-mode"><option value="append">إضافة للعناصر اليدوية</option><option value="replace">استبدال العناصر اليدوية</option></select><button type="button" id="pf69-ai-apply" class="primary">تحقق وتطبيق JSON</button></div>'+
   '<div id="pf69-ai-slots" style="margin-top:10px"></div></section>'+
	   '<div class="insp-title" style="margin-top:14px">'+
   '<div class="insp-title" style="margin-top:12px">قالب المشهد</div>'+
   field('القالب','<select id="pf68-tpl"><option value="christmas">عيد الميلاد — ممر ومنزل وشجرة</option><option value="night">طريق ليلي طويل</option><option value="podium">منصة منتج فقط</option></select>')+
   '<div class="grid2">'+
     field('فتحة العدسة (بداية)','<input type="number" id="pf68-fov" min="30" max="100" value="62">')+
     field('فتحة العدسة (نهاية)','<input type="number" id="pf68-fovend" min="25" max="90" value="47">')+
   '</div>'+
   '<div class="grid2">'+
     field('عدد رقائق الثلج','<input type="number" id="pf68-snow" min="0" max="4000" step="50" value="900">')+
     field('سرعة الثلج','<input type="number" id="pf68-snowspeed" min="0" max="4" step="0.1" value="1.1">')+
   '</div>'+
   '<div class="grid2">'+
     field('قوة توهج المصابيح','<input type="number" id="pf68-glow" min="0" max="2.5" step="0.1" value="1">')+
     field('لون الخلفية والضباب','<input type="color" id="pf68-bg" value="#0e1d33">')+
   '</div>'+
   '<div class="grid2">'+
     field('فتح البابين عند (ثانية)','<input type="number" id="pf68-door" min="0" step="0.1" value="5.6">')+
     field('مدة فتح الباب (ثانية)','<input type="number" id="pf68-doordur" min="0.1" max="5" step="0.1" value="1.1">')+
   '</div>'+
   '<div class="grid2">'+
     field('حجم المنتج','<input type="number" id="pf68-pscale" min="0.3" max="3" step="0.05" value="1">')+
     field('ارتفاع المنتج','<input type="number" id="pf68-plift" min="-0.5" max="2" step="0.05" value="0">')+
   '</div>'+
   field('صورة المنتج (تُحفظ داخل المشروع)','<input type="file" id="pf68-pfile" accept="image/*">')+
   '<div class="grid2"><button id="pf68-pclear">إزالة صورة المنتج</button><button id="pf68-dur7">اختيار 7 ثوانٍ (اختياري)</button></div>'+
   '<button id="pf68-apply" class="primary" style="width:100%;margin-top:8px">تطبيق الإعدادات على المشهد</button>'+
   '<div class="insp-title" style="margin-top:14px">مسار الكاميرا المتواصل</div>'+
   '<div class="muted">الوقت بالثواني من بداية المشهد. عدّل المواضع ثم اضغط «تطبيق الإعدادات».</div>'+
   '<div id="pf68-points"></div>'+
   '<div class="grid2" style="margin-top:6px"><button id="pf68-addpt">+ نقطة مسار</button><button id="pf68-rebuild">إعادة بناء المشهد</button></div>'+
   '<div class="notice" id="pf68-status" style="margin-top:8px">جاهز.</div>';
  if(host&&host.parentNode)host.parentNode.appendChild(pane);
  else document.body.appendChild(pane);
  wire();
}

function pointsEditorHTML(){
  var s=PF68.ensureScene();
  var dur=(State.project&&State.project.duration)||7;
  var box=$('#pf68-points');if(!box)return;
  box.innerHTML=s.points.map(function(p,i){
    return '<div class="pf68-pt" data-i="'+i+'">'+
      '<div class="pf68-pthead"><input type="text" class="pf68-pname" value="'+String(p.name||'').replace(/"/g,'&quot;')+'" placeholder="اسم النقطة">'+
      '<button class="mini pf68-pdel" title="حذف">حذف</button></div>'+
      '<div class="pf68-ptgrid">'+
      '<input type="number" class="pf68-pt-t" step="0.05" min="0" value="'+(p.t*dur).toFixed(2)+'" title="الوقت (ثانية)">'+
      '<input type="number" class="pf68-pt-x" step="0.1" value="'+p.x+'" title="X">'+
      '<input type="number" class="pf68-pt-y" step="0.1" value="'+p.y+'" title="Y">'+
      '<input type="number" class="pf68-pt-z" step="0.1" value="'+p.z+'" title="Z">'+
      '</div></div>';
  }).join('');
  box.querySelectorAll('.pf68-pdel').forEach(function(btn){
    btn.addEventListener('click',function(){
      var row=btn.closest('.pf68-pt');if(!row)return;
      var all=box.querySelectorAll('.pf68-pt');
      if(all.length<=2){toast('يلزم نقطتان على الأقل');return;}
      row.remove();
    });
  });
}

function syncPanel(){
  var s=PF68.ensureScene();if(!s)return;
  var dur=(State.project&&State.project.duration)||7;
  function set(id,v){var e=$(id);if(e)e.value=v;}
  set('#pf68-tpl',s.template);
  set('#pf68-fov',s.fov);set('#pf68-fovend',s.fovEnd);
  set('#pf68-snow',s.snowCount);set('#pf68-snowspeed',s.snowSpeed);
  set('#pf68-glow',s.lampGlow);set('#pf68-bg',s.bg);
  set('#pf68-door',(s.doorOpen*dur).toFixed(2));set('#pf68-doordur',s.doorDur);
  set('#pf68-pscale',s.productScale);set('#pf68-plift',s.productLift);
  set('#pf68-duration',(State.project&&State.project.duration)||5);
  var on=$('#pf68-on');if(on)on.checked=PF68.enabled;
  pointsEditorHTML();
}

function readPanel(){
  var s=PF68.ensureScene();if(!s)return null;
  var dur=(State.project&&State.project.duration)||7;
  function num(id,fb){var e=$(id);var v=e?parseFloat(e.value):NaN;return isFinite(v)?v:fb;}
  var tplEl=$('#pf68-tpl');
  if(tplEl&&tplEl.value!==s.template){
    var fresh=PRESETS[tplEl.value]?PRESETS[tplEl.value]():s;
    fresh.productSrc=s.productSrc||'';
    s=fresh;State.project.scene3d=s;
  }
  s.fov=num('#pf68-fov',s.fov);s.fovEnd=num('#pf68-fovend',s.fovEnd);
  s.snowCount=Math.round(num('#pf68-snow',s.snowCount));
  s.snowSpeed=num('#pf68-snowspeed',s.snowSpeed);
  s.lampGlow=num('#pf68-glow',s.lampGlow);
  var bg=$('#pf68-bg');if(bg)s.bg=bg.value;
  var doorSec=num('#pf68-door',s.doorOpen*dur);
  s.doorOpen=clamp(doorSec/Math.max(0.1,dur),0,1);
  s.doorDur=num('#pf68-doordur',s.doorDur);
  s.productScale=num('#pf68-pscale',s.productScale);
  s.productLift=num('#pf68-plift',s.productLift);
  var durField=$('#pf68-duration');
  if(durField){State.project.duration=clamp(num('#pf68-duration',State.project.duration||5),1,300);dur=State.project.duration;var tl=$('#tlDuration');if(tl)tl.value=dur;s.durationPinned=false;}
  var rows=$$('#pf68-points .pf68-pt');
  if(rows.length>=2){
    var pts=rows.map(function(row,i){
      function q(c){var e=row.querySelector(c);return e?parseFloat(e.value):NaN;}
      var nm=row.querySelector('.pf68-pname');
      return {id:uid2(),name:nm?nm.value:('نقطة '+(i+1)),
        t:clamp((q('.pf68-pt-t')||0)/Math.max(0.1,dur),0,1),
        x:q('.pf68-pt-x')||0,y:q('.pf68-pt-y')||0,z:q('.pf68-pt-z')||0};
    });
    pts.sort(function(a,b){return a.t-b.t;});
    pts[0].t=0;pts[pts.length-1].t=1;
    for(var i=1;i<pts.length;i++)if(pts[i].t<=pts[i-1].t)pts[i].t=clamp(pts[i-1].t+0.01,0,1);
    s.points=pts;
  }
  State.project.scene3d=normalizeScene(s)||s;
  return State.project.scene3d;
}

function applyPanel(rebuild){
  var s=readPanel();if(!s)return;
  if(typeof History!=='undefined')History.snap(true);
  PF68.productSrcLoaded='';
  if(typeof Autosave!=='undefined')Autosave.schedule();
  if(PF68.enabled){PF68.build();}
  pointsEditorHTML();
  var st=$('#pf68-status');if(st)st.textContent='تم تطبيق الإعدادات. المدة الحالية '+(State.project.duration)+' ثانية.';
  if(typeof toast==='function')toast('تم تطبيق إعدادات كاميرا 3D');
}

function wire(){
  var on=$('#pf68-on');
  if(on)on.addEventListener('change',function(){PF68.enable(on.checked);});
  var tg=$('#pf68-toggle');
  if(tg)tg.addEventListener('click',function(){PF68.enable(!PF68.enabled);});
  var ex=$('#pf68-export');
  if(ex)ex.addEventListener('click',function(){readPanel();PF68.exportVideo();});
  var ap=$('#pf68-apply');
  if(ap)ap.addEventListener('click',function(){applyPanel(true);});
  var rb=$('#pf68-rebuild');
  if(rb)rb.addEventListener('click',function(){applyPanel(true);});
  var d7=$('#pf68-dur7');
  if(d7)d7.addEventListener('click',function(){
    if(typeof window.PF69SetDuration==='function')window.PF69SetDuration(7);
    else {if(typeof History!=='undefined')History.snap(true);State.project.duration=7;var tl=$('#tlDuration');if(tl)tl.value=7;syncPanel();if(typeof Autosave!=='undefined')Autosave.schedule();}
    if(typeof toast==='function')toast('اختيرت 7 ثوانٍ؛ يمكنك تغييرها متى شئت');
  });
  var pf=$('#pf68-pfile');
  if(pf)pf.addEventListener('change',function(ev){
    var f=ev.target.files&&ev.target.files[0];if(!f)return;
    var rd=new FileReader();
    rd.onload=function(){
      var s=PF68.ensureScene();
      if(typeof History!=='undefined')History.snap(true);
      s.productSrc=String(rd.result||'');
      PF68.productSrcLoaded='';
      if(typeof Autosave!=='undefined')Autosave.schedule();
      if(PF68.enabled)PF68.build();
      if(typeof toast==='function')toast('تم تعيين صورة المنتج على القاعدة الذهبية');
    };
    rd.readAsDataURL(f);ev.target.value='';
  });
  var pc=$('#pf68-pclear');
  if(pc)pc.addEventListener('click',function(){
    var s=PF68.ensureScene();
    if(typeof History!=='undefined')History.snap(true);
    s.productSrc='';PF68.productSrcLoaded='';
    if(typeof Autosave!=='undefined')Autosave.schedule();
    if(PF68.enabled)PF68.build();
  });
  var add=$('#pf68-addpt');
  if(add)add.addEventListener('click',function(){
    var s=readPanel();if(!s)return;
    var mid=s.points[Math.floor(s.points.length/2)]||s.points[0];
    s.points.splice(s.points.length-1,0,{id:uid2(),name:'نقطة جديدة',t:clamp(mid.t+0.05,0,1),x:mid.x,y:mid.y,z:mid.z-1});
    s.points.sort(function(a,b){return a.t-b.t;});
    s.points[0].t=0;s.points[s.points.length-1].t=1;
    State.project.scene3d=normalizeScene(s)||s;
    pointsEditorHTML();
  });
  var bp=$('#pf68bar-play');
  if(bp)bp.addEventListener('click',function(){
    if(typeof Playback!=='undefined'&&Playback.play)Playback.play();
  });
  var bs=$('#pf68bar-stop');
  if(bs)bs.addEventListener('click',function(){
    if(typeof Playback!=='undefined'&&Playback.pause)Playback.pause();
    if(typeof Renderer!=='undefined'&&Renderer.render)Renderer.render();
  });
  var be=$('#pf68bar-edit');
  if(be)be.addEventListener('click',function(){if(window.PF69SetDirectEdit)window.PF69SetDirectEdit(false);PF68.enable(false);if(typeof enterEdit==='function')enterEdit();});
  var rg=$('#pf68bar-range');
  if(rg)rg.addEventListener('input',function(){
    var d=(State.project&&State.project.duration)||7;
    State.time=clamp((+rg.value/1000)*d,0,d);
    State.live=true;
    PF68.renderAt(State.time);
    var lb=$('#pf68bar-t');if(lb)lb.textContent=State.time.toFixed(1)+'s';
  });
  var pbP=$('#pf68bar-prev');if(pbP)pbP.addEventListener('click',function(){if(typeof Playback!=='undefined'&&Playback.seek)Playback.seek(0);else{State.time=0;PF68.renderAt(0);}});
  var pbN=$('#pf68bar-next');if(pbN)pbN.addEventListener('click',function(){var d=(State.project&&State.project.duration)||7;if(typeof Playback!=='undefined'&&Playback.seek)Playback.seek(d);else{State.time=d;PF68.renderAt(d);}});
  var pbS=$('#pf68bar-speed');if(pbS)pbS.addEventListener('change',function(){var v=+pbS.value||1;var sc=PF68.ensureScene();var d=(State.project&&State.project.duration)||7;var u=clamp((+State.time||0)/Math.max(.001,d),0,1);sc.speedSegments=sc.speedSegments||[];var ex=sc.speedSegments.find(function(q){return Math.abs(q.t-u)<.005;});if(ex)ex.speed=v;else sc.speedSegments.push({t:u,speed:v});sc.speedSegments.sort(function(a,b){return a.t-b.t;});if(typeof Autosave!=='undefined')Autosave.schedule();var lb2=$('#pf68bar-segs');if(lb2)lb2.textContent='سرعات: '+sc.speedSegments.map(function(q){return (q.t*100).toFixed(0)+'%→'+q.speed+'×';}).join(' ، ');if(typeof toast==='function')toast('طُبّقت سرعة '+v+'× من الموضع الحالي');});
  var pbA=$('#pf68bar-addseg');if(pbA)pbA.addEventListener('click',function(){var s2=$('#pf68bar-speed');if(s2)s2.dispatchEvent(new Event('change'));});
  var pbC=$('#pf68bar-clearseg');if(pbC)pbC.addEventListener('click',function(){var sc=PF68.ensureScene();sc.speedSegments=[];if(typeof Autosave!=='undefined')Autosave.schedule();var lb2=$('#pf68bar-segs');if(lb2)lb2.textContent='';});
  var tabBtn=document.querySelector('#leftTabs [data-tab="3d"]');
  if(tabBtn)tabBtn.addEventListener('click',function(){
    if(typeof showTab==='function')showTab('3d');
    setTimeout(syncPanel,30);
  });
}

/* ---------- ترقيعات نواة آمنة ---------- */
function patchCore(){
  /* 0) بذرة مشهد 3D في المشاريع الجديدة حتى لا يضيع عند الحفظ/الفتح */
  if(typeof newProjectData==='function'&&!newProjectData.__pf68){
    var origNew=newProjectData;
    var wrappedNew=function(){
      var pr=origNew.apply(null,arguments);
      if(!pr.scene3d)pr.scene3d=presetChristmas();
      return pr;
    };
    wrappedNew.__pf68=true;
    newProjectData=wrappedNew;
  }
  /* 1) إصلاح تعارض حد المدة: المحرك كان يقصي عند 30 رغم واجهات تسمح حتى 300 */
  if(typeof migrate==='function'&&!migrate.__pf68){
    var origMigrate=migrate;
    var wrapped=function(p){
      var out=origMigrate(p);
      try{
        if(p&&p.scene3d){var n=normalizeScene(p.scene3d);if(n)out.scene3d=n;}
        out.duration=clamp(+out.duration||5,1,DUR_MAX);
      }catch(e){}
      return out;
    };
    wrapped.__pf68=true;
    migrate=wrapped;
  }
  /* 2) enterEdit: الخروج من وضع 3D حتى تعود أدوات التحرير للعمل */
  if(typeof enterEdit==='function'&&!enterEdit.__pf68){
    var origEnterEdit=enterEdit;
    var wrappedEdit=function(){
      if(PF68.enabled)PF68.enable(false);
      return origEnterEdit.apply(null,arguments);
    };
    wrappedEdit.__pf68=true;
    enterEdit=wrappedEdit;
  }
  /* 2b) Renderer: عند تفعيل 3D يرسم WebGL بدل 2D، وعند المقاس يعيد ضبط GL */
  if(typeof Renderer!=='undefined'&&Renderer&&!Renderer.__pf68){
    var origRender=Renderer.render.bind(Renderer);
    Renderer.render=function(){
      if(PF68.enabled&&PF68.ready){PF68.renderAt(PF68.currentTime());return;}
      return origRender();
    };
    var origFit=Renderer.fit?Renderer.fit.bind(Renderer):null;
    if(origFit){
      Renderer.fit=function(){
        var r=origFit.apply(Renderer,arguments);
        PF68.resize();
        return r;
      };
    }
    Renderer.__pf68=true;
  }
  /* 3) Exporter.video: يوجّه لمسجل 3D عند وجود مشهد ثلاثي الأبعاد */
  if(typeof Exporter!=='undefined'&&Exporter&&Exporter.video&&!Exporter.__pf68){
    var origVideo=Exporter.video.bind(Exporter);
    Exporter.video=function(){
      var has3d=State.project&&(State.project.scene3d||PF68.enabled);
      if(has3d)return PF68.exportVideo();
      return origVideo();
    };
    Exporter.__pf68=true;
  }
}

function boot(){
  try{
    buildPanel();
    patchCore();
    PF68.ensureScene();
    /* مزامنة عند فتح المشاريع لاحقًا عبر مراقبة خفيفة لزر الحفظ */
    document.addEventListener('click',function(e){
      var t=e.target;
      if(t&&(t.closest&&t.closest('[onclick*="Project.newProject"]'))){
        setTimeout(function(){PF68.ensureScene();PF68.productSrcLoaded='';syncPanel();},60);
      }
    });
    /* دعم اختبار سريع بالرابط: ?auto3d=1&t=6.9 */
    try{
      var q=new URLSearchParams(location.search);
      if(q.get('auto3d')==='1'){
        var tries=0;
        var iv=setInterval(function(){
          tries++;
          if(typeof State==='undefined'||!State.project){if(tries>50)clearInterval(iv);return;}
          clearInterval(iv);
          try{
            State.project.format='9:16';State.project.width=540;State.project.height=960;
            State.project.duration=clamp(parseFloat(q.get('dur')||'7'),1,DUR_MAX);
            State.project.scene3d=presetChristmas();
            var tl=$('#tlDuration');if(tl)tl.value=State.project.duration;
            if(typeof Renderer!=='undefined'&&Renderer.fit)Renderer.fit();
            PF68.enable(true);
            var tt=parseFloat(q.get('t')||'6.9');
            State.time=clamp(tt,0,State.project.duration);
            State.live=true;
            try{Playback.pause();}catch(e3){}
            var pin=setInterval(function(){
              State.time=clamp(tt,0,State.project.duration);
              if(PF68.ready){PF68.renderAt(PF68.currentTime());}
              document.title='PF68_OK t='+PF68.currentTime().toFixed(2)+' gl='+(!!PF68.renderer)+' ready='+PF68.ready+' fmt='+State.project.format+' dur='+State.project.duration;
            },90);
            setTimeout(function(){clearInterval(pin);},2500);
          }catch(e2){console.warn('[PF68] auto3d error',e2);}
        },120);
      }
    }catch(e){}
    console.info('[PF68] 3D camera module loaded — WebGL/Three.js path active on demand.');
  }catch(e){console.warn('[PF68] boot error',e);}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
else boot();
})();

