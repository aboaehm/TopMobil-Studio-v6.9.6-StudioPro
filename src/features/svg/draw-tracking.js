
/* PF710 — رسمٌ يحدث داخل العنصر + شريط تقدم حي + تتبّع حركة (غير هادم)
   لماذا: PF697 يرسم SVG تدريجياً فقط إن صُنّف «رسماً بيانياً». هنا:
   1) أي عنصر SVG يحمل drawIn>0 يُرسم خطاً خطاً خلال أول drawIn ثانية من ظهوره
      (نولّد animSvg مُجزّأً بحسب الزمن ثم يرسمه PF697 كاملاً في كل إطار).
   2) عنصر fx=progress: شريط يمتلئ من fillFrom إلى fillTo خلال [start,start+fillDur]
      ثم يثبت (أو يعود لملء جديد إن تكرر بـ loops).
   3) عنصر يحمل follow={targetId} يُنسخ موضعُ الهدف اللحظي (dx/dy) تلقائياً.
*/
(function(){
"use strict";
if(window.__PF710__)return; window.__PF710__=true;
function S(){try{return (typeof State!=='undefined')?State:(window.State||null);}catch(e){return window.State||null;}}
function $(id){return document.getElementById(id);}
function toast2(m){try{toast(m);}catch(e){}}
function uid(p){return (p||'pf710')+'-'+Math.random().toString(36).slice(2,9);}
function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function normColor(c){
  var m=String(c).match(/^#([0-9a-f]{8})$/i);
  if(m){var h=m[1];var r=parseInt(h.slice(0,2),16),g=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16),a=parseInt(h.slice(6,8),16)/255;return 'rgba('+r+','+g+','+b+','+a.toFixed(3)+')';}
  return c;
}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function renderAll(){try{refreshAll();}catch(e){}try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function kf(t,dx,dy,sx,rot,op){return {id:'kf-'+t+'-'+dx+'-'+dy,t:t,dx:dx||0,dy:dy||0,scale:sx||1,rot:rot||0,opacity:(op===undefined?1:op),sx:sx||1,ease:'easeInOut'};}
function mkEl(props){
  var st=S();if(!st||!st.project){toast2('لا يوجد مشروع');return null;}
  var b={id:uid('el'),type:'text',name:'عنصر',x:40,y:120,w:300,h:60,rotation:0,opacity:1,visible:true,locked:false,start:0,duration:5,motion:{in:{type:'pop',duration:0.4,easing:'easeOut'},out:{type:'fade',duration:0.3,easing:'easeIn'}},kf:[],text:'',color:'#ffffff',animSvg:''};
  Object.keys(props||{}).forEach(function(k){b[k]=props[k];});
  st.project.elements.push(b);renderAll();return b;
}
/* ===== 1) رسم داخل العنصر =====
   drawIn: مدة الرسم (ثوانٍ) من بداية ظهور العنصر.
   نجزّئ كل path/polyline/line إلى مقاطع ونُظهر منها ما وصلته نسبة الرسم،
   ونرسم نقطة «قلم» عند الطرف. الأشكال المغلقة (rect/circle) تُرسم بإظهار تدريجي
   لحدّها الخارجي عبر stroke-dasharray تقريبي (نستخدم path مبسّطاً للمستطيل/الدائرة).
   النتيجة تُكتب في animSvg كل إطار عبر hook على Renderer قبل الرسم. */
function segSvg(el,t){
  var svg=String(el.animSvgRaw||el.animSvg||'');
  if(!svg||svg.indexOf('<')<0)return svg;
  var local=t-(+el.start||0);
  var dur=+el.drawIn||1.2;
  var frac=dur>0?clamp(local/dur,0,1):1;
  if(frac>=1)return svg; /* اكتمل الرسم: الأصل كما هو */
  var out=svg;
  /* --- paths & lines & polylines: قصّ عند frac --- */
  out=out.replace(/<(path|polyline|polygon|line)\b([^>]*)>/g,function(m,tag,attrs){
    var d=null,pts=null;
    var dm=attrs.match(/\bd="([^"]*)"/); if(dm)d=dm[1];
    var pm=attrs.match(/\bpoints="([^"]*)"/); if(pm)pts=pm[1];
    var x1m=attrs.match(/\bx1="([^"]*)"/),y1m=attrs.match(/\by1="([^"]*)"/),x2m=attrs.match(/\bx2="([^"]*)"/),y2m=attrs.match(/\by2="([^"]*)"/);
    var P=[];
    if(d){P=pathPoints(d);}
    else if(pts){pts.trim().split(/[\s,]+/).forEach(function(v,i,a){if(i%2===0&&a[i+1]!==undefined)P.push([+v,+a[i+1]]);});}
    else if(x1m&&y1m&&x2m&&y2m){P=[[+x1m[1],+y1m[1]],[+x2m[1],+y2m[1]]];}
    if(!P.length||P.length<2)return m;
    var part=partialPoints(P,frac);
    if(!part.length)return '';
    var tip=part[part.length-1];
    var nd='M'+part.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join(' L');
    var na=attrs.replace(/\bd="[^"]*"/,'').replace(/\bpoints="[^"]*"/,'').replace(/\bx1="[^"]*"/,'').replace(/\by1="[^"]*"/,'').replace(/\bx2="[^"]*"/,'').replace(/\by2="[^"]*"/,'');
    var stroke='';var sm=na.match(/stroke="([^"]*)"/); if(sm)stroke=sm[1];
    var swm=na.match(/stroke-width="([^"]*)"/); var sw=swm?swm[1]:'3';
    var pen='<circle cx="'+tip[0].toFixed(1)+'" cy="'+tip[1].toFixed(1)+'" r="'+Math.max(2.5,+sw)+'" fill="'+esc(stroke||'#ffffff')+'"/>';
    var closed=(tag==='polygon');
    var clean=na.replace(/\s*\/>?\s*$/,'').replace(/\s+/g,' ');
    return '<path d="'+nd+(closed?' Z':'')+'"'+clean+' />' + pen;
  });
  /* --- rects/circles: إظهار تدريجي بحسب ترتيب ظهورها (نقطع الشفافية) ---
     نبقيها كما هي لكن نضيف opacity تصاعدياً حسب frac العام عبر stroke-dasharray بسيط */
  out=out.replace(/<(rect|circle)\b([^>]*)>/g,function(m,tag,attrs){
    if(/\bstroke-dasharray/.test(attrs))return m;
    var per=tag==='rect'?rectPerimeter(attrs):circlePerimeter(attrs);
    if(!per)return m;
    var dash=(per*frac).toFixed(1)+' '+per.toFixed(1);
    var na=attrs.replace(/\bfill="[^"]*"/,'fill="none"').replace(/\s*\/>?\s*$/,'').replace(/\s+/g,' ');
    return '<'+tag+na+' stroke-dasharray="'+dash+'" />';
  });
  return out;
}
function rectPerimeter(attrs){
  var w=+(attrs.match(/\bwidth="([^"]*)"/)||[0,0])[1],h=+(attrs.match(/\bheight="([^"]*)"/)||[0,0])[1];
  return (w>0&&h>0)?2*(w+h):0;
}
function circlePerimeter(attrs){
  var r=+(attrs.match(/\br="([^"]*)"/)||[0,0])[1];
  return r>0?2*Math.PI*r:0;
}
function pathPoints(d){
  var toks=String(d).match(/[A-Za-z]|[-+]?\d*\.?\d+(?:e[-+]?\d+)?/g)||[];
  var P=[],i=0,cx=0,cy=0,sx=0,sy=0,cmd='';
  function isCmd(x){return /^[A-Za-z]$/.test(x);}
  function nxt(){return i<toks.length?parseFloat(toks[i++]):0;}
  while(i<toks.length){
    if(isCmd(toks[i]))cmd=toks[i++];
    if(cmd==='M'||cmd==='m'){cx=nxt();cy=nxt();sx=cx;sy=cy;P.push([cx,cy]);cmd=(cmd==='m')?'l':'L';}
    else if(cmd==='L'||cmd==='l'){cx=nxt();cy=nxt();P.push([cx,cy]);}
    else if(cmd==='H'||cmd==='h'){cx=nxt();P.push([cx,cy]);}
    else if(cmd==='V'||cmd==='v'){cy=nxt();P.push([cx,cy]);}
    else if(cmd==='C'||cmd==='c'){nxt();nxt();var x2=nxt(),y2=nxt();cx=nxt();cy=nxt();P.push([x2,y2],[cx,cy]);}
    else if(cmd==='Q'||cmd==='q'){nxt();nxt();cx=nxt();cy=nxt();P.push([cx,cy]);}
    else if(cmd==='Z'||cmd==='z'){P.push([sx,sy]);cx=sx;cy=sy;}
    else{i++;}
  }
  return P;
}
function partialPoints(P,frac){
  if(!P.length)return P;
  var total=0,segs=[];
  for(var i=1;i<P.length;i++){var L=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);segs.push(L);total+=L;}
  if(total<=0)return [P[0]];
  var upto=frac*total,out=[P[0]],acc=0;
  for(var j=1;j<P.length;j++){
    var L2=segs[j-1];
    if(acc+L2<=upto){out.push(P[j]);acc+=L2;}
    else{
      var r=L2>0?(upto-acc)/L2:0;
      out.push([P[j-1][0]+(P[j][0]-P[j-1][0])*r,P[j-1][1]+(P[j][1]-P[j-1][1])*r]);
      break;
    }
  }
  return out;
}
/* ===== 2) شريط تقدم حي =====
   fx='progress', fillFrom (0..1), fillTo (0..1), fillDur (ثوانٍ للامتلاء من start)
   اللون fillColor، الخلفية trackColor. loops>1 يعيد الامتلاء بعد اكتماله. */
function progressSvg(el,t){
  var w=+el.w||420,h=+el.h||26;
  var from=(el.fillFrom==null?0:+el.fillFrom),to=(el.fillTo==null?1:+el.fillTo);
  var dur=+el.fillDur||2;
  var local=t-(+el.start||0);
  var loops=+el.loops||1;
  var cyc=dur>0?(local%dur)/dur:1;
  var frac;
  if(local<0)frac=from;
  else if(loops>1){frac=from+(to-from)*clamp(cyc,0,1);}
  else frac=from+(to-from)*clamp(local/dur,0,1);
  var fw=Math.max(0,w*clamp(frac,0,1));
  var fc=el.fillColor||'#53d3f2',tc=el.trackColor||'rgba(255,255,255,0.14)';
  fc=normColor(fc); tc=normColor(tc);
  var r=Math.min(h/2,10);
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">';
  s+='<rect x="1" y="1" width="'+(w-2)+'" height="'+(h-2)+'" rx="'+r+'" fill="'+esc(tc)+'"/>';
  if(fw>2)s+='<rect x="1" y="1" width="'+fw.toFixed(1)+'" height="'+(h-2)+'" rx="'+r+'" fill="'+esc(fc)+'"/>';
  s+='</svg>';
  return s;
}
/* ===== 3) تتبّع حركة =====
   el.follow={target:'id'} — قبل كل رسم ننسخ (dx,dy,rot,scale) اللحظي للهدف
   المحسوب من KF.sample إلى kf وهمية؟ الأسلم: نضبط el._followDx/Dy ونحقنه في
   stateFor عبر لفّها مرة واحدة. */
function followOffset(el,t){
  var st=S();if(!st||!st.project||!el.follow||!el.follow.target)return null;
  var tg=null;
  for(var i=0;i<st.project.elements.length;i++){if(st.project.elements[i].id===el.follow.target){tg=st.project.elements[i];break;}}
  if(!tg||!tg.kf||!tg.kf.length)return null;
  try{
    var k=KF.sample(tg.kf,t);
    if(k)return {dx:k.dx||0,dy:k.dy||0,rot:k.rot||0,scale:(k.scale==null?1:k.scale)};
  }catch(e){}
  return null;
}
var _hooked=false;
function hook(){
  if(_hooked)return;
  try{
    if(typeof Renderer==='undefined'||!Renderer.render)return;
    var orig=Renderer.render.bind(Renderer);
    Renderer.render=function(){
      var st=S();
      if(st&&st.project){
        var t=+st.time||0;
        st.project.elements.forEach(function(e){
          if(e.fx==='progress'||e._pf710progress){e.animSvg=progressSvg(e,t);}
          else if(e.drawIn){e.animSvg=segSvg(e,t);}
          if(e.follow){e._follow=followOffset(e,t);}
        });
      }
      return orig.apply(null,arguments);
    };
    /* اعتراض أشرطة التقدم: PF697 يرسم فقط fx=svgOnly، فنرسمها نحن عبره مباشرة */
    try{
      if(typeof FX!=='undefined'&&FX&&FX.draw&&!FX._pf710){
        var _pfx=FX.draw.bind(FX);
        FX.draw=function(ctx,el,t){
          if(el&&(el._pf710progress||el.fx==='progress')){
            try{
              el.animSvg=progressSvg(el,t||0);
              if(window.PF697&&PF697.parse&&PF697.drawParsed){
                var pp=PF697.parse(el.animSvg);
                if(pp){PF697.drawParsed(ctx,pp,el,t||0);return;}
              }
            }catch(e){}
          }
          return _pfx(ctx,el,t);
        };
        FX._pf710=true;
      }
    }catch(e){}
    /* حقن التتبع في stateFor */
    if(typeof Scene!=='undefined'&&Scene&&Scene.stateFor&&!Scene._pf710follow){
      var _sf=Scene.stateFor.bind(Scene);
      Scene.stateFor=function(el,t){
        var r=_sf(el,t);
        if(el&&el._follow&&t!=null){
          r.dx=(r.dx||0)+el._follow.dx;
          r.dy=(r.dy||0)+el._follow.dy;
          r.rot=(r.rot||0)+el._follow.rot;
          r.scale=(r.scale||1)*el._follow.scale;
        }
        return r;
      };
      Scene._pf710follow=true;
    }
    _hooked=true;
  }catch(e){}
}
/* ===== اللوحة ===== */
function panelHTML(){
  var h='';
  h+='<details open><summary style="font-weight:bold;cursor:pointer">✏️ الرسم الحي وشريط التقدم</summary><div style="margin-top:6px">';
  h+='<div style="font-size:12px;opacity:.85">«رسم داخل العنصر»: أي SVG يُرسم خطاً خطاً عند ظهوره بدل الظهور دفعة واحدة. «شريط تقدم حي»: يمتلئ مع الزمن ثم يثبت أو يتكرر.</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">';
  h+='<button type="button" id="pf710-drawbtn" class="mini">✏️ تفعيل الرسم على العنصر المحدد</button>';
  h+='<button type="button" id="pf710-progbtn" class="mini">📊 إضافة شريط تقدم حي</button>';
  h+='<button type="button" id="pf710-followbtn" class="mini">🧲 جعل المحدد يتبع حركة الأقرب قبله</button>';
  h+='</div>';
  h+='<div style="font-size:11px;opacity:.75;margin-top:4px">مدد الرسم والامتلاء تُضبط من خصائص العنصر (drawIn / fillDur). الشريط يُرسم حياً كل إطار فلا يحتاج Keyframes.</div>';
  h+='</div></details>';
  return h;
}
function selected(){
  var st=S();if(!st||!st.project||!st.sel||!st.sel.length){toast2('حدّد عنصراً أولاً');return null;}
  return st.project.elements.find(function(e){return e.id===st.sel[0];})||null;
}
function wire(){
  var b=$('pf710-drawbtn');
  if(b)b.onclick=function(){
    var el=selected();if(!el)return;
    if(!el.animSvgRaw)el.animSvgRaw=el.animSvg||'';
    el.drawIn=+(el.drawIn||1.4);
    el.fx='svgOnly';
    toast2('فُعّل الرسم داخل العنصر ('+el.drawIn+'ث) — جرّب المعاينة من بدايته');
    renderAll();
  };
  var p=$('pf710-progbtn');
  if(p)p.onclick=function(){
    var st=S();var t=st?(+st.time||0):0;
    var el=mkEl({name:'شريط تقدم حي',type:'fx',fx:'progress',_pf710progress:true,x:60,y:300,w:420,h:26,start:t,duration:6,fillFrom:0,fillTo:1,fillDur:2.2,fillColor:'#53d3f2',trackColor:'rgba(255,255,255,0.14)'});
    if(el)toast2('أُضيف شريط تقدم — امتلاؤه يُحسب من الزمن مباشرة');
  };
  var f=$('pf710-followbtn');
  if(f)f.onclick=function(){
    var st=S();var el=selected();if(!el)return;
    var idx=st.project.elements.indexOf(el);
    var tg=null;
    for(var i=idx-1;i>=0;i--){if(st.project.elements[i].kf&&st.project.elements[i].kf.length){tg=st.project.elements[i];break;}}
    if(!tg){toast2('لا يوجد عنصر قبله بحركة Keyframes ليتتبعه');return;}
    el.follow={target:tg.id};
    toast2('أصبح «'+el.name+'» يتبع حركة «'+tg.name+'»');
    renderAll();
  };
}
function mount(){
  try{
    if($('pf710Panel'))return;
    var host=document.querySelector('.right-panel .scroll')||document.querySelector('.right-panel')||document.querySelector('aside.panel')||$('tlWrap')||document.body;
    if(!host)return;
    var d=document.createElement('div');d.id='pf710Panel';
    d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #ffd84d;border-radius:12px;padding:8px;margin:8px 0;background:rgba(255,255,255,.92);font-size:13px';
    d.innerHTML='<div style="font-weight:bold;font-size:14px;margin-bottom:4px">✏️ الرسم الحي (PF710)</div>'+panelHTML();
    var ref=$('pf700Panel');
    if(ref&&ref.parentNode===host&&ref.nextSibling)host.insertBefore(d,ref.nextSibling);
    else if(ref&&ref.parentNode===host)host.appendChild(d);
    else if(host.firstChild)host.insertBefore(d,host.firstChild);
    else host.appendChild(d);
    wire();
  }catch(e){}
}
hook();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){mount();hook();});else{mount();}
setTimeout(function(){mount();hook();},800);setTimeout(function(){mount();hook();},2500);
window.PF710={segSvg:segSvg,progressSvg:progressSvg,followOffset:followOffset,mount:mount,hook:hook};
console.info('[PF710] Live draw-in + live progress + follow ready.');
})();
