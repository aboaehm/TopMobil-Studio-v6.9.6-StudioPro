/* ---------- 11) Interaction (pointer) ---------- */
function hitTest(px,py){
  const p=State.project;
  for(let i=p.elements.length-1;i>=0;i--){
    const el=p.elements[i];
    if(el.visible===false)continue;
    if(State.time<el.start||State.time>el.start+el.duration)continue;
    const st=Scene.stateFor(el,State.time);
    if(st.opacity<=0.002)continue;
    const width=el.w*st.scale*(st.sx==null?1:st.sx);
    const height=el.h*st.scale;
    const cx=el.x+el.w/2+st.dx,cy=el.y+el.h/2+st.dy;
    const a=-((st.rot||0)*Math.PI/180);
    const dx=px-cx,dy=py-cy;
    const rx=dx*Math.cos(a)-dy*Math.sin(a),ry=dx*Math.sin(a)+dy*Math.cos(a);
    if(Math.abs(rx)<=width/2&&Math.abs(ry)<=height/2)return el;
  }
  return null;
}
function stagePoint(ev){
  const rect=$('#view').getBoundingClientRect();
  const s=rect.width/State.project.width;
  return {x:(ev.clientX-rect.left)/s,y:(ev.clientY-rect.top)/s,s};
}
function switchToEditIfNeeded(){
  if(State.live){State.live=false;Playback.pause();syncMode();Timeline.render();}
}
function onStageDown(ev){
  if(ev.pointerType==='mouse'&&ev.button!==0)return;
  const pt=stagePoint(ev);
  switchToEditIfNeeded();
  const hit=hitTest(pt.x,pt.y);
  const multi=ev.shiftKey||ev.ctrlKey||ev.metaKey;
  if(hit){
    if(multi){
      if(State.sel.includes(hit.id))State.sel=State.sel.filter(i=>i!==hit.id);
      else State.sel.push(hit.id);
    }else if(!State.sel.includes(hit.id))State.sel=[hit.id];
    State.bgSelected=false;State.keySel=null;
    if(!hit.locked&&State.sel.includes(hit.id)){
      History.snap(true);
      State.drag={mode:'move',id:hit.id,startX:pt.x,startY:pt.y,orig:State.sel.map(id=>{const e=findEl(id);return {id,x:e.x,y:e.y};}),moved:false};
    }
  }else{
    State.drag={mode:'marquee',startX:pt.x,startY:pt.y,curX:pt.x,curY:pt.y,additive:multi,moved:false};
    if(!multi){State.sel=[];State.bgSelected=false;State.keySel=null;}
    State.marquee={x1:pt.x,y1:pt.y,x2:pt.x,y2:pt.y};
  }
  window.addEventListener('pointermove',onDragMove);
  window.addEventListener('pointerup',onDragUp,{once:true});
  Render.selection();
}
function onDragMove(ev){
  const d=State.drag;if(!d)return;
  const pt=stagePoint(ev);
  if(d.mode==='move'){
    let dx=pt.x-d.startX,dy=pt.y-d.startY;
    if(Math.hypot(dx,dy)>1.5)d.moved=true;
    const th=6/State.scale,p=State.project,pe=d.orig.find(o=>o.id===d.id),el=findEl(d.id);
    State.guides=[];
    if(pe&&el){
      const cx=pe.x+el.w/2+dx,cy=pe.y+el.h/2+dy;
      if(Math.abs(cx-p.width/2)<th){dx+=p.width/2-cx;State.guides.push({type:'v',x:p.width/2});}
      if(Math.abs(cy-p.height/2)<th){dy+=p.height/2-cy;State.guides.push({type:'h',y:p.height/2});}
      const left=pe.x+dx,right=left+el.w,top=pe.y+dy,bottom=top+el.h;
      if(Math.abs(left)<th){dx+=-left;State.guides.push({type:'v',x:0});}
      if(Math.abs(right-p.width)<th){dx+=p.width-right;State.guides.push({type:'v',x:p.width});}
      if(Math.abs(top)<th){dy+=-top;State.guides.push({type:'h',y:0});}
      if(Math.abs(bottom-p.height)<th){dy+=p.height-bottom;State.guides.push({type:'h',y:p.height});}
    }
    d.orig.forEach(o=>{const e=findEl(o.id);if(e&&!e.locked){e.x=o.x+dx;e.y=o.y+dy;}});
    Renderer.render();Overlay.update();Inspector.syncGeometry();
  }else if(d.mode==='marquee'){
    d.curX=pt.x;d.curY=pt.y;d.moved=true;
    const x1=Math.min(d.startX,pt.x),x2=Math.max(d.startX,pt.x),y1=Math.min(d.startY,pt.y),y2=Math.max(d.startY,pt.y);
    State.marquee={x1,y1,x2,y2};
    const inside=State.project.elements.filter(e=>e.visible!==false).filter(e=>!(e.x+e.w<x1||e.x>x2||e.y+e.h<y1||e.y>y2)).map(e=>e.id);
    State.sel=d.additive?[...new Set([...State.sel,...inside])]:inside;
    Overlay.update();Renderer.render();
  }
}
function onDragUp(){
  window.removeEventListener('pointermove',onDragMove);
  State.drag=null;State.guides=[];State.marquee=null;
  Renderer.render();Overlay.update();Layers.render();Inspector.render();Timeline.render();Autosave.schedule();
}
function onDblClick(ev){
  const pt=stagePoint(ev);
  const hit=hitTest(pt.x,pt.y);
  if(hit&&hit.type==='text'){
    switchToEditIfNeeded();
    State.sel=[hit.id];State.bgSelected=false;State.keySel=null;
    Render.selection();
    setTimeout(()=>{const ta=$('#insText');if(ta){ta.focus();ta.select();}},60);
  }
}
/* handles */
function onOverlayDown(ev){
  const h=ev.target.closest('.handle');if(!h)return;
  ev.stopPropagation();ev.preventDefault();
  const el=findEl(h.dataset.id);if(!el)return;
  switchToEditIfNeeded();
  History.snap(true);
  const pt=stagePoint(ev);
  const dir=h.dataset.h;
  if(dir==='rot'){
    const cx=el.x+el.w/2,cy=el.y+el.h/2;
    State.drag={mode:'rotate',id:el.id,cx,cy,startAngle:Math.atan2(pt.y-cy,pt.x-cx),origRot:el.rotation||0};
  }else{
    State.drag={mode:'resize',id:el.id,hx:+h.dataset.hx,hy:+h.dataset.hy,orig:{x:el.x,y:el.y,w:el.w,h:el.h,rot:el.rotation||0}};
  }
  window.addEventListener('pointermove',onHandleMove);
  window.addEventListener('pointerup',onHandleUp,{once:true});
}
function onHandleMove(ev){
  const d=State.drag;if(!d)return;
  const pt=stagePoint(ev);
  const el=findEl(d.id);if(!el)return;
  if(d.mode==='rotate'){
    const ang=Math.atan2(pt.y-d.cy,pt.x-d.cx);
    let deg=d.origRot+(ang-d.startAngle)*180/Math.PI;
    if(ev.shiftKey)deg=Math.round(deg/15)*15;
    deg=((deg+180)%360+360)%360-180;
    el.rotation=Math.round(deg*10)/10;
  }else if(d.mode==='resize'){
    if(!d.syncOrig){ d.syncOrig={}; const _sy=document.getElementById('pfSyncScale'); d.syncOn=!!(_sy&&_sy.checked); if(d.syncOn){ State.project.elements.forEach(function(oe){ if(oe.id!==d.id&&!oe.locked&&oe.visible!==false) d.syncOrig[oe.id]={x:oe.x,y:oe.y,w:oe.w,h:oe.h}; }); } }
    const o=d.orig,rot=o.rot*Math.PI/180;
    const cx=o.x+o.w/2,cy=o.y+o.h/2;
    const dxp=pt.x-cx,dyp=pt.y-cy;
    const cos=Math.cos(-rot),sin=Math.sin(-rot);
    const lx=cx+dxp*cos-dyp*sin,ly=cy+dxp*sin+dyp*cos;
    let x1=o.x,y1=o.y,x2=o.x+o.w,y2=o.y+o.h;
    if(d.hx===1)x2=lx;else if(d.hx===0)x1=lx;
    if(d.hy===1)y2=ly;else if(d.hy===0)y1=ly;
    if(d.hx===1&&x2<x1+12)x2=x1+12;
    if(d.hx===0&&x1>x2-12)x1=x2-12;
    if(d.hy===1&&y2<y1+12)y2=y1+12;
    if(d.hy===0&&y1>y2-12)y1=y2-12;
    const nw=Math.max(12,x2-x1),nh=Math.max(12,y2-y1);
    const ncx=(x1+x2)/2,ncy=(y1+y2)/2;
    const dcx=ncx-cx,dcy=ncy-cy;
    const wcx=cx+dcx*Math.cos(rot)-dcy*Math.sin(rot);
    const wcy=cy+dcx*Math.sin(rot)+dcy*Math.cos(rot);
    el.x=wcx-nw/2;el.y=wcy-nh/2;el.w=nw;el.h=nh;
    if(d.syncOn&&d.syncOrig){ const fx=(o.w?nw/o.w:1),fy=(o.h?nh/o.h:1); const ocx=o.x+o.w/2,ocy=o.y+o.h/2; Object.keys(d.syncOrig).forEach(function(oid){ const oe=findEl(oid); if(!oe)return; const so=d.syncOrig[oid]; const socx=so.x+so.w/2,socy=so.y+so.h/2; oe.w=Math.max(1,so.w*fx); oe.h=Math.max(1,so.h*fy); oe.x=ocx+(socx-ocx)*fx-oe.w/2; oe.y=ocy+(socy-ocy)*fy-oe.h/2; }); }
  }
  Renderer.render();Overlay.update();Inspector.syncGeometry();
}
function onHandleUp(){
  window.removeEventListener('pointermove',onHandleMove);
  State.drag=null;State.guides=[];
  Renderer.render();Overlay.update();Layers.render();Inspector.render();Timeline.render();Autosave.schedule();
}

/* align/distribute */
function alignEls(mode){
  const els=State.sel.map(findEl).filter(Boolean);
  if(!els.length)return;
  History.snap(true);
  const p=State.project;
  let bx1=0,by1=0,bx2=p.width,by2=p.height;
  if(els.length>1){
    bx1=Math.min(...els.map(e=>e.x));by1=Math.min(...els.map(e=>e.y));
    bx2=Math.max(...els.map(e=>e.x+e.w));by2=Math.max(...els.map(e=>e.y+e.h));
  }
  const lk=e=>!e.locked;
  if(mode==='left')els.forEach(e=>{if(lk(e))e.x=bx1;});
  if(mode==='right')els.forEach(e=>{if(lk(e))e.x=bx2-e.w;});
  if(mode==='hcenter')els.forEach(e=>{if(lk(e))e.x=(bx1+bx2)/2-e.w/2;});
  if(mode==='top')els.forEach(e=>{if(lk(e))e.y=by1;});
  if(mode==='bottom')els.forEach(e=>{if(lk(e))e.y=by2-e.h;});
  if(mode==='vcenter')els.forEach(e=>{if(lk(e))e.y=(by1+by2)/2-e.h/2;});
  if(mode==='distH'&&els.length>2){
    const arr=els.filter(lk).sort((a,b)=>a.x-b.x);
    if(arr.length>2){
      const total=arr.reduce((s,e)=>s+e.w,0),gap=(bx2-bx1-total)/(arr.length-1);
      let cx=bx1;arr.forEach(e=>{e.x=cx;cx+=e.w+gap;});
    }
  }
  if(mode==='distV'&&els.length>2){
    const arr=els.filter(lk).sort((a,b)=>a.y-b.y);
    if(arr.length>2){
      const total=arr.reduce((s,e)=>s+e.h,0),gap=(by2-by1-total)/(arr.length-1);
      let cy=by1;arr.forEach(e=>{e.y=cy;cy+=e.h+gap;});
    }
  }
  Renderer.render();Overlay.update();Inspector.syncGeometry();Autosave.schedule();
}
function centerSel(){
  const els=State.sel.map(findEl).filter(Boolean);if(!els.length)return;
  History.snap(true);
  const p=State.project;
  els.forEach(e=>{if(!e.locked){e.x=p.width/2-e.w/2;e.y=p.height/2-e.h/2;}});
  Renderer.render();Overlay.update();Inspector.syncGeometry();Autosave.schedule();
}

/* keyboard & copy/paste */
function copySel(){const els=State.sel.map(findEl).filter(Boolean);if(!els.length)return;State.clipboard=JSON.stringify(els);toast('تم نسخ العنصر');}
function pasteSel(){
  if(!State.clipboard)return;
  try{
    const arr=JSON.parse(State.clipboard);
    History.snap(true);
    const added=[];
    arr.forEach(e=>{const c=JSON.parse(JSON.stringify(e));c.id=uid();c.x+=18;c.y+=18;c.locked=false;State.project.elements.push(c);added.push(c.id);});
    State.sel=added;State.bgSelected=false;State.live=false;Render.all();
    toast('تم اللصق');
  }catch(err){}
}
function dupSel(){
  const els=State.sel.map(findEl).filter(Boolean);if(!els.length)return;
  History.snap(true);
  const added=[];
  els.forEach(e=>{const c=JSON.parse(JSON.stringify(e));c.id=uid();c.x+=18;c.y+=18;c.locked=false;State.project.elements.push(c);added.push(c.id);});
  State.sel=added;State.live=false;Render.all();
}
function delSel(){
  if(!State.sel.length)return;
  History.snap(true);
  State.project.elements=State.project.elements.filter(e=>!State.sel.includes(e.id));
  State.sel=[];State.keySel=null;Render.all();
}
function onKey(e){
  const tag=(e.target&&e.target.tagName||'').toLowerCase();
  if(['input','textarea','select'].includes(tag)){if(e.key==='Escape')e.target.blur();return;}
  const ctrl=e.ctrlKey||e.metaKey;
  const k=(e.key||'').toLowerCase();
  if(ctrl&&k==='z'){e.preventDefault();e.shiftKey?History.doRedo():History.doUndo();return;}
  if(ctrl&&k==='y'){e.preventDefault();History.doRedo();return;}
  if(ctrl&&k==='c'){e.preventDefault();copySel();return;}
  if(ctrl&&k==='v'){e.preventDefault();pasteSel();return;}
  if(ctrl&&k==='d'){e.preventDefault();dupSel();return;}
  if(ctrl&&k==='s'){e.preventDefault();Project.saveJSON();return;}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();delSel();return;}
  if(e.key==='Escape'){State.sel=[];State.bgSelected=false;State.keySel=null;State.live=false;Playback.pause();syncMode();Render.selection();return;}
  const step=e.shiftKey?10:1;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    if(!State.sel.length)return;
    e.preventDefault();History.snap();
    const dx=e.key==='ArrowLeft'?-step:(e.key==='ArrowRight'?step:0);
    const dy=e.key==='ArrowUp'?-step:(e.key==='ArrowDown'?step:0);
    State.sel.forEach(id=>{const el=findEl(id);if(el&&!el.locked){el.x+=dx;el.y+=dy;}});
    Renderer.render();Overlay.update();Inspector.syncGeometry();Autosave.schedule();
  }
}

