/* ---------- 3) State / History / Autosave ---------- */
const State={project:null,sel:[],bgSelected:false,time:0,playing:false,live:false,guides:[],marquee:null,keySel:null,scale:1,clipboard:null,drag:null};window.State=State;

const History={
  undo:[],redo:[],last:0,
  snap(force){const t=performance.now();if(!force&&t-this.last<300)return;this.last=t;this.undo.push(JSON.stringify(State.project));if(this.undo.length>60)this.undo.shift();this.redo.length=0;},
  doUndo(){if(!this.undo.length){toast('لا يوجد تراجع');return;}this.redo.push(JSON.stringify(State.project));State.project=migrate(JSON.parse(this.undo.pop()));State.sel=[];State.bgSelected=false;State.keySel=null;State.drag=null;State.guides=[];State.marquee=null;Render.all();},
  doRedo(){if(!this.redo.length){toast('لا يوجد إعادة');return;}this.undo.push(JSON.stringify(State.project));State.project=migrate(JSON.parse(this.redo.pop()));State.sel=[];State.bgSelected=false;State.keySel=null;State.drag=null;State.guides=[];State.marquee=null;Render.all();}
}; window.History=History;

const Autosave={t:null,schedule(){clearTimeout(this.t);this.t=setTimeout(()=>{try{localStorage.setItem('primofi_v2_auto',JSON.stringify(State.project));}catch(e){/*quota*/}},900);}};

