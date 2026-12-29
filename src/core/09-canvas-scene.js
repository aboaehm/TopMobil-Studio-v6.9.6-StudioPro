/* ---------- 9) Scene (canvas renderer) ---------- */
const Scene={
  draw(ctx,p,t,opts){
    opts=opts||{};
    ctx.save();
    ctx.clearRect(0,0,p.width,p.height);
    BG.draw(ctx,p.width,p.height,p.bg,t);
    for(const el of p.elements){
      if(el.visible===false)continue;
      if(t!=null&&(t<el.start||t>el.start+el.duration))continue;
      const st=this.stateFor(el,t);
      if(st.opacity<=0.002)continue;
      ctx.save();
      ctx.globalAlpha=clamp(st.opacity,0,1);
      const cx=st.x+st.w/2+st.dx,cy=st.y+st.h/2+st.dy;
      ctx.translate(cx,cy);
      ctx.rotate((st.rot||0)*Math.PI/180);
      ctx.scale(st.scale*(st.sx==null?1:st.sx),st.scale);
      ctx.translate(-(st.x+st.w/2),-(st.y+st.h/2));
      if(st.blur>0)ctx.filter='blur('+st.blur+'px)';
      try{
        if(el.type==='text')this.drawText(ctx,el);
        else if(el.type==='shape')this.drawShape(ctx,el);
        else if(el.type==='image')this.drawImage(ctx,el);
        else if(el.type==='video'&&el.src){
          try{
            var _vo=null;
            try{
              if(typeof getVideoObj==='function')_vo=getVideoObj(el.src);
            }catch(eG){}
            if(!_vo){
              var _cache=window.__pfVideoCacheCore||(window.__pfVideoCacheCore={});
              _vo=_cache[el.src];
              if(!_vo){
                var _nv=document.createElement('video');
                _nv.muted=true;_nv.playsInline=true;_nv.preload='auto';_nv.loop=true;_nv.src=el.src;
                _vo={video:_nv,ready:false,_pfLoop:false};
                _cache[el.src]=_vo;
                _nv.addEventListener('loadeddata',function(){_vo.ready=true;try{var _p=_nv.play();if(_p&&_p.catch)_p.catch(function(){});}catch(e){}try{if(typeof Renderer!=='undefined'&&Renderer.request)Renderer.request();}catch(e){}});
                _nv.addEventListener('canplay',function(){_vo.ready=true;});
                try{var _p0=_nv.play();if(_p0&&_p0.catch)_p0.catch(function(){});}catch(e){}
              }
            }
            if(_vo&&_vo.video){
              var _vv=_vo.video;
              var _lt=Math.max(0,((t==null?0:t)-(+el.start||0))+(+el.trimStart||0));
              if(_vo.ready||_vv.readyState>=2){
                if(Math.abs((_vv.currentTime||0)-_lt)>0.08){try{_vv.currentTime=_lt;}catch(e){}}
                if(_vv.paused){try{var _pp=_vv.play();if(_pp&&_pp.catch)_pp.catch(function(){});}catch(e){}}
                ctx.drawImage(_vv,el.x,el.y,el.w,el.h);
                if(!_vo._pfLoop){_vo._pfLoop=true;var _tick=function(){try{if(typeof Renderer!=='undefined'&&Renderer.request)Renderer.request();}catch(e){} if(!_vv.paused||_vv.currentTime>0){requestAnimationFrame(_tick);}else{_vo._pfLoop=false;}};requestAnimationFrame(_tick);}
              }
            }
          }catch(e){}
        }
        else if(el.type==='fx')FX.draw(ctx,el,t);
      }catch(err){console.warn('draw error',err);}
      ctx.restore();
    }
    if(opts.guides&&opts.guides.length){
      ctx.save();ctx.strokeStyle='#0a8dc4';ctx.lineWidth=1;ctx.setLineDash([6,5]);
      opts.guides.forEach(g=>{
        ctx.beginPath();
        if(g.type==='v'){ctx.moveTo(g.x,0);ctx.lineTo(g.x,p.height);}
        else{ctx.moveTo(0,g.y);ctx.lineTo(p.width,g.y);}
        ctx.stroke();
      });
      ctx.restore();
    }
    ctx.restore();
  },
  stateFor(el,t){
    const base={x:el.x,y:el.y,w:el.w,h:el.h,rot:el.rotation||0,opacity:el.opacity==null?1:+el.opacity,scale:1,sx:1,dx:0,dy:0,blur:0};
    if(t==null)return base;
    let opacity=base.opacity,dx=0,dy=0,scale=1,rot=base.rot,sx=1,blur=0;
    const inM=(el.motion&&el.motion.in)||{};
    if(inM.type&&inM.type!=='none'&&+inM.duration>0){
      const p=clamp((t-el.start)/(+inM.duration),0,1);
      const e=Ease.apply(inM.easing,p);
      const r=Anim.preset(inM.type,e,el);
      opacity*=(r.opacity==null?1:r.opacity);dx+=r.dx||0;dy+=r.dy||0;scale*=(r.scale==null?1:r.scale);rot+=r.rot||0;sx*=(r.sx==null?1:r.sx);blur+=r.blur||0;
    }
    const outM=(el.motion&&el.motion.out)||{};
    if(outM.type&&outM.type!=='none'&&+outM.duration>0){
      const p=clamp((el.start+el.duration-t)/(+outM.duration),0,1);
      const e=Ease.apply(outM.easing,p);
      const r=Anim.preset(outM.type,e,el);
      opacity*=(r.opacity==null?1:r.opacity);dx+=r.dx||0;dy+=r.dy||0;scale*=(r.scale==null?1:r.scale);rot+=r.rot||0;sx*=(r.sx==null?1:r.sx);blur+=r.blur||0;
    }
    if(el.kf&&el.kf.length){
      const k=KF.sample(el.kf,t);
      if(k){dx+=k.dx||0;dy+=k.dy||0;scale*=(k.scale==null?1:k.scale);rot+=k.rot||0;opacity*=(k.opacity==null?1:k.opacity);sx*=(k.sx==null?1:k.sx);}
    }
    return {x:base.x,y:base.y,w:base.w,h:base.h,rot,opacity:clamp(opacity,0,1),scale,sx,dx,dy,blur};
  },
  drawText(ctx,el){
    const size=+el.fontSize||32,weight=el.fontWeight||'bold',lh=(+el.lineHeight||1.25)*size;
    const x=el.x,y=el.y,w=el.w,h=el.h;
    ctx.save();
    ctx.font=cssFont(el);
    try{ctx.letterSpacing=(+el.letterSpacing||0)+'px';}catch(e){}
    ctx.direction=el.direction==='ltr'?'ltr':'rtl';
    ctx.textBaseline='middle';
    const lines=wrapLines(ctx,String(el.text==null?'':el.text),w);
    const total=lines.length*lh,y0=y+h/2-total/2+lh/2;
    const align=el.align||'center';
    const ax=align==='left'?x:(align==='right'?x+w:x+w/2);
    ctx.textAlign=align==='left'?'left':(align==='right'?'right':'center');
    const fill=(el.grad&&el.grad.on)?gradFill(ctx,el.grad,x,y,w,h):(el.color||'#092b55');
    const passes=[];
    if(el.shadow&&el.shadow.on)passes.push(['shadow',el.shadow]);
    if(el.glow&&el.glow.on)passes.push(['glow',el.glow]);
    if(!passes.length)passes.push(['none',null]);
    for(const pass of passes){
      const kind=pass[0],obj=pass[1];
      if(kind==='shadow'){ctx.shadowColor=obj.color||'#00000055';ctx.shadowBlur=+obj.blur||0;ctx.shadowOffsetX=+obj.x||0;ctx.shadowOffsetY=+obj.y||0;}
      else if(kind==='glow'){ctx.shadowColor=obj.color||'#26b5dc';ctx.shadowBlur=+obj.size||0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;}
      else{ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetX=0;ctx.shadowOffsetY=0;}
      ctx.filter=(el.blur&&el.blur.on)?('blur('+(+el.blur.amount||0)+'px)'):'none';
      ctx.fillStyle=fill;
      for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],ax,y0+i*lh);
      if(el.stroke&&el.stroke.on){
        ctx.strokeStyle=el.stroke.color||'#092b55';ctx.lineWidth=+el.stroke.width||1;ctx.lineJoin='round';
        for(let i=0;i<lines.length;i++)ctx.strokeText(lines[i],ax,y0+i*lh);
      }
    }
    ctx.restore();
  },
  drawShape(ctx,el){
    const x=el.x,y=el.y,w=el.w,h=el.h;
    ctx.save();
    const sh=el.shadow;
    if(sh&&sh.on){ctx.shadowColor=sh.color||'#00000055';ctx.shadowBlur=+sh.blur||0;ctx.shadowOffsetX=+sh.x||0;ctx.shadowOffsetY=+sh.y||0;}
    else if(el.glow&&el.glow.on){ctx.shadowColor=el.glow.color||'#26b5dc';ctx.shadowBlur=+el.glow.size||0;}
    if(el.blur&&el.blur.on)ctx.filter='blur('+(+el.blur.amount||0)+'px)';
    const fill=(el.grad&&el.grad.on)?gradFill(ctx,el.grad,x,y,w,h):(el.color||'#26b5dc');
    ctx.fillStyle=fill;
    const shp=el.shape||'rect';
    ctx.beginPath();
    if(shp==='circle')ctx.ellipse(x+w/2,y+h/2,Math.max(0.1,w/2),Math.max(0.1,h/2),0,0,Math.PI*2);
    else if(shp==='triangle'){ctx.moveTo(x+w/2,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();}
    else if(shp==='line'){const lw=Math.min(+el.lineWidth||6,h);rr(ctx,x,y+h/2-lw/2,w,lw,lw/2);}
    else if(shp==='pill')rr(ctx,x,y,w,h,Math.min(w,h)/2);
    else rr(ctx,x,y,w,h,Math.min(+el.radius||0,w/2,h/2));
    ctx.fill();
    if(el.stroke&&el.stroke.on){
      ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.filter='none';
      ctx.strokeStyle=el.stroke.color||'#092b55';ctx.lineWidth=+el.stroke.width||1;ctx.stroke();
    }
    ctx.restore();
  },
  drawImage(ctx,el){
    const x=el.x,y=el.y,w=el.w,h=el.h;
    if(!el.src)return;
    const o=getImg(el.src);
    if(!o.loaded){
      ctx.save();ctx.fillStyle='#dfeaf3';rr(ctx,x,y,w,h,Math.min(+el.imgRadius||0,w/2,h/2));ctx.fill();
      ctx.fillStyle='#6b8296';ctx.font='600 '+Math.max(10,Math.min(18,w/14))+'px Tahoma, Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText('صورة',x+w/2,y+h/2);
      ctx.restore();
      return;
    }
    const layer=getImageLayer(el,o.img);
    ctx.save();
    if(el.shadow&&el.shadow.on){ctx.shadowColor=el.shadow.color||'#00000055';ctx.shadowBlur=+el.shadow.blur||0;ctx.shadowOffsetX=+el.shadow.x||0;ctx.shadowOffsetY=+el.shadow.y||0;}
    else if(el.glow&&el.glow.on){ctx.shadowColor=el.glow.color||'#26b5dc';ctx.shadowBlur=+el.glow.size||0;}
    if(el.blur&&el.blur.on)ctx.filter='blur('+(+el.blur.amount||0)+'px)';
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    var rot=((+el.imgRot||0)%360+360)%360;
    if(rot||el.flipH||el.flipV){ctx.save();ctx.translate(x+w/2,y+h/2);if(rot)ctx.rotate(rot*Math.PI/180);ctx.scale(el.flipH?-1:1,el.flipV?-1:1);ctx.drawImage(layer,-w/2,-h/2,w,h);ctx.restore();}
    else ctx.drawImage(layer,x,y,w,h);
    ctx.restore();
    if(el.stroke&&el.stroke.on){
      ctx.save();ctx.strokeStyle=el.stroke.color||'#092b55';ctx.lineWidth=+el.stroke.width||1;
      rr(ctx,x,y,w,h,Math.min(+el.imgRadius||0,w/2,h/2));ctx.stroke();ctx.restore();
    }
  }
}; window.Scene=Scene;

