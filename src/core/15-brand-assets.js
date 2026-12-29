/* ---------- 15) Brand assets ---------- */
const Assets={
  render(){
    const box=$('#assetList');if(!box)return;
    const list=State.project.assets||[];
    box.innerHTML=list.length?list.map(x=>'<div class="asset">'+
      '<div class="thumb">'+(x.type==='text'?'📄':'<img src="'+attr(x.src)+'" alt="">')+'</div>'+
      '<div class="aname"></div>'+
      '<div class="row">'+
      (x.type==='text'?'':'<button class="mini" data-ins="'+x.id+'">إضافة</button>')+
      '<button class="mini" data-prot="'+x.id+'">'+(x.protected?'محمي':'عادي')+'</button>'+
      '<button class="mini danger" data-del="'+x.id+'">حذف</button>'+
      '</div></div>').join(''):'<div class="muted">لا أصول بعد. أضف شعار PrimoFi وصورة المودم الأصلية (PNG/SVG/WebP).</div>';
    box.querySelectorAll('.asset').forEach((row,i)=>{
      const nm=row.querySelector('.aname');if(nm)nm.textContent=list[i].name||'أصل';
    });
    box.querySelectorAll('[data-ins]').forEach(b=>{
      b.onclick=()=>{const a=list.find(x=>x.id===b.dataset.ins);if(a)Assets.insert(a);};
    });
    box.querySelectorAll('[data-prot]').forEach(b=>{
      b.onclick=()=>{const a=list.find(x=>x.id===b.dataset.prot);if(!a)return;History.snap(true);a.protected=!a.protected;Assets.render();Autosave.schedule();};
    });
    box.querySelectorAll('[data-del]').forEach(b=>{
      b.onclick=()=>{if(!confirm('حذف الأصل من المكتبة؟'))return;History.snap(true);State.project.assets=(State.project.assets||[]).filter(x=>x.id!==b.dataset.del);Assets.render();Autosave.schedule();};
    });
  },
  addFromFile(ev){
    const f=ev.target.files?ev.target.files[0]:null;if(!f)return;
    const rd=new FileReader();
    rd.onload=()=>{
      History.snap(true);
      State.project.assets=State.project.assets||[];
      State.project.assets.push({id:uid(),name:f.name,src:rd.result,protected:true,type:'image',text:''});
      Assets.render();Autosave.schedule();
      toast('تمت إضافة الأصل إلى مكتبة الهوية');
    };
    rd.readAsDataURL(f);ev.target.value='';
  },
  insert(asset){
    if(!asset||!asset.src)return;
    History.snap(true);
    const e=defaultEl('image');
    e.src=asset.src;e.imgName=asset.name;e.name=asset.name;
    e.x=Math.round(State.project.width/2-180);e.y=Math.round(State.project.height/2-130);
    e.w=360;e.h=260;e.start=0;e.duration=State.project.duration;
    e.protected=!!asset.protected;
    e.locked=e.protected&&State.project.brandLock;
    State.project.elements.push(e);
    State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;
    Render.all();
    const img=new Image();
    img.onload=()=>{if(img.naturalWidth){e.h=Math.round(e.w*img.naturalHeight/img.naturalWidth);Render.all();}};
    img.src=asset.src;
    toast('أُضيف الأصل إلى اللوحة'+(e.locked?' (مقفل بحماية الهوية)':''));
  }
};
function addWordmark(){
  History.snap(true);
  const e=defaultEl('text');
  e.text='PrimoFi';e.fontSize=54;e.fontWeight='800';e.color='#092b55';e.align='center';
  e.x=Math.round(State.project.width/2-200);e.y=Math.round(State.project.height*.12);
  e.w=400;e.h=80;e.name='شعار PrimoFi النصي';e.protected=true;e.locked=State.project.brandLock;
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.live=false;State.time=0;
  Render.all();
  toast('أُضيف الشعار النصي'+(e.locked?' ومقفل':''));
}

