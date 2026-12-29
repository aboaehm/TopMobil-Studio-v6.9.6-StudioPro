
(function(){
  'use strict';
  const SUPPORTED_TYPES=['text','shape','image','fx','projectElement','imagePlane','imageBox','model3d','box','sphere','cylinder','cone','torus','plane','text3d','spinVideo','tree','gift','lamp'];
  function isHex(v){return /^#[0-9a-f]{6}$/i.test(String(v||''));}
  function validateProject(raw){
    const report={valid:true,errors:[],warnings:[],unsupported:[],timing:[],summary:''};
    if(!raw||typeof raw!=='object'){
      report.valid=false;report.errors.push('الجذر يجب أن يكون كائن JSON.');
      return report;
    }
    const duration=+raw.duration;
    if(!isFinite(duration)||duration<1||duration>300)report.errors.push('duration يجب أن يكون بين 1 و300 ثانية.');
    if(!isFinite(+raw.width)||+raw.width<2)report.errors.push('width غير صالح.');
    if(!isFinite(+raw.height)||+raw.height<2)report.errors.push('height غير صالح.');
    const elements=Array.isArray(raw.elements)?raw.elements:(Array.isArray(raw.project&&raw.project.elements)?raw.project.elements:null);
    if(!elements)report.errors.push('لا توجد مصفوفة elements أو project.elements.');
    if(elements){
      elements.forEach((e,i)=>{
        if(!e||typeof e!=='object'){report.errors.push('elements['+i+'] ليس كائنًا.');return;}
        if(!SUPPORTED_TYPES.includes(e.type))report.unsupported.push('elements['+i+'].type: '+String(e.type||'(مفقود)'));
        if(e.type==='image'){
          if(e.src&&!/^data:image\/|^blob:/i.test(String(e.src)))report.warnings.push('الصورة elements['+i+'] ليست data URL أو blob ولن تُرسم إلا بعد توفير الأصل.');
        }
        if(e.start!=null&&(!isFinite(+e.start)||+e.start<0))report.timing.push('elements['+i+'].start خارج النطاق.');
        if(e.duration!=null&&(!isFinite(+e.duration)||+e.duration<0.2))report.timing.push('elements['+i+'].duration يجب أن يكون 0.2 ثانية أو أكثر.');
        if(isFinite(duration)&&isFinite(+e.start)&&isFinite(+e.duration)&&+e.start+Math.max(.2,+e.duration)>duration+.001)
          report.timing.push('elements['+i+'] يتجاوز نهاية المشروع وسيتم تقويمه عند الاستيراد.');
        if(e.color!=null&&!isHex(e.color))report.warnings.push('elements['+i+'].color ليس لون hex مكونًا من ستة خانات.');
        if(Array.isArray(e.kf)){
          e.kf.forEach((k,j)=>{
            if(k&&isFinite(duration)&&(!isFinite(+k.t)||+k.t<0||+k.t>duration))report.timing.push('elements['+i+'].kf['+j+'].t خارج المدة.');
          });
        }
      });
    }
    if(raw.scene3d){
      if(!Array.isArray(raw.scene3d.objects))report.warnings.push('scene3d.objects غير موجودة أو ليست مصفوفة.');
      if(raw.scene3d.camera&&raw.scene3d.camera.points&&!Array.isArray(raw.scene3d.camera.points))
        report.warnings.push('camera.points يجب أن تكون مصفوفة.');
    }
    report.valid=report.errors.length===0;
    report.summary=(report.valid?'المشروع صالح للتدقيق.':'المشروع يحتوي أخطاء تمنع الاستيراد الآمن.')+
      ' '+report.errors.length+' خطأ، '+report.warnings.length+' تحذير، '+report.timing.length+' مشكلة زمنية.';
    return report;
  }
  function diagnosticText(report){
    const all=[].concat(report.errors.map(x=>'خطأ: '+x),report.warnings.map(x=>'تحذير: '+x),report.unsupported.map(x=>'غير مدعوم: '+x),report.timing.map(x=>'زمن: '+x));
    return all.length?all.join('\n'):report.summary;
  }
  function applyPatch(patch){
    if(!patch||typeof patch!=='object')throw new Error('Patch غير صالح.');
    const operations=Array.isArray(patch)?patch:(Array.isArray(patch.operations)?patch.operations:[]);
    if(!operations.length)throw new Error('لا توجد عمليات ADD/UPDATE/DELETE/REPLACE/MOVE/REORDER.');
    History.snap(true);
    let count=0;
    for(const opRaw of operations){
      const op=String(opRaw.op||opRaw.operation||opRaw.type||'').toUpperCase();
      const id=opRaw.id||opRaw.elementId;
      if(op==='ADD'){
        const raw=opRaw.element||opRaw.value||opRaw;
        const el=typeof normalizeImportedEl==='function'?normalizeImportedEl(raw):null;
        if(el){
          if(opRaw.index!=null)State.project.elements.splice(clamp(+opRaw.index,0,State.project.elements.length),0,el);
          else State.project.elements.push(el);
          count++;
        }
      }else if(op==='DELETE'){
        const idx=State.project.elements.findIndex(e=>e.id===id);
        if(idx>=0){State.project.elements.splice(idx,1);count++;}
      }else if(op==='UPDATE'){
        const el=State.project.elements.find(e=>e.id===id);if(!el)continue;
        const changes=opRaw.changes||opRaw.value||{};
        Object.keys(changes).forEach(k=>setPath(el,k,changes[k]));
        count++;
      }else if(op==='REPLACE'){
        const idx=State.project.elements.findIndex(e=>e.id===id);
        if(idx<0)continue;
        const el=typeof normalizeImportedEl==='function'?normalizeImportedEl(opRaw.element||opRaw.value||{}):null;
        if(el){el.id=id;State.project.elements[idx]=el;count++;}
      }else if(op==='MOVE'){
        const el=State.project.elements.find(e=>e.id===id);if(!el)continue;
        if(opRaw.x!=null)el.x=+opRaw.x;if(opRaw.y!=null)el.y=+opRaw.y;if(opRaw.z!=null)el.z=+opRaw.z;
        if(opRaw.index!=null){
          const idx=State.project.elements.indexOf(el);
          State.project.elements.splice(idx,1);
          State.project.elements.splice(clamp(+opRaw.index,0,State.project.elements.length),0,el);
        }
        count++;
      }else if(op==='REORDER'&&Array.isArray(opRaw.ids)){
        const map=new Map(State.project.elements.map(e=>[e.id,e]));
        const ordered=[];
        opRaw.ids.forEach(i=>{if(map.has(i)){ordered.push(map.get(i));map.delete(i);}});
        State.project.elements.forEach(e=>{if(map.has(e.id))ordered.push(e);});
        State.project.elements=ordered;count++;
      }
    }
    Render.all();Autosave.schedule();
    return count;
  }
  function replaceAssetSlot(slotName,src,name){
    if(!slotName||typeof src!=='string')return 0;
    let count=0;
    State.project.elements.forEach(el=>{
      if(el.aiSlot===slotName||el.slot===slotName||el.assetSlot===slotName){
        History.snap(true);
        el.type='image';el.src=src;el.name=name||el.name||slotName;el.imgName=name||el.imgName||slotName;
        el.text='';count++;
      }
    });
    if(count){Render.all();Autosave.schedule();toast('استُبدل الأصل في '+count+' خانة قابلة للاستبدال');}
    return count;
  }
  function markTemplateSlots(){
    if(!State.project)return;
    let slots=0;
    State.project.elements.forEach((el,i)=>{
      const hay=String(el.text||el.name||el.imgName||'').toLowerCase();
      if(el.type==='text'&&/صورة|image|place|منتج|مودم|logo|شعار/.test(hay)){
        el.aiSlot=el.aiSlot||'templateAsset'+(++slots);el.slot=el.aiSlot;
        if(!el.name)el.name='خانة أصل قابلة للاستبدال';
      }
    });
  }
  function patchImportFlows(){
    if(typeof Project==='object'&&typeof Project.load==='function'&&!Project.load.__pfProduction){
      const original=Project.load.bind(Project);
      Project.load=function(data){
        const report=validateProject(data&&data.project&&typeof data.project==='object'?data.project:data);
        if(report.errors.length){
          alert(report.summary+'\n\n'+diagnosticText(report));
          return;
        }
        if(report.warnings.length||report.timing.length||report.unsupported.length){
          if(!confirm(report.summary+'\n\n'+diagnosticText(report)+'\n\nهل تريد الاستيراد مع التقويم الآمن؟'))return;
        }
        return original(data);
      };
      Project.load.__pfProduction=true;
    }
    if(typeof applyTemplate==='function'&&!applyTemplate.__pfProduction){
      const originalTemplate=applyTemplate;
      applyTemplate=function(name){
        const result=originalTemplate.apply(null,arguments);
        markTemplateSlots();installSlotBrowser();Render.all();return result;
      };
      applyTemplate.__pfProduction=true;
    }
  }
  function installSlotBrowser(){
    const box=$('#assetList');if(!box)return;
    const old=box.querySelector('.pf-slot-browser');if(old)old.remove();
    const slots=[];
    (State.project.elements||[]).forEach(el=>{
      if(el.aiSlot||el.assetSlot||el.slot)slots.push(el);
    });
    if(!slots.length)return;
    const node=document.createElement('div');
    node.className='notice pf-slot-browser';
    node.innerHTML='<b>خانات الأصول القابلة للاستبدال</b><br>'+
      slots.map(el=>'<div class="row" style="margin:5px 0"><span class="muted" style="flex:1">'+esc(el.aiSlot||el.assetSlot||el.slot)+'</span>'+
      '<button class="mini" data-slot-file="'+attr(el.aiSlot||el.assetSlot||el.slot)+'">استبدال صورة</button></div>').join('');
    box.appendChild(node);
    node.querySelectorAll('[data-slot-file]').forEach(btn=>{
      btn.onclick=()=>{
        const input=document.createElement('input');input.type='file';input.accept='image/*';
        input.onchange=e=>{
          const f=e.target.files&&e.target.files[0];if(!f)return;
          const reader=new FileReader();reader.onload=()=>replaceAssetSlot(btn.dataset.slotFile,String(reader.result),f.name);reader.readAsDataURL(f);
        };
        input.click();
      };
    });
  }
  function cancelExport(){
    window.PFProduction.cancelExportRequested=true;
    if(typeof Exporter==='object'&&Exporter.status)Exporter.status('تم طلب الإلغاء؛ سينتهي المشغل بعد الإطار الحالي.');
  }
  function installTimelineTracks(){
    if(typeof Timeline==='undefined'||!Timeline.render||Timeline._pfProduction)return;
    const original=Timeline.render.bind(Timeline);
    Timeline.render=function(){
      original();
      const p=State.project;if(!p)return;
      const names=$('#tlNames'),tracks=$('#tlTracks');if(!names||!tracks)return;
      if(p.scene3d){
        const name=document.createElement('div');name.className='tl-name active';name.textContent='مشهد 3D';
        names.appendChild(name);
        const row=document.createElement('div');row.className='tl-row active';
        row.innerHTML='<div class="tl-bar" style="left:0;width:100%"><span style="position:absolute;inset-inline-start:6px;font-size:10px">كاميرا / أضواء / نماذج</span></div>';
        tracks.appendChild(row);
        if(p.scene3d.camera&&Array.isArray(p.scene3d.camera.points)&&p.scene3d.camera.points.length){
          const rowCam=document.createElement('div');rowCam.className='tl-row';
          let kfs=p.scene3d.camera.points.map(pt=>{
            const t=clamp(+pt.t||0,0,1)*100;
            return '<div class="kf" title="'+esc(pt.name||'مفتاح كاميرا')+'" style="left:'+t+'%"></div>';
          }).join('');
          rowCam.innerHTML='<div class="tl-bar" style="left:0;width:100%;background:#7b61ff">'+kfs+'</div>';
          const camName=document.createElement('div');camName.className='tl-name';camName.textContent='حركة الكاميرا';
          names.appendChild(camName);tracks.appendChild(rowCam);
        }
      }
    };
    Timeline._pfProduction=true;
  }
  function patchAICode(){
    if(typeof applyAICode==='function'&&!applyAICode.__pfProduction){
      const original=applyAICode;
      applyAICode=function(){
        const ta=$('#aiCode');const s=String(ta&&ta.value||'').trim();
        if(/^\s*[\[{]/.test(s)){
          try{
            const obj=JSON.parse(s);
            const operations=Array.isArray(obj)?obj:(obj.operations||obj.patch);
            if(Array.isArray(operations)){
              const report=validateProject({duration:State.project.duration,width:State.project.width,height:State.project.height,elements:State.project.elements});
              if(report.errors.length){toast(report.summary);return;}
              const count=applyPatch({operations});toast('تم تطبيق '+count+' عملية تعديل آمنة');
              return;
            }
          }catch(e){
            /* Let the existing parser return the specific JSON/SVG diagnostic. */
          }
        }
        return original.apply(null,arguments);
      };
      applyAICode.__pfProduction=true;
    }
  }
  window.PFProduction={validateProject,diagnosticText,applyPatch,replaceAssetSlot,markTemplateSlots,installSlotBrowser,cancelExport,cancelExportRequested:false};
  document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>{
    try{patchImportFlows();markTemplateSlots();installSlotBrowser();installTimelineTracks();patchAICode();}catch(e){console.warn('PFProduction init',e);}
  },100));
  console.info('[PFProduction] Import diagnostics, safe patches and replaceable template slots ready.');
})();
