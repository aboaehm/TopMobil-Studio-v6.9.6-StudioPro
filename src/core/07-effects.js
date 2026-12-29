/* ---------- 7) FX library ---------- */
const FX={
  list:{waves:'موجات ضوئية',rays:'أشعة ضوئية',particles:'جزيئات متحركة',rings:'حلقات طاقة',signal:'موجات إشارة Wi-Fi',grid:'شبكة تقنية',smoke:'دخان / ضباب',glow:'توهج مركزي',light:'خطوط ضوئية',gauge:'عداد سرعة',stream:'سيل إشارة متدفق',antRings:'حلقات هوائي',battBar:'شريط بطارية',giftGlow:'هدية مضيئة',powerRing:'حلقة طاقة'},
  draw(ctx,el,t){
    try{
      if(el.lockTo&&State.project&&State.project.elements){
        const host=State.project.elements.find(function(q){return q.id===el.lockTo;});
        if(host){el.x=host.x;el.y=host.y;el.w=host.w;el.h=host.h;el.start=host.start;el.duration=host.duration;}
      }
    }catch(eLock){}
    const w=Math.max(1,el.w),h=Math.max(1,el.h),tt=t||0,col=el.color||'#26b5dc',col2=el.color2||'#087fbd',it=el.intensity==null?.6:+el.intensity,sp=el.speed==null?1:+el.speed,type=el.fx||'waves',n=clamp(el.count==null?26:+el.count,4,90);
    const rnd=rng(hashStr(String(el.id)));
    ctx.save();ctx.translate(el.x,el.y);ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    if(type==='waves'){
      for(let k=0;k<6;k++){
        const yy=h*(.25+.1*k),amp=h*.05*(.5+k*.16),ph=tt*sp*1.3+k*.8;
        ctx.beginPath();const sx=Math.max(6,w/70);
        for(let x=0;x<=w;x+=sx){const y=yy+Math.sin((x/w)*Math.PI*4+ph)*amp;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
        const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,rgba(col,0));g.addColorStop(.5,rgba(col,.55*it));g.addColorStop(1,rgba(col2,0));
        ctx.strokeStyle=g;ctx.lineWidth=1.4+k*.6;ctx.stroke();
      }
    }else if(type==='rays'){
      const ox=w*.5,oy=-h*.12,R=Math.hypot(w,h)*1.25,spread=Math.PI*.9,baseA=-Math.PI/2-spread/2+Math.sin(tt*sp*.4)*.06;
      ctx.save();ctx.translate(ox,oy);
      for(let i=0;i<9;i++){
        const a=baseA+(i/8)*spread,bw=.045;
        ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a-bw,a+bw);ctx.closePath();
        const g=ctx.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,rgba(col,.5*it));g.addColorStop(.6,rgba(col,.16*it));g.addColorStop(1,rgba(col,0));
        ctx.fillStyle=g;ctx.fill();
      }
      ctx.restore();
    }else if(type==='particles'){
      for(let i=0;i<n;i++){
        const bx=rnd()*w,by=rnd()*h,r=1+rnd()*3.2,sy=8+rnd()*26,ph=rnd()*6.28;
        let y=by-(tt*sp*sy)%h;y=((y%h)+h)%h;
        const x=bx+Math.sin(tt*sp*.9+ph)*12;
        const a=(0.3+0.55*Math.abs(Math.sin(tt*sp*1.6+ph)))*it;
        const g=ctx.createRadialGradient(x,y,0,x,y,r*3.2);g.addColorStop(0,rgba('#ffffff',a));g.addColorStop(.35,rgba(col,a));g.addColorStop(1,rgba(col,0));
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3.2,0,6.283);ctx.fill();
      }
    }else if(type==='rings'){
      const cx=w/2,cy=h/2,Rm=Math.min(w,h)*.55;
      for(let i=0;i<4;i++){
        const ph=((tt*sp*.35+i/4)%1),r=Math.max(1,Rm*ph),a=(1-ph)*it;
        ctx.beginPath();ctx.arc(cx,cy,r,0,6.283);
        ctx.strokeStyle=rgba(col,a);ctx.lineWidth=2+4*(1-ph);ctx.stroke();
      }
    }else if(type==='signal'){
      const cx=w*.5,cy=h*.98,Rm=Math.min(w,h)*.85;
      ctx.lineCap='round';
      for(let i=0;i<4;i++){
        const ph=((tt*sp*.3+i/4)%1),r=Math.max(2,Rm*ph);
        ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI*.78,-Math.PI*.22);
        ctx.strokeStyle=rgba(i%2?col:col2,(1-ph)*it*.95);ctx.lineWidth=Math.max(2,(1-ph)*7);ctx.stroke();
      }
    }else if(type==='grid'){
      const sp=Math.max(20,Math.min(w,h)/14);
      ctx.lineWidth=1;
      for(let x=0;x<=w;x+=sp){ctx.strokeStyle=rgba(col,.16*it);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
      for(let y=0;y<=h;y+=sp){ctx.strokeStyle=rgba(col,.16*it);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      const sy=((tt*sp*.25)%1)*h;
      const g=ctx.createLinearGradient(0,sy-60,0,sy+60);g.addColorStop(0,rgba(col,0));g.addColorStop(.5,rgba(col,.5*it));g.addColorStop(1,rgba(col,0));
      ctx.fillStyle=g;ctx.fillRect(0,sy-60,w,120);
    }else if(type==='smoke'){
      for(let i=0;i<7;i++){
        const bx=w*(.2+.6*rnd()),by=h*(.25+.5*rnd()),r=Math.max(w,h)*(.18+.16*rnd());
        const x=bx+Math.sin(tt*sp*.22+i*1.7)*w*.08,y=by+Math.cos(tt*sp*.18+i*1.3)*h*.06;
        const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(i%2?col:'#ffffff',.18*it));g.addColorStop(1,rgba(col,0));
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();
      }
    }else if(type==='glow'){
      const cx=w/2,cy=h/2,Rm=Math.min(w,h)*.65,pulse=.75+.25*Math.sin(tt*sp*2);
      const g=ctx.createRadialGradient(cx,cy,0,cx,cy,Rm);g.addColorStop(0,rgba(col,.55*it*pulse));g.addColorStop(.45,rgba(col,.22*it*pulse));g.addColorStop(1,rgba(col,0));
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    }else if(type==='light'){
      for(let i=0;i<5;i++){
        const x=((tt*sp*45+i*(w+260)/5)%(w+260))-130,band=70+i*16,slant=h*.5;
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+band,0);ctx.lineTo(x+band-slant,h);ctx.lineTo(x-slant,h);ctx.closePath();
        const g=ctx.createLinearGradient(x,0,x+band,0);g.addColorStop(0,rgba(col,0));g.addColorStop(.5,rgba(col,.22*it));g.addColorStop(1,rgba(col2,0));
        ctx.fillStyle=g;ctx.fill();
      }
    }else if(type==='gauge'){
      const cx=w*.5,cy=h*.62,R=Math.min(w,h)*.46;
      ctx.lineCap='round';
      for(let i=0;i<24;i++){
        const a=Math.PI*0.75+(i/23)*Math.PI*1.5;
        const lit=i/23<0.78;
        ctx.beginPath();
        ctx.moveTo(cx+Math.cos(a)*R*.82,cy+Math.sin(a)*R*.82);
        ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);
        ctx.strokeStyle=lit?rgba(col,it):rgba(col,.15*it);
        ctx.lineWidth=Math.max(2,R*.045);ctx.stroke();
      }
      const na=Math.PI*0.75+((0.72+0.06*Math.sin(tt*sp*2.2)))*Math.PI*1.5;
      ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(na)*R*.78,cy+Math.sin(na)*R*.78);
      ctx.strokeStyle=rgba('#ffffff',it);ctx.lineWidth=Math.max(2,R*.05);ctx.stroke();
      ctx.beginPath();ctx.arc(cx,cy,R*.1,0,6.283);ctx.fillStyle=rgba(col2,it);ctx.fill();
      ctx.direction='ltr';ctx.font='700 '+Math.round(R*.34)+'px Tahoma, Arial';ctx.textAlign='center';ctx.fillStyle=rgba('#ffffff',.95*it);
      if(el.gaugeText)ctx.fillText(String(el.gaugeText),cx,cy+R*.52);
      ctx.font='600 '+Math.round(R*.15)+'px Tahoma, Arial';ctx.fillStyle=rgba(col,.9*it);
      if(el.gaugeText&&el.gaugeUnit)ctx.fillText(String(el.gaugeUnit),cx,cy+R*.72);
    }else if(type==='stream'){
      const cy0=h*.5,amp=h*.16;
      ctx.lineCap='round';
      for(let k=0;k<3;k++){
        ctx.beginPath();
        for(let x=0;x<=w;x+=Math.max(4,w/90)){
          const ph=(x/w)*Math.PI*5-tt*sp*3.2+k*2.1;
          const env=Math.sin(Math.PI*x/w);
          const y=cy0+Math.sin(ph)*amp*env+k*(h*.12-amp*.4);
          x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
        }
        ctx.strokeStyle=rgba(k===1?col2:col,.75*it);ctx.lineWidth=Math.max(1.5,h*.02*(3-k));ctx.stroke();
      }
      for(let i=0;i<n;i++){
        const bx=rnd(),ph=((tt*sp*.45+i*0.618)%1);
        const x=ph*w,y=cy0+Math.sin(ph*Math.PI*5-tt*sp*3.2)*amp*Math.sin(Math.PI*ph)+(rnd()-.5)*h*.1;
        const r=1.5+rnd()*3.5;
        const g=ctx.createRadialGradient(x,y,0,x,y,r*3);g.addColorStop(0,rgba('#ffffff',it));g.addColorStop(.4,rgba(col,it));g.addColorStop(1,rgba(col,0));
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*3,0,6.283);ctx.fill();
      }
    }else if(type==='antRings'){
      const cx=w*.5,cy=h*.42,Rm=Math.min(w,h)*.62;
      for(let i=0;i<5;i++){
        const ph=((tt*sp*.28+i/5)%1);
        ctx.beginPath();ctx.ellipse(cx,cy,Math.max(2,Rm*ph),Math.max(1,Rm*.32*ph),0,0,6.283);
        ctx.strokeStyle=rgba(i%2?col:col2,(1-ph)*it*.95);ctx.lineWidth=Math.max(1.5,(1-ph)*5);ctx.stroke();
      }
      ctx.beginPath();ctx.arc(cx,cy,Math.max(2,Rm*.06),0,6.283);ctx.fillStyle=rgba('#ffffff',it);ctx.fill();
    }else if(type==='battBar'){
      const bx=w*.12,bw=w*.76,bh=h*.2,by=h*.4;
      ctx.strokeStyle=rgba(col,it);ctx.lineWidth=Math.max(2,h*.02);
      ctx.beginPath();ctx.roundRect?ctx.roundRect(bx,by,bw,bh,bh*.3):ctx.rect(bx,by,bw,bh);ctx.stroke();
      ctx.beginPath();ctx.roundRect?ctx.roundRect(bx+bw+4,by+bh*.28,10,bh*.44,4):ctx.rect(bx+bw+4,by+bh*.28,10,bh*.44);ctx.stroke();
      const pct=clamp((el.battPct==null?97:+el.battPct)/100,0,1);
      const fillPct=pct*(0.92+0.08*Math.sin(tt*sp*2.5));
      const g=ctx.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,rgba(col2,it));g.addColorStop(1,rgba(col,it));
      ctx.fillStyle=g;
      ctx.beginPath();ctx.roundRect?ctx.roundRect(bx+3,by+3,Math.max(4,(bw-6)*fillPct),bh-6,(bh-6)/2):ctx.rect(bx+3,by+3,Math.max(4,(bw-6)*fillPct),bh-6);ctx.fill();
      ctx.direction='ltr';ctx.textAlign='center';ctx.fillStyle=rgba('#ffffff',.95*it);
      const battTxt=String(el.gaugeText||(Math.round(pct*100)+'%'));
      let bfs=Math.round(h*.3);ctx.font='700 '+bfs+'px Tahoma, Arial';
      while(bfs>8&&ctx.measureText(battTxt).width>w*.84){bfs-=2;ctx.font='700 '+bfs+'px Tahoma, Arial';}
      ctx.fillText(battTxt,w*.5,by+bh+h*.34);
    }else if(type==='giftGlow'){
      const cx=w*.5,cy=h*.55,s=Math.min(w,h)*.42;
      const pulse=.8+.2*Math.sin(tt*sp*2.4);
      ctx.save();ctx.translate(cx,cy);ctx.scale(pulse,pulse);
      ctx.strokeStyle=rgba(col,it);ctx.lineWidth=Math.max(2,s*.05);ctx.lineJoin='round';
      ctx.strokeRect(-s*.5,-s*.1,s,s*.62);
      ctx.strokeRect(-s*.58,-s*.28,s*1.16,s*.2);
      ctx.beginPath();ctx.moveTo(0,-s*.28);ctx.lineTo(0,s*.52);ctx.stroke();
      ctx.beginPath();ctx.ellipse(-s*.22,-s*.48,s*.24,s*.13,-.5,0,6.283);ctx.stroke();
      ctx.beginPath();ctx.ellipse(s*.22,-s*.48,s*.24,s*.13,.5,0,6.283);ctx.stroke();
      ctx.restore();
      ctx.direction='ltr';ctx.font='900 '+Math.round(s*.5)+'px Tahoma, Arial';ctx.textAlign='center';ctx.fillStyle=rgba('#ffffff',.95*it);
      ctx.fillText(String(el.gaugeText||'15'),cx,cy+s*.3);
    }else if(type==='powerRing'){
      const cx=w*.5,cy=h*.5,R=Math.min(w,h)*.44;
      for(let i=0;i<3;i++){
        const ph=((tt*sp*.4+i/3)%1);
        ctx.beginPath();ctx.arc(cx,cy,Math.max(2,R*ph),0,6.283);
        ctx.strokeStyle=rgba(i%2?col2:col,(1-ph)*it);ctx.lineWidth=Math.max(1.5,(1-ph)*6);ctx.stroke();
      }
      ctx.save();ctx.translate(cx,cy);ctx.rotate(tt*sp*.8);
      for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.arc(0,0,R*.82,-.3,.3);ctx.strokeStyle=rgba(col,it);ctx.lineWidth=Math.max(2,R*.05);ctx.stroke();}
      ctx.restore();
    }
    if(el.animSvg){
      try{
        const cacheKey='asvg_'+hashStr(el.animSvg)+'_'+Math.round(w)+'x'+Math.round(h)+'_'+(Math.round(tt*20)/20).toFixed(2);
        if(!FX._svgCache)FX._svgCache=new Map();
        let ent=FX._svgCache.get(cacheKey);
        if(!ent){
          let svgStr=String(el.animSvg);
          const dyn=tt*sp;
          svgStr=svgStr.replace(/\{\{t\}\}/g,String(dyn.toFixed(3)))
            .replace(/\{\{p\}\}/g,String((dyn%1).toFixed(4)))
            .replace(/\{\{sin\}\}/g,String(Math.sin(dyn*2.4).toFixed(3)))
            .replace(/\{\{gauge\}\}/g,String(el.gaugeText||''))
            .replace(/\{\{unit\}\}/g,String(el.gaugeUnit||''));
          const clean=typeof sanitizeSVG==='function'?sanitizeSVG(svgStr).svg:svgStr;
          const url='data:image/svg+xml;base64,'+btoa(unescape(encodeURIComponent(clean)));
          const img=new Image();
          ent={img,loaded:false,url};
          img.onload=()=>{ent.loaded=true;};
          img.src=url;
          if(FX._svgCache.size>60){const ks=Array.from(FX._svgCache.keys()).slice(0,FX._svgCache.size-60);ks.forEach(k=>FX._svgCache.delete(k));}
          FX._svgCache.set(cacheKey,ent);
        }
        if(ent.loaded&&ent.img.naturalWidth){ctx.drawImage(ent.img,0,0,w,h);}
        else{const pref='asvg_'+hashStr(el.animSvg)+'_'+Math.round(w)+'x'+Math.round(h)+'_';for(const [k2,v2] of FX._svgCache){if(k2.indexOf(pref)===0&&v2.loaded&&v2.img.naturalWidth){ctx.drawImage(v2.img,0,0,w,h);break;}}}
      }catch(eSvg){}
    }
    ctx.restore();
  }
};

