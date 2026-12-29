/* ---------- 21) Header sync & init ---------- */
function syncHeader(){
  const p=State.project;if(!p)return;
  const pn=$('#projName');if(pn&&document.activeElement!==pn)pn.value=p.name||'';
  const fs=$('#formatSel');if(fs)fs.value=p.format;
  const td=$('#tlDuration');if(td&&document.activeElement!==td)td.value=p.duration;
  const bl=$('#brandLock');if(bl)bl.checked=p.brandLock!==false;
}
const Render={
  all(){
    Renderer.resize();Renderer.fit();Renderer.render();
    Overlay.update();Layers.render();Inspector.render();Timeline.render();
    syncHeader();LeftTabs.bgThumbs();LeftTabs.project();Autosave.schedule();
  },
  selection(){Renderer.render();Overlay.update();Layers.render();Inspector.render();Timeline.render();}
}; window.Render=Render;

function loadInitial(){
  try{
    let raw=localStorage.getItem('primofi_v2_auto');
    let fromV1=false;
    if(!raw){raw=localStorage.getItem('primofi_autosave');fromV1=!!raw;}
    if(raw){
      const p=migrate(JSON.parse(raw));
      if(p&&(p.elements.length||p.assets.length))return {p,fromV1};
    }
  }catch(e){}
  return null;
}

function init(){
  const initData=loadInitial();
  State.project=initData?initData.p:migrate(newProjectData());

  Renderer.init();Overlay.init();Timeline.eventsInit();

  /* left tabs */
  $$('#leftTabs button').forEach(b=>{b.onclick=()=>showTab(b.dataset.tab);});
  initLeftTabs();
  initVideoRefs();

  /* format select */
  const fs=$('#formatSel');
  if(fs)fs.addEventListener('change',e=>setFormat(e.target.value));
  /* project name */
  const pn=$('#projName');
  if(pn)pn.addEventListener('input',e=>{State.project.name=e.target.value;Autosave.schedule();});
  /* brand lock */
  const bl=$('#brandLock');
  if(bl)bl.addEventListener('change',e=>{State.project.brandLock=e.target.checked;Autosave.schedule();});
  /* timeline duration */
  const td=$('#tlDuration');
  if(td)td.addEventListener('change',e=>{
    const v=clamp(+e.target.value||5,1,300);
    History.snap(true);
    State.project.duration=v;
    State.project.elements.forEach(el=>{
      el.start=clamp(el.start,0,v);
      el.duration=clamp(el.duration,.2,Math.max(.2,v-el.start));
      el.kf=(el.kf||[]).filter(k=>k.t<=v);
    });
    State.time=clamp(State.time,0,v);
    Render.all();
  });
  /* canvas events */
  const view=$('#view');
  if(view){
    view.addEventListener('pointerdown',onStageDown);
    view.addEventListener('dblclick',onDblClick);
  }
  const ov=$('#overlay');
  if(ov)ov.addEventListener('pointerdown',onOverlayDown);
  window.addEventListener('keydown',onKey);
  const refitPreview=()=>{requestAnimationFrame(()=>{Renderer.fit();Renderer.render();Overlay.update();});};
  window.addEventListener('resize',refitPreview,{passive:true});
  window.addEventListener('orientationchange',()=>setTimeout(refitPreview,120),{passive:true});
  if(window.ResizeObserver){
    const previewObserver=new ResizeObserver(refitPreview);
    const previewWorkspace=$('#workspace');
    if(previewWorkspace)previewObserver.observe(previewWorkspace);
  }
  /* image file from add/toolbar */
  const imgFile=$('#imageFile');
  if(imgFile)imgFile.addEventListener('change',addImageFile);
  (function(){var sel=$('#tlSpeedSel'),add=$('#tlAddSpeed'),clr=$('#tlClearSpeed');function applySpeed(){if(!sel||!State.project)return;var sc=State.project.scene3d;if(!sc)return;var d=State.project.duration||7,u=clamp((+State.time||0)/Math.max(.001,d),0,1),v=+sel.value||1;sc.speedSegments=sc.speedSegments||[];var ex=sc.speedSegments.find(function(q){return Math.abs(q.t-u)<.005;});if(ex)ex.speed=v;else sc.speedSegments.push({t:u,speed:v});sc.speedSegments.sort(function(a,b){return a.t-b.t;});Autosave.schedule();toast('سرعة '+v+'× من '+u.toFixed(2)+' — ستُحفظ في المشهد');}if(add)add.addEventListener('click',applySpeed);if(clr)clr.addEventListener('click',function(){if(State.project&&State.project.scene3d)State.project.scene3d.speedSegments=[];Autosave.schedule();toast('مُسحت سرعات المقاطع');});})();
  ['pf-img-flipH','pf-img-flipV','pf-img-rot90','pf-img-rotReset'].forEach(function(bid){var b=document.getElementById(bid);if(b)b.addEventListener('click',function(){var el=primaryEl();if(!el)return;History.snap(true);if(bid==='pf-img-flipH')el.flipH=!el.flipH;else if(bid==='pf-img-flipV')el.flipV=!el.flipV;else if(bid==='pf-img-rot90')el.imgRot=((+el.imgRot||0)+90)%360;else el.imgRot=0;Render.all();Inspector.render();Autosave.schedule();});});

  Render.all();syncMode();
  if(initData)toast(initData.fromV1?'تم استيراد مشروع v1 تلقائياً وحفظه بنسخة v2':'تم استعادة آخر حفظ تلقائي');
}
init();
