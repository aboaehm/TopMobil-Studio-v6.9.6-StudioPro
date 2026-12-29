/* ---------- 19) Project IO ---------- */
async function unzipProject(buf){
  const u8=new Uint8Array(buf),dv=new DataView(u8.buffer);
  let off=0;const files={};
  while(off+30<=u8.length){
    const sig=dv.getUint32(off,true);
    if(sig!==0x04034b50)break;
    const method=dv.getUint16(off+8,true);
    const compSize=dv.getUint32(off+18,true);
    const nameLen=dv.getUint16(off+26,true);
    const extraLen=dv.getUint16(off+28,true);
    const name=new TextDecoder().decode(u8.subarray(off+30,off+30+nameLen));
    const dataStart=off+30+nameLen+extraLen;
    if(method!==0)throw new Error('ملف ZIP مضغوط بطريقة غير مدعومة (المدعوم: Store). أعد التصدير من الاستوديو.');
    files[name]=u8.subarray(dataStart,dataStart+compSize);
    off=dataStart+compSize;
  }
  if(!files['project.json'])throw new Error('لم يتم العثور على project.json داخل الحزمة');
  return JSON.parse(new TextDecoder().decode(files['project.json']));
}
const Project={
  newProject(){
    if(!confirm('بدء مشروع جديد؟ احفظ مشروعك الحالي أولاً إن لزم.'))return;
    History.snap(true);
    State.project=migrate(newProjectData());
    State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;
    ImgLayers.clear();
    Render.all();syncMode();
    toast('مشروع جديد');
  },
  saveJSON(){download(new Blob([JSON.stringify(State.project,null,2)],{type:'application/json'}),fileName('json'));toast('تم حفظ JSON');},
  async saveZIP(){try{await Exporter.zip();}catch(e){toast('خطأ: '+e.message);}},
  async openFile(ev){
    const f=ev.target.files?ev.target.files[0]:null;if(!f)return;
    ev.target.value='';
    try{
      let data;
      if(/\.zip$/i.test(f.name)||(f.type&&f.type.indexOf('zip')>=0)){
        data=await unzipProject(await f.arrayBuffer());
      }else{
        data=JSON.parse(await f.text());
      }
      this.load(data);
    }catch(err){toast('تعذر فتح الملف: '+err.message);}
  },
  load(data){
    if(!confirm('فتح المشروع سيستبدل المشروع الحالي. متابعة؟'))return;
    const p=migrate(data);
    History.snap(true);
    State.project=p;
    State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;
    ImgLayers.clear();
    Render.all();syncMode();
    toast('تم فتح المشروع');
  },
  saveVersion(){
    const list=this.versions();
    const v={name:State.project.name+' — '+new Date().toLocaleString('ar'),t:Date.now(),data:JSON.stringify(State.project)};
    list.unshift(v);
    try{
      localStorage.setItem('primofi_v2_versions',JSON.stringify(list.slice(0,5)));
      toast('تم حفظ نسخة في السجل');
    }catch(e){toast('مساحة التخزين ممتلئة؛ لم تُحفظ النسخة');}
    LeftTabs.project();
  },
  versions(){try{return JSON.parse(localStorage.getItem('primofi_v2_versions')||'[]')||[];}catch(e){return [];}},
  restoreVersion(i){
    const list=this.versions();const v=list[i];if(!v)return;
    if(!confirm('استعادة هذه النسخة؟ سيتم استبدال المشروع الحالي.'))return;
    try{
      const p=migrate(JSON.parse(v.data));
      History.snap(true);
      State.project=p;
      State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;
      Render.all();toast('تمت استعادة النسخة');
    }catch(e){toast('تعذرت الاستعادة');}
  },
  restoreAuto(){
    try{
      const raw=localStorage.getItem('primofi_v2_auto')||localStorage.getItem('primofi_autosave');
      if(!raw){toast('لا توجد نسخة تلقائية');return;}
      const p=migrate(JSON.parse(raw));
      History.snap(true);
      State.project=p;
      State.sel=[];State.bgSelected=false;State.keySel=null;State.time=0;State.live=false;
      Render.all();toast('تمت استعادة الحفظ التلقائي');
    }catch(e){toast('تعذرت الاستعادة');}
  }
}; window.Project=Project;

