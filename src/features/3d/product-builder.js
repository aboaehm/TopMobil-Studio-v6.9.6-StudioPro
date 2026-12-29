
(function(){
  'use strict';
  var FACE_ORDER=['front','right','back','left','top','bottom'];
  var FACE_LABELS={front:'الأمام',right:'الجانب الأيمن',back:'الخلف',left:'الجانب الأيسر',top:'الأعلى',bottom:'الأسفل'};
  var STYLE_LABELS={standard:'عرض المنتج',exploded:'تفكيك الأجزاء 3D Exploded',holographic:'هولوغرام Holographic FX',hybrid:'تركيب هجين 2D + 3D',isometric:'منظور أيزومتري Orthographic'};
  function productId(){return 'product-'+Math.random().toString(36).slice(2,11);}
  function currentScene(){return PF68.ensureScene();}
  function readData(file){
    return new Promise(function(resolve,reject){
      var r=new FileReader();
      r.onload=function(){
        var img=new Image();
        img.onload=function(){
          var max=1600,scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
          if(scale===1){resolve({name:file.name,src:String(r.result||'')});return;}
          var canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
          var ctx=canvas.getContext('2d');
          if(!ctx){reject(new Error('تعذر تجهيز صورة المنتج: '+file.name));return;}
          ctx.drawImage(img,0,0,canvas.width,canvas.height);
          var mime=file.type==='image/png'?'image/png':'image/jpeg';
          resolve({name:file.name,src:canvas.toDataURL(mime,mime==='image/jpeg'?.86:undefined)});
        };
        img.onerror=function(){reject(new Error('صيغة الصورة غير مدعومة: '+file.name));};
        img.src=String(r.result||'');
      };
      r.onerror=function(){reject(new Error('تعذرت قراءة الملف: '+file.name));};
      r.readAsDataURL(file);
    });
  }
  function faceForName(name){
    var n=String(name||'').toLowerCase();
    if(/front|face|frontview|امام|أمام|واجهة/.test(n))return 'front';
    if(/right|يمين|يمن/.test(n))return 'right';
    if(/back|rear|خلف|ظهر/.test(n))return 'back';
    if(/left|يسار/.test(n))return 'left';
    if(/top|up|علو|اعلى|أعلى|فوق/.test(n))return 'top';
    if(/bottom|down|اسفل|أسفل|تحت|قاعدة/.test(n))return 'bottom';
    return '';
  }
  function addImages(files){
    if(!files.length){toast('اختر صورة واحدة على الأقل.');return;}
    var totalBytes=files.reduce(function(total,file){return total+file.size;},0);
    if(totalBytes>120*1024*1024){toast('إجمالي الصور أكبر من 120MB. اختر مجموعة أصغر لتجنب نفاد ذاكرة المتصفح.');return;}
    var s=currentScene(),remaining=100-(s.objects||[]).length;
    if(remaining<1){toast('وصل المشهد إلى حد 100 عنصر 3D. احذف عناصر قبل إضافة الصور.');return;}
    if(files.length>remaining+5){toast('العدد يتجاوز سعة المشهد الحالية. يمكن إضافة '+(remaining+5)+' صورة كحد أقصى الآن.');return;}
    Promise.all(files.map(readData)).then(function(images){
      var box=images.length?{
        id:productId(),name:String(($('#pf697-product-name')&&$('#pf697-product-name').value)||'المنتج المركب').slice(0,60),
        type:'imageBox',x:0,y:0,z:-4,rx:0,ry:0,rz:0,sx:1,sy:1,sz:1,
        width:2.1,height:2.8,depth:0.72,color:'#dbe8f0',visible:true,faces:{}
      }:null;
      var used=new Set(),extras=[];
      images.forEach(function(img){
        var face=faceForName(img.name);
        if(face&&!box.faces[face]){box.faces[face]=img.src;used.add(img);return;}
      });
      images.forEach(function(img){
        if(used.has(img))return;
        var face=FACE_ORDER.find(function(k){return !box.faces[k];});
        if(face){box.faces[face]=img.src;used.add(img);}
        else extras.push(img);
      });
      if((s.objects||[]).length+1+extras.length>100){
        toast('لا يمكن إضافة كل الصور: حد المشهد 100 عنصر ثلاثي الأبعاد. قلّل عدد الصور أو احذف عناصر.');
        return;
      }
      History.snap(true);
      s.objects.push(box);
      var radius=2.35,total=extras.length;
      extras.forEach(function(img,i){
        var angle=(Math.PI*2*i/Math.max(1,total))-Math.PI/2;
        var z=-4;
        s.objects.push({
          id:productId(),name:img.name,type:'imagePlane',
          x:Math.cos(angle)*radius,y:0.15+0.22*Math.sin(i*1.7),z:z+Math.sin(angle)*radius,
          rx:0,ry:-angle*180/Math.PI,rz:0,sx:1,sy:1,sz:1,
          width:.78,height:1.05,depth:.1,color:'#ffffff',visible:true,imgSrc:img.src,
          fx:s.productionStyle==='holographic'?'glow':'none',fxColor:'#26b5dc'
        });
      });
      s.template='podium';s.house=null;s.snowCount=0;s.hideBuiltInProduct=true;
      s.productionStyle=(($('#pf697-style')&&$('#pf697-style').value)||'hybrid');
      s.points=[
        {id:productId(),name:'زاوية واسعة',t:0,x:4,y:3,z:4.5},
        {id:productId(),name:'اقتراب المنتج',t:.55,x:2.2,y:2.2,z:2.6},
        {id:productId(),name:'واجهة المنتج',t:1,x:0,y:1.8,z:1.5}
      ];
      s.looks=[
        {t:0,x:0,y:1.4,z:-4},
        {t:.5,x:0,y:1.4,z:-4},
        {t:1,x:0,y:1.4,z:-4}
      ];
      if(window.PF69ProductSelect)window.PF69ProductSelect(box.id);
      if(window.PF69ProductCommit)window.PF69ProductCommit(true);
      State.time=0;
      if(!PF68.enabled)PF68.enable(true);
      if($('#pf68-tpl'))$('#pf68-tpl').value='podium';
      if($('#pf697-upload-summary'))$('#pf697-upload-summary').textContent=
        images.length+' صورة: '+Object.keys(box.faces).length+' وجهًا للصندوق'+(extras.length?' + '+extras.length+' لوحة صور إضافية حول المنتج':'');
      toast('أُنشئ مجسم المنتج من '+images.length+' صورة وأُضيف للمشهد 3D.');
    }).catch(function(e){console.error(e);toast(e.message||'تعذر استيراد صور المنتج.');});
  }
  function setStyle(style){
    var s=currentScene();
    if(STYLE_LABELS[style]==null)return;
    History.snap(true);s.productionStyle=style;
    if(style==='isometric')s.template='podium';
    if($('#pf68-tpl'))$('#pf68-tpl').value=s.template;
    if(PF68.enabled)PF68.build();else PF68.enable(true);
    Autosave.schedule();
    $('#pf697-style-status').textContent='النمط النشط: '+STYLE_LABELS[style]+'.';
    toast('تم تفعيل نمط '+STYLE_LABELS[style]);
    return s;
  }
  function installUI(){
    var pane=$('#tab-3d');if(!pane||$('#pf697-product-builder'))return;
    var card=document.createElement('section');
    card.className='pf69-card';card.id='pf697-product-builder';
    card.innerHTML=
      '<div class="insp-title">منشئ مجسم المنتج من الصور</div>'+
      '<div class="notice">ارفع صور المنتج من زوايا مختلفة. تُوزّع أول 6 صور على الأمام واليمين والخلف واليسار والأعلى والأسفل؛ الأسماء مثل front/right/back/left/top/bottom (أو أمام/يمين/خلف/يسار/أعلى/أسفل) تحدد الوجه تلقائيًا. كل صورة إضافية تصبح لوحة 3D حول المجسم. الناتج صندوق 3D مكسو بالصور، وليس إعادة بناء هندسيًا تلقائيًا لشكل المنتج من الصور (photogrammetry). يقبل المشهد حتى 100 عنصر.</div>'+
      '<label class="field"><span>اسم المنتج</span><input id="pf697-product-name" type="text" value="المنتج المركب"></label>'+
      '<label class="field"><span>صور المنتج — اختر أي عدد من الصور</span><input id="pf697-product-files" type="file" accept="image/*" multiple></label>'+
      '<div class="grid2"><button id="pf697-build-product" class="primary" type="button">إنشاء مجسم من الصور</button><button id="pf697-add-2d" type="button">إضافة طبقات 2D المحددة</button></div>'+
      '<label class="field"><span>أسلوب المشهد</span><select id="pf697-style">'+
      Object.keys(STYLE_LABELS).filter(function(k){return k!=='standard';}).map(function(k){return '<option value="'+k+'">'+STYLE_LABELS[k]+'</option>';}).join('')+
      '</select></label>'+
      '<div id="pf697-style-status" class="muted">تتضمن الأنماط تفكيكًا متحركًا، هولوغرامًا، تركيب 2D/3D، ومنظورًا متوازيًا أيزومتريًا.</div>'+
      '<div id="pf697-upload-summary" class="muted">لم تُضف صور منتج بعد.</div>';
    pane.insertBefore(card,pane.firstChild);
    var files=$('#pf697-product-files');
    $('#pf697-build-product').addEventListener('click',function(){
      var selected=Array.prototype.slice.call(files.files||[]);
      addImages(selected);
    });
    $('#pf697-style').addEventListener('change',function(){setStyle(this.value);});
    $('#pf697-add-2d').addEventListener('click',function(){
      setStyle('hybrid');
      if(typeof window.PF69AddFrom2D==='function')window.PF69AddFrom2D();
      else toast('اختر طبقات 2D ثم أعد المحاولة.');
    });
    var s=currentScene();$('#pf697-style').value=s.productionStyle==='standard'?'hybrid':s.productionStyle;
    $('#pf697-style-status').textContent='النمط الحالي: '+STYLE_LABELS[s.productionStyle||'standard']+'.';
  }
  function curve(points){
    return new THREE.CatmullRomCurve3(points,false,'catmullrom',0.35);
  }
  function syncIsometricCamera(){
    if(!PF68.renderer||typeof THREE==='undefined')return;
    var p=State.project,s=currentScene(),aspect=p.width/p.height;
    var target=new THREE.Vector3(0,1,-3.5);
    if(!PF68.camera||!PF68.camera.isOrthographicCamera){
      PF68.camera=new THREE.OrthographicCamera(-4.4*aspect,4.4*aspect,4.4,-4.4,.08,140);
    }else{
      PF68.camera.left=-4.4*aspect;PF68.camera.right=4.4*aspect;
      PF68.camera.top=4.4;PF68.camera.bottom=-4.4;PF68.camera.updateProjectionMatrix();
    }
    var pos=target.clone().add(new THREE.Vector3(6.2,6.2,6.2));
    PF68.pathCurve=curve([pos,pos.clone()]);
    PF68.lookCurve=curve([target,target.clone()]);
  }
  function install3DStyleHooks(){
    if(PF68.__pf697ProductHooks)return;
    var build=PF68.buildNow.bind(PF68);
    PF68.buildNow=function(s){
      var r=build(s);
      if(s.productionStyle==='holographic'&&this.scene&&this.anim){
        (this.anim.editables||[]).forEach(function(en){
          if(!en.obj||!en.obj.userData.pf69ImageBox)return;
          var box=en.obj.children.find(function(c){return c.userData&&c.userData.pf69ImageBox;});
          if(!box)return;
          box.userData.pf697Faces=box.children.map(function(f){return {object:f,position:f.position.clone(),quaternion:f.quaternion.clone()};});
          var product=en.obj.children.find(function(c){return c.userData&&c.userData.pf69ImageBox;});
          if(!product)return;
          var dims=product.userData.pf69Object||{};
          var edges=new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(dims.width||2.1,dims.height||2.8,dims.depth||.72)),
            new THREE.LineBasicMaterial({color:0x48eaff,transparent:true,opacity:.9})
          );
          edges.position.y=(dims.height||2.8)/2;
          edges.userData.pf697HoloEdge=true;en.obj.add(edges);
          box.children.forEach(function(face){
            if(face.material){face.material.transparent=true;face.material.opacity=.72;face.material.side=THREE.DoubleSide;face.material.needsUpdate=true;}
          });
        });
      }
      return r;
    };
    var oldRender=PF68.renderAt.bind(PF68);
    PF68.renderAt=function(t){
      var style=currentScene().productionStyle;
      if(style==='isometric')syncIsometricCamera();
      else if(this.camera&&this.camera.isOrthographicCamera){
        this.camera=new THREE.PerspectiveCamera(currentScene().fov,State.project.width/State.project.height,.08,140);
        this.pathCurve=curve(currentScene().points.map(function(p){return new THREE.Vector3(p.x,p.y,p.z);}));
        this.lookCurve=curve(currentScene().looks.map(function(p){return new THREE.Vector3(p.x,p.y,p.z);}));
      }
      var result=oldRender(t);
      var a=this.anim;
      if(a&&a.editables&&style==='exploded'){
        a.editables.forEach(function(en){
          var box=en.obj&&en.obj.children&&en.obj.children.find(function(c){return c.userData&&c.userData.pf69ImageBox;});
          if(!box)return;
          if(!box.userData.pf697Faces)box.userData.pf697Faces=box.children.map(function(f){return {object:f,position:f.position.clone()};});
          var amount=.82*(.5-.5*Math.cos(Math.max(0,t)*1.15));
          box.userData.pf697Faces.forEach(function(rec){
            var pos=rec.position;
            var len=Math.hypot(pos.x,pos.y,pos.z)||1;
            rec.object.position.set(pos.x+pos.x/len*amount,pos.y+pos.y/len*amount,pos.z+pos.z/len*amount);
          });
        });
        this.renderer.render(this.scene,this.camera);
      }
      if(a&&a.editables&&style==='holographic'){
        a.editables.forEach(function(en){
          var edge=en.obj&&en.obj.children&&en.obj.children.find(function(c){return c.userData&&c.userData.pf697HoloEdge;});
          if(edge){edge.rotation.y=t*.18;edge.material.opacity=.68+.24*Math.sin(t*3);}
        });
        this.renderer.render(this.scene,this.camera);
      }
      return result;
    };
    PF68.__pf697ProductHooks=true;
  }
  window.PFProductBuilder={addImages:addImages,setStyle:setStyle,styles:STYLE_LABELS};
  function boot(){
    var tries=0,iv=setInterval(function(){
      tries++;
      if(typeof PF68!=='undefined'&&$('#tab-3d')){
        clearInterval(iv);
        try{installUI();install3DStyleHooks();}catch(e){console.error('Product builder initialization failed',e);toast('تعذر تهيئة منشئ المنتج: '+e.message);}
      }else if(tries>100)clearInterval(iv);
    },100);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);
  else boot();
})();
