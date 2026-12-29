/* ---------- 5) Easing / Animation / Keyframes ---------- */
const Ease={
  list:{linear:'خطي',easeIn:'دخول',easeOut:'خروج',easeInOut:'دخول/خروج',backOut:'ارتداد',elastic:'مرن',bounce:'نط'},
  fn:{
    linear:t=>t,
    easeIn:t=>t*t,
    easeOut:t=>1-(1-t)*(1-t),
    easeInOut:t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2,
    backOut:t=>{const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);},
    elastic:t=>{if(t===0||t===1)return t;return Math.pow(2,-10*t)*Math.sin((t*10-0.75)*(2*Math.PI/3))+1;},
    bounce:t=>{const n1=7.5625,d1=2.75;if(t<1/d1)return n1*t*t;if(t<2/d1){t-=1.5/d1;return n1*t*t+.75;}if(t<2.5/d1){t-=2.25/d1;return n1*t*t+.9375;}t-=2.625/d1;return n1*t*t+.984375;}
  },
  apply(name,p){return (this.fn[name]||this.fn.linear)(clamp(p,0,1));}
};

const Anim={
  list:{none:'بدون',fade:'تلاشي',rise:'صعود',drop:'هبوط',slideRight:'انزلاق من اليمين',slideLeft:'انزلاق من اليسار',zoomIn:'تكبير للدخول',zoomOut:'تصغير للدخول',pop:'نبضة',rotateIn:'دوران',flipIn:'قلب',blurIn:'ظهور ضبابي'},
  preset(type,p,el){
    const d=(el.h||80)*0.6;
    switch(type){
      case 'fade':return {opacity:p};
      case 'rise':return {opacity:p,dy:(1-p)*d};
      case 'drop':return {opacity:p,dy:-(1-p)*d};
      case 'slideRight':return {opacity:p,dx:(1-p)*((el.w||100)*0.4+60)};
      case 'slideLeft':return {opacity:p,dx:-(1-p)*((el.w||100)*0.4+60)};
      case 'zoomIn':return {opacity:p,scale:0.35+0.65*p};
      case 'zoomOut':return {opacity:p,scale:1.65-0.65*p};
      case 'pop':return {opacity:Math.min(1,p*1.6),scale:0.6+0.4*p};
      case 'rotateIn':return {opacity:p,rot:(1-p)*-30,scale:0.8+0.2*p};
      case 'flipIn':return {opacity:Math.min(1,p*1.2),sx:Math.max(0.02,p)};
      case 'blurIn':return {opacity:p,blur:(1-p)*14};
      default:return {};
    }
  }
};

const KF={
  add(){
    const el=primaryEl();if(!el){toast('حدد عنصراً أولاً');return;}
    History.snap(true);
    const t=r2(clamp(State.time,0,State.project.duration));
    el.kf=el.kf||[];
    let k=el.kf.find(x=>Math.abs(x.t-t)<0.02);
    if(!k){k={id:uid(),t,dx:0,dy:0,scale:1,rot:0,opacity:1,sx:1,ease:'easeInOut'};el.kf.push(k);el.kf.sort((a,b)=>a.t-b.t);}
    State.keySel={elId:el.id,kfId:k.id};
    Render.selection();Autosave.schedule();
    toast('Keyframe عند '+t+' ث');
  },
  del(){
    const ks=State.keySel;if(!ks){toast('حدد Keyframe من الخط الزمني أولاً');return;}
    const el=findEl(ks.elId);if(!el)return;
    History.snap(true);el.kf=(el.kf||[]).filter(k=>k.id!==ks.kfId);State.keySel=null;Render.selection();Autosave.schedule();
  },
  sample(kfs,t){
    const s=[...kfs].sort((a,b)=>a.t-b.t);
    if(!s.length)return null;
    if(t<=s[0].t)return s[0];
    if(t>=s[s.length-1].t)return s[s.length-1];
    for(let i=0;i<s.length-1;i++){
      const a=s[i],b=s[i+1];
      if(t>=a.t&&t<=b.t){
        const raw=(t-a.t)/((b.t-a.t)||1);const p=Ease.apply(b.ease||'linear',raw);
        return {dx:lerp(a.dx,b.dx,p),dy:lerp(a.dy,b.dy,p),scale:lerp(a.scale,b.scale,p),rot:lerp(a.rot,b.rot,p),opacity:lerp(a.opacity,b.opacity,p),sx:lerp(a.sx==null?1:a.sx,b.sx==null?1:b.sx,p)};
      }
    }
    return s[s.length-1];
  }
};

