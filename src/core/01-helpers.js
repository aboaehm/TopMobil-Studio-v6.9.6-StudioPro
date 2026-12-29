/* ---------- 1) Helpers ---------- */
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:(v>b?b:v);
const lerp=(a,b,t)=>a+(b-a)*t;
const r2=v=>Math.round(v*100)/100;
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const attr=v=>esc(String(v==null?'':v));
function uid(){return 'e'+Math.random().toString(36).slice(2,10);}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function setPath(o,p,v){const k=String(p).split('.');let c=o;for(let i=0;i<k.length-1;i++){if(typeof c[k[i]]!=='object'||c[k[i]]===null)c[k[i]]={};c=c[k[i]];}c[k[k.length-1]]=v;}
function getPath(o,p){return String(p).split('.').reduce((c,k)=>c==null?c:c[k],o);}
function safeColor(c){c=String(c||'').trim();if(/^#[0-9a-f]{6}$/i.test(c))return c;if(/^#[0-9a-f]{3}$/i.test(c))return '#'+c[1]+c[1]+c[2]+c[2]+c[3]+c[3];if(/^#[0-9a-f]{8}$/i.test(c))return c.slice(0,7);return '#092b55';}
function fixColor(v,fb){return /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(String(v||''))?v:fb;}
function rgba(hex,a){hex=String(hex||'#000').trim();if(hex.startsWith('rgb'))return hex;let h=hex.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h.slice(0,6),16);if(isNaN(n))return 'rgba(38,181,220,'+a+')';return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';}
function rr(ctx,x,y,w,h,r){r=Math.max(0,Math.min(r,Math.abs(w)/2,Math.abs(h)/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
function gradFill(ctx,g,x,y,w,h){const a=(+g.angle||0)*Math.PI/180,cx=x+w/2,cy=y+h/2;const len=(Math.abs(w*Math.cos(a))+Math.abs(h*Math.sin(a)))/2||1;const gd=ctx.createLinearGradient(cx-Math.cos(a)*len,cy-Math.sin(a)*len,cx+Math.cos(a)*len,cy+Math.sin(a)*len);gd.addColorStop(0,g.c1||'#092b55');gd.addColorStop(1,g.c2||'#26b5dc');return gd;}
function cssFont(el){const size=+el.fontSize||32,weight=el.fontWeight||'bold';const fam=String(el.fontFamily||'Tahoma').split(',').map(s=>s.trim()).filter(Boolean).map(f=>/\s/.test(f)&&!/^(sans-serif|serif|monospace|system-ui|cursive|fantasy)$/i.test(f)?'"'+f+'"':f).join(', ');return weight+' '+size+'px '+fam;}
function wrapLines(ctx,text,maxW){const out=[];const paras=String(text==null?'':text).split(/\r?\n/);for(const para of paras){if(!para){out.push('');continue;}const words=para.split(' ');let line='';for(const w of words){const test=line?line+' '+w:w;if(!line||ctx.measureText(test).width<=Math.max(10,maxW))line=test;else{out.push(line);line=w;}}out.push(line);}return out.length?out:[''];}
function download(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}
function fileName(ext){const n=String(State.project&&State.project.name||'primofi').replace(/[\\/:*?"<>|]+/g,'_').trim()||'primofi';return n+'.'+ext;}
function toast(msg){const t=$('#toast');if(!t)return;t.textContent=msg;t.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>t.classList.remove('show'),2400);}
function setStatus(msg){const s=$('#status');if(s)s.textContent=msg;}

