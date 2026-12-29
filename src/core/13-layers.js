/* ---------- 13) Layers ---------- */
let layerDrag=null;
function layerIcon(el){return el.type==='text'?'T':(el.type==='shape'?'▰':(el.type==='image'?'🖼':'✦'));}
const Layers={
  render(){
    const box=$('#layers');if(!box)return;
    box.innerHTML='';
    const p=State.project;
    const bgRow=document.createElement('div');
    bgRow.className='layer bg'+(State.bgSelected?' active':'');
    bgRow.innerHTML='<span class="ico">▧</span><span class="name">الخلفية: '+esc(BG.types[p.bg.type]||p.bg.type)+'</span>';
    bgRow.onclick=()=>{State.bgSelected=true;State.sel=[];State.keySel=null;Render.selection();};
    box.appendChild(bgRow);
    const els=[...p.elements].reverse();
    els.forEach(el=>{
      const row=document.createElement('div');
      row.className='layer'+(State.sel.includes(el.id)?' active':'');
      row.dataset.id=el.id;
      row.innerHTML='<span class="grip">⋮⋮</span><span class="ico">'+layerIcon(el)+'</span><span class="name"></span>'+
        '<span class="lbtns"><button title="إعادة تسمية">✎</button><button title="إظهار/إخفاء">'+(el.visible===false?'◌':'◉')+'</button><button title="قفل">'+(el.locked?'🔒':'🔓')+'</button></span>';
      const nm=row.querySelector('.name');
      nm.textContent=el.name||(el.type==='text'?(el.text||'نص').slice(0,22):(el.type==='fx'?('مؤثر: '+(FX.list[el.fx]||el.fx)):(el.type==='image'?(el.imgName||'صورة'):'شكل')));
      const btns=row.querySelectorAll('button');
      btns[0].onclick=e=>{e.stopPropagation();const v=prompt('اسم الطبقة:',el.name||'');if(v!=null){History.snap(true);el.name=v;Render.selection();Autosave.schedule();}};
      btns[1].onclick=e=>{e.stopPropagation();History.snap(true);el.visible=el.visible===false;Render.selection();Autosave.schedule();};
      btns[2].onclick=e=>{e.stopPropagation();History.snap(true);el.locked=!el.locked;Render.selection();Autosave.schedule();};
      row.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;startLayerDrag(e,el);});
      box.appendChild(row);
    });
  }
};
function startLayerDrag(ev,el){
  if(ev.pointerType==='mouse'&&ev.button!==0)return;
  const box=$('#layers');
  const multi=ev.shiftKey||ev.ctrlKey||ev.metaKey;
  if(multi){
    if(State.sel.includes(el.id))State.sel=State.sel.filter(i=>i!==el.id);
    else State.sel.push(el.id);
  }else State.sel=[el.id];
  State.bgSelected=false;State.keySel=null;
  layerDrag={id:el.id,startY:ev.clientY,moved:false};
  try{box.setPointerCapture(ev.pointerId);}catch(e){}
  box.addEventListener('pointermove',onLayerMove);
  box.addEventListener('pointerup',onLayerUp,{once:true});
  Render.selection();
}
function onLayerMove(ev){
  if(!layerDrag)return;
  if(Math.abs(ev.clientY-layerDrag.startY)<5&&!layerDrag.moved)return;
  layerDrag.moved=true;
  const box=$('#layers');
  const rows=[...box.querySelectorAll('.layer[data-id]')];
  let over=null;
  for(const r of rows){const b=r.getBoundingClientRect();if(ev.clientY>=b.top&&ev.clientY<=b.bottom){over=r;break;}}
  if(!over)return;
  const tid=over.dataset.id;
  if(tid===layerDrag.id)return;
  const els=State.project.elements;
  const i=els.findIndex(e=>e.id===layerDrag.id),j=els.findIndex(e=>e.id===tid);
  if(i<0||j<0)return;
  History.snap();
  const moved=els.splice(i,1)[0];
  els.splice(j,0,moved);
  Layers.render();Renderer.render();Overlay.update();Timeline.render();Autosave.schedule();
}
function onLayerUp(){
  const box=$('#layers');
  box.removeEventListener('pointermove',onLayerMove);
  layerDrag=null;
  Inspector.render();Timeline.render();Autosave.schedule();
}

