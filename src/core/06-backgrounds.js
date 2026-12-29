/* ---------- 6) Backgrounds ---------- */
const BG={
  types:{soft:'أبيض ناعم',gradient:'تدرج أزرق',network:'شبكة اتصالات',waves:'موجات ضوئية',rays:'أشعة ضوئية',grid:'شبكة تقنية',mesh:'زجاج ضبابي',bokeh:'بوكيه ضوئي',adclean:'إعلاني نظيف',dark:'كحلي عميق',radial:'توهج مركزي',split:'تقسيم قطري'},
  draw(ctx,W,H,bg,t){
    const tt=t||0;
    const c1=(bg&&bg.c1)||'#ffffff',c2=(bg&&bg.c2)||'#eaf6fc',ac=(bg&&bg.accent)||'#26b5dc',it=bg&&bg.intensity!=null?+bg.intensity:.7,ang=((bg&&bg.angle)||135)*Math.PI/180,type=(bg&&bg.type)||'soft';
    const lin=(x0,y0,x1,y1,stops)=>{const g=ctx.createLinearGradient(x0,y0,x1,y1);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
    const rad=(x,y,r0,r1,stops)=>{const g=ctx.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(s=>g.addColorStop(s[0],s[1]));return g;};
    const base=()=>{const dx=Math.cos(ang),dy=Math.sin(ang);ctx.fillStyle=lin(W/2-dx*W/2,H/2-dy*H/2,W/2+dx*W/2,H/2+dy*H/2,[[0,c1],[1,c2]]);ctx.fillRect(0,0,W,H);};
    ctx.save();
    if(type==='soft'){base();}
    else if(type==='gradient'){
      base();
      ctx.fillStyle=rad(W/2,H*.35,0,Math.max(W,H)*.75,[[0,'rgba(255,255,255,.9)'],[.5,rgba(c2,.35)],[1,rgba(ac,.32*it)]]);
      ctx.fillRect(0,0,W,H);
      ctx.fillStyle=rad(W*.85,H*.9,0,Math.max(W,H)*.5,[[0,rgba(ac,.35*it)],[1,rgba(ac,0)]]);
      ctx.fillRect(0,0,W,H);
    }
    else if(type==='network'){
      base();
      const rnd=rng(7),nodes=[];
      for(let i=0;i<16;i++)nodes.push({x:rnd()*W,y:rnd()*H,p:rnd()*6.28});
      ctx.lineWidth=1.1;
      for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i],b=nodes[j],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(d<W*0.36){
          const al=(1-d/(W*0.36))*0.45*it;
          ctx.strokeStyle=rgba(ac,al);
          ctx.beginPath();ctx.moveTo(a.x+Math.sin(tt*.4+a.p)*5,a.y+Math.cos(tt*.35+a.p)*5);ctx.lineTo(b.x+Math.sin(tt*.4+b.p)*5,b.y+Math.cos(tt*.35+b.p)*5);ctx.stroke();
        }
      }
      nodes.forEach(n=>{
        const x=n.x+Math.sin(tt*.4+n.p)*5,y=n.y+Math.cos(tt*.35+n.p)*5;
        ctx.fillStyle=rgba(ac,.8*it);ctx.shadowColor=rgba(ac,.9);ctx.shadowBlur=10;
        ctx.beginPath();ctx.arc(x,y,2.2,0,6.283);ctx.fill();ctx.shadowBlur=0;
      });
    }
    else if(type==='waves'){
      base();
      for(let k=0;k<6;k++){
        const yy=H*(.3+.1*k),amp=H*.05*(0.6+k*.18),ph=tt*1.1+k*.8;
        ctx.beginPath();
        const stepX=Math.max(6,W/80);
        for(let x=0;x<=W;x+=stepX){const y=yy+Math.sin((x/W)*Math.PI*4+ph)*amp;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}
        ctx.strokeStyle=lin(0,0,W,0,[[0,rgba(ac,0)],[.5,rgba(ac,.5*it)],[1,rgba(c2,0)]]);
        ctx.lineWidth=1.5+k*.7;ctx.stroke();
      }
    }
    else if(type==='rays'){
      base();
      const ox=W*.5,oy=-H*.1,R=Math.hypot(W,H)*1.25,spread=Math.PI*.9,baseA=-Math.PI/2-spread/2+Math.sin(tt*.35)*.05;
      ctx.save();ctx.translate(ox,oy);
      for(let i=0;i<10;i++){
        const a=baseA+(i/9)*spread,bw=.045;
        ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,R,a-bw,a+bw);ctx.closePath();
        ctx.fillStyle=rad(0,0,0,R,[[0,rgba(ac,.5*it)],[.55,rgba(ac,.16*it)],[1,rgba(ac,0)]]);
        ctx.fill();
      }
      ctx.restore();
    }
    else if(type==='grid'){
      base();
      const sp=Math.max(26,W/16);
      ctx.lineWidth=1;
      for(let x=0;x<=W;x+=sp){ctx.strokeStyle=rgba(ac,.15*it);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<=H;y+=sp){ctx.strokeStyle=rgba(ac,.15*it);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
      ctx.fillStyle=rad(W/2,H*.45,0,Math.max(W,H)*.6,[[0,rgba(ac,.35*it)],[1,rgba(ac,0)]]);
      ctx.fillRect(0,0,W,H);
    }
    else if(type==='mesh'){
      base();
      const rnd=rng(11),cols=[ac,c2,'#8fd0ea','#ffffff',ac];
      for(let i=0;i<6;i++){
        const x=W*(.15+.7*rnd()),y=H*(.15+.7*rnd()),r=Math.max(W,H)*(.28+.28*rnd());
        ctx.fillStyle=rad(x,y,0,r,[[0,rgba(cols[i%cols.length],.34*it)],[1,rgba(cols[i%cols.length],0)]]);
        ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();
      }
      ctx.fillStyle='rgba(255,255,255,.18)';ctx.fillRect(0,0,W,H);
    }
    else if(type==='bokeh'){
      base();
      const rnd=rng(5);
      for(let i=0;i<24;i++){
        const x=rnd()*W,y=rnd()*H,r=8+rnd()*34,ph=rnd()*6.28;
        const px=x+Math.sin(tt*.25+ph)*12,py=y+Math.cos(tt*.2+ph)*9;
        const col=i%3===0?ac:(i%3===1?'#ffffff':c2);
        ctx.fillStyle=rad(px,py,0,r,[[0,rgba(col,.28*it)],[1,rgba(col,0)]]);
        ctx.beginPath();ctx.arc(px,py,r,0,6.283);ctx.fill();
      }
    }
    else if(type==='adclean'){
      ctx.fillStyle=c1;ctx.fillRect(0,0,W,H);
      ctx.beginPath();ctx.moveTo(W*.58,0);ctx.lineTo(W*.8,0);ctx.lineTo(W*.46,H);ctx.lineTo(W*.24,H);ctx.closePath();
      ctx.fillStyle=rgba(c2,.75);ctx.fill();
      ctx.beginPath();ctx.moveTo(W*.58,0);ctx.lineTo(W*.6,0);ctx.lineTo(W*.26,H);ctx.lineTo(W*.24,H);ctx.closePath();
      ctx.fillStyle=rgba(ac,.8*it);ctx.fill();
      ctx.fillStyle=rad(0,0,0,Math.max(W,H)*.6,[[0,rgba(ac,.2*it)],[1,rgba(ac,0)]]);
      ctx.fillRect(0,0,W,H);
    }
    else if(type==='dark'){
      ctx.fillStyle=lin(0,0,W,H,[[0,'#04162c'],[1,'#0a3058']]);ctx.fillRect(0,0,W,H);
      ctx.fillStyle=rad(W/2,H*.95,0,Math.max(W,H)*.7,[[0,rgba(ac,.4*it)],[1,rgba(ac,0)]]);
      ctx.fillRect(0,0,W,H);
      const sp=Math.max(30,W/14);
      ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.045)';
      for(let x=0;x<=W;x+=sp){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
      for(let y=0;y<=H;y+=sp){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    }
    else if(type==='radial'){
      ctx.fillStyle=c2;ctx.fillRect(0,0,W,H);
      const D=Math.hypot(W,H)/2;
      ctx.fillStyle=rad(W/2,H*.45,0,D*1.05,[[0,c1],[.55,c2],[1,rgba(ac,.55*it)]]);
      ctx.fillRect(0,0,W,H);
    }
    else if(type==='split'){
      ctx.fillStyle=c2;ctx.fillRect(0,0,W,H);
      ctx.beginPath();ctx.moveTo(0,H*.72);ctx.lineTo(W,H*.24);ctx.lineTo(W,0);ctx.lineTo(0,0);ctx.closePath();
      ctx.fillStyle=c1;ctx.fill();
      ctx.beginPath();ctx.moveTo(0,H*.72);ctx.lineTo(W,H*.24);
      ctx.strokeStyle=rgba(ac,.85*it);ctx.lineWidth=Math.max(2,W*.008);ctx.stroke();
    }
    else base();
    ctx.restore();
  }
};

