/* ---------- 14) Timeline & Playback ---------- */
const Timeline={
  render(){
    const p=State.project;if(!p)return;
    const dur=Math.max(1,p.duration);
    const elList=[...p.elements].reverse();
    const names=$('#tlNames'),tracks=$('#tlTracks'),ruler=$('#tlRuler');
    if(!names||!tracks||!ruler)return;
    names.innerHTML=elList.length?elList.map(e=>'<div class="tl-name'+(State.sel.includes(e.id)?' active':'')+'" data-id="'+e.id+'"></div>').join(''):'<div class="tl-name muted">لا طبقات</div>';
    names.querySelectorAll('.tl-name[data-id]').forEach(n=>{
      const e=findEl(n.dataset.id);if(!e)return;
      n.textContent=e.name||(e.type==='text'?(e.text||'نص').slice(0,14):(e.type==='fx'?(FX.list[e.fx]||'مؤثر'):(e.type==='image'?'صورة':'شكل')));
    });
    tracks.innerHTML=elList.map(e=>{
      const left=clamp(e.start/dur*100,0,100);
      const width=clamp(e.duration/dur*100,0.5,100);
      const active=State.sel.includes(e.id);
      const kfs=active?(e.kf||[]).map(k=>'<div class="kf'+(State.keySel&&State.keySel.kfId===k.id?' active':'')+'" data-kf="'+k.id+'" data-el="'+e.id+'" style="left:'+clamp((k.t-e.start)/Math.max(.01,e.duration)*100,0,100)+'%"></div>').join(''):'';
      return '<div class="tl-row'+(active?' active':'')+'" data-id="'+e.id+'">'+
        '<div class="tl-bar" data-id="'+e.id+'" style="left:'+left+'%;width:'+width+'%">'+
        '<div class="trim l" data-side="l"></div><div class="trim r" data-side="r"></div>'+kfs+
        '</div></div>';
    }).join('');
    let ticks='';
    const step=dur<=6?1:(dur<=12?2:5);
    for(let t=0;t<=dur+0.001;t+=step){
      const pct=clamp(t/dur*100,0,100);
      ticks+='<div class="tick" style="left:'+pct+'%"><span>'+(Math.round(t*10)/10)+'s</span></div>';
    }
    ruler.innerHTML=ticks;
    this.syncPlayhead();
  },
  syncPlayhead(){
    const p=State.project;if(!p)return;
    const pct=clamp(State.time/Math.max(1,p.duration)*100,0,100);
    const ph=$('#tlPlayhead');if(ph)ph.style.left=pct+'%';
    const tt=$('#tlTime');if(tt)tt.textContent=State.time.toFixed(2)+'s';
  },
  eventsInit(){
    const wrap=$('#tlWrap');if(!wrap)return;
    wrap.addEventListener('pointerdown',ev=>{
      const kfEl=ev.target.closest('.kf');
      if(kfEl){ev.preventDefault();ev.stopPropagation();startKfDrag(ev,kfEl);return;}
      const bar=ev.target.closest('.tl-bar');
      if(bar){ev.preventDefault();ev.stopPropagation();startBarDrag(ev,bar);return;}
      ev.preventDefault();
      const tracks=$('#tlTracks').getBoundingClientRect();
      const apply=x=>{
        const pct=clamp((x-tracks.left)/tracks.width,0,1);
        State.live=true;Playback.pause();
        State.time=pct*State.project.duration;
        syncMode();Renderer.render();Timeline.syncPlayhead();
      };
      apply(ev.clientX);
      const row=ev.target.closest('.tl-row');
      if(row&&row.dataset.id){
        State.sel=[row.dataset.id];State.bgSelected=false;State.keySel=null;
        Render.selection();
      }
      const mv=e2=>{apply(e2.clientX);};
      const up=()=>{window.removeEventListener('pointermove',mv);};
      window.addEventListener('pointermove',mv);
      window.addEventListener('pointerup',up,{once:true});
    });
    const names=$('#tlNames');
    if(names)names.addEventListener('pointerdown',ev=>{
      const row=ev.target.closest('.tl-name');if(!row||!row.dataset.id)return;
      State.sel=[row.dataset.id];State.bgSelected=false;State.keySel=null;
      Render.selection();
    });
  }
};
function startBarDrag(ev,bar){
  const id=bar.dataset.id;const el=findEl(id);if(!el)return;
  State.sel=[id];State.bgSelected=false;State.keySel=null;
  if(State.live){State.live=false;syncMode();}
  History.snap(true);
  const side=ev.target.closest('.trim')?ev.target.closest('.trim').dataset.side:null;
  const tracksRect=$('#tlTracks').getBoundingClientRect();
  const dur=State.project.duration;
  const startX=ev.clientX;
  const orig={start:el.start,duration:el.duration};
  const mv=e2=>{
    const dt=(e2.clientX-startX)/tracksRect.width*dur;
    if(side==='l'){
      const ns=clamp(orig.start+dt,0,orig.start+orig.duration-0.2);
      el.start=r2(ns);el.duration=r2(orig.start+orig.duration-ns);
    }else if(side==='r'){
      el.duration=r2(clamp(orig.duration+dt,0.2,Math.max(.2,dur-el.start)));
    }else{
      el.start=r2(clamp(orig.start+dt,0,Math.max(0,dur-el.duration)));
    }
    Timeline.render();Renderer.render();Overlay.update();
  };
  const up=()=>{
    window.removeEventListener('pointermove',mv);
    Timeline.render();Renderer.render();Overlay.update();Inspector.render();Autosave.schedule();
  };
  window.addEventListener('pointermove',mv);
  window.addEventListener('pointerup',up,{once:true});
  Render.selection();
}
function startKfDrag(ev,kfEl){
  const elId=kfEl.dataset.el,kfId=kfEl.dataset.kf;
  const el=findEl(elId);if(!el)return;
  const kf=(el.kf||[]).find(k=>k.id===kfId);if(!kf)return;
  State.keySel={elId,kfId};State.sel=[elId];State.bgSelected=false;
  History.snap(true);
  const tracksRect=$('#tlTracks').getBoundingClientRect();
  const mv=e2=>{
    const x=e2.clientX-tracksRect.left;
    const t=clamp(x/tracksRect.width*State.project.duration,0,State.project.duration);
    kf.t=Math.round(t*20)/20;
    Timeline.render();Renderer.render();
  };
  const up=()=>{
    window.removeEventListener('pointermove',mv);
    Inspector.render();Timeline.render();Renderer.render();Autosave.schedule();
  };
  window.addEventListener('pointermove',mv);
  window.addEventListener('pointerup',up,{once:true});
  Inspector.render();Timeline.render();
}

const Playback={
  raf:null,last:0,segSpeedAt(t,dur){var segs=(State.project&&State.project.scene3d&&State.project.scene3d.speedSegments)||[];if(!segs.length)return 1;var u=clamp(t/Math.max(.001,dur||1),0,1),sp=segs[0].speed;for(var i=0;i<segs.length;i++){if(u>=segs[i].t)sp=segs[i].speed;}return sp;},
  play(){
    if(State.playing)return;
    State.live=true;
    State.playing=true;
    if(State.time>=State.project.duration)State.time=0;
    this.last=performance.now();
    syncMode();
    const loop=()=>{
      if(!State.playing)return;
      const now=performance.now();
      const dt=(now-this.last)/1000;
      this.last=now;
      State.time+=dt*this.segSpeedAt(State.time,State.project.duration);
      if(State.time>=State.project.duration){
        if($('#tlLoop')&&$('#tlLoop').checked){State.time=0;}
        else{State.time=State.project.duration;this.pause();Renderer.render();Timeline.syncPlayhead();return;}
      }
      Renderer.render();Timeline.syncPlayhead();
      Playback.raf=requestAnimationFrame(loop);
    };
    this.raf=requestAnimationFrame(loop);
  },
  pause(){State.playing=false;if(this.raf)cancelAnimationFrame(this.raf);this.raf=null;syncMode();},
  toggle(){State.playing?this.pause():this.play();},
  stop(){this.pause();State.time=0;State.live=false;syncMode();Renderer.render();Timeline.syncPlayhead();},
  seek(t){State.live=true;State.time=clamp(t,0,State.project.duration);syncMode();Renderer.render();Timeline.syncPlayhead();}
};
function setLive(v){
  State.live=!!v;
  if(!State.live){Playback.pause();}
  syncMode();Renderer.render();
}
function enterEdit(){
  Playback.pause();
  State.live=false;State.time=0;
  syncMode();Render.all();
}
function syncMode(){
  const live=State.live;
  const cb=$('#tlLive');if(cb)cb.checked=live;
  const b=$('#modeBadge');if(b){b.textContent=live?'معاينة':'تحرير';b.classList.toggle('live',live);}
  const ov=$('#overlay');if(ov)ov.style.display=live?'none':'';
  const bp=$('#btnPlay');if(bp)bp.textContent=State.playing?'⏸':'▶';
}

