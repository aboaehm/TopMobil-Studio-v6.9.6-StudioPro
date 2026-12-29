
(function PrimoFiDirectorV67(){
  if(window.__PRIMOFI_V67__) return;
  var tries=0;
  function boot(){
    if(window.__PRIMOFI_V67__) return;
    if(typeof State==='undefined'||!State.project||typeof Render==='undefined'||typeof defaultEl!=='function'){
      if(++tries<40) return setTimeout(boot,250);
      console.warn('[PF67] Core not ready; extension skipped.');
      return;
    }
    window.__PRIMOFI_V67__=true;

    const $=id=>document.getElementById(id);
    const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const clone=o=>JSON.parse(JSON.stringify(o));
    const toastPF=m=>{try{if(typeof toast==='function')toast(m);else console.log(m)}catch(e){console.log(m)}};
    const activeScene=()=>{const p=State.project;if(!p.scenes||!p.scenes.length)return null;return p.scenes.find(s=>s.id===p.activeScene)||p.scenes[0]};
    const elements=()=>{const s=activeScene();return s?(s.elements||[]):(State.project.elements||[])};
    const safeSnap=()=>{try{History.snap(true)}catch(e){}};
    const safeRefresh=()=>{try{Render.all()}catch(e){console.warn(e)};try{Autosave.schedule()}catch(e){}};
    const colors={
      cinematic:{bg:'#07182B',bg2:'#123D5A',accent:'#00D9FF',text:'#F4FBFF',sub:'#9DD9ED',fx:'light'},
      technology:{bg:'#071A2B',bg2:'#0B4264',accent:'#00E5FF',text:'#EAF8FF',sub:'#79CDEB',fx:'grid'},
      cartoon:{bg:'#092B55',bg2:'#087FBD',accent:'#F97316',text:'#FFFFFF',sub:'#DFF3FC',fx:'particles'},
      documentary:{bg:'#111C2A',bg2:'#26394B',accent:'#53D3F2',text:'#F5F7FA',sub:'#C1D2DE',fx:'smoke'},
      education:{bg:'#F7FBFE',bg2:'#DFF3FC',accent:'#087FBD',text:'#092B55',sub:'#24516B',fx:'waves'},
      minimal:{bg:'#F8FBFD',bg2:'#EAF3F8',accent:'#0068A5',text:'#102C49',sub:'#52758E',fx:'glow'}
    };
    const beats=[
      {name:'الخطّاف',title:'الفكرة التي تستحق الانتباه',motion:'kinetic'},
      {name:'السياق',title:'لماذا يهمّ هذا الموضوع؟',motion:'rise'},
      {name:'الكشف',title:'اكتشف الفكرة الأساسية',motion:'zoomIn'},
      {name:'التفسير',title:'كيف تعمل الفكرة؟',motion:'slideRight'},
      {name:'القيمة',title:'ما الذي نتعلمه أو نستفيده؟',motion:'pop'},
      {name:'الخاتمة',title:'الخلاصة التي تبقى',motion:'fade'}
    ];
    function splitBrief(s){
      return String(s||'').replace(/\r/g,'\n').split(/\n+|(?<=[.!؟؛])\s+|،\s*/).map(x=>x.trim()).filter(Boolean).slice(0,40);
    }
    function el(type,props,dur){
      var e=defaultEl(type);
      Object.assign(e,props||{});
      e.id=e.id||('pf67_'+Math.random().toString(36).slice(2,10));
      e.start=e.start==null?0:e.start;
      e.duration=dur||e.duration||5;
      e.visible=true;
      return e;
    }
    function addKF(e,dur,frames){
      e.kf=(frames||[]).map((k,i)=>({id:'pf67k_'+e.id+'_'+i,t:Math.max(0,Math.min(dur,k.t)),dx:k.dx||0,dy:k.dy||0,scale:k.scale==null?1:k.scale,rot:k.rot||0,opacity:k.opacity==null?1:k.opacity,sx:k.sx==null?1:k.sx,ease:k.ease||'easeInOut'}));
    }
    function buildStoryboard(){
      var brief=$('pf67-brief').value.trim();
      if(!brief){toastPF('اكتب فكرة أو نصاً أولاً');return;}
      var style=$('pf67-style').value,count=+$('pf67-count').value||6,total=Math.max(3,Math.min(300,+$('pf67-duration').value||30));
      var theme=colors[style]||colors.cinematic,phrases=splitBrief(brief);
      var W=State.project.width||540,H=State.project.height||675;
      var phases=Array.from({length:count},(_,i)=>{
        if(count===6)return beats[i]||beats[5];
        var base=['الافتتاح','تقديم الموضوع','الفكرة الرئيسية','الشرح والتفصيل','النتيجة والتطبيق','الخلاصة'];
        return {name:base[Math.min(i,base.length-1)]+' '+(i>=6?i+1:''),title:beats[Math.min(i,5)].title,motion:beats[Math.min(i,5)].motion};
      });
      var dur=total/count,scenes=[];
      for(var i=0;i<count;i++){
        var phase=phases[i],phrase=phrases[i]||phrases[Math.max(0,phrases.length-1)]||brief;
        var isLight=(style==='education'||style==='minimal');
        var bg={type:'gradient',c1:theme.bg,c2:theme.bg2,accent:theme.accent,intensity:.62,angle:135,animate:true};
        var els=[];
        var fx=el('fx',{name:'Atmosphere — '+phase.name,x:0,y:0,w:W,h:H,fx:theme.fx,color:theme.accent,color2:theme.bg2,intensity:style==='minimal'?.24:.42,speed:.55+i*.035,count:22,start:0},dur);
        fx.motion={in:{type:'fade',duration:.8,easing:'easeOut'},out:{type:'none',duration:.35,easing:'easeIn'}};
        els.push(fx);
        var top=el('shape',{name:'Accent Rail',shape:'rect',x:Math.round(W*.12),y:Math.round(H*.20),w:Math.round(W*.76),h:Math.max(5,Math.round(H*.008)),color:theme.accent,opacity:.9,radius:8,start:0},dur);
        top.motion={in:{type:'slideRight',duration:.65,easing:'backOut'},out:{type:'fade',duration:.25,easing:'easeIn'}};
        els.push(top);
        var heading=el('text',{name:'Scene Heading',text:phase.name,x:Math.round(W*.09),y:Math.round(H*.27),w:Math.round(W*.82),h:Math.round(H*.08),fontFamily:'Cairo, Tahoma, sans-serif',fontSize:Math.max(23,Math.round(W*.052)),fontWeight:'bold',color:theme.accent,align:'center',direction:'rtl',shadow:{on:true,color:'#00000033',blur:10,x:0,y:3},start:.12},dur-.12);
        heading.motion={in:{type:'rise',duration:.72,easing:'backOut'},out:{type:'fade',duration:.35,easing:'easeIn'}};
        addKF(heading,dur,[{t:0,dy:18,opacity:.82,scale:.96},{t:Math.max(.8,dur*.24),dy:0,opacity:1,scale:1},{t:dur-.2,dy:0,opacity:1,scale:1}]);
        els.push(heading);
        var titleText=(i===0?brief.slice(0,90):(phrases[i]||phase.title)).trim();
        if(titleText.length>100)titleText=titleText.slice(0,97)+'…';
        var main=el('text',{name:'Main Message',text:titleText,x:Math.round(W*.08),y:Math.round(H*.39),w:Math.round(W*.84),h:Math.round(H*.20),fontFamily:'Cairo, Tahoma, sans-serif',fontSize:Math.max(25,Math.min(46,Math.round(W*.075))),fontWeight:'bold',color:theme.text,align:'center',direction:'rtl',lineHeight:1.35,shadow:{on:true,color:isLight?'#0B2B4430':'#00000066',blur:15,x:0,y:4},start:.32},Math.max(.4,dur-.32));
        main.motion={in:{type:phase.motion,duration:.9,easing:'backOut'},out:{type:'fade',duration:.3,easing:'easeIn'}};
        addKF(main,dur,[{t:0,scale:.94,opacity:.88},{t:Math.min(1.15,dur*.3),scale:1,opacity:1},{t:dur-.25,scale:1.015,opacity:1}]);
        els.push(main);
        var caption=el('text',{name:'Supporting Copy',text:(phrases.length>count?phrases[Math.min(i+count,phrases.length-1)]:'مشهد قابل للتخصيص — أضف التفاصيل أو المثال أو الدليل المناسب لموضوعك.'),x:Math.round(W*.12),y:Math.round(H*.64),w:Math.round(W*.76),h:Math.round(H*.12),fontFamily:'Cairo, Tahoma, sans-serif',fontSize:Math.max(17,Math.round(W*.034)),fontWeight:'600',color:theme.sub,align:'center',direction:'rtl',lineHeight:1.4,start:.55},Math.max(.3,dur-.55));
        caption.motion={in:{type:'fade',duration:.8,easing:'easeOut'},out:{type:'fade',duration:.25,easing:'easeIn'}};
        els.push(caption);
        var ring=el('shape',{name:'Signal Marker',shape:'circle',x:Math.round(W*.46),y:Math.round(H*.80),w:Math.round(W*.08),h:Math.round(W*.08),color:theme.accent,opacity:.86,glow:{on:true,color:theme.accent,size:22},start:.2},Math.max(.3,dur-.2));
        ring.motion={in:{type:'pop',duration:.55,easing:'elastic'},out:{type:'fade',duration:.2,easing:'easeIn'}};
        addKF(ring,dur,[{t:0,scale:.8,opacity:.55},{t:dur*.5,scale:1.12,opacity:1},{t:dur-.1,scale:1,opacity:.8}]);
        els.push(ring);
        scenes.push({id:'pf67_scene_'+Date.now().toString(36)+'_'+i,name:phase.name,duration:dur,bg:bg,elements:els});
      }
      safeSnap();
      var p=State.project;
      p.scenes=scenes;p.activeScene=scenes[0].id;p.elements=scenes[0].elements;p.bg=scenes[0].bg;p.duration=scenes[0].duration;p.version=3;
      State.sel=[];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
      safeRefresh();
      $('pf67-plan-status').textContent='تم إنشاء '+count+' مشاهد مستقلة، بإجمالي '+total+' ثانية و'+scenes.reduce((n,s)=>n+s.elements.length,0)+' طبقة قابلة للتحرير. راجع النصوص واستبدل العبارات الإرشادية بالمعلومات الدقيقة.';
      toastPF('تم إنشاء لوحة المشاهد — يمكنك تعديل كل طبقة من المحرر الأصلي.');
    }
    function applyMotion(){
      var ids=(State.sel||[]).slice(),els=ids.map(id=>elements().find(e=>e.id===id)).filter(Boolean);
      if(!els.length){toastPF('حدد عنصراً أو عدة عناصر أولاً');return;}
      var preset=$('pf67-motion').value;
      safeSnap();
      els.forEach(function(e){
        var d=Math.max(.5,+e.duration||5),inType='fade',outType='fade',frames=[];
        if(preset==='cinematic'){inType='zoomIn';outType='fade';frames=[{t:0,scale:.94,opacity:.9},{t:Math.min(1,d*.25),scale:1,opacity:1},{t:d,scale:1.035,opacity:.96}];}
        if(preset==='kinetic'){inType='pop';outType='slideLeft';frames=[{t:0,dx:0,dy:22,scale:.86,opacity:.7},{t:Math.min(.8,d*.22),dx:0,dy:0,scale:1.04,opacity:1},{t:d,dx:0,dy:-5,scale:1,opacity:1}];}
        if(preset==='float'){inType='rise';outType='fade';frames=[{t:0,dx:-12,dy:8,scale:.98},{t:d*.5,dx:0,dy:-8,scale:1.02},{t:d,dx:12,dy:4,scale:1}];}
        if(preset==='pulse'){inType='fade';outType='fade';frames=[{t:0,scale:.94,opacity:.85},{t:d*.25,scale:1.08,opacity:1,ease:'elastic'},{t:d*.5,scale:.98,opacity:1},{t:d*.75,scale:1.06,opacity:1,ease:'elastic'},{t:d,scale:1,opacity:1}];}
        if(preset==='orbit'){inType='rotateIn';outType='fade';frames=[{t:0,rot:-4,scale:.97},{t:d*.5,rot:3,scale:1.02},{t:d,rot:0,scale:1}];}
        if(preset==='impact'){inType='pop';outType='fade';frames=[{t:0,scale:.72,opacity:.5},{t:Math.min(.55,d*.2),scale:1.12,opacity:1,ease:'bounce'},{t:d*.45,scale:1,opacity:1},{t:d,scale:1.02,opacity:1}];}
        e.motion={in:{type:inType,duration:Math.min(.9,d*.35),easing:'backOut'},out:{type:outType,duration:Math.min(.45,d*.2),easing:'easeIn'}};
        addKF(e,d,frames);
      });
      safeRefresh();toastPF('طُبقت الحركة على '+els.length+' عنصر.');
    }
    var lastAudit='';
    function audit(){
      var p=State.project,scenes=Array.isArray(p.scenes)&&p.scenes.length?p.scenes:[{id:'single',name:'المشهد الحالي',duration:p.duration,bg:p.bg,elements:p.elements||[]}];
      var issues=[],stats={scenes:scenes.length,elements:0,images:0,texts:0,fx:0,seconds:0};
      var seen=new Set(),W=+p.width||540,H=+p.height||675;
      scenes.forEach(function(sc,si){
        var sd=+sc.duration||0;stats.seconds+=sd;
        if(sd<=0)issues.push('خطأ: مدة غير صالحة في '+(sc.name||('المشهد '+(si+1))));
        (sc.elements||[]).forEach(function(e,ei){
          stats.elements++;if(e.type==='image')stats.images++;if(e.type==='text')stats.texts++;if(e.type==='fx')stats.fx++;
          if(!e.id)issues.push('تحذير: عنصر بلا معرّف في '+sc.name);
          else if(seen.has(e.id))issues.push('تحذير: معرّف مكرر '+e.id);else seen.add(e.id);
          if(!['text','shape','image','fx'].includes(e.type))issues.push('خطأ: نوع عنصر غير معروف '+e.type);
          if(!Number.isFinite(+e.x)||!Number.isFinite(+e.y)||!Number.isFinite(+e.w)||!Number.isFinite(+e.h))issues.push('خطأ: إحداثيات غير رقمية في '+(e.name||e.id));
          else if(e.x<0||e.y<0||e.x+e.w>W||e.y+e.h>H)issues.push('تحذير: عنصر خارج حدود اللوحة: '+(e.name||e.text||e.id));
          if(+e.start<0||+e.duration<=0||(+e.start + +e.duration)>sd+.05)issues.push('تحذير: توقيت العنصر خارج مدة المشهد: '+(e.name||e.id));
          if(e.type==='image'&&!e.src)issues.push('تنبيه: صورة بلا مصدر: '+(e.imgName||e.name||e.id));
          if(e.type==='text'&&!String(e.text||'').trim())issues.push('تنبيه: نص فارغ: '+(e.name||e.id));
          (e.kf||[]).forEach(k=>{if(+k.t<0||+k.t>sd+.05)issues.push('تحذير: Keyframe خارج مدة المشهد: '+(e.name||e.id));});
        });
      });
      if(p.scenes&&p.scenes.length&&!scenes.some(s=>s.id===p.activeScene))issues.push('تحذير: المشهد النشط غير موجود.');
      var errors=issues.filter(x=>x.startsWith('خطأ')).length,warnings=issues.length-errors;
      lastAudit='تقرير فحص PrimoFi Studio v6.7\nالمشروع: '+(p.name||'بدون اسم')+'\nالمقاس: '+W+'×'+H+'\nالمشاهد: '+stats.scenes+'\nالعناصر: '+stats.elements+' | نصوص: '+stats.texts+' | صور: '+stats.images+' | مؤثرات: '+stats.fx+'\nالمدة المحسوبة: '+stats.seconds.toFixed(2)+' ثانية\nأخطاء: '+errors+' | ملاحظات: '+warnings+'\n\n'+(issues.length?issues.join('\n'):'لم تُكتشف مشكلات بنيوية في الفحص الأساسي.');
      $('pf67-audit-result').textContent=lastAudit;
      return {issues,stats};
    }
    function safeFix(){
      var p=State.project,scenes=Array.isArray(p.scenes)&&p.scenes.length?p.scenes:[{duration:p.duration,elements:p.elements||[]}];
      safeSnap();var W=+p.width||540,H=+p.height||675,fixed=0;
      scenes.forEach(function(sc){
        sc.duration=Math.max(.5,+sc.duration||5);
        (sc.elements||[]).forEach(function(e){
          var old=JSON.stringify(e);
          e.x=Math.max(0,Math.min(W-Math.max(4,+e.w||4),+e.x||0));
          e.y=Math.max(0,Math.min(H-Math.max(4,+e.h||4),+e.y||0));
          e.w=Math.max(4,Math.min(W,+e.w||100));e.h=Math.max(4,Math.min(H,+e.h||80));
          e.start=Math.max(0,Math.min(sc.duration-.1,+e.start||0));
          e.duration=Math.max(.2,Math.min(sc.duration-e.start,+e.duration||sc.duration));
          if(!e.motion||typeof e.motion!=='object')e.motion={in:{type:'none',duration:.6,easing:'easeOut'},out:{type:'none',duration:.4,easing:'easeIn'}};
          if(!Array.isArray(e.kf))e.kf=[];
          if(JSON.stringify(e)!==old)fixed++;
        });
      });
      if(p.scenes&&p.scenes.length){p.duration=scenes.reduce((a,s)=>a+(+s.duration||0),0);var ac=activeScene();if(ac)p.elements=ac.elements||[];}
      safeRefresh();var a=audit();$('pf67-audit-result').textContent='تم تطبيق الإصلاحات الآمنة على '+fixed+' عنصر.\n\n'+lastAudit;
      toastPF('اكتمل الإصلاح الآمن. راجع تقرير الفحص.');
    }
    function reportDownload(){
      if(!lastAudit)audit();
      var blob=new Blob([lastAudit],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='PrimoFi_Project_Audit.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    function reframe(){
      var target=$('pf67-reframe').value,dims=FORMATS[target];if(!dims)return;
      var p=clone(State.project),oldW=+p.width||540,oldH=+p.height||675,newW=dims[0],newH=dims[1];
      var scale=Math.min(newW/oldW,newH/oldH),offX=(newW-oldW*scale)/2,offY=(newH-oldH*scale)/2;
      function transform(list){
        (list||[]).forEach(function(e){
          e.x=offX+(+e.x||0)*scale;e.y=offY+(+e.y||0)*scale;e.w=Math.max(4,(+e.w||4)*scale);e.h=Math.max(4,(+e.h||4)*scale);
          if(e.fontSize)e.fontSize=Math.max(6,+e.fontSize*scale);
          if(e.lineWidth)e.lineWidth=Math.max(1,+e.lineWidth*scale);
          if(e.radius)e.radius=Math.max(0,+e.radius*scale);
          if(e.imgRadius)e.imgRadius=Math.max(0,+e.imgRadius*scale);
          if(e.shadow&&e.shadow.on){e.shadow.blur=(+e.shadow.blur||0)*scale;e.shadow.x=(+e.shadow.x||0)*scale;e.shadow.y=(+e.shadow.y||0)*scale;}
          if(e.glow&&e.glow.on)e.glow.size=(+e.glow.size||0)*scale;
          if(e.stroke&&e.stroke.on)e.stroke.width=(+e.stroke.width||1)*scale;
          (e.kf||[]).forEach(k=>{k.dx=(+k.dx||0)*scale;k.dy=(+k.dy||0)*scale;});
        });
      }
      if(p.scenes&&p.scenes.length)p.scenes.forEach(sc=>transform(sc.elements));else transform(p.elements);
      p.width=newW;p.height=newH;p.format=target;p.name=(p.name||'PrimoFi Project')+' — '+target;
      var blob=new Blob([JSON.stringify(p,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='PrimoFi_Reframe_'+target.replace(':','x')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
      toastPF('تم إنشاء نسخة '+target+' دون تغيير المشروع الأصلي.');
    }

    function projectDuration(){
      var p=State.project;
      return p&&p.scenes&&p.scenes.length?p.scenes.reduce(function(n,s){return n+Math.max(.1,+s.duration||0);},0):Math.max(.1,+p.duration||5);
    }
    function restoreEditorSceneDuration(){
      var p=State.project,sc=activeScene();
      if(p&&sc){p.duration=Math.max(.1,+sc.duration||5);p.elements=sc.elements||[];}
    }
    function patchFullProjectPlayback(){
      if(typeof Playback==='undefined'||Playback.__pf67FullProject)return;
      var oldPlay=Playback.play,oldStop=Playback.stop;
      Playback.play=function(){
        if(State.project&&State.project.scenes&&State.project.scenes.length){
          State.project.duration=projectDuration();
        }
        return oldPlay.apply(this,arguments);
      };
      Playback.stop=function(){
        var r=oldStop.apply(this,arguments);
        restoreEditorSceneDuration();
        try{Render.all()}catch(e){}
        return r;
      };
      var oldEnter=window.enterEdit;
      if(typeof oldEnter==='function'&&!oldEnter.__pf67Wrapped){
        var wrapped=function(){
          var r=oldEnter.apply(this,arguments);
          restoreEditorSceneDuration();
          try{Render.all()}catch(e){}
          return r;
        };
        wrapped.__pf67Wrapped=true;
        window.enterEdit=wrapped;
      }
      Playback.__pf67FullProject=true;
    }
    function patchFullProjectExport(){
      if(typeof Exporter==='undefined'||Exporter.__pf67FullProject)return;
      Exporter.video=async function(){
        var p=State.project;
        try{
          var total=projectDuration();
          var renderProject=Object.assign({},p,{duration:total});
          var scale=+(($('expVScale')&&$('expVScale').value)||2);
          var imageLoadProject=Object.assign({},renderProject,{elements:renderProject.scenes&&renderProject.scenes.length?renderProject.scenes.reduce(function(a,s){return a.concat(s.elements||[])},[]):(renderProject.elements||[])});
          await ensureImages(imageLoadProject);
          if(!window.MediaRecorder){this.status('المتصفح لا يدعم تسجيل الفيديو (MediaRecorder).');return;}
          var mimes=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'];
          var mime=mimes.find(function(m){try{return MediaRecorder.isTypeSupported(m)}catch(e){return false}});
          if(!mime){this.status('لا يوجد ترميز فيديو مدعوم في هذا المتصفح.');return;}
          this.status('جارٍ تصدير جميع المشاهد ('+total.toFixed(1)+' ثانية) — لا تغلق النافذة...');
          var c=document.createElement('canvas');
          c.width=Math.max(2,Math.round(p.width*scale));c.height=Math.max(2,Math.round(p.height*scale));
          var ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
          var stream=c.captureStream(30);
          var rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.min(60e6,Math.round(12e6*scale*scale/4))});
          var chunks=[];
          rec.ondataavailable=function(e){if(e.data&&e.data.size)chunks.push(e.data)};
          var stopped=new Promise(function(resolve){rec.onstop=resolve});
          rec.start();
          var t0=performance.now();
          await new Promise(function(resolve){
            function loop(){
              var t=(performance.now()-t0)/1000;
              if(t>=total){resolve();return;}
              ctx.setTransform(scale,0,0,scale,0,0);
              Scene.draw(ctx,renderProject,t,{});
              requestAnimationFrame(loop);
            }
            loop();
          });
          ctx.setTransform(scale,0,0,scale,0,0);
          Scene.draw(ctx,renderProject,total,{});
          await new Promise(function(r){setTimeout(r,180)});
          rec.stop();await stopped;
          var blob=new Blob(chunks,{type:mime}),ext=mime.indexOf('mp4')>=0?'mp4':'webm';
          download(blob,fileName(ext));
          this.status('اكتمل تصدير جميع المشاهد ('+ext.toUpperCase()+').');
        }catch(e){this.status('خطأ أثناء تصدير الفيديو: '+e.message);}
      };
      Exporter.__pf67FullProject=true;
    }
    function wire(){
      var b=$('pf67-build');if(b)b.addEventListener('click',buildStoryboard);
      b=$('pf67-apply-motion');if(b)b.addEventListener('click',applyMotion);
      b=$('pf67-audit');if(b)b.addEventListener('click',audit);
      b=$('pf67-fix');if(b)b.addEventListener('click',safeFix);
      b=$('pf67-report');if(b)b.addEventListener('click',reportDownload);
      b=$('pf67-reframe-btn');if(b)b.addEventListener('click',reframe);
      var tab=document.querySelector('#leftTabs [data-tab="director"]');
      if(tab)tab.addEventListener('click',function(){setTimeout(function(){var box=$('tab-director');if(box)box.scrollTop=0;},0)});
    }
    wire();
    patchFullProjectPlayback();
    patchFullProjectExport();
    console.info('[PF67] Director Edition loaded — core v6.6 preserved; full-project preview/export enabled.');
  }
  boot();
})();
