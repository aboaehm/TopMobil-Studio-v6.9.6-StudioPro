/* ---------- 4) Element model & migration ---------- */
function newProjectData(){return {version:2,name:'مشروع PrimoFi',format:'4:5',width:540,height:675,duration:5,bg:{...BG_DEFAULTS},elements:[],assets:[],brandLock:true};}

function defaultEl(type){
  return {
    id:uid(),type:type||'text',name:'',x:60,y:60,w:400,h:80,rotation:0,opacity:1,visible:true,locked:false,protected:false,
    start:0,duration:5,
    motion:{in:{type:'none',duration:.6,easing:'easeOut'},out:{type:'none',duration:.4,easing:'easeIn'}},kf:[],
    text:'',fontFamily:'Tahoma, Arial, sans-serif',fontSize:32,fontWeight:'bold',color:'#092b55',align:'center',direction:'rtl',letterSpacing:0,lineHeight:1.25,
    grad:{on:false,c1:'#092b55',c2:'#26b5dc',angle:45},
    shadow:{on:false,color:'#092b5533',blur:14,x:0,y:6},
    stroke:{on:false,color:'#092b55',width:2},
    glow:{on:false,color:'#26b5dc',size:18},
    blur:{on:false,amount:6},
    shape:'rect',radius:14,lineWidth:6,
    src:'',imgName:'',fit:'contain',zoom:1,offX:0,offY:0,imgRadius:0,
    fx:'waves',color2:'#087fbd',intensity:.6,speed:1,count:26,gaugeText:'',gaugeUnit:'',battPct:97,linkFxId:'',lockTo:'',animSvg:''
  };
} window.defaultEl=defaultEl;

function migrate(p){
  if(!p||!Array.isArray(p.elements))throw new Error('ملف مشروع غير صالح');
  const wasV2=Number(p.version)>=2;
  const out={...newProjectData(),...p};
  out.version=2;
  if(typeof out.bg==='string')out.bg={...BG_DEFAULTS,type:out.bg};
  out.bg={...BG_DEFAULTS,...(out.bg&&typeof out.bg==='object'?out.bg:{})};
  out.duration=clamp(+out.duration||5,1,300); /* PF68 core fix: was capped at 30s */
  out.width=+out.width||540;out.height=+out.height||675;
  out.brandLock=out.brandLock!==false;
  out.name=String(out.name||'مشروع PrimoFi');
  out.assets=Array.isArray(out.assets)?out.assets.map(a=>({
    id:a&&a.id||uid(),name:String(a&&a.name||'أصل'),type:(a&&a.type==='text')?'text':'image',
    src:(a&&typeof a.src==='string'&&/^data:image\//.test(a.src))?a.src:'',
    text:(a&&typeof a.text==='string')?a.text:'',
    protected:!(a&&a.protected===false)
  })).filter(a=>a.type==='text'?!!a.text:!!a.src):[];
  out.elements=out.elements.map(e=>{
    if(!e||typeof e!=='object')return null;
    const t=['text','shape','image','fx','video'].includes(e.type)?e.type:'text';
    const n={...defaultEl(t),...e};
    n.type=t;
    n.id=e.id||uid();
    if(typeof e.in==='string'&&!wasV2){
      let ty=e.in==='none'?'none':e.in;
      if(ty==='zoom')ty='zoomIn'; if(ty==='slide')ty='slideRight';
      n.motion={in:{type:ty,duration:clamp(+e.duration||1,.1,10),easing:'easeOut'},out:{type:'none',duration:.4,easing:'easeIn'}};
    }else if(!e.motion||typeof e.motion!=='object'||!e.motion.in||typeof e.motion.in!=='object'){
      n.motion={in:{type:'none',duration:.6,easing:'easeOut'},out:{type:'none',duration:.4,easing:'easeIn'}};
    }else{
      n.motion={in:{type:'none',duration:.6,easing:'easeOut',...(e.motion.in||{})},out:{type:'none',duration:.4,easing:'easeIn',...(e.motion.out||{})}};
    }
    if(wasV2){n.start=clamp(+e.start||0,0,Math.max(0,out.duration-.2));n.duration=clamp(+e.duration||5,.2,Math.max(.2,out.duration-n.start));}
    else{
      if(e.end!=null&&typeof e.end==='number'){n.start=clamp(+e.start||0,0,out.duration);n.duration=clamp(e.end-n.start,.2,Math.max(.2,out.duration-n.start));}
      else{n.start=clamp(+e.start||0,0,out.duration);n.duration=clamp(5,.2,Math.max(.2,out.duration-n.start));}
    }
    delete n.end; delete n.in;
    n.grad={on:false,c1:n.color||'#092b55',c2:'#26b5dc',angle:45,...(typeof n.grad==='object'&&n.grad?n.grad:{})};
    n.shadow={on:false,color:'#092b5533',blur:14,x:0,y:6,...(typeof n.shadow==='object'&&n.shadow?n.shadow:{})};
    n.stroke={on:false,color:'#092b55',width:2,...(typeof n.stroke==='object'&&n.stroke?n.stroke:{})};
    n.glow={on:false,color:'#26b5dc',size:18,...(typeof n.glow==='object'&&n.glow?n.glow:{})};
    n.blur={on:false,amount:6,...(typeof n.blur==='object'&&n.blur?n.blur:{})};
    if(!Array.isArray(n.kf))n.kf=[];
    n.kf=n.kf.filter(k=>k&&isFinite(+k.t)).map(k=>({id:k.id||uid(),t:clamp(+k.t,0,out.duration),dx:+k.dx||0,dy:+k.dy||0,scale:k.scale==null?1:+k.scale,rot:+k.rot||0,opacity:k.opacity==null?1:clamp(+k.opacity,0,1),sx:k.sx==null?1:+k.sx,ease:k.ease||'easeInOut'}));
    if(n.type==='image'&&n.src&&!/^(data:image\/|blob:)/.test(n.src))n.src='';
     if(n.type==='video'){ if(!n.src||!/^(data:video\/|blob:)/.test(String(n.src)))n.src=''; if(n.trimStart==null||!isFinite(+n.trimStart))n.trimStart=0; if(n.volume==null||!isFinite(+n.volume))n.volume=0; }
    if(n.type==='fx'){
      if(!n.color2)n.color2='#087fbd';
      n.intensity=clamp(n.intensity==null?.6:+n.intensity,0,1);
      n.speed=n.speed==null?1:clamp(+n.speed,0,4);
      n.count=clamp(n.count==null?26:+n.count,4,90);
      if(!n.w)n.w=out.width; if(!n.h)n.h=out.height;
    }
    n.rotation=+n.rotation||0; n.opacity=clamp(n.opacity==null?1:+n.opacity,0,1);
    n.x=+n.x||0; n.y=+n.y||0; n.w=Math.max(4,+n.w||100); n.h=Math.max(4,+n.h||100);
    n.fontSize=clamp(+n.fontSize||32,6,300);
    n.letterSpacing=+n.letterSpacing||0; n.lineHeight=clamp(+n.lineHeight||1.25,.7,4);
    n.color=fixColor(n.color,'#092b55');
    n.grad.c1=fixColor(n.grad.c1,'#092b55'); n.grad.c2=fixColor(n.grad.c2,'#26b5dc');
    return n;
  }).filter(Boolean);
  return out;
}

function findEl(id){return State.project.elements.find(e=>e.id===id);} window.findEl=findEl;
function primaryEl(){for(let i=State.sel.length-1;i>=0;i--){const e=findEl(State.sel[i]);if(e)return e;}return null;}
function mkEl(type,props,dur){const e=defaultEl(type);Object.assign(e,props||{});if(dur!=null)e.duration=dur;if(e.duration==null)e.duration=State.project.duration;if(e.start==null)e.start=0;return e;}

