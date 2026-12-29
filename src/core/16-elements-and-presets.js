/* ---------- 16) Add helpers & templates ---------- */
function addText(text){
  History.snap(true);
  const e=defaultEl('text');
  e.text=text||'اكتب عبارتك هنا';
  e.x=70;e.y=80;e.w=State.project.width-140;e.h=70;e.fontSize=34;
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
}
function addPresetText(text,size,color,weight){
  History.snap(true);
  const e=defaultEl('text');
  e.text=text;e.fontSize=size;e.color=color;e.fontWeight=weight||'bold';
  e.x=45;e.y=90;e.w=State.project.width-90;e.h=Math.round(size*2.4);
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
}
function addShape(shape){
  History.snap(true);
  const e=defaultEl('shape');
  e.shape=shape;e.color='#26b5dc';
  e.x=Math.round(State.project.width/2-110);e.y=Math.round(State.project.height/2-70);
  e.w=220;e.h=140;e.radius=18;
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
}
function addFx(kind){
  History.snap(true);
  const e=defaultEl('fx');
  e.fx=kind||'waves';
  e.x=0;e.y=0;e.w=State.project.width;e.h=State.project.height;
  e.color='#26b5dc';e.color2='#087fbd';e.intensity=.55;e.speed=1;e.count=26;
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
}
function addImageData(src,name,protectedAsset){
  History.snap(true);
  const e=defaultEl('image');
  e.src=src;e.imgName=name||'';e.name=name||'صورة';
  e.x=Math.round(State.project.width/2-180);e.y=Math.round(State.project.height/2-130);
  e.w=360;e.h=260;
  e.protected=!!protectedAsset;
  e.locked=!!protectedAsset&&State.project.brandLock;
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
  const img=new Image();
  img.onload=()=>{if(img.naturalWidth){e.h=Math.round(e.w*img.naturalHeight/img.naturalWidth);Render.all();}};
  img.src=src;
}
function addImageFile(ev){
  const f=ev.target.files?ev.target.files[0]:null;if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>addImageData(rd.result,f.name,false);
  rd.readAsDataURL(f);
  ev.target.value='';
}
function setBg(type){
  History.snap(true);
  State.project.bg.type=type;
  Renderer.render();LeftTabs.bgThumbs();Autosave.schedule();
}
function setFormat(f){
  const d=FORMATS[f];if(!d)return;
  History.snap(true);
  State.project.format=f;State.project.width=d[0];State.project.height=d[1];
  Render.all();
}
function addSVGElement(svg,w,h,name){
  History.snap(true);
  const scale=Math.min(State.project.width*.75/Math.max(1,w),State.project.height*.6/Math.max(1,h),2);
  const e=defaultEl('image');
  e.src='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(svg)));
  e.name=name||'SVG';e.w=Math.round(w*scale);e.h=Math.round(h*scale);
  e.x=Math.round((State.project.width-e.w)/2);e.y=Math.round((State.project.height-e.h)/2);
  e.start=0;e.duration=State.project.duration;
  State.project.elements.push(e);
  State.sel=[e.id];State.bgSelected=false;State.keySel=null;State.live=false;State.time=0;
  Render.all();
  toast('تمت إضافة SVG كعنصر صورة قابل للتحريك');
}

