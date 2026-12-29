
/* PF720 — عدة مشاهد حية بأسلوب القصص المصورة ثلاثية الأبعاد (غير هادم)
   شخصية مكعبة مرسومة بالكود + ذراع تلوّح (rot Keyframes)
   حقائب SVG تنزلق على حزام (dx Keyframes) + حزام بخط متدفق
   قوس ماسح + شعاع ليزر يمسح (dx) + علامة ✓ تنبض + يد قفاز تسحب حقيبة
   كل عنصر SVG حي (fx=svgOnly) قابل للاستيراد والتحرير والاستبدال.
*/
(function(){
"use strict";
if(window.__PF720__)return; window.__PF720__=true;
function S(){try{return (typeof State!=='undefined')?State:(window.State||null);}catch(e){return window.State||null;}}
function $(id){return document.getElementById(id);}
function toast2(m){try{toast(m);}catch(e){}}
function uid(p){return (p||'pf720')+'-'+Math.random().toString(36).slice(2,9);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function renderAll(){try{refreshAll();}catch(e){}try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function kf(t,dx,dy,sx,rot,op,ease){return {id:'kf-'+t+'-'+dx+'-'+dy+'-'+rot,t:t,dx:dx||0,dy:dy||0,scale:sx||1,rot:rot||0,opacity:(op===undefined?1:op),sx:sx||1,ease:ease||'easeInOut'};}
function mkEl(props){
  var st=S();if(!st||!st.project){toast2('لا يوجد مشروع');return null;}
  var b={id:uid('el'),type:'text',name:'عنصر',x:40,y:120,w:300,h:60,rotation:0,opacity:1,visible:true,locked:false,start:0,duration:5,motion:{in:{type:'pop',duration:0.4,easing:'easeOut'},out:{type:'fade',duration:0.3,easing:'easeIn'}},kf:[],text:'',color:'#ffffff',animSvg:''};
  Object.keys(props||{}).forEach(function(k){b[k]=props[k];});
  st.project.elements.push(b);renderAll();return b;
}
/* ===== رسومات SVG مولّدة بالكود ===== */
function suitcaseSvg(color,label,bug){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 130" width="160" height="130">';
  s+='<rect x="34" y="8" width="92" height="26" rx="10" fill="none" stroke="#334155" stroke-width="7"/>';
  s+='<rect x="14" y="34" width="132" height="86" rx="14" fill="'+esc(color)+'" stroke="#1e293b" stroke-width="3"/>';
  s+='<rect x="14" y="62" width="132" height="12" fill="#000000" fill-opacity="0.18"/>';
  s+='<rect x="66" y="34" width="10" height="86" fill="#000000" fill-opacity="0.15"/>';
  s+='<rect x="84" y="34" width="10" height="86" fill="#000000" fill-opacity="0.15"/>';
  s+='<rect x="40" y="52" width="80" height="44" rx="8" fill="#ffffff"/>';
  s+='<text x="80" y="72" text-anchor="middle" font-size="13" font-family="monospace" fill="#0f172a">'+esc(label||'skill')+'</text>';
  s+='<rect x="52" y="80" width="56" height="6" rx="3" fill="#cbd5e1"/>';
  if(bug){
    s+='<g><ellipse cx="118" cy="98" rx="13" ry="10" fill="#dc2626"/><circle cx="113" cy="90" r="3" fill="#7f1d1d"/><circle cx="123" cy="90" r="3" fill="#7f1d1d"/><path d="M106 94 L96 88 M106 100 L95 102 M130 94 L140 88 M130 100 L141 102" stroke="#7f1d1d" stroke-width="3" fill="none"/></g>';
  }
  s+='</svg>';
  return s;
}
function bugSvg(){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 70" width="90" height="70">';
  s+='<ellipse cx="45" cy="40" rx="20" ry="16" fill="#dc2626"/>';
  s+='<circle cx="38" cy="32" r="4" fill="#450a0a"/><circle cx="52" cy="32" r="4" fill="#450a0a"/>';
  s+='<path d="M28 36 L10 26 M26 44 L8 46 M30 52 L14 62 M62 36 L80 26 M64 44 L82 46 M60 52 L76 62" stroke="#991b1b" stroke-width="4" fill="none" stroke-linecap="round"/>';
  s+='<path d="M38 24 L34 10 M52 24 L56 10" stroke="#991b1b" stroke-width="4" fill="none" stroke-linecap="round"/>';
  s+='</svg>';
  return s;
}
function characterSvg(){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" width="200" height="230">';
  /* غترة بيضاء */
  s+='<path d="M38 78 L100 8 L162 78 L158 108 L42 108 Z" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>';
  s+='<path d="M100 8 L100 34" stroke="#0f172a" stroke-width="6"/>';
  /* جسم مكعب برتقالي */
  s+='<rect x="42" y="104" width="116" height="106" rx="16" fill="#f97316" stroke="#9a3412" stroke-width="4"/>';
  s+='<rect x="42" y="104" width="116" height="26" rx="13" fill="#fb923c"/>';
  /* وجه */
  s+='<circle cx="80" cy="150" r="8" fill="#0f172a"/><circle cx="120" cy="150" r="8" fill="#0f172a"/>';
  s+='<circle cx="83" cy="147" r="3" fill="#ffffff"/><circle cx="123" cy="147" r="3" fill="#ffffff"/>';
  s+='<path d="M82 176 Q100 190 118 176" fill="none" stroke="#0f172a" stroke-width="5" stroke-linecap="round"/>';
  s+='<circle cx="66" cy="166" r="7" fill="#fdba74"/><circle cx="134" cy="166" r="7" fill="#fdba74"/>';
  /* شعار شمس */
  s+='<g stroke="#ffffff" stroke-width="4" stroke-linecap="round"><circle cx="100" cy="128" r="7" fill="#ffffff" stroke="none"/><path d="M100 114 L100 120 M100 136 L100 142 M86 128 L92 128 M108 128 L114 128 M90 118 L94 122 M106 134 L110 138 M110 118 L106 122 M94 134 L90 138"/></g>';
  /* قدم */
  s+='<rect x="62" y="210" width="30" height="12" rx="6" fill="#9a3412"/><rect x="108" y="210" width="30" height="12" rx="6" fill="#9a3412"/>';
  s+='</svg>';
  return s;
}
function scannerSvg(){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 250" width="170" height="250">';
  s+='<path d="M14 246 L14 70 Q14 14 70 14 L100 14 Q156 14 156 70 L156 246" fill="none" stroke="#0284c7" stroke-width="12"/>';
  s+='<path d="M14 246 L14 70 Q14 14 70 14 L100 14 Q156 14 156 70 L156 246" fill="none" stroke="#7dd3fc" stroke-width="4"/>';
  s+='<circle cx="85" cy="30" r="8" fill="#22c55e"/>';
  s+='</svg>';
  return s;
}
function beltSvg(w){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' 70" width="'+w+'" height="70">';
  s+='<rect x="0" y="6" width="'+w+'" height="58" rx="10" fill="#111827"/>';
  s+='<line x1="6" y1="35" x2="'+(w-6)+'" y2="35" stroke="#facc15" stroke-width="6" stroke-dasharray="26 18"/>';
  s+='<circle cx="30" cy="35" r="13" fill="#374151"/><circle cx="'+(w-30)+'" cy="35" r="13" fill="#374151"/>';
  s+='</svg>';
  return s;
}
function handSvg(){
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">';
  s+='<path d="M28 108 L28 62 Q28 48 40 48 L44 34 Q46 24 54 26 Q60 28 60 38 L60 52 L62 30 Q64 20 72 22 Q79 24 79 34 L79 52 L81 32 Q83 22 90 24 Q97 26 97 36 L97 58 Q112 54 112 70 L110 96 Q108 112 90 112 L48 112 Q28 112 28 108 Z" fill="#38bdf8" stroke="#0369a1" stroke-width="4"/>';
  s+='</svg>';
  return s;
}
/* ===== إضافات جاهزة ===== */
function addSuitcase(opts){
  var o=opts||{};
  var st=S();var t0=(typeof o.start==='number')?o.start:(st?(+st.time||0):0);
  var dur=o.duration||8;
  var el=mkEl({name:o.name||('حقيبة '+(o.label||'skill')),type:'fx',fx:'svgOnly',x:o.x!=null?o.x:120,y:o.y!=null?o.y:290,w:o.w||150,h:o.h||122,start:t0,duration:dur,animSvg:suitcaseSvg(o.color||'#f97316',o.label||'skill',!!o.bug),drawIn:0.8,
    kf:[kf(t0,o.dxFrom!=null?o.dxFrom:-260,0,1,0,1,'linear'),kf(t0+dur,o.dxTo!=null?o.dxTo:260,0,1,0,1,'linear')]});
  if(o.bugOverlay&&el){
    var bug=mkEl({name:'حشرة داخل الحقيبة',type:'fx',fx:'svgOnly',x:(o.x||120)+30,y:(o.y||290)+18,w:90,h:70,start:t0+(o.bugAt||3),duration:dur-(o.bugAt||3),animSvg:bugSvg(),follow:{target:el.id},
      kf:[kf(t0+(o.bugAt||3),0,0,1,0,0),kf(t0+(o.bugAt||3)+0.4,0,0,1,0,1),kf(t0+dur-0.5,14,4,1,12,1,'linear')]});
  }
  return el;
}
function addScanner(x,y,start,duration){
  var sc=mkEl({name:'قوس الماسح',type:'fx',fx:'svgOnly',x:x||395,y:y||165,w:170,h:250,start:start||0,duration:duration||8,animSvg:scannerSvg(),drawIn:1});
  var laser=mkEl({name:'شعاع الليزر',type:'shape',shape:'rect',x:(x||395)+80,y:(y||165)+30,w:7,h:200,start:(start||0)+0.8,duration:(duration||8)-0.8,color:'#ef4444',opacity:0.95,
    kf:[kf((start||0)+0.8,-58,0,1,0,0.95,'linear'),kf((start||0)+2.2,58,0,1,0,0.95,'linear'),kf((start||0)+3.6,-58,0,1,0,0.95,'linear'),kf((start||0)+5.0,58,0,1,0,0.95,'linear'),kf((start||0)+(duration||8)-0.4,0,0,1,0,0)]});
  return sc;
}
function addBelt(y,start,duration,width){
  return mkEl({name:'حزام ناقل',type:'fx',fx:'svgOnly',x:0,y:y||415,w:width||960,h:70,start:start||0,duration:duration||8,animSvg:beltSvg(width||960)});
}
function addCharacter(x,y,start,duration,wave){
  var w=200,h=230;
  var ch=mkEl({name:'الشخصية المكعبة',type:'fx',fx:'svgOnly',x:x,y:y,w:w,h:h,start:start,duration:duration,animSvg:characterSvg(),drawIn:1.1,
    kf:[kf(start,0,24,0.85,0,0),kf(start+0.6,0,0,1,0,1)]});
  /* ذراع تلوّح: عنصر مستقل يدور حول مركزه */
  var kfs=[];var wt=wave!=null?wave:start;
  for(var i=0;i<10;i++){kfs.push(kf(wt+i*0.45,0,0,1,(i%2? -26:10),1,'easeInOut'));}
  var arm=mkEl({name:'ذراع الشخصية (تلوّح)',type:'shape',shape:'rect',x:x+w-6,y:y+118,w:64,h:20,start:wt,duration:duration-(wt-start),color:'#f97316',
    kf:kfs,follow:{target:ch?ch.id:''}});
  return ch;
}
function addCheck(x,y,start,label){
  var el=mkEl({name:label||'علامة صح',type:'text',text:'✓',fontSize:52,color:'#16a34a',align:'center',fontWeight:'bold',x:x,y:y,w:70,h:64,start:start,duration:3,
    kf:[kf(start,0,0,0.2,0,0),kf(start+0.35,0,0,1.25,0,1),kf(start+0.6,0,0,1,0,1)]});
  return el;
}
function addHand(x,y,start,duration,dx,dy,rot){
  return mkEl({name:'يد قفاز',type:'fx',fx:'svgOnly',x:x,y:y,w:120,h:120,start:start,duration:duration,animSvg:handSvg(),
    kf:[kf(start,-30,20,0.8,rot||0,0),kf(start+0.5,0,0,1,rot||0,1),kf(start+duration-0.6,dx||120,dy||-160,(rot||0)?1:1,(rot||0)+10,1),kf(start+duration,dx||120,(dy||-160)-30,1,(rot||0)+14,0)]});
}
/* ===== اللوحة ===== */
function panelHTML(){
  var h='<details open><summary style="font-weight:bold;cursor:pointer">🧳 عدة المشاهد الحية (PF720)</summary><div style="margin-top:6px">';
  h+='<div style="font-size:12px;opacity:.85">شخصية وحقائب وحزام وماسح بأسلوب القصص المصورة — كلها عناصر SVG حية قابلة للتحرير والاستبدال.</div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">';
  h+='<button type="button" id="pf720-char" class="mini">🧊 إضافة الشخصية</button>';
  h+='<button type="button" id="pf720-case" class="mini">🧳 حقيبة على الحزام</button>';
  h+='<button type="button" id="pf720-scan" class="mini">🛂 ماسح + ليزر</button>';
  h+='<button type="button" id="pf720-belt" class="mini">➖ حزام ناقل</button>';
  h+='<button type="button" id="pf720-check" class="mini">✓ علامة صح</button>';
  h+='<button type="button" id="pf720-hand" class="mini">🧤 يد قفاز</button>';
  h+='</div></div></details>';
  return h;
}
function wire(){
  var st0=S();function now(){return st0?(+st0.time||0):0;}
  var c=$('pf720-char');if(c)c.onclick=function(){addCharacter(700,190,now(),8);};
  var cs=$('pf720-case');if(cs)cs.onclick=function(){addSuitcase({start:now(),duration:8,label:'react-skills'});};
  var sc=$('pf720-scan');if(sc)sc.onclick=function(){addScanner(395,165,now(),8);};
  var b=$('pf720-belt');if(b)b.onclick=function(){addBelt(415,now(),8,(S()&&S().project)?S().project.width:960);};
  var ck=$('pf720-check');if(ck)ck.onclick=function(){addCheck(450,240,now());};
  var hd=$('pf720-hand');if(hd)hd.onclick=function(){addHand(560,300,now(),4,140,-170,8);};
}
function mount(){
  try{
    if($('pf720Panel'))return;
    var host=document.querySelector('.right-panel .scroll')||document.querySelector('.right-panel')||document.querySelector('aside.panel')||$('tlWrap')||document.body;
    if(!host)return;
    var d=document.createElement('div');d.id='pf720Panel';
    d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #f97316;border-radius:12px;padding:8px;margin:8px 0;background:rgba(255,255,255,.92);font-size:13px';
    d.innerHTML='<div style="font-weight:bold;font-size:14px;margin-bottom:4px">🧳 عدة المشاهد الحية (PF720)</div>'+panelHTML();
    var ref=$('pf710Panel')||$('pf700Panel');
    if(ref&&ref.parentNode===host&&ref.nextSibling)host.insertBefore(d,ref.nextSibling);
    else if(ref&&ref.parentNode===host)host.appendChild(d);
    else if(host.firstChild)host.insertBefore(d,host.firstChild);
    else host.appendChild(d);
    wire();
  }catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else{mount();}
setTimeout(mount,800);setTimeout(mount,2500);
window.PF720={suitcaseSvg:suitcaseSvg,bugSvg:bugSvg,characterSvg:characterSvg,scannerSvg:scannerSvg,beltSvg:beltSvg,handSvg:handSvg,addSuitcase:addSuitcase,addScanner:addScanner,addBelt:addBelt,addCharacter:addCharacter,addCheck:addCheck,addHand:addHand,mount:mount};
console.info('[PF720] Scene kit ready.');
})();
