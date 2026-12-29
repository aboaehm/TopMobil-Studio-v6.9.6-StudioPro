/* ---------- 17A) Full video AI bridge ---------- */
let videoReferenceData=[];
function readImageFile(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve({name:file.name,src:String(r.result)});r.onerror=reject;r.readAsDataURL(file);});}
function initVideoRefs(){
 const inp=$('#videoRefs');if(!inp) return;
 inp.addEventListener('change',async ev=>{
   try{
    const files=[...ev.target.files||[]].filter(f=>f.type.startsWith('image/')).slice(0,12);
    videoReferenceData=await Promise.all(files.map(readImageFile));
    State.project.assets=State.project.assets||[];
    videoReferenceData.forEach(x=>{if(!State.project.assets.some(a=>a.name===x.name&&a.src===x.src))State.project.assets.push({id:uid(),name:x.name,type:'image',src:x.src,text:'',protected:false});});
    Assets.render();Autosave.schedule();
    const box=$('#videoRefNames');if(box)box.textContent=videoReferenceData.length?'تم حفظ الصور كأصول بالمشروع: '+videoReferenceData.map(x=>x.name).join('، '):'لم تُضف صور مرجعية.';
   }catch(e){toast('تعذر قراءة إحدى الصور: '+e.message);}
 });
}
function generateVideoPrompt(){
 const brief=$('#videoBrief').value.trim();if(!brief){toast('اكتب فكرة الفيديو أولاً');return;}
 const p=State.project,fmt=$('#videoFormat').value==='current'?p.format:$('#videoFormat').value;
 const dims=FORMATS[fmt]||[p.width,p.height],dur=clamp( +$('#videoLength').value||15,3,30);
 const scenes=clamp( +$('#videoScenes').value||5,1,12),span=(dur/scenes).toFixed(2);
 const styleId=$('#videoStyle').value;
 const styles={
  cinematic:{name:'تقني سينمائي',look:'إضاءة اتجاهية وعمق طبقي وتباين سينمائي، مع نقطة تركيز واضحة ومساحة تنفس.'},
  tech:{name:'إنفوجرافيك تقني أيزومتري',look:'طبقات أيزومترية منظمة، خطوط ربط دقيقة، عمق بصري وظلال واضحة؛ لا تدّعِ أنها كاميرا 3D حقيقية في مشروع 2D.'},
  motion:{name:'موشن جرافيك نظيف',look:'أشكال ورسوم متجهة مرنة، إيقاع واضح، حركة سلسة وتكوين غير مزدحم.'},
  product:{name:'إعلان منتج راقٍ',look:'المنتج هو البطل، إضاءة استوديو، دوران/اقتراب بصري محدود، ولمعات محسوبة دون إخفاء تفاصيله.'},
  story:{name:'قصة بصرية قصيرة',look:'تطور بصري مترابط من افتتاحية إلى كشف ثم نتيجة، مع انتقال سببي لا لقطات عشوائية.'},
  science:{name:'توضيح علمي',look:'رسوم تفسيرية دقيقة، طبقات أو مقاطع توضح الآلية، وتسميات قصيرة لا تزاحم الرسم.'},
  whiteboard:{name:'شرح مرسوم',look:'خطوط ورسوم مرسومة تدريجياً، مساحات فاتحة ذات تباين قوي، وإبراز الفكرة قبل الزينة.'}
 };
 const profile=styles[styleId]||styles.motion;
 const refNames=videoReferenceData.map((x,i)=>(i+1)+'. '+x.name).join('\n')||'لا توجد صور مرفقة';
 const palette={cinematic:'#10131D / #262B38 / #F4C9A8',tech:'#06172B / #087FBD / #53D3F2',motion:'#F7FAFC / #102C49 / #26B5DC',product:'#071A31 / #EAF6FC / #D4A64E',story:'ألوان مرتبطة بقصة الموضوع مع تباين واضح',science:'#F4F8FB / #092B55 / #26B5DC',whiteboard:'#FFFFFF / #12324A / #087FBD'}[styleId]||'#092B55 / #087FBD / #26B5DC';
 const prompt=[
 'أنت المخرج الإبداعي ومهندس المشاهد في PrimoFi / TopMobile Studio. أنشئ مشروعاً إعلانياً أو تفسيرياً متكاملاً قابلاً للاستيراد والتحرير، لا مجرد وصف بصري.',
 '',
 'الفكرة والنص المرجعي: '+brief,
 'المقاس: '+fmt+' ('+dims[0]+'×'+dims[1]+'). المدة الكاملة: '+dur+' ثانية. العدد المستهدف: '+scenes+' مشاهد زمنية تقريباً؛ متوسط المشهد '+span+' ثانية، ووزّع الزمن حسب أهمية الحدث لا بالتساوي الإجباري.',
 'الأسلوب المختار: '+profile.name+'. اتجاه المعالجة: '+profile.look,
 'ألوان مقترحة عند غياب هوية مرفقة: '+palette+'. اجعل العناصر المحورية مشبعة وواضحة؛ تجنب البهتان، مع توازن الألوان وعدم تحويل كل لقطة إلى ألوان صارخة.',
 '',
 'الأصول والصور المرجعية (هذه أسماء محلية فقط؛ أعد رفع الملفات نفسها إلى نموذج AI حتى يراها):',
 refNames,
 'إذا وصلتك صورة منتج أو شعار: حافظ على شكله وملصقه ونسبه وألوانه، ولا تعِد اختراعه أو تكتب مواصفات غير موجودة. إن لم تصلك الصورة الفعلية، أنشئ صورة بديلة باسم imgName واضح وsrc فارغ ليتم استبدالها داخل الاستوديو.',
 '',
 'التخطيط الإبداعي — أربعة محاور:',
 '1) المخرج: كوّن قوساً بصرياً مناسباً للموضوع، يبدأ بخطّاف بصري واضح، ثم كشف/شرح أو إثبات، وينتهي بخلاصة أو دعوة بسيطة فقط إن كانت مناسبة. ادمج المراحل عند قلة المشاهد، ولا تكررها آلياً إذا كان الموضوع تعليمياً أو قصصياً.',
 '2) التكوين والأسلوب: بطل بصري واحد لكل مشهد مع عناصر مساندة قليلة. ضع العناوين والتسميات داخل شارات أو بطاقات مرتبطة بعنصرها، ولا تترك نصوصاً عائمة. حافظ على هوامش آمنة، وتباين قوي، ولا تجعل التصميم كله صناديق ونصوصاً.',
 '3) الأصول: استخدم رسوماً SVG مضمّنة آمنة بصيغة data:image/svg+xml;charset=utf-8,... للأشكال المعقدة عندما تكون عملية؛ وإلا استخدم عناصر شكل أصلية أو image placeholders بأسماء دقيقة. لا تضع JavaScript أو event attributes أو روابط خارجية أو HTML داخل SVG/JSON. لا تستبدل أصل المنتج بصورة خيالية.',
 '4) الحركة والجودة: استخدم الدخول والخروج المدعومين فقط، وKeyframes للانتقال أو النبض أو الاقتراب البسيط عند الحاجة. خصائص KF المسموحة: t, dx, dy, scale, rot, opacity, sx, ease؛ وt بالثواني من بداية الفيديو. قيم ease: linear, easeIn, easeOut, easeInOut, backOut, elastic, bounce. افحص التوقيت والحدود والتداخل قبل الإخراج.',
 '',
 'قواعد التوقيت والبناء:',
 '- أنشئ '+scenes+' مقاطع متتابعة تغطي 0–'+dur+' ثانية، وعبّر عنها في start وduration للعناصر؛ لا تُنشئ مصفوفة scenes لأن مستورد الفيديو الحالي يستقبل elements مسطحة على خط زمني واحد.',
 '- اجعل التغييرات البصرية مقصودة، مع تداخل خفيف فقط عند الحاجة. لا تترك فجوات زمنية أو عناصر خارج اللوحة أو حركة تستمر بعد النهاية.',
 '- اجعل كل نص قصيراً وصحيحاً. لا تضف أرقاماً أو مزايا أو أسعاراً غير واردة في الفكرة أو الصور المرجعية. لا تستخدم كتابة زخرفية مولدة داخل صورة المنتج.',
 '- في أسلوب 3D/Aيزومتري داخل هذا المسار، استخدم عمقاً بصرياً مرسوماً قابلاً للتحرير؛ حركة الكاميرا الحقيقية تُضبط في تبويب 3D منفصل.',
 '',
 'مخطط الاستيراد الإلزامي: أخرج كائناً واحداً بهذا الحقول فقط، مع عناصر فعلية لا أمثلة مختصرة:',
 '{"version":2,"name":"اسم المشروع","format":"'+fmt+'","width":'+dims[0]+',"height":'+dims[1]+',"duration":'+dur+',"bg":{"type":"gradient","c1":"#092B55","c2":"#087FBD","accent":"#26B5DC"},"elements":[...] }',
 'الأنواع المسموحة فقط: text, shape, image, fx. الأشكال: rect, circle, line, triangle, pill. مؤثرات FX: waves, rays, particles, rings, signal, grid, smoke, glow, light. الحركات: none, fade, rise, drop, slideRight, slideLeft, zoomIn, zoomOut, pop, rotateIn, flipIn, blurIn.',
 'لكل عنصر استخدم name, x, y, w, h, start, duration. للنص استخدم text,fontSize,fontWeight,color,align,direction,fontFamily,letterSpacing,lineHeight. للصورة استخدم src وimgName وfit؛ لا روابط خارجية. للحركة استخدم motion.in/out وkf وفق الحقول أعلاه فقط.',
 'أخرج JSON صالحاً فقط، بلا Markdown أو شرح أو مفاتيح غير مدعومة. يجب أن يستورده زر «إنتاج الفيديو القابل للتحرير» مباشرة. لا تضع مفاتيح API أو كوداً تنفيذياً.'
 ].join('\n');
 $('#videoPrompt').value=prompt;toast('تم إنشاء Prompt Director متوافق مع المشروع');
}
function copyVideoPrompt(){
 const t=$('#videoPrompt').value;if(!t){toast('أنشئ Prompt أولاً');return;}
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(t).then(()=>toast('تم نسخ Prompt')).catch(()=>{const x=$('#videoPrompt');x.select();document.execCommand('copy');});
 else{const x=$('#videoPrompt');x.select();document.execCommand('copy');toast('تم النسخ');}
}
function importGeneratedVideoFile(ev){
 const f=ev.target.files?.[0];ev.target.value='';if(!f)return;
 const r=new FileReader();r.onload=()=>{$('#videoJSON').value=String(r.result||'');importGeneratedVideo();};r.readAsText(f);
}
function importGeneratedVideo(){
 const raw=$('#videoJSON').value.trim();if(!raw){toast('الصق JSON الناتج أولاً');return;}
 let obj;try{obj=JSON.parse(raw.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));}catch(e){toast('JSON غير صالح: '+e.message);return;}
 const proj=obj.project&&Array.isArray(obj.project.elements)?obj.project:obj;
 const list=Array.isArray(proj)?proj:(Array.isArray(proj.elements)?proj.elements:null);
 if(!list){toast('لم أجد مصفوفة elements داخل الناتج');return;}
 const targetFormat=FORMATS[proj.format]?proj.format:State.project.format;
 const dims=FORMATS[targetFormat]||[State.project.width,State.project.height];
 const duration=clamp(+proj.duration||+$ ('#videoLength').value||15,1,120);
 const next=newProjectData();
 next.name=String(proj.name||'AI Video — PrimoFi');
 next.format=targetFormat;next.width=+proj.width||dims[0];next.height=+proj.height||dims[1];next.duration=duration;
 next.bg={...BG_DEFAULTS,...(proj.bg&&typeof proj.bg==='object'?proj.bg:{})};
 next.brandLock=State.project.brandLock;
 let added=0,missing=[];
 list.forEach((rawEl,index)=>{
  if(!rawEl||typeof rawEl!=='object')return;
  const src={...rawEl};
  if(src.type==='image'&&!src.src){src.src='';src.imgName=src.imgName||src.name||('صورة قابلة للاستبدال '+(index+1));missing.push(src.imgName);}
  const e=normalizeImportedEl(src);
  if(e){e.start=clamp(+src.start||0,0,duration);e.duration=clamp(+src.duration||duration-e.start,.2,Math.max(.2,duration-e.start));if(e.type==='image'&&!e.src){e.name=e.imgName||e.name||'استبدل الصورة';}next.elements.push(e);added++;}
 });
 if(!added){toast('لم توجد عناصر متوافقة. راجع الأنواع والحقول في JSON.');return;}
 if(!confirm('سيتم إنشاء مشروع جديد من '+added+' عنصر. سيبقى مشروعك الحالي محفوظاً في سجل التراجع والحفظ التلقائي. متابعة؟'))return;
 History.snap(true);State.project=migrate(next);State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;ImgLayers.clear();Render.all();syncMode();
 $('#videoJSON').value='';toast('تم إنشاء مشروع الفيديو: '+added+' عنصر'+(missing.length?' — أضف صور العناصر النائبة من تبويب إضافة':''));
}

function copyAIPrompt(){
  const t=$('#aiPrompt').value;if(!t){toast('ولّد الطلب أولاً');return;}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(()=>toast('تم نسخ الطلب')).catch(()=>{$('#aiPrompt').select();document.execCommand('copy');toast('تم النسخ');});
  }else{$('#aiPrompt').select();try{document.execCommand('copy');}catch(e){}toast('تم النسخ');}
}
function importAIResult(ev){
  const f=ev.target.files?ev.target.files[0]:null;if(!f)return;
  ev.target.value='';
  const rd=new FileReader();
  if(f.type.indexOf('image/')===0){
    rd.onload=()=>addImageData(rd.result,f.name,false);
    rd.readAsDataURL(f);
  }else{
    rd.onload=()=>{$('#aiCode').value=String(rd.result||'');applyAICode();};
    rd.readAsText(f);
  }
}
function sanitizeSVG(svg){
  let s=String(svg);
  s=s.replace(/<script[\s\S]*?<\/script>/gi,'');
  s=s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi,'');
  s=s.replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi,'');
  s=s.replace(/(href|xlink:href)\s*=\s*("|')\s*javascript:[^"']*\2/gi,'');
  s=s.replace(/(href|xlink:href)\s*=\s*("|')\s*(https?:)?\/\/[^"']*\2/gi,'');
  s=s.replace(/url\s*\(\s*("|')?\s*(https?:)?\/\/[^)]*\)/gi,'none');
  if(!/xmlns\s*=/.test(s.slice(0,s.indexOf('>')+1)))s=s.replace(/<svg/i,'<svg xmlns="http://www.w3.org/2000/svg"');
  const head=s.slice(0,s.indexOf('>')+1);
  let w=0,h=0,m;
  m=head.match(/\swidth\s*=\s*["']\s*([\d.]+)/i);if(m)w=+m[1];
  m=head.match(/\sheight\s*=\s*["']\s*([\d.]+)/i);if(m)h=+m[1];
  if(!w||!h){
    let vw=800,vh=600;
    const vb=head.match(/viewBox\s*=\s*["']\s*([\d.-]+)[ ,]+([\d.-]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i);
    if(vb){vw=+vb[3]||800;vh=+vb[4]||600;}
    s=s.replace(/<svg/i,'<svg width="'+vw+'" height="'+vh+'"');
    w=vw;h=vh;
  }
  return {svg:s,w,h};
}
function saveSourceAsset(name,text){
  History.snap(true);
  State.project.assets=State.project.assets||[];
  State.project.assets.push({id:uid(),name:name,type:'text',text:text,src:'',protected:false});
  Assets.render();Autosave.schedule();
  toast('حُفظ النص كمصدر مرجعي في الأصول');
}
function normalizeImportedEl(raw){
  if(!raw||typeof raw!=='object')return null;
  const type=['text','shape','image','fx','video'].includes(raw.type)?raw.type:null;
  if(!type)return null;
  if(type==='image'&&raw.src&&!/^data:image\//i.test(String(raw.src)))return null;
  const e=defaultEl(type);
  const num=(v,d)=>isFinite(+v)?+v:d;
  e.id=uid();
  e.name=String(raw.name||('AI '+type)).slice(0,60);
  e.x=num(raw.x,60);e.y=num(raw.y,60);
  e.w=Math.max(8,num(raw.w,360));e.h=Math.max(8,num(raw.h,80));
  e.rotation=num(raw.rotation,0);e.opacity=clamp(num(raw.opacity,1),0,1);
  e.visible=raw.visible!==false;e.locked=!!raw.locked;
  if(raw.animSvg)e.animSvg=String(raw.animSvg).slice(0,200000);
  if(raw.gaugeText!=null)e.gaugeText=String(raw.gaugeText).slice(0,24);
  if(raw.gaugeUnit!=null)e.gaugeUnit=String(raw.gaugeUnit).slice(0,24);
  if(raw.battPct!=null)e.battPct=clamp(+raw.battPct||97,0,100);
  if(raw.linkFxId)e.linkFxId=String(raw.linkFxId).slice(0,60);
  if(raw.lockTo)e.lockTo=String(raw.lockTo).slice(0,60);
  e.start=clamp(num(raw.start,0),0,Math.max(0,State.project.duration-.2));
  e.duration=clamp(num(raw.duration,State.project.duration-e.start),.2,Math.max(.2,State.project.duration-e.start));
  const copyFxObj=(k)=>{if(raw[k]&&typeof raw[k]==='object'){e[k]={...e[k],...raw[k],on:!!raw[k].on};if(e[k].color)e[k].color=fixColor(e[k].color,e[k].color);}};
  copyFxObj('grad');copyFxObj('shadow');copyFxObj('stroke');copyFxObj('glow');copyFxObj('blur');
  if(type==='text'){
    e.text=String(raw.text!=null?raw.text:(raw.content!=null?raw.content:'نص'));
    if(raw.fontSize)e.fontSize=clamp(+raw.fontSize,6,300);
    if(raw.fontWeight)e.fontWeight=String(raw.fontWeight);
    if(raw.fontFamily)e.fontFamily=String(raw.fontFamily);
    if(raw.color)e.color=fixColor(raw.color,'#092b55');
    if(['right','center','left'].includes(raw.align))e.align=raw.align;
    if(['rtl','ltr'].includes(raw.direction))e.direction=raw.direction;
    if(raw.letterSpacing!=null)e.letterSpacing=+raw.letterSpacing||0;
    if(raw.lineHeight)e.lineHeight=clamp(+raw.lineHeight,.7,4);
  }else if(type==='shape'){
    if(['rect','circle','line','triangle','pill'].includes(raw.shape))e.shape=raw.shape;
    if(raw.radius!=null)e.radius=+raw.radius||0;
    if(raw.color)e.color=fixColor(raw.color,'#26b5dc');
    if(raw.lineWidth!=null)e.lineWidth=+raw.lineWidth||6;
  }else if(type==='image'){
    e.src=raw.src;
    if(/^data:image\/svg\+xml(?:;[^,]*)?,/i.test(String(raw.src||''))){
      try{
        const uri=String(raw.src),comma=uri.indexOf(','),meta=uri.slice(0,comma),payload=uri.slice(comma+1);
        let svg= /;base64/i.test(meta) ? new TextDecoder().decode(Uint8Array.from(atob(payload),c=>c.charCodeAt(0))) : decodeURIComponent(payload);
        e.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(sanitizeSVG(svg).svg);
      }catch(err){return null;}
    }
    e.fit=raw.fit==='cover'?'cover':'contain';
    e.imgRadius=Math.max(0,+raw.imgRadius||0);
    e.zoom=clamp(+raw.zoom||1,.2,4);
    e.offX=clamp(+raw.offX||0,-1,1);
    e.offY=clamp(+raw.offY||0,-1,1);
  }else if(type==='fx'){
    if(FX.list[raw.fx])e.fx=raw.fx;
    if(raw.color)e.color=fixColor(raw.color,'#26b5dc');
    if(raw.color2)e.color2=fixColor(raw.color2,'#087fbd');
    e.intensity=clamp(raw.intensity==null?.6:+raw.intensity,0,1);
    e.speed=clamp(raw.speed==null?1:+raw.speed,0,4);
    e.count=clamp(raw.count==null?26:+raw.count,4,90);
    if(raw.x==null)e.x=0;if(raw.y==null)e.y=0;
    if(raw.w==null)e.w=State.project.width;if(raw.h==null)e.h=State.project.height;
  }
  if(raw.motion&&typeof raw.motion==='object'){
    if(raw.motion.in&&Anim.list[raw.motion.in.type])e.motion.in={...e.motion.in,...raw.motion.in};
    if(raw.motion.out&&Anim.list[raw.motion.out.type])e.motion.out={...e.motion.out,...raw.motion.out};
  }
  if(Array.isArray(raw.kf)){
    e.kf=raw.kf.filter(k=>k&&isFinite(+k.t)).map(k=>({id:uid(),t:clamp(+k.t,0,300),dx:+k.dx||0,dy:+k.dy||0,scale:k.scale==null?1:+k.scale,rot:+k.rot||0,opacity:k.opacity==null?1:clamp(+k.opacity,0,1),sx:k.sx==null?1:+k.sx,ease:k.ease||'easeInOut'}));
  }
  return e;
}
function importJSONObj(obj){
  if(!obj||typeof obj!=='object')return;
  History.snap(true);
  const list=Array.isArray(obj)?obj:(Array.isArray(obj.elements)?obj.elements:(obj.project&&Array.isArray(obj.project.elements)?obj.project.elements:null));
  if(list){
    let added=0;
    const idMap={};const newEls=[];
    list.forEach(raw=>{const e=normalizeImportedEl(raw);if(e){if(raw&&raw.id)e._rawId=String(raw.id);State.project.elements.push(e);newEls.push(e);added++;}});
    newEls.forEach(e=>{if(e._rawId)idMap[e._rawId]=e.id;});
    newEls.forEach(e=>{
      const rawLock=e.lockTo||e.linkFxId;
      if(rawLock&&idMap[rawLock]){e.lockTo=idMap[rawLock];e.linkFxId=idMap[rawLock];}
      else if(rawLock){e.lockTo='';e.linkFxId='';}
      if(e._rawId)delete e._rawId;
    });
    if(added){State.sel=State.project.elements.slice(-1).map(e=>e.id);State.bgSelected=false;State.live=false;State.time=0;Render.all();toast('تمت إضافة '+added+' عنصراً من JSON');return;}
  }
  if(obj.keyframes&&Array.isArray(obj.keyframes)){
    const el=primaryEl();
    if(!el){toast('حدد عنصراً أولاً لإلصاق الـ Keyframes');return;}
    el.kf=obj.keyframes.filter(k=>k&&isFinite(+k.t)).map(k=>({id:uid(),t:clamp(+k.t,0,State.project.duration),dx:+k.dx||0,dy:+k.dy||0,scale:k.scale==null?1:+k.scale,rot:+k.rot||0,opacity:k.opacity==null?1:clamp(+k.opacity,0,1),sx:k.sx==null?1:+k.sx,ease:k.ease||'easeInOut'})).sort((a,b)=>a.t-b.t);
    State.keySel=null;Render.all();toast('تم استيراد '+el.kf.length+' Keyframe');
    return;
  }
  if(obj.animation){
    const el=primaryEl();
    if(!el){toast('حدد عنصراً أولاً');return;}
    if(obj.animation.in&&Anim.list[obj.animation.in.type])el.motion.in={...el.motion.in,...obj.animation.in};
    if(obj.animation.out&&Anim.list[obj.animation.out.type])el.motion.out={...el.motion.out,...obj.animation.out};
    Render.all();toast('تم تطبيق الحركة');
    return;
  }
  const one=normalizeImportedEl(obj);
  if(one){
    State.project.elements.push(one);
    State.sel=[one.id];State.bgSelected=false;State.live=false;State.time=0;Render.all();toast('تمت إضافة العنصر من JSON');
    return;
  }
  toast('JSON مفهوم لكنه لا يطابق مخطط عناصر PrimoFi. راجع الطلب المولّد للمخطط الصحيح.');
}
function applyAICode(){
  const ta=$('#aiCode');if(!ta)return;
  const s=String(ta.value||'').trim();
  if(!s){toast('ألصق النتيجة أولاً');return;}
  const svgMatch=s.match(/<svg[\s\S]*<\/svg>/i);
  if(svgMatch){
    const r=sanitizeSVG(svgMatch[0]);
    addSVGElement(r.svg,r.w,r.h,'AI SVG');
    return;
  }
  if(/^\s*[\[{]/.test(s)){
    let obj;
    try{obj=JSON.parse(s);}catch(e){toast('JSON غير صالح: '+e.message);return;}
    importJSONObj(obj);
    return;
  }
  if(/(^|\n)\s*[.#@]?[a-z0-9_-]+\s*\{[^}]*:[^}]*\}/i.test(s)){
    if(confirm('يبدو أن الناتج CSS. لأسباب أمنية لن يتم تنفيذه تلقائياً. حفظه كمصدر مرجعي في أصول المشروع؟')){
      saveSourceAsset('AI CSS',s);
    }
    return;
  }
  if(/(function\s|=>|\bconst\s|\blet\s|requestAnimationFrame|addEventListener)/.test(s)){
    if(confirm('يبدو أن الناتج JavaScript. لأسباب أمنية لن يتم تنفيذه إطلاقاً. حفظه كنص مصدر مرجعي؟')){
      saveSourceAsset('AI JS',s);
    }
    return;
  }
  toast('لم يتم التعرف على الصيغة. المدعوم مباشرة: SVG أو JSON (أو Keyframes).');
}

