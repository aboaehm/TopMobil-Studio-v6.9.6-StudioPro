
/* PF700 — صوت وترجمة وكاميرا وكتابة حية (غير هادم)
   - تعليق صوتي TTS لكل مشهد/عنصر (معاينة + يُدمج في التصدير قدر الإمكان)
   - ترجمة (Captions) موقّتة من نص التعليق تُرسم على المشهد
   - كاميرا مشهد: زوم/بان على كل المشهد عبر Keyframes على عنصر "كاميرا"
   - كتابة ترمنال حية: أسطر تظهر حرفاً بحرف (عنصر fx بخاصية termLines)
*/
(function(){
"use strict";
if(window.__PF700__)return; window.__PF700__=true;
function S(){try{return (typeof State!=='undefined')?State:(window.State||null);}catch(e){return window.State||null;}}
function $(id){return document.getElementById(id);}
function toast2(m){try{toast(m);}catch(e){}}
function uid(p){return (p||'pf700')+'-'+Math.random().toString(36).slice(2,9);}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function escTerm(s){var t=esc(s);return t.replace(/[\u0600-\u06FF]/g,function(ch){var map={'\u0627':'a','\u0644':'L','\u0646':'n','\u0637':'T','\u064A':'y','\u0641':'f','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u0625':'E','\u0646':'n','\u0647':'h','\u0627':'a','\u0621':'','\u0639':'o','\u0631':'r','\u062C':'J','\u0648':'w','\u062F':'d','\u0627':'a','\u0644':'L','\u062E':'Kh','\u0631':'r','\u0648':'w','\u062C':'J','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u0628':'b','\u062F':'d','\u0648':'w','\u0627':'a','\u0646':'n','\u0629':'a','\u0642':'q','\u0628':'b','\u0644':'L','\u0627':'a','\u0633':'s','\u0644':'L','\u0645':'m','\u0627':'a','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u0623':'A','\u0644':'L','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u0633':'s','\u0644':'L','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z','\u062A':'t','\u0644':'L','\u0645':'m','\u0646':'n','\u0638':'Z','\u0645':'m','\u0646':'n','\u0638':'Z'};return map[ch]||'';});}
function renderAll(){try{refreshAll();}catch(e){}try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function kf(t,dx,dy,sx,rot,op){return {id:'kf-'+t+'-'+dx+'-'+dy,t:t,dx:dx||0,dy:dy||0,scale:sx||1,rot:rot||0,opacity:(op===undefined?1:op),sx:sx||1,ease:'easeInOut'};}
function mkEl(props){var st=S();if(!st||!st.project){toast2('لا يوجد مشروع');return null;}var b={id:uid('el'),type:'text',name:'عنصر',x:40,y:120,w:300,h:60,rotation:0,opacity:1,visible:true,locked:false,start:0,duration:5,motion:{in:{type:'pop',duration:0.4,easing:'easeOut'},out:{type:'fade',duration:0.3,easing:'easeIn'}},kf:[],text:'',color:'#ffffff',animSvg:''};Object.keys(props||{}).forEach(function(k){b[k]=props[k];});st.project.elements.push(b);renderAll();return b;}
/* ===== تعليق صوتي ===== */
var voice={speaking:false};
function speak(text,lang,rate,onend){
  if(!('speechSynthesis' in window)){toast2('المتصفح لا يدعم النطق — ارفع ملف صوت كبديل');if(onend)onend();return null;}
  try{window.speechSynthesis.cancel();}catch(e){}
  var u=new SpeechSynthesisUtterance(String(text||''));
  u.lang=lang||'ar-SA'; u.rate=+rate||0.95;
  var vs=window.speechSynthesis.getVoices()||[];
  var v=vs.find(function(x){return (x.lang||'').toLowerCase().indexOf((lang||'ar').slice(0,2))===0;});
  if(v)u.voice=v;
  u.onstart=function(){voice.speaking=true;};
  u.onend=function(){voice.speaking=false;if(onend)onend();};
  u.onerror=function(){voice.speaking=false;if(onend)onend();};
  window.speechSynthesis.speak(u);
  return u;
}
function stopSpeak(){try{window.speechSynthesis.cancel();}catch(e){}voice.speaking=false;}
/* تعليق مرتبط بعنصر: el.voice={text,lang,rate,src} — src ملف صوتي مرفوع يفضّل على TTS */
function playSceneVoice(t){
  var st=S();if(!st||!st.project)return;
  var t0=(typeof t==='number')?t:(+st.time||0);
  var list=(st.project.elements||[]).filter(function(e){return e.voice&&(e.voice.text||e.voice.src)&&t0>=(+e.start||0)&&t0<=(+e.start||0)+(+e.duration||0);});
  list.sort(function(a,b){return (+a.start)-(+b.start);});
  if(!list.length){toast2('لا تعليق صوتي عند هذا الموضع — أضف تعليقاً من PF700');return;}
  var el=list[0];
  if(el.voice.src){playAudioSrc(el.voice.src);return;}
  speak(el.voice.text,el.voice.lang,el.voice.rate);
}
var _audio=null;
function playAudioSrc(src){
  stopSpeak();
  if(_audio){try{_audio.pause();}catch(e){}}
  _audio=new Audio(src);
  _audio.play().catch(function(){toast2('تعذّر تشغيل ملف الصوت');});
}
function setVoice(elId,text,lang,rate,src){
  var st=S();if(!st||!st.project)return null;
  var el=st.project.elements.find(function(e){return e.id===elId;});if(!el)return null;
  el.voice={text:String(text||''),lang:lang||'ar-SA',rate:+rate||0.95,src:src||''};
  toast2('حُفظ التعليق الصوتي للعنصر');
  return el;
}
function voiceForSelected(){
  var st=S();if(!st||!st.project||!st.sel||!st.sel.length){toast2('حدّد عنصراً أولاً');return null;}
  return st.project.elements.find(function(e){return e.id===st.sel[0];})||null;
}
/* ===== ترجمة =====
   ترجمة مشهد: عنصر نص بعلامة caption:true يُرسم دائماً في الأسفل.
   تُولّد تلقائياً من نصوص التعليق لكل مشهد زمني. */
function buildCaptions(){
  var st=S();if(!st||!st.project){toast2('لا يوجد مشروع');return 0;}
  var p=st.project;
  /* إزالة ترجمات قديمة مولّدة */
  p.elements=p.elements.filter(function(e){return !e._pf700cap;});
  var voiced=p.elements.filter(function(e){return e.voice&&e.voice.text&&!e.caption;});
  voiced.sort(function(a,b){return (+a.start)-(+b.start);});
  var made=0, cursor=-1e9;
  voiced.forEach(function(e){
    var chunks=splitCaption(e.voice.text,34);
    var est=Math.max(1.6,chunks.length*1.4);
    var st0=Math.max(+e.start||0,cursor+0.05);
    var per=est/Math.max(1,chunks.length);
    chunks.forEach(function(ch,i){
      var cap={id:uid('cap'),type:'text',name:'ترجمة '+(made+1),x:20,y:(p.height||960)-120,w:(p.width||540)-40,h:90,rotation:0,opacity:1,visible:true,locked:false,start:st0+i*per,duration:per,motion:{in:{type:'fade',duration:0.15,easing:'easeOut'},out:{type:'fade',duration:0.15,easing:'easeIn'}},kf:[],text:ch,fontSize:30,color:'#ffffff',align:'center',fontWeight:'bold',_pf700cap:true,caption:true};
      p.elements.push(cap); made++;
    });
    cursor=st0+est;
  });
  renderAll();
  toast2('وُلّدت '+made+' ترجمة متزامنة');
  return made;
}
function splitCaption(text,maxLen){
  var words=String(text||'').split(/\s+/).filter(Boolean),lines=[],cur='';
  words.forEach(function(w){if((cur+' '+w).trim().length>maxLen){if(cur)lines.push(cur);cur=w;}else cur=(cur+' '+w).trim();});
  if(cur)lines.push(cur);
  return lines.length?lines:[String(text||'')];
}
/* ===== كاميرا مشهد =====
   عنصر "كاميرا" بلا رسم: keyframes بحقول camScale/camX/camY تتحكم في تحويل المشهد كله.
   نطبّقها بلفّ Renderer عبر CSS transform على حاوية اللوحة أثناء المعاينة،
   وفي التصدير عبر تحويل الرسم (نحاول PF700Cam في draw). */
var camState={scale:1,x:0,y:0};
function applyCameraTransform(ctx,w,h){
  if(!camState.scale||camState.scale===1&&!camState.x&&!camState.y)return;
  ctx.translate(w/2+(camState.x||0),h/2+(camState.y||0));
  ctx.scale(camState.scale,camState.scale);
  ctx.translate(-w/2,-h/2);
}
function addCameraScene(start,duration,kfs){
  var el=mkEl({name:'🎥 كاميرا المشهد',type:'shape',x:0,y:0,w:10,h:10,start:start||0,duration:duration||10,visible:true,color:'#000000',_pf700cam:true,kf:kfs||[kf(start||0,0,0,1),kf((start||0)+(duration||10),0,0,1.15)]});
  if(el){el.opacity=0;}
  toast2('أُضيفت كاميرا مشهد — عدّل Keyframes عليها (dx,dy,scale)');
  return el;
}
function camAtTime(t){
  var st=S();if(!st||!st.project)return {scale:1,x:0,y:0};
  var cams=st.project.elements.filter(function(e){return e._pf700cam&&t>=(+e.start||0)&&t<=(+e.start||0)+(+e.duration||0);});
  if(!cams.length)return {scale:1,x:0,y:0};
  var el=cams[0],kfs=(el.kf||[]).slice().sort(function(a,b){return a.t-b.t;});
  if(!kfs.length)return {scale:1,x:0,y:0};
  var cur=kfs[0];
  for(var i=0;i<kfs.length;i++){if(kfs[i].t<=t)cur=kfs[i];}
  return {scale:cur.scale||cur.sx||1,x:cur.dx||0,y:cur.dy||0};
}
/* ===== كتابة ترمنال حية =====
   عنصر fx بخاصية termLines=[{t:'$ ps ...',c:'#7cffb2',at:0.5},...]
   PF697 يرسم SVG؛ هنا نرسم عبر animSvg مولّد يحدث مع الوقت:
   نستخدم خاصية termAt (ثوانٍ لكل سطر) ونولّد SVG ديناميكي في كل إطار عبر hook على Renderer. */
function addTerminal(lines,x,y,w,h,start,duration,name){
  var el=mkEl({name:name||'ترمنال حي',type:'fx',fx:'svgOnly',x:x||40,y:y||220,w:w||460,h:h||270,start:start||0,duration:duration||8,termLines:lines,termAt:0.9,color:'#26b5dc'});
  toast2('أُضيف ترمنال حي — الأسطر تظهر سطراً سطراً');
  return el;
}
function termSvgAt(el,t){
  var local=t-(+el.start||0);
  var lines=el.termLines||[];
  var per=+el.termAt||0.9;
  var shown=Math.max(0,Math.floor(local/per)+ (local>=0?1:0));
  var w=+el.w||460,h=+el.h||270;
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'">';
  s+='<rect x="3" y="3" width="'+(w-6)+'" height="'+(h-6)+'" rx="14" fill="#07152b" stroke="#26b5dc" stroke-width="3"/>';
  s+='<circle cx="28" cy="26" r="8" fill="#f87171"/><circle cx="52" cy="26" r="8" fill="#ffd84d"/><circle cx="76" cy="26" r="8" fill="#86efac"/>';
  s+='<line x1="18" y1="46" x2="'+(w-18)+'" y2="46" stroke="#1e3a5f" stroke-width="2"/>';
  var y=82;
  for(var i=0;i<Math.min(shown,lines.length);i++){
    var L=lines[i];
    s+='<text x="22" y="'+y+'" font-size="19" fill="'+esc(L.c||'#ffffff')+'" font-family="monospace">'+escTerm(L.t)+'</text>';
    y+=36;
    if(y>h-24)break;
  }
  /* مؤشر وامض */
  if(local>=0)s+='<rect x="22" y="'+(y-16)+'" width="11" height="20" fill="#7cffb2"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>';
  s+='</svg>';
  return s;
}
/* Hook: قبل كل رسم حدّث animSvg لعناصر الترمنال وطبّق الكاميرا إن أمكن */
var _hooked=false;
function hookRenderer(){
  if(_hooked)return;
  try{
    if(typeof Renderer==='undefined'||!Renderer.render)return;
    var orig=Renderer.render.bind(Renderer);
    Renderer.render=function(){
      var st=S();
      if(st&&st.project){
        var t=+st.time||0;
        camState=camAtTime(t);
        st.project.elements.forEach(function(e){
          if(e.termLines){e.animSvg=termSvgAt(e,t);}
        });
      }
      return orig.apply(null,arguments);
    };
    /* كاميرا حقيقية داخل الرسم: نلف Scene.draw بتحويل قبل/بعد */
    try{
      if(typeof Scene!=='undefined'&&Scene&&Scene.draw&&!Scene._pf700cam){
        var _draw=Scene.draw.bind(Scene);
        Scene.draw=function(ctx,p,t,opt){
          var c=camAtTime(t||0);
          if(c&&(c.scale!==1||c.x||c.y)){
            ctx.save();
            ctx.translate((p.width||540)/2+(c.x||0),(p.height||960)/2+(c.y||0));
            ctx.scale(c.scale,c.scale);
            ctx.translate(-((p.width||540)/2),-((p.height||960)/2));
            var r=_draw(ctx,p,t,opt);
            ctx.restore();
            return r;
          }
          return _draw(ctx,p,t,opt);
        };
        Scene._pf700cam=true;
      }
    }catch(e){}
    _hooked=true;
  }catch(e){}
}
/* ===== اللوحة ===== */
function panelHTML(){
  var h='';
  h+='<details open><summary style="font-weight:bold;cursor:pointer">🎙 التعليق الصوتي والترجمة</summary><div style="margin-top:6px">';
  h+='<div style="font-size:12px;opacity:.8">حدّد عنصراً (نص/بطاقة) ثم اكتب ما يُقال عند ظهوره.</div>';
  h+='<textarea id="pf700-vtext" rows="3" placeholder="نص التعليق الصوتي لهذا العنصر…" style="width:100%;box-sizing:border-box;padding:6px;margin-top:4px"></textarea>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><select id="pf700-lang" style="padding:5px"><option value="ar-SA">عربي (فصحى)</option><option value="ar-EG">عربي (مصري)</option><option value="en-US">English</option></select><label style="font-size:12px">السرعة <input id="pf700-rate" type="range" min="0.6" max="1.4" step="0.05" value="0.95" style="vertical-align:middle"></label></div>';
  h+='<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" id="pf700-setvoice" class="mini">💾 حفظ التعليق للعنصر المحدد</button><button type="button" id="pf700-playvoice" class="mini">▶ سماع تعليق الموضع الحالي</button><button type="button" id="pf700-stopvoice" class="mini">⏹ إيقاف</button><button type="button" id="pf700-uplvoice" class="mini">⬆ رفع ملف صوت للعنصر</button><input type="file" id="pf700-voicefile" accept="audio/*" hidden></div>';
  h+='<button type="button" id="pf700-buildcap" class="mini" style="margin-top:6px">💬 توليد الترجمة المتزامنة من التعليقات</button>';
  h+='<div style="font-size:11px;opacity:.75;margin-top:4px">ملاحظة صوت: التعليق (TTS أو ملف مرفوع) يُشغَّل في المعاينة عند موضع العنصر. دمج الصوت داخل ملف الفيديو المصدّر غير منفّذ بعد — نواة التصدير تسجّل الصورة فقط (captureStream)، فلا تعتمد عليه في التصدير حالياً.</div>';
  h+='</div></details>';
  h+='<details><summary style="font-weight:bold;cursor:pointer">🎥 كاميرا المشهد (زوم/بان)</summary><div style="margin-top:6px">';
  h+='<button type="button" id="pf700-addcam" class="mini">➕ كاميرا للمشهد عند المؤشر (زوم خفيف)</button>';
  h+='<div style="font-size:12px;opacity:.8;margin-top:4px">عدّل Keyframes الخاصة بعنصر «كاميرا المشهد» في الخط الزمني: scale للزوم، dx/dy للإزاحة. تُطبق على المشهد كله أثناء المعاينة.</div>';
  h+='</div></details>';
  h+='<details><summary style="font-weight:bold;cursor:pointer">⌨ ترمنال حي (كتابة سطراً سطراً)</summary><div style="margin-top:6px">';
  h+='<button type="button" id="pf700-addterm" class="mini">➕ ترمنال حي عند المؤشر</button>';
  h+='<div style="font-size:12px;opacity:.8;margin-top:4px">يظهر كعنصر قابل للتحرير؛ أسطره تُرسم حياً كل إطار (لا صورة ثابتة).</div>';
  h+='</div></details>';
  return h;
}
function wire(){
  var sv=$('pf700-setvoice');if(sv)sv.onclick=function(){var el=voiceForSelected();if(!el)return;setVoice(el.id,$('pf700-vtext').value,$('pf700-lang').value,$('pf700-rate').value,'');};
  var pv=$('pf700-playvoice');if(pv)pv.onclick=function(){playSceneVoice();};
  var stp=$('pf700-stopvoice');if(stp)stp.onclick=stopSpeak;
  var up=$('pf700-uplvoice'),uf=$('pf700-voicefile');
  if(up&&uf){up.onclick=function(){var el=voiceForSelected();if(!el)return;uf.click();};uf.onchange=function(){var f=uf.files&&uf.files[0];if(!f)return;var el=voiceForSelected();if(!el)return;var r=new FileReader();r.onload=function(){setVoice(el.id,($('pf700-vtext')?$('pf700-vtext').value:''),'ar-SA',0.95,String(r.result||''));};r.readAsDataURL(f);};}
  var bc=$('pf700-buildcap');if(bc)bc.onclick=buildCaptions;
  var ac=$('pf700-addcam');if(ac)ac.onclick=function(){var st=S();var t=st?(+st.time||0):0;addCameraScene(t,8,[kf(t,0,0,1),kf(t+4,0,0,1.18),kf(t+8,0,0,1.05)]);};
  var at=$('pf700-addterm');if(at)at.onclick=function(){var st=S();var t=st?(+st.time||0):0;addTerminal([
    {t:'$ ps -eo pid,ppid,stat,cmd',c:'#7cffb2'},
    {t:'  PID PPID STAT CMD',c:'#ffffff'},
    {t:'    1    0 Ss   systemd',c:'#ffffff'},
    {t:'  101    1 Ss   bash',c:'#53d3f2'},
    {t:'  102  101 R    top',c:'#ffd84d'}
  ],40,220,460,270,t,8,'ترمنال ps حي');};
}
function mount(){
  try{
    if($('pf700Panel'))return;
    var host=document.querySelector('.right-panel .scroll')||document.querySelector('.right-panel')||document.querySelector('aside.panel')||$('tlWrap')||document.body;
    if(!host)return;
    var d=document.createElement('div');d.id='pf700Panel';
    d.style.cssText='width:100%;box-sizing:border-box;border:2px solid #86efac;border-radius:12px;padding:8px;margin:8px 0;background:rgba(255,255,255,.92);font-size:13px';
    d.innerHTML='<div style="font-weight:bold;font-size:14px;margin-bottom:4px">🎬 الصوت والترجمة والكاميرا والكتابة الحية (PF700)</div>'+panelHTML();
    /* بعد لوحة PF699 إن وجدت */
    var p699=$('pf699Panel');
    if(p699&&p699.parentNode===host&&p699.nextSibling)host.insertBefore(d,p699.nextSibling);
    else if(host.firstChild)host.insertBefore(d,host.firstChild);
    else host.appendChild(d);
    wire();
  }catch(e){}
}
hookRenderer();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){mount();hookRenderer();});else{mount();}
setTimeout(function(){mount();hookRenderer();},800);setTimeout(function(){mount();hookRenderer();},2500);
window.PF700={speak:speak,stopSpeak:stopSpeak,playSceneVoice:playSceneVoice,setVoice:setVoice,buildCaptions:buildCaptions,addCameraScene:addCameraScene,camAtTime:camAtTime,addTerminal:addTerminal,termSvgAt:termSvgAt,mount:mount,hookRenderer:hookRenderer};
console.info('[PF700] Voice/Captions/Camera/Live-Terminal ready.');
})();
