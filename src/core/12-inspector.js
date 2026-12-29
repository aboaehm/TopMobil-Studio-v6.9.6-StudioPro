/* ---------- 12) Inspector ---------- */
const numField=(label,prop,val,extra)=>'<label class="field"><span>'+label+'</span><input type="number" data-prop="'+prop+'" value="'+attr(val)+'" '+(extra||'')+'></label>';
const rangeField=(label,prop,val,min,max,step)=>'<label class="field"><span>'+label+' <b class="val">'+attr(val)+'</b></span><input type="range" data-prop="'+prop+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+attr(val)+'"></label>';
const colorField=(label,prop,val)=>'<label class="field"><span>'+label+'</span><input type="color" data-prop="'+prop+'" value="'+safeColor(val)+'"></label>';
const checkField=(label,prop,on)=>'<label class="chk"><input type="checkbox" data-prop="'+prop+'" '+(on?'checked':'')+'> '+label+'</label>';
const selectField=(label,prop,val,opts)=>'<label class="field"><span>'+label+'</span><select data-prop="'+prop+'">'+Object.keys(opts).map(k=>'<option value="'+attr(k)+'" '+(String(val)===k?'selected':'')+'>'+esc(opts[k])+'</option>').join('')+'</select></label>';

const Inspector={
  render(){
    const box=$('#inspector');if(!box)return;
    if(State.bgSelected){box.innerHTML=this.bgHTML();this.bindBg();return;}
    const els=State.sel.map(findEl).filter(Boolean);
    if(!els.length){
      box.innerHTML='<div class="muted">اختر عنصراً لتعديل خصائصه. يمكنك السحب على اللوحة للتحريك، وتغيير الحجم من المقابض، والتدوير من المقبض الدائري. Shift/Ctrl + النقر لتحديد أكثر من عنصر.</div>';
      return;
    }
    const el=els[els.length-1];
    let h='';
    if(els.length>1)h+=this.alignHTML();
    h+='<div class="insp-section"><div class="insp-title">عام</div>';
    h+='<label class="field"><span>الاسم</span><input type="text" data-prop="name" value="'+attr(el.name||'')+'"></label>';
    h+='<div class="grid2">'+numField('X','x',Math.round(el.x))+numField('Y','y',Math.round(el.y))+numField('العرض','w',Math.round(el.w))+numField('الارتفاع','h',Math.round(el.h))+'</div>';
    h+=rangeField('الدوران','rotation',Math.round(el.rotation||0),-180,180,1);
    h+=rangeField('الشفافية','opacity',r2(el.opacity==null?1:el.opacity),0,1,0.01);
    h+='</div>';
    if(el.type==='text')h+=this.textHTML(el);
    if(el.type==='shape')h+=this.shapeHTML(el);
    if(el.type==='image')h+=this.imageHTML(el);
    if(el.type==='fx')h+=this.fxHTML(el);
    h+=this.effectsHTML(el);
    h+=this.motionHTML(el);
    box.innerHTML=h;
    this.bind(el);
    const ta=box.querySelector('#insText');
    if(ta)ta.value=el.text||'';
  },
  quick(action){
    const ids=[...State.sel],els=ids.map(findEl).filter(Boolean);if(!els.length)return;
    History.snap(true);
    if(action==='delete'){State.project.elements=State.project.elements.filter(e=>!ids.includes(e.id));State.sel=[];}
    else if(action==='duplicate'){
      const copies=els.map(e=>{const c=JSON.parse(JSON.stringify(e));c.id=uid();c.name=(c.name||'عنصر')+' نسخة';c.x+=18;c.y+=18;return c;});
      State.project.elements.push(...copies);State.sel=copies.map(e=>e.id);
    }else if(action==='lock'){els.forEach(e=>e.locked=!e.locked);}
    else if(action==='front'){els.forEach(e=>{State.project.elements=State.project.elements.filter(x=>x.id!==e.id);State.project.elements.push(e);});}
    else if(action==='back'){els.slice().reverse().forEach(e=>{State.project.elements=State.project.elements.filter(x=>x.id!==e.id);State.project.elements.unshift(e);});}
    else if(action==='center'){els.forEach(e=>{e.x=(State.project.width-e.w)/2;e.y=(State.project.height-e.h)/2;});}
    Render.all();
  },
  alignHTML(){
    return '<div class="insp-section"><div class="insp-title">محاذاة وتوزيع ('+State.sel.length+' عناصر)</div>'+
      '<div class="grid3">'+
      '<button type="button" class="mini" data-align-el="left">يسار</button>'+
      '<button type="button" class="mini" data-align-el="hcenter">وسط أفقي</button>'+
      '<button type="button" class="mini" data-align-el="right">يمين</button>'+
      '<button type="button" class="mini" data-align-el="top">أعلى</button>'+
      '<button type="button" class="mini" data-align-el="vcenter">وسط رأسي</button>'+
      '<button type="button" class="mini" data-align-el="bottom">أسفل</button>'+
      '</div>'+
      '<div class="grid2" style="margin-top:5px">'+
      '<button type="button" class="mini" data-align-el="distH">توزيع أفقي</button>'+
      '<button type="button" class="mini" data-align-el="distV">توزيع رأسي</button>'+
      '</div></div>';
  },
  gradHTML(el){
    let h=checkField('تدرج لوني','grad.on',el.grad.on);
    if(el.grad.on){
      h+='<div class="grid3">'+colorField('لون 1','grad.c1',el.grad.c1)+colorField('لون 2','grad.c2',el.grad.c2)+numField('الزاوية','grad.angle',el.grad.angle)+'</div>';
    }
    return h;
  },
  textHTML(el){
    let h='<div class="insp-section"><div class="insp-title">النص</div>';
    h+='<label class="field"><span>المحتوى</span><textarea id="insText" data-prop="text"></textarea></label>';
    h+=selectField('نوع الخط','fontFamily',el.fontFamily,FONTS);
    h+='<div class="grid2">'+numField('حجم الخط','fontSize',el.fontSize,'min="6" max="300"')+
      selectField('السُمك','fontWeight',el.fontWeight,{'normal':'عادي','bold':'عريض','500':'500','600':'600','700':'700','800':'800','900':'900'})+'</div>';
    h+='<div class="grid2">'+numField('تباعد الحروف','letterSpacing',el.letterSpacing)+numField('تباعد الأسطر','lineHeight',el.lineHeight,'step="0.05"')+'</div>';
    h+='<div class="grid2">'+colorField('اللون','color',el.color)+selectField('الاتجاه','direction',el.direction,{rtl:'عربي RTL',ltr:'لاتيني LTR'})+'</div>';
    h+=this.gradHTML(el);
    h+='<div class="grid3" style="margin-top:5px">'+
      '<button type="button" class="mini '+(el.align==='right'?'primary':'')+'" data-align="right">يمين</button>'+
      '<button type="button" class="mini '+(el.align==='center'?'primary':'')+'" data-align="center">وسط</button>'+
      '<button type="button" class="mini '+(el.align==='left'?'primary':'')+'" data-align="left">يسار</button>'+
      '</div>';
    h+='</div>';
    return h;
  },
  shapeHTML(el){
    let h='<div class="insp-section"><div class="insp-title">الشكل</div>';
    h+=selectField('النوع','shape',el.shape,{rect:'مستطيل',circle:'دائرة / بيضاوي',line:'خط',triangle:'مثلث',pill:'كبسولة'});
    h+='<div class="grid2">'+colorField('اللون','color',el.color)+numField('الاستدارة','radius',el.radius)+'</div>';
    if(el.shape==='line')h+=numField('سُمك الخط','lineWidth',el.lineWidth==null?6:el.lineWidth);
    h+=this.gradHTML(el);
    h+='</div>';
    return h;
  },
  imageHTML(el){
    let h='<div class="insp-section"><div class="insp-title">الصورة</div>';
    h+='<label class="field"><span>استبدال الصورة</span><input type="file" accept="image/*" id="insImgReplace"></label>';
    h+='<div class="grid2">'+selectField('الملاءمة','fit',el.fit,{contain:'احتواء',cover:'ملء مع قص'})+numField('استدارة الحواف','imgRadius',el.imgRadius,'min="0"')+'</div>';
    h+='<div class="grid2"><button type="button" id="pf-img-flipH">⇋ قلب أفقي</button><button type="button" id="pf-img-flipV">⇅ قلب عمودي</button></div>';
    h+='<div class="grid2"><button type="button" id="pf-img-rot90">⟳ تدوير 90°</button><button type="button" id="pf-img-rotReset">تصفير التدوير</button></div>';
    h+='<div class="grid3">'+
      numField('تكبير','zoom',el.zoom,'step="0.05" min="0.2" max="4"')+
      numField('إزاحة X','offX',el.offX,'step="0.05" min="-1" max="1"')+
      numField('إزاحة Y','offY',el.offY,'step="0.05" min="-1" max="1"')+
      '</div>';
    h+='<div class="row" style="margin-top:4px">'+
      '<button type="button" class="mini" data-set-radius="0">بدون قناع</button>'+
      '<button type="button" class="mini" data-set-radius="999">قناع دائري</button>'+
      '<button type="button" class="mini" data-set-radius="36">زوايا كبيرة</button>'+
      '</div>';
    h+=checkField('أصل هوية محمي (protected)','protected',el.protected);
    h+='</div>';
    return h;
  },
  fxHTML(el){
    let h='<div class="insp-section"><div class="insp-title">المؤثر</div>';
    h+=selectField('النوع','fx',el.fx,FX.list);
    h+='<div class="grid2">'+colorField('اللون','color',el.color)+colorField('اللون 2','color2',el.color2)+'</div>';
    h+=rangeField('الكثافة','intensity',r2(el.intensity==null?.6:el.intensity),0,1,0.01);
    h+=rangeField('السرعة','speed',r2(el.speed==null?1:el.speed),0,3,0.05);
    h+=numField('عدد الجزيئات/العناصر','count',el.count==null?26:el.count,'min="4" max="90"');
    h+='</div>';
    return h;
  },
  effectsHTML(el){
    let h='<div class="insp-section"><div class="insp-title">المؤثرات المرئية</div>';
    h+=checkField('ظل خارجي','shadow.on',el.shadow.on);
    if(el.shadow.on){
      h+='<div class="grid2">'+colorField('لون الظل','shadow.color',el.shadow.color)+numField('التمويه','shadow.blur',el.shadow.blur)+'</div>';
      h+='<div class="grid2">'+numField('إزاحة X','shadow.x',el.shadow.x)+numField('إزاحة Y','shadow.y',el.shadow.y)+'</div>';
    }
    h+=checkField('توهج / نيون','glow.on',el.glow.on);
    if(el.glow.on){
      h+='<div class="grid2">'+colorField('لون التوهج','glow.color',el.glow.color)+numField('الحجم','glow.size',el.glow.size)+'</div>';
    }
    h+=checkField('تمويه (Blur)','blur.on',el.blur.on);
    if(el.blur.on)h+=numField('مقدار التمويه','blur.amount',el.blur.amount,'min="0" max="40" step="0.5"');
    h+=checkField('حدود / خط خارجي','stroke.on',el.stroke.on);
    if(el.stroke.on){
      h+='<div class="grid2">'+colorField('لون الحدود','stroke.color',el.stroke.color)+numField('السُمك','stroke.width',el.stroke.width,'min="0" step="0.5"')+'</div>';
    }
    h+='</div>';
    return h;
  },
  motionHTML(el){
    let h='<div class="insp-section"><div class="insp-title">الحركة (In / Out)</div>';
    h+='<div class="grid2">'+selectField('دخول','motion.in.type',el.motion.in.type,Anim.list)+
      numField('مدة الدخول','motion.in.duration',el.motion.in.duration,'step="0.1" min="0.1" max="10"')+'</div>';
    h+=selectField('منحنى الدخول','motion.in.easing',el.motion.in.easing,Ease.list);
    h+='<div class="grid2">'+selectField('خروج','motion.out.type',el.motion.out.type,Anim.list)+
      numField('مدة الخروج','motion.out.duration',el.motion.out.duration,'step="0.1" min="0.1" max="10"')+'</div>';
    h+=selectField('منحنى الخروج','motion.out.easing',el.motion.out.easing,Ease.list);
    h+='<div class="grid2">'+numField('بداية المسار (ث)','start',r2(el.start),'step="0.1" min="0"')+
      numField('مدة الظهور (ث)','duration',r2(el.duration),'step="0.1" min="0.2"')+'</div>';
    const ks=(State.keySel&&State.keySel.elId===el.id)?(el.kf||[]).find(k=>k.id===State.keySel.kfId):null;
    h+='<div class="row" style="margin-top:6px">'+
      '<button type="button" class="mini" data-kfadd="1">+ Keyframe عند المؤشر</button>'+
      (ks?'<button type="button" class="mini danger" data-kfdel="1">حذف الـ Keyframe المحدد</button>':'')+
      '</div>';
    if(ks){
      h+='<div class="grid2">'+numField('زمن KF (ث)','__kf.t',ks.t,'step="0.05" min="0"')+
        selectField('منحنى','__kf.ease',ks.ease||'easeInOut',Ease.list)+'</div>';
      h+='<div class="grid3">'+numField('إزاحة X','__kf.dx',r2(ks.dx||0))+numField('إزاحة Y','__kf.dy',r2(ks.dy||0))+
        numField('تكبير','__kf.scale',r2(ks.scale==null?1:ks.scale),'step="0.05"')+'</div>';
      h+='<div class="grid3">'+numField('دوران','__kf.rot',r2(ks.rot||0))+
        numField('شفافية','__kf.opacity',r2(ks.opacity==null?1:ks.opacity),'step="0.05" min="0" max="1"')+
        numField('قلب X','__kf.sx',r2(ks.sx==null?1:ks.sx),'step="0.05"')+'</div>';
    }
    h+='</div>';
    return h;
  },
  bgHTML(){
    const bg=State.project.bg;
    let h='<div class="insp-section"><div class="insp-title">إعدادات الخلفية</div>';
    h+='<label class="field"><span>النوع</span><select data-bg="type">'+
      Object.keys(BG.types).map(k=>'<option value="'+k+'" '+(bg.type===k?'selected':'')+'>'+esc(BG.types[k])+'</option>').join('')+
      '</select></label>';
    h+='<div class="grid2">'+
      '<label class="field"><span>اللون 1</span><input type="color" data-bg="c1" value="'+safeColor(bg.c1)+'"></label>'+
      '<label class="field"><span>اللون 2</span><input type="color" data-bg="c2" value="'+safeColor(bg.c2)+'"></label>'+
      '</div>';
    h+='<div class="grid2">'+
      '<label class="field"><span>لون التمييز</span><input type="color" data-bg="accent" value="'+safeColor(bg.accent)+'"></label>'+
      '<label class="field"><span>الزاوية</span><input type="number" data-bg="angle" value="'+attr(bg.angle)+'" step="5"></label>'+
      '</div>';
    h+='<label class="field"><span>الكثافة <b class="val">'+attr(bg.intensity)+'</b></span><input type="range" data-bg="intensity" min="0" max="1" step="0.01" value="'+attr(bg.intensity)+'"></label>';
    h+='<label class="chk"><input type="checkbox" data-bg="animate" '+(bg.animate?'checked':'')+'> تحريك الخلفية في المعاينة</label>';
    h+='<div class="row"><button type="button" class="mini" data-bgpreset="reset">استعادة ألوان PrimoFi</button></div>';
    h+='<div class="muted">اختر العنصر من اللوحة لإلغاء تحديد الخلفية والعودة لخصائص العناصر.</div>';
    h+='</div>';
    return h;
  },
  bind(el){
    const box=$('#inspector');
    box.querySelectorAll('[data-prop]').forEach(inp=>{
      inp.addEventListener('input',()=>{
        History.snap();
        const path=inp.dataset.prop;
        let val=(inp.type==='checkbox')?inp.checked:((inp.type==='number'||inp.type==='range')?+inp.value:inp.value);
        if(path.indexOf('__kf.')===0){
          const ks=(State.keySel&&State.keySel.elId===el.id)?(el.kf||[]).find(k=>k.id===State.keySel.kfId):null;
          if(ks){
            setPath(ks,path.slice(5),val);
            Timeline.render();Renderer.render();Autosave.schedule();
          }
          return;
        }
        if(path==='text'){if(el.type!=='text')return;el.text=val;}
        else if(path==='name'){el.name=val;}
        else{
          if(path==='duration')val=Math.max(.2,+val);
          if(path==='start')val=clamp(+val,0,Math.max(0,State.project.duration-.2));
          State.sel.forEach(id=>{const e=findEl(id);if(!e)return;if(path==='text'&&e.type!=='text')return;setPath(e,path,val);});
        }
        const lbl=inp.closest('.field')?inp.closest('.field').querySelector('.val'):null;
        if(lbl&&inp.type==='range')lbl.textContent=val;
        if(path==='start'||path==='duration'||path.indexOf('motion')===0)Timeline.render();
        Renderer.render();Overlay.update();Autosave.schedule();
        if(path.slice(-3)==='.on')Inspector.render();
      });
    });
    box.querySelectorAll('[data-align]').forEach(b=>{
      b.onclick=()=>{History.snap(true);State.sel.forEach(id=>{const e=findEl(id);if(e&&e.type==='text')e.align=b.dataset.align;});Inspector.render();Renderer.render();Autosave.schedule();};
    });
    box.querySelectorAll('[data-align-el]').forEach(b=>{b.onclick=()=>alignEls(b.dataset.alignEl);});
    box.querySelectorAll('[data-set-radius]').forEach(b=>{
      b.onclick=()=>{History.snap(true);State.sel.forEach(id=>{const e=findEl(id);if(e&&e.type==='image')e.imgRadius=+b.dataset.setRadius;});Inspector.render();Renderer.render();Autosave.schedule();};
    });
    const rep=box.querySelector('#insImgReplace');
    if(rep)rep.onchange=ev=>{
      const f=ev.target.files?ev.target.files[0]:null;if(!f)return;
      const rd=new FileReader();
      rd.onload=()=>{History.snap(true);el.src=rd.result;el.imgName=f.name;if(!el.name)el.name=f.name;Render.selection();Renderer.render();Autosave.schedule();};
      rd.readAsDataURL(f);ev.target.value='';
    };
    const ka=box.querySelector('[data-kfadd]');if(ka)ka.onclick=()=>KF.add();
    const kd=box.querySelector('[data-kfdel]');if(kd)kd.onclick=()=>KF.del();
    const ta=box.querySelector('#insText');if(ta)ta.value=el.text||'';
  },
  bindBg(){
    const box=$('#inspector');const bg=State.project.bg;
    box.querySelectorAll('[data-bg]').forEach(inp=>{
      inp.addEventListener('input',()=>{
        History.snap();
        const path=inp.dataset.bg;
        let v=(inp.type==='checkbox')?inp.checked:((inp.type==='number'||inp.type==='range')?+inp.value:inp.value);
        setPath(bg,path,v);
        const lbl=inp.closest('.field')?inp.closest('.field').querySelector('.val'):null;
        if(lbl&&inp.type==='range')lbl.textContent=v;
        Renderer.render();LeftTabs.bgThumbs();Autosave.schedule();
      });
    });
    const rst=box.querySelector('[data-bgpreset="reset"]');
    if(rst)rst.onclick=()=>{History.snap(true);const t=bg.type;State.project.bg={...BG_DEFAULTS,type:t};Inspector.render();Renderer.render();LeftTabs.bgThumbs();Autosave.schedule();};
  },
  syncGeometry(){
    const el=primaryEl();if(!el)return;
    const box=$('#inspector');
    const set=(prop,v)=>{const i=box.querySelector('[data-prop="'+prop+'"]');if(i&&document.activeElement!==i)i.value=Math.round(v*10)/10;};
    set('x',el.x);set('y',el.y);set('w',el.w);set('h',el.h);set('rotation',el.rotation||0);
  }
}; window.Inspector=Inspector;

