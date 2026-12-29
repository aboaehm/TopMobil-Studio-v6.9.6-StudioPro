/* ---------- 20) Left tabs ---------- */
const LeftTabs={
  _sig:'',
  bgThumbs(){
    const box=$('#bgList');if(!box)return;
    const p=State.project;
    const sig=JSON.stringify(p.bg);
    if(this._sig===sig&&box.children.length){
      box.querySelectorAll('.bg-card').forEach(c=>c.classList.toggle('active',c.dataset.bgtype===p.bg.type));
      return;
    }
    this._sig=sig;
    const bg={...p.bg};
    box.innerHTML=Object.keys(BG.types).map(t=>'<div class="card bg-card'+(p.bg.type===t?' active':'')+'" data-bgtype="'+t+'"><canvas width="120" height="72"></canvas><b>'+esc(BG.types[t])+'</b></div>').join('');
    box.querySelectorAll('.bg-card').forEach(card=>{
      const t=card.dataset.bgtype,cv=card.querySelector('canvas'),ctx=cv.getContext('2d');
      try{BG.draw(ctx,120,72,{...bg,type:t},0);}catch(e){}
      card.onclick=()=>{
        History.snap(true);
        State.project.bg.type=t;
        State.bgSelected=true;State.sel=[];State.keySel=null;
        Render.all();LeftTabs.bgThumbs();
      };
    });
  },
  project(){
    const box=$('#projectPane');if(!box)return;
    const v=Project.versions();
    const vl=$('#versionList');
    if(vl){
      vl.innerHTML=v.length?v.map((x,i)=>'<div class="row" style="margin:4px 0"><button class="mini" data-ver="'+i+'">استعادة</button><span class="muted" style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span></div>').join(''):'<div class="muted">لا توجد نسخ محفوظة بعد.</div>';
      vl.querySelectorAll('.row .muted').forEach((el,i)=>{el.textContent=v[i].name;});
      vl.querySelectorAll('[data-ver]').forEach(b=>{b.onclick=()=>Project.restoreVersion(+b.dataset.ver);});
    }
    const st=$('#projStats');
    if(st)st.textContent='العناصر: '+State.project.elements.length+' • الأصول: '+(State.project.assets||[]).length+' • المدة: '+State.project.duration+' ث • المقاس: '+State.project.format;
  }
};
function showTab(name){
  $$('#leftTabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  $$('.tabpane').forEach(p=>p.classList.toggle('hidden',p.id!=='tab-'+name));
  if(name==='templates'){}
  if(name==='project')LeftTabs.project();
  if(name==='brand')Assets.render();
  if(name==='bg')LeftTabs.bgThumbs();
}
function drawFxThumb(cv,type){
  const ctx=cv.getContext('2d');
  const tmp=defaultEl('fx');
  tmp.fx=type;tmp.x=0;tmp.y=0;tmp.w=120;tmp.h=76;tmp.color='#26b5dc';tmp.color2='#087fbd';tmp.intensity=.85;tmp.speed=1;tmp.count=22;
  try{FX.draw(ctx,tmp,1.4);}catch(e){}
}
function initLeftTabs(){
  /* templates */
  const tpl=$('#tplList');
  if(tpl){
    tpl.innerHTML=Object.keys(Templates.list).map(k=>'<div class="card" data-tpl="'+k+'"><b>'+esc(Templates.list[k].name)+'</b><small>'+esc(Templates.list[k].desc)+'</small></div>').join('');
    tpl.querySelectorAll('[data-tpl]').forEach(c=>{c.onclick=()=>applyTemplate(c.dataset.tpl);});
  }
  /* fx */
  const fx=$('#fxList');
  if(fx){
    fx.innerHTML=Object.keys(FX.list).map(k=>'<div class="card fx-card" data-fx="'+k+'"><canvas width="120" height="76"></canvas><b>'+esc(FX.list[k])+'</b></div>').join('');
    fx.querySelectorAll('.fx-card').forEach(card=>{
      drawFxThumb(card.querySelector('canvas'),card.dataset.fx);
      card.onclick=()=>{addFx(card.dataset.fx);};
    });
  }
  /* brand */
  const sw=$('#brandSwatches');
  if(sw){
    sw.innerHTML=['#092b55','#087fbd','#26b5dc','#dff3fc','#ffffff'].map(c=>'<div class="sw" data-c="'+c+'" style="background:'+c+'"></div>').join('');
    sw.addEventListener('click',ev=>{
      const el=ev.target.closest('.sw');if(!el)return;
      const c=el.dataset.c;
      if(State.sel.length){
        History.snap(true);
        State.sel.forEach(id=>{const e=findEl(id);if(e&&!e.locked){e.color=c;}});
        Renderer.render();Inspector.render();Autosave.schedule();
        toast('تم تطبيق اللون على العنصر');
      }else{
        History.snap(true);
        State.project.bg.accent=c;
        Renderer.render();LeftTabs.bgThumbs();Autosave.schedule();
        toast('تم تطبيق اللون على تمييز الخلفية');
      }
    });
  }
  const af=$('#assetFile');
  if(af)af.addEventListener('change',ev=>Assets.addFromFile(ev));
  Assets.render();
  LeftTabs.bgThumbs();
  LeftTabs.project();
}

