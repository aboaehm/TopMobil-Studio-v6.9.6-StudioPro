/* ---------- 10) Renderer / Overlay ---------- */
const Renderer={
  view:null,ctx:null,dpr:2,_q:false,
  init(){this.view=$('#view');this.ctx=this.view.getContext('2d');},
  resize(){const p=State.project,v=this.view,w=Math.round(p.width*this.dpr),h=Math.round(p.height*this.dpr);if(v.width!==w||v.height!==h){v.width=w;v.height=h;}},
  fit(){
    const p=State.project,ws=$('#workspace');
    if(!p||!ws||!this.view)return;
    const availableW=Math.max(80,ws.clientWidth-24);
    const availableH=Math.max(120,ws.clientHeight-32);
    const sc=Math.min(availableW/p.width,availableH/p.height,1.6);
    State.scale=Math.max(0.05,sc);
    const st=$('#stage'),sw=$('#stageWrap');
    st.style.width=p.width+'px';st.style.height=p.height+'px';
    st.style.transform='scale('+State.scale+')';
    sw.style.width=(p.width*State.scale)+'px';
    sw.style.height=(p.height*State.scale)+'px';
    sw.style.maxWidth='100%';sw.style.marginInline='auto';
    const v=this.view;v.style.width=p.width+'px';v.style.height=p.height+'px';
  },
  render(){
    const p=State.project;if(!p)return;
    this.resize();
    const ctx=this.ctx;
    ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
    Scene.draw(ctx,p,clamp(State.time,0,p.duration),{guides:State.live?[]:(State.guides||[])});
    const ov=$('#overlay');if(ov)ov.style.display=State.live?'none':'';
  },
  request(){if(this._q)return;this._q=true;requestAnimationFrame(()=>{this._q=false;if(State.project)Renderer.render();});}
};

const Overlay={
  el:null,
  init(){this.el=$('#overlay');},
  update(){
    const o=this.el;if(!o)return;
    o.innerHTML='';
    if(State.live)return;
    const hs=Math.max(7,11/State.scale);
    State.sel.forEach(id=>{
      const el=findEl(id);if(!el)return;
      if(el.visible===false)return;
      if(State.time<el.start||State.time>el.start+el.duration)return;
      const st=Scene.stateFor(el,State.time);
      if(st.opacity<=0.002)return;
      const width=Math.max(1,st.w*st.scale*(st.sx==null?1:st.sx));
      const height=Math.max(1,st.h*st.scale);
      const cx=st.x+st.w/2+st.dx,cy=st.y+st.h/2+st.dy;
      const box=document.createElement('div');
      box.className='selbox'+(el.locked?' locked':'');
      box.style.left=(cx-width/2)+'px';box.style.top=(cy-height/2)+'px';
      box.style.width=width+'px';box.style.height=height+'px';
      box.style.transform='rotate('+((st.rot||0))+'deg)';
      if(State.sel.length===1&&!el.locked){
        const dirs=[['nw',0,0],['n',.5,0],['ne',1,0],['e',1,.5],['se',1,1],['s',.5,1],['sw',0,1],['w',0,.5]];
        for(const d of dirs){
          const hd=document.createElement('div');
          hd.className='handle';hd.dataset.h=d[0];hd.dataset.hx=d[1];hd.dataset.hy=d[2];hd.dataset.id=el.id;
          hd.style.width=hs+'px';hd.style.height=hs+'px';
          hd.style.left='calc('+(d[1]*100)+'% - '+(hs/2)+'px)';
          hd.style.top='calc('+(d[2]*100)+'% - '+(hs/2)+'px)';
          hd.style.transform='rotate('+(-(el.rotation||0))+'deg)';
          if(d[0].length===2&&d[1]!==.5&&d[2]!==.5)hd.style.borderRadius='2px';
          box.appendChild(hd);
        }
        const rh=document.createElement('div');
        rh.className='handle rot';rh.dataset.h='rot';rh.dataset.id=el.id;
        rh.style.width=hs+'px';rh.style.height=hs+'px';
        rh.style.left='calc(50% - '+(hs/2)+'px)';
        rh.style.top='calc(-'+(hs*2.4)+'px)';
        rh.style.transform='rotate('+(-(el.rotation||0))+'deg)';
        box.appendChild(rh);
      }
      o.appendChild(box);
    });
    if(State.marquee){
      const m=State.marquee;
      const d=document.createElement('div');d.className='marquee';
      d.style.left=Math.min(m.x1,m.x2)+'px';d.style.top=Math.min(m.y1,m.y2)+'px';
      d.style.width=Math.abs(m.x2-m.x1)+'px';d.style.height=Math.abs(m.y2-m.y1)+'px';
      o.appendChild(d);
    }
  }
};

