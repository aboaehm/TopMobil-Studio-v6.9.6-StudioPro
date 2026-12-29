
/* PF698 — تحرير عند موضع (غير هادم) + حفظ الظهور الأصلي */
(function(){
"use strict";
function pf698State(){try{return (typeof State!=='undefined')?State:(window.State||null);}catch(e){return window.State||null;}}
function pf698Restore(){var S=pf698State();if(!S||!S.project)return;S.project.elements.forEach(function(el){if(el._pf698Hidden){el.visible=(el._pf698WasVisible!==false);delete el._pf698Hidden;delete el._pf698WasVisible;}});}
function pf698ElAt(el,t){if(!el||el.visible===false)return false;var s=+el.start||0,d=+el.duration||0;return t>=s&&t<=s+d;}
function pf698Apply(){var S=pf698State();if(!S||!S.project)return;var t=+S.time||0;var had=!!S.editAtTime;pf698Restore();if(had){S.project.elements.forEach(function(el){if(!pf698ElAt(el,t)){el._pf698WasVisible=el.visible;el.visible=false;el._pf698Hidden=true;}});}try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function pf698EditAtTime(){var S=pf698State();if(!S||!S.project)return;S.editAtTime=true;S.live=false;try{Playback.pause();}catch(e){}try{State.playing=false;}catch(e){}try{syncMode();}catch(e){}pf698Apply();try{Timeline.syncPlayhead();}catch(e){}try{toast('تحرير عند الموضع '+((+S.time||0).toFixed(2))+'s');}catch(e){}}
function pf698ExitEdit(){var S=pf698State();if(!S||!S.project)return;S.editAtTime=false;pf698Restore();try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function pf698ShowAll(){var S=pf698State();if(!S||!S.project)return;pf698Restore();try{Renderer.render();}catch(e){}try{Overlay.update();}catch(e){}}
function pf698Install(){try{var PB=(typeof Playback!=='undefined')?Playback:(window.Playback||null);if(!PB||PB._pf698)return false;var prev=PB.seek.bind(PB);PB.seek=function(tt){var S=pf698State();if(S&&S.editAtTime){S.time=clamp(+tt||0,0,S.project?S.project.duration:0);S.live=false;S.playing=false;try{PB.pause();}catch(e){}try{syncMode();}catch(e){}pf698Apply();try{Timeline.syncPlayhead();}catch(e){}return;}return prev(tt);};PB._pf698=true;return true;}catch(e){return false;}}
if(!pf698Install()){var n=0;var iv=setInterval(function(){n++;if(pf698Install()||n>40)clearInterval(iv);},250);}
function pf698Buttons(){try{var host=document.getElementById('tlWrap')||document.body;if(!host||document.getElementById('pf698Bar'))return;var bar=document.createElement('div');bar.id='pf698Bar';bar.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0;font-size:12px';bar.innerHTML='<button type="button" id="pf698EditBtn" class="mini">✂ تحرير عند الموضع الحالي</button><button type="button" id="pf698AllBtn" class="mini">👁 عرض الكل</button><span style="opacity:.75">أوقف عند أي لحظة ثم حرّر عناصرها فقط</span>';host.appendChild(bar);var eb=document.getElementById('pf698EditBtn');var ab=document.getElementById('pf698AllBtn');if(eb)eb.onclick=pf698EditAtTime;if(ab)ab.onclick=pf698ShowAll;}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',pf698Buttons);else pf698Buttons();
setTimeout(pf698Buttons,600);
window.PF698={editAtTime:pf698EditAtTime,exitEdit:pf698ExitEdit,showAll:pf698ShowAll,apply:pf698Apply};
console.info('[PF698] Edit-at-time ready.');
})();
