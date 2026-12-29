/* ---------- 18) Exporter & ZIP ---------- */
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
function crc32(u8){let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC_TABLE[(c^u8[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}
function makeZip(files){
  const enc=new TextEncoder();
  const parts=[],central=[];
  let offset=0;
  const now=new Date();
  const dtime=((now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1))&0xffff;
  const ddate=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xffff;
  const u16=v=>[v&255,(v>>8)&255];
  const u32=v=>[v&255,(v>>8)&255,(v>>16)&255,(v>>24)&255];
  files.forEach(f=>{
    const name=enc.encode(f.name);
    const data=f.data||new Uint8Array(0);
    const crc=crc32(data);
    const local=[...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(dtime),...u16(ddate),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)];
    parts.push(new Uint8Array(local),name,data);
    central.push({hdr:[...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(dtime),...u16(ddate),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset)],name});
    offset+=local.length+name.length+data.length;
  });
  const cdStart=offset;let cdSize=0;
  central.forEach(c=>{parts.push(new Uint8Array(c.hdr),c.name);cdSize+=c.hdr.length+c.name.length;});
  const eocd=[...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdSize),...u32(cdStart),...u16(0)];
  parts.push(new Uint8Array(eocd));
  return new Blob(parts,{type:'application/zip'});
}
function dataUrlToU8(src){
  const i=String(src||'').indexOf(',');if(i<0)return new Uint8Array(0);
  const meta=src.slice(0,i),data=src.slice(i+1);
  if(/;base64/i.test(meta)){
    const bin=atob(data),u=new Uint8Array(bin.length);
    for(let k=0;k<bin.length;k++)u[k]=bin.charCodeAt(k);
    return u;
  }
  try{return new TextEncoder().encode(decodeURIComponent(data));}catch(e){return new Uint8Array(0);}
}
async function renderToCanvas(project,time,scale){
  await ensureImages(project);
  const c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(project.width*scale));
  c.height=Math.max(1,Math.round(project.height*scale));
  const ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.scale(scale,scale);
  Scene.draw(ctx,project,time,{});
  return c;
}

async function ensureVideosReady(project){
  const vids=(project.elements||[]).filter(e=>e.type==='video'&&e.src);
  await Promise.all(vids.map(e=>new Promise(res=>{
    try{
      const vo=(typeof getVideoObj==='function')?getVideoObj(e.src):null;
      if(!vo||!vo.video){res();return;}
      const v=vo.video;
      const fin=()=>res();
      if(vo.ready&&v.readyState>=2){res();return;}
      v.addEventListener('loadeddata',fin,{once:true});
      v.addEventListener('error',fin,{once:true});
      setTimeout(fin,6000);
    }catch(err){res();}
  })));
}
const Exporter={
  open(){this.modal(true);},
  modal(show){
    const m=$('#modal');if(!m)return;
    if(show){m.classList.remove('hidden');m.innerHTML=this.html();}
    else{m.classList.add('hidden');m.innerHTML='';}
  },
  status(msg){const el=$('#expStatus');if(el)el.textContent=msg;setStatus(msg);},
  html(){
    return '<div class="modal" onclick="if(event.target===this)Exporter.modal(false)"><div class="box">'+
      '<div class="row" style="justify-content:space-between"><h2>تصدير المشروع</h2><button onclick="Exporter.modal(false)">✕</button></div>'+
      '<div class="notice">يمكن اختيار 1x إلى 4x. خيار 4x ينتج أبعاداً تصل إلى 4K+ حسب مقاس المشروع، لكن جودة الصورة الأصلية وذاكرة الجهاز تحددان النتيجة الفعلية. تصدير الفيديو بمعدل 30 إطار/ثانية بنفس محرك العرض.</div>'+
      '<div class="export-grid">'+
      '<div class="card" onclick="Exporter.png()"><b>PNG</b><small>صورة ثابتة عالية الدقة</small></div>'+
      '<div class="card" onclick="Exporter.jpg()"><b>JPG</b><small>صورة مضغوطة للويب</small></div>'+
      '<div class="card" onclick="Exporter.svg()"><b>SVG</b><small>نصوص وأشكال متجهية + خلفية</small></div>'+
      '<div class="card" onclick="Exporter.json()"><b>JSON</b><small>مشروع قابل لإعادة الفتح</small></div>'+
      '<div class="card" onclick="Exporter.zip()"><b>ZIP</b><small>المشروع + الصور + README</small></div>'+
      '<div class="card" onclick="Exporter.video()"><b>فيديو WebM</b><small>تسجيل حي للمدة الكاملة</small></div>'+
      '</div>'+
      '<div class="row" style="margin-top:8px">'+
      '<label class="field" style="flex:1">نوع الفيديو<select id="expVType"><option value="2d" selected>ثنائي الأبعاد 2D</option><option value="3d">ثلاثي الأبعاد 3D</option></select></label>'+
      '<label class="field" style="flex:1">دقة الصور<select id="expScale"><option value="2" selected>2x (موصى به)</option><option value="1">1x</option><option value="3">3x</option><option value="4">4x (حتى 4K+ حسب المقاس)</option></select></label>'+
      '<label class="field" style="flex:1">دقة الفيديو<select id="expVScale"><option value="2" selected>2x</option><option value="1">1x</option><option value="3">3x</option><option value="4">4x (4K+)</option></select></label>'+
      '</div>'+
      '<div class="row" style="margin-top:8px"><button id="expCancel" class="danger" onclick="PFProduction.cancelExport()">إلغاء تصدير الفيديو الجاري</button></div>'+
      '<div class="muted" id="expStatus">جاهز. تصدير الفيديو يستغرق زمن المشروع الفعلي ('+State.project.duration+' ثانية).</div>'+
      '</div></div>';
  },
  scale(){return +(($('#expScale')&&$('#expScale').value)||2);},
  
async png(){
    try{
      this.status('جارٍ التصدير PNG...');
      const c=await renderToCanvas(State.project,null,this.scale());
      c.toBlob(b=>{if(!b){this.status('فشل التصدير');return;}download(b,fileName('png'));this.status('تم تصدير PNG');},'image/png');
    }catch(e){this.status('خطأ: '+e.message);}
  },
  async jpg(){
    try{
      this.status('جارٍ التصدير JPG...');
      const c=await renderToCanvas(State.project,null,this.scale());
      c.toBlob(b=>{if(!b){this.status('فشل التصدير');return;}download(b,fileName('jpg'));this.status('تم تصدير JPG');},'image/jpeg',0.93);
    }catch(e){this.status('خطأ: '+e.message);}
  },
  json(){download(new Blob([JSON.stringify(State.project,null,2)],{type:'application/json'}),fileName('json'));this.status('تم تصدير JSON');},
  async zip(){
    try{
      this.status('جارٍ تجهيز ZIP...');
      await ensureImages(State.project);
      const enc=new TextEncoder(),files=[],p=State.project;
      files.push({name:'project.json',data:enc.encode(JSON.stringify(p,null,2))});
      const seen=new Set();let i=1;
      const addImg=src=>{
        if(!src||seen.has(src))return;seen.add(src);
        const m=String(src).match(/^data:image\/([a-zA-Z0-9+.-]+)/);
        let ext=m?m[1]:'png';
        if(ext==='jpeg')ext='jpg';if(ext==='svg+xml')ext='svg';
        files.push({name:'images/img_'+i+++'.'+ext,data:dataUrlToU8(src)});
      };
      p.elements.forEach(e=>{if(e.type==='image')addImg(e.src);});
      (p.assets||[]).forEach(a=>{if(a.src)addImg(a.src);});
      (p.assets||[]).filter(a=>a.type==='text').forEach((a,k)=>files.push({name:'assets/note_'+(k+1)+'.txt',data:enc.encode(a.text||'')}));
      files.push({name:'README.txt',data:enc.encode('PrimoFi Creative Studio v2.1\n\n- project.json: افتحه من الاستوديو (زر فتح) أو داخل الحزمة.\n- images/: جميع الصور المضمنة في المشروع.\n- assets/: ملاحظات نصية / كود مصدر مرجعي.\n\nللاستيراد: زر «فتح» واختر project.json أو ملف ZIP المصدّر من الاستوديو (طريقة Store غير المضغوطة).\n')});
      download(makeZip(files),fileName('zip'));
      this.status('تم حفظ ZIP');
    }catch(e){this.status('خطأ: '+e.message);}
  },
  async svg(){
    try{
      this.status('جارٍ التصدير SVG...');
      await ensureImages(State.project);
      const blob=await this.buildSVG();
      download(blob,fileName('svg'));
      this.status('تم تصدير SVG');
    }catch(e){this.status('خطأ: '+e.message);}
  },
  async buildSVG(){
    const p=State.project,W=p.width,H=p.height;
    let n=0,defs='',body='';
    const grads=new Map();
    const addGrad=g=>{
      const key=(g.c1||'')+'|'+(g.c2||'')+'|'+(g.angle||0);
      if(grads.has(key))return grads.get(key);
      const id='g'+(++n);
      const a=(+g.angle||0)*Math.PI/180;
      const x1=r2((1-Math.cos(a))/2),y1=r2((1-Math.sin(a))/2),x2=r2(1-x1),y2=r2(1-y1);
      defs+='<linearGradient id="'+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'"><stop offset="0" stop-color="'+(g.c1||'#092b55')+'"/><stop offset="1" stop-color="'+(g.c2||'#26b5dc')+'"/></linearGradient>';
      grads.set(key,id);return id;
    };
    const addFilter=el=>{
      let chain='',cur='SourceGraphic',need=false;const k=++n;
      if(el.blur&&el.blur.on&&+el.blur.amount>0){chain+='<feGaussianBlur in="'+cur+'" stdDeviation="'+(+el.blur.amount)+'" result="b'+k+'"/>';cur='b'+k;need=true;}
      if(el.shadow&&el.shadow.on){chain+='<feDropShadow in="'+cur+'" dx="'+(+el.shadow.x||0)+'" dy="'+(+el.shadow.y||0)+'" stdDeviation="'+(+el.shadow.blur||0)/2+'" flood-color="'+safeColor(el.shadow.color)+'" flood-opacity="0.55" result="s'+k+'"/>';cur='s'+k;need=true;}
      if(el.glow&&el.glow.on){chain+='<feDropShadow in="'+cur+'" dx="0" dy="0" stdDeviation="'+(+el.glow.size||0)/2+'" flood-color="'+safeColor(el.glow.color)+'" flood-opacity="0.85"/>';need=true;}
      if(!need)return null;
      const id='f'+k;
      defs+='<filter id="'+id+'" x="-60%" y="-60%" width="220%" height="220%">'+chain+'</filter>';
      return id;
    };
    /* raster background */
    const bgc=document.createElement('canvas');
    bgc.width=W*2;bgc.height=H*2;
    const bctx=bgc.getContext('2d');bctx.scale(2,2);
    BG.draw(bctx,W,H,p.bg,null);
    const bgUrl=bgc.toDataURL('image/jpeg',0.92);
    body+='<image x="0" y="0" width="'+W+'" height="'+H+'" href="'+bgUrl+'"/>';

    const mc=document.createElement('canvas').getContext('2d');
    for(const el of p.elements){
      if(el.visible===false)continue;
      const rot=+el.rotation||0,cx=el.x+el.w/2,cy=el.y+el.h/2;
      const op=' opacity="'+clamp(el.opacity==null?1:+el.opacity,0,1)+'"';
      if(el.type==='text'){
        mc.font=cssFont(el);
        try{mc.letterSpacing=(+el.letterSpacing||0)+'px';}catch(e){}
        const lines=wrapLines(mc,String(el.text==null?'':el.text),el.w);
        const size=+el.fontSize||32,lh=(+el.lineHeight||1.25)*size,total=lines.length*lh,y0=el.y+el.h/2-total/2+lh/2;
        const align=el.align||'center';
        const ax=align==='left'?el.x:(align==='right'?el.x+el.w:el.x+el.w/2);
        let anchor='middle';
        if(align==='right')anchor=(el.direction==='ltr')?'end':'start';
        if(align==='left')anchor=(el.direction==='ltr')?'start':'end';
        const fill=(el.grad&&el.grad.on)?('url(#'+addGrad(el.grad)+')'):(el.color||'#092b55');
        const f=addFilter(el);
        let inner='';
        lines.forEach((ln,idx)=>{
          inner+='<text x="'+ax+'" y="'+(y0+idx*lh)+'" text-anchor="'+anchor+'" font-family="'+esc(el.fontFamily||'Tahoma')+'" font-size="'+size+'" font-weight="'+esc(el.fontWeight||'bold')+'" fill="'+fill+'"'+
            (el.stroke&&el.stroke.on?' stroke="'+esc(el.stroke.color||'#092b55')+'" stroke-width="'+(+el.stroke.width||1)+'"':'')+
            ' letter-spacing="'+(+el.letterSpacing||0)+'" direction="'+(el.direction==='ltr'?'ltr':'rtl')+'" dominant-baseline="middle" xml:space="preserve">'+esc(ln)+'</text>';
        });
        body+='<g transform="rotate('+rot+' '+cx+' '+cy+')"'+op+(f?' filter="url(#'+f+')"':'')+'>'+inner+'</g>';
      }else if(el.type==='shape'){
        const fill=(el.grad&&el.grad.on)?('url(#'+addGrad(el.grad)+')'):(el.color||'#26b5dc');
        const f=addFilter(el);
        const strok=(el.stroke&&el.stroke.on)?' stroke="'+esc(el.stroke.color||'#092b55')+'" stroke-width="'+(+el.stroke.width||1)+'"':'';
        let shp='';
        if(el.shape==='circle')shp='<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+(el.w/2)+'" ry="'+(el.h/2)+'" fill="'+fill+'"'+strok+'/>';
        else if(el.shape==='triangle')shp='<polygon points="'+cx+','+el.y+' '+(el.x+el.w)+','+(el.y+el.h)+' '+el.x+','+(el.y+el.h)+'" fill="'+fill+'"'+strok+'/>';
        else if(el.shape==='line'){const lw=Math.min(+el.lineWidth||6,el.h);shp='<rect x="'+el.x+'" y="'+(el.y+el.h/2-lw/2)+'" width="'+el.w+'" height="'+lw+'" rx="'+(lw/2)+'" fill="'+fill+'"/>';}
        else{
          const rad=el.shape==='pill'?Math.min(el.w,el.h)/2:Math.min(+el.radius||0,el.w/2,el.h/2);
          shp='<rect x="'+el.x+'" y="'+el.y+'" width="'+el.w+'" height="'+el.h+'" rx="'+rad+'" fill="'+fill+'"'+strok+'/>';
        }
        body+='<g transform="rotate('+rot+' '+cx+' '+cy+')"'+op+(f?' filter="url(#'+f+')"':'')+'>'+shp+'</g>';
      }else if(el.type==='image'&&el.src){
        const o=getImg(el.src);
        if(!o.loaded||!o.img.naturalWidth)continue;
        const iw=o.img.naturalWidth,ih=o.img.naturalHeight;
        const cover=el.fit==='cover';
        const s=(cover?Math.max(el.w/iw,el.h/ih):Math.min(el.w/iw,el.h/ih))*(+el.zoom||1);
        const dw=iw*s,dh=ih*s;
        const dx=(el.w-dw)/2+(+el.offX||0)*el.w/2;
        const dy=(el.h-dh)/2+(+el.offY||0)*el.h/2;
        const srcX=(-dx)/s,srcY=(-dy)/s,srcW=el.w/s,srcH=el.h/s;
        const clipId='c'+(++n);
        const rad=Math.min(+el.imgRadius||0,el.w/2,el.h/2);
        defs+='<clipPath id="'+clipId+'"><rect x="0" y="0" width="'+el.w+'" height="'+el.h+'" rx="'+rad+'"/></clipPath>';
        const f=addFilter(el);
        const inner='<svg x="0" y="0" width="'+el.w+'" height="'+el.h+'" viewBox="'+srcX+' '+srcY+' '+srcW+' '+srcH+'" preserveAspectRatio="none"><image x="0" y="0" width="'+iw+'" height="'+ih+'" href="'+el.src+'"/></svg>';
        body+='<g transform="translate('+el.x+' '+el.y+') rotate('+rot+' '+(el.w/2)+' '+(el.h/2)+')"'+op+'>'+
          '<g'+(f?' filter="url(#'+f+')"':'')+'><g clip-path="url(#'+clipId+')">'+inner+'</g></g></g>';
      }else if(el.type==='fx'){
        const fc=document.createElement('canvas');
        fc.width=Math.max(1,Math.round(el.w*2));fc.height=Math.max(1,Math.round(el.h*2));
        const fctx=fc.getContext('2d');fctx.scale(2,2);
        try{FX.draw(fctx,{...el,x:0,y:0},0);}catch(e){}
        const url=fc.toDataURL('image/png');
        body+='<image x="'+el.x+'" y="'+el.y+'" width="'+el.w+'" height="'+el.h+'" href="'+url+'" transform="rotate('+rot+' '+cx+' '+cy+')"'+op+'/>';
      }
    }
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(W*2)+'" height="'+(H*2)+'" viewBox="0 0 '+W+' '+H+'"><defs>'+defs+'</defs>'+body+'</svg>';
    return new Blob([svg],{type:'image/svg+xml'});
  },
  async video(){
    try{
      const p=State.project,scale=+(($('#expVScale')&&$('#expVScale').value)||2);await ensureVideosReady(p);
      await ensureImages(p);
      if(!window.MediaRecorder){this.status('المتصفح لا يدعم تسجيل الفيديو (MediaRecorder).');return;}
      const mimes=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'];
      const mime=mimes.find(m=>{try{return MediaRecorder.isTypeSupported(m);}catch(e){return false;}});
      if(!mime){this.status('لا يوجد ترميز فيديو مدعوم في هذا المتصفح.');return;}
      this.status('جارٍ تسجيل الفيديو ('+p.duration+' ثانية) — لا تغلق النافذة...');
      const c=document.createElement('canvas');
      c.width=Math.max(2,Math.round(p.width*scale));c.height=Math.max(2,Math.round(p.height*scale));
      const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      const stream=c.captureStream(30);
      ctx.setTransform(scale,0,0,scale,0,0);
      Scene.draw(ctx,p,0,{});
      const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:Math.min(60e6,Math.round(12e6*scale*scale/4))});
      const chunks=[];
      rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
      const stopped=new Promise(res=>{rec.onstop=res;});
      rec.start();
      try{
        const track=stream.getVideoTracks()[0];
        if(track&&typeof track.requestFrame==='function')track.requestFrame();
      }catch(e){}
      await new Promise(r=>setTimeout(r,120));
      const t0=performance.now();
      const fps=30;
      const frameCount=Math.max(1,Math.ceil(p.duration*fps));
      for(let frame=0;frame<frameCount;frame++){
        if(window.PFProduction&&PFProduction.cancelExportRequested)break;
        const t=Math.min(p.duration,frame/fps);
        ctx.setTransform(scale,0,0,scale,0,0);
        Scene.draw(ctx,p,t,{});
        try{
          const track=stream.getVideoTracks()[0];
          if(track&&typeof track.requestFrame==='function')track.requestFrame();
        }catch(e){}
        await new Promise(r=>setTimeout(r,1000/fps));
      }
      if(window.PFProduction&&PFProduction.cancelExportRequested){
        PFProduction.cancelExportRequested=false;
        rec.stop();
        await stopped;
        stream.getTracks().forEach(track=>track.stop());
        this.status('تم إلغاء تصدير الفيديو.');
        return;
      }
      ctx.setTransform(scale,0,0,scale,0,0);
      Scene.draw(ctx,p,p.duration,{});
      await new Promise(r=>setTimeout(r,180));
      rec.stop();
      await stopped;
      const blob=new Blob(chunks,{type:mime});
      const ext=mime.indexOf('mp4')>=0?'mp4':'webm';
      download(blob,fileName(ext));
      this.status('تم تسجيل الفيديو ('+ext.toUpperCase()+'). ملاحظة: WebM مدعوم على Facebook/Reels، وMP4 يُسجَّل فقط حيث يدعمه المتصفح.');
    }catch(e){this.status('خطأ: '+e.message);}
  }
}; window.Exporter=Exporter;

