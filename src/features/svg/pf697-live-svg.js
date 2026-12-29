
/* ============================================================
   PF697 — Live SVG Adapter (غير هادم)
   يفكك SVG الملصق من أي AI إلى أشكال كانفس حقيقية ويعيد رسمها
   مباشرة كل إطار بأي دقة، مع حركات حية تلقائية:
   - خطوط تُرسم تدريجيًا (stroke-dashoffset) ونقاط الرسم البياني تظهر مع وصول الخط
   - إبرة العداد تدور حول مركزها مع الزمن
   - الخطوط المتقطعة تسري (إشارة متدفقة) والموجات تتمدد بالتناوب
   - أي قيم {{t}} {{p}} {{sin}} {{gauge}} {{unit}} تُستبدل عدديًا قبل الرسم
   الرسومات غير المدعومة (filters/gradients معقدة/paths منحنية) ترجع للطريقة القديمة.
   ============================================================ */
(function pf697LiveSvg(){
  'use strict';
  if(window.__PF697_LIVE__)return;
  window.__PF697_LIVE__=true;

  var TAU=Math.PI*2;
  function clamp697(v,a,b){return v<a?a:(v>b?b:v);}
  function num697(v,d){var n=+v;return isFinite(n)?n:d;}
  function hash697(str){var h=2166136261;str=String(str||'');for(var i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
  function rgba697(hex,a){
    if(typeof hex!=='string')return 'rgba(0,0,0,'+a+')';
    hex=hex.trim();
    var m=hex.match(/^#([0-9a-f]{6})$/i);
    if(m){var n=parseInt(m[1],16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';}
    m=hex.match(/^#([0-9a-f]{3})$/i);
    if(m){var s=m[1];return 'rgba('+parseInt(s[0]+s[0],16)+','+parseInt(s[1]+s[1],16)+','+parseInt(s[2]+s[2],16)+','+a+')';}
    m=hex.match(/^rgba?\(([^)]+)\)$/i);
    if(m){var parts=m[1].split(',').map(function(x){return parseFloat(x);});return 'rgba('+(parts[0]||0)+','+(parts[1]||0)+','+(parts[2]||0)+','+a+')';}
    var named={white:'#ffffff',black:'#000000',red:'#ff0000',green:'#008000',blue:'#0000ff',transparent:'rgba(0,0,0,0)'};
    if(named[hex])return rgba697(named[hex],a);
    return hex;
  }

  /* ---------- تحليل المسار إلى نقاط متعددة الخطوط ---------- */
  function tokenizePath(d){
    return String(d||'').match(/[AaCcHhLlMmQqSsTtVvZz]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi)||[];
  }
  function parsePath(d){
    var toks=tokenizePath(d),i=0,polys=[],cur=[],x=0,y=0,sx=0,sy=0,cmd='';
    function isCmd(t){return /^[A-Za-z]$/.test(t);}
    function nxt(){return i<toks.length?parseFloat(toks[i++]):0;}
    function has(){return i<toks.length&&!isCmd(toks[i]);}
    function flush(closeIt){
      if(cur.length){if(closeIt&&cur.length>1){var f=cur[0],l=cur[cur.length-1];if(Math.abs(f.x-l.x)>0.01||Math.abs(f.y-l.y)>0.01)cur.push({x:f.x,y:f.y});}polys.push(cur);cur=[];}
    }
    function lineTo(nx,ny){
      var dx=nx-x,dy=ny-y,dist=Math.hypot(dx,dy),steps=Math.max(1,Math.min(48,Math.ceil(dist/6)));
      for(var s2=1;s2<=steps;s2++)cur.push({x:x+dx*s2/steps,y:y+dy*s2/steps});
      x=nx;y=ny;
    }
    function quadTo(cx,cy,nx,ny){
      var x0=x,y0=y;
      for(var s2=1;s2<=24;s2++){var t=s2/24,u=1-t;cur.push({x:u*u*x0+2*u*t*cx+t*t*nx,y:u*u*y0+2*u*t*cy+t*t*ny});}
      x=nx;y=ny;
    }
    function cubicTo(c1x,c1y,c2x,c2y,nx,ny){
      var x0=x,y0=y;
      for(var s2=1;s2<=28;s2++){var t=s2/28,u=1-t;cur.push({x:u*u*u*x0+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*nx,y:u*u*u*y0+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*ny});}
      x=nx;y=ny;
    }
    function arcTo(rx,ry,rot,laf,sf,nx,ny){
      rx=Math.abs(rx);ry=Math.abs(ry);
      var dx=(x-nx)/2,dy=(y-ny)/2;
      var phi=rot*Math.PI/180,cosP=Math.cos(phi),sinP=Math.sin(phi);
      var x1p=cosP*dx+sinP*dy,y1p=-sinP*dx+cosP*dy;
      var lam=(x1p*x1p)/(rx*rx)+(y1p*y1p)/(ry*ry);
      if(lam>1){var sq=Math.sqrt(lam);rx*=sq;ry*=sq;}
      var num2=rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p,den=rx*rx*y1p*y1p+ry*ry*x1p*x1p;
      var co=den>0?Math.sqrt(Math.max(0,num2/den)):0;
      if((laf!==0)===(sf!==0))co=-co;
      var cxp=co*rx*y1p/ry,cyp=-co*ry*x1p/rx;
      var ccx=cosP*cxp-sinP*cyp+(x+nx)/2,ccy=sinP*cxp+cosP*cyp+(y+ny)/2;
      function ang(ux,uy,vx,vy){var d=(ux*vx+uy*vy)/Math.max(0.0001,Math.hypot(ux,uy)*Math.hypot(vx,vy));var a=Math.acos(clamp697(d,-1,1));if(ux*vy-uy*vx<0)a=-a;return a;}
      var th1=ang(1,0,(x1p-cxp)/rx,(y1p-cyp)/ry);
      var dth=ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry);
      if(!sf&&dth>0)dth-=TAU;
      if(sf&&dth<0)dth+=TAU;
      var steps=Math.max(2,Math.min(64,Math.ceil(Math.abs(dth)/0.15)));
      for(var s2=1;s2<=steps;s2++){
        var th=th1+dth*s2/steps,px=Math.cos(th)*rx,py=Math.sin(th)*ry;
        cur.push({x:cosP*px-sinP*py+ccx,y:sinP*px+cosP*py+ccy});
      }
      x=nx;y=ny;
    }
    while(i<toks.length){
      var tk=toks[i];
      if(isCmd(tk)){cmd=tk;i++;if(cmd==='Z'||cmd==='z'){flush(true);x=sx;y=sy;continue;}}
      var rel=cmd===cmd.toLowerCase(),C=cmd.toUpperCase();
      if(C==='M'){
        flush(false);
        var mx=nxt(),my=nxt();if(rel){mx+=x;my+=y;}
        x=mx;y=my;sx=x;sy=y;cur.push({x:x,y:y});
        cmd=rel?'l':'L';C=cmd.toUpperCase();
        while(has()){var nx2=nxt(),ny2=nxt();if(rel){nx2+=x;ny2+=y;}lineTo(nx2,ny2);}
      }else if(C==='L'){
        while(has()){var nx3=nxt(),ny3=nxt();if(rel){nx3+=x;ny3+=y;}lineTo(nx3,ny3);}
      }else if(C==='H'){
        while(has()){var nx4=nxt();if(rel)nx4+=x;lineTo(nx4,y);}
      }else if(C==='V'){
        while(has()){var ny4=nxt();if(rel)ny4+=y;lineTo(x,ny4);}
      }else if(C==='C'){
        while(has()){var a1=nxt(),a2=nxt(),a3=nxt(),a4=nxt(),a5=nxt(),a6=nxt();if(rel){a1+=x;a2+=y;a3+=x;a4+=y;a5+=x;a6+=y;}cubicTo(a1,a2,a3,a4,a5,a6);}
      }else if(C==='S'){
        while(has()){var b3=nxt(),b4=nxt(),b5=nxt(),b6=nxt();if(rel){b3+=x;b4+=y;b5+=x;b6+=y;}cubicTo(x,y,b3,b4,b5,b6);}
      }else if(C==='Q'){
        while(has()){var c1=nxt(),c2=nxt(),c3=nxt(),c4=nxt();if(rel){c1+=x;c2+=y;c3+=x;c4+=y;}quadTo(c1,c2,c3,c4);}
      }else if(C==='T'){
        while(has()){var c5=nxt(),c6=nxt();if(rel){c5+=x;c6+=y;}quadTo(x,y,c5,c6);}
      }else if(C==='A'){
        while(has()){var r1=nxt(),r2=nxt(),r3=nxt(),r4=nxt(),r5=nxt(),r6=nxt(),r7=nxt();if(rel){r6+=x;r7+=y;}arcTo(r1,r2,r3,r4,r5,r6,r7);}
      }else{i++;}
    }
    flush(false);
    return polys.filter(function(poly){return poly.length>1;});
  }

  /* ---------- أنماط الألوان ---------- */
  function parseColor(v,def){
    if(v==null||v==='')return def;
    v=String(v).trim();
    if(v==='none')return 'none';
    return v;
  }
  function styleOf(node,inh){
    inh=inh||{};
    function pick(name){var v=node.getAttribute(name);if(v!=null&&v!=='')return v;return inh[name];}
    var fill=parseColor(pick('fill'),null);
    var stroke=parseColor(pick('stroke'),null);
    var op=num697(pick('opacity'),1);
    var fo=num697(pick('fill-opacity'),op);
    var so=num697(pick('stroke-opacity'),op);
    var sw=num697(pick('stroke-width'),1);
    var dash=pick('stroke-dasharray')||'';
    var linecap=pick('stroke-linecap')||'butt';
    var linejoin=pick('stroke-linejoin')||'miter';
    if(fill==null)fill='#000000';
    return {fill:fill,stroke:stroke,sw:sw,fo:fo,so:so,dash:dash,linecap:linecap,linejoin:linejoin};
  }
  function inhOf(node,inh){
    var o={};inh=inh||{};
    for(var k in inh)o[k]=inh[k];
    ['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','fill-opacity','stroke-opacity','font-size','font-weight','font-family','text-anchor'].forEach(function(n){var v=node.getAttribute(n);if(v!=null&&v!=='')o[n]=v;});
    return o;
  }

  /* ---------- تفكيك SVG إلى قائمة أوامر رسم ---------- */
  function parseSvg(svgText){
    var clean=String(svgText||'');
    clean=clean.replace(/\{\{(t|p|sin|gauge|unit)\}\}/gi,'0');
    var doc=null;
    try{
      var parser=new DOMParser();
      doc=parser.parseFromString(clean,'image/svg+xml');
    }catch(e){return null;}
    if(!doc)return null;
    var root=doc.querySelector('svg');
    if(!root||doc.querySelector('parsererror'))return null;
    var vb=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(function(v){return parseFloat(v);});
    var vw=num697(root.getAttribute('width'),0),vh=num697(root.getAttribute('height'),0);
    var vx=0,vy=0;
    if(vb.length===4&&vb.every(isFinite)){vx=vb[0];vy=vb[1];vw=vb[2];vh=vb[3];}
    if(!(vw>0&&vh>0))return null;
    if(doc.querySelector('filter,foreignObject,script,image,pattern,marker'))return null;

    var defs={};
    var defsNode=root.querySelector('defs');
    if(defsNode){
      var grads=defsNode.querySelectorAll('linearGradient,radialGradient');
      for(var gi=0;gi<grads.length;gi++){
        var g=grads[gi],id=g.getAttribute('id');
        if(!id)continue;
        var stops=[];
        var st=g.querySelectorAll('stop');
        for(var si=0;si<st.length;si++){
          var off=st[si].getAttribute('offset');
          var o=off==null?si/Math.max(1,st.length-1):(String(off).indexOf('%')>=0?parseFloat(off)/100:num697(off,0));
          var col=st[si].getAttribute('stop-color')||'#888888';
          var so2=num697(st[si].getAttribute('stop-opacity'),1);
          stops.push({o:clamp697(o,0,1),c:col,a:so2});
        }
        stops.sort(function(a,b){return a.o-b.o;});
        defs[id]={type:g.tagName.toLowerCase(),x1:num697(g.getAttribute('x1'),0),y1:num697(g.getAttribute('y1'),0),x2:num697(g.getAttribute('x2'),1),y2:num697(g.getAttribute('y2'),1),cx:num697(g.getAttribute('cx'),0.5),cy:num697(g.getAttribute('cy'),0.5),r:num697(g.getAttribute('r'),0.5),stops:stops};
      }
    }

    var shapes=[],order=0;
    function addShape(kind,geom,node,inh){
      shapes.push({kind:kind,geom:geom,style:styleOf(node,inh),order:order++,raw:node});
    }
    function walk(node,matrix,inh){
      var children=node.children||[];
      for(var ci=0;ci<children.length;ci++){
        var ch=children[ci],tag=(ch.tagName||'').toLowerCase();
        if(tag==='defs'||tag==='title'||tag==='desc'||tag==='metadata')continue;
        var inh2=inhOf(ch,inh||{});
        var m=matrix.slice();
        var tr=ch.getAttribute('transform');
        if(tr)m=applyTransform(m,tr);
        if(tag==='g'){walk(ch,m,inh2);continue;}
        if(tag==='circle'){
          addShape('circle',{cx:num697(ch.getAttribute('cx'),0),cy:num697(ch.getAttribute('cy'),0),r:num697(ch.getAttribute('r'),0)},ch,inh2);
          shapes[shapes.length-1].matrix=m;
        }else if(tag==='ellipse'){
          addShape('ellipse',{cx:num697(ch.getAttribute('cx'),0),cy:num697(ch.getAttribute('cy'),0),rx:num697(ch.getAttribute('rx'),0),ry:num697(ch.getAttribute('ry'),0)},ch,inh2);
          shapes[shapes.length-1].matrix=m;
        }else if(tag==='rect'){
          addShape('rect',{x:num697(ch.getAttribute('x'),0),y:num697(ch.getAttribute('y'),0),w:num697(ch.getAttribute('width'),0),h:num697(ch.getAttribute('height'),0),rx:num697(ch.getAttribute('rx'),num697(ch.getAttribute('ry'),0))},ch,inh2);
          shapes[shapes.length-1].matrix=m;
        }else if(tag==='line'){
          addShape('poly',{polys:[[{x:num697(ch.getAttribute('x1'),0),y:num697(ch.getAttribute('y1'),0)},{x:num697(ch.getAttribute('x2'),0),y:num697(ch.getAttribute('y2'),0)}]],closed:false},ch,inh2);
          shapes[shapes.length-1].matrix=m;
        }else if(tag==='polyline'||tag==='polygon'){
          var pts=(ch.getAttribute('points')||'').trim().split(/[\s,]+/).filter(function(v){return v!=='';}).map(function(v){return parseFloat(v);});
          var poly=[];
          for(var pi=0;pi+1<pts.length;pi+=2)poly.push({x:pts[pi],y:pts[pi+1]});
          if(poly.length>1){
            addShape('poly',{polys:[poly],closed:tag==='polygon'},ch,inh2);
            shapes[shapes.length-1].matrix=m;
          }
        }else if(tag==='path'){
          var polys=parsePath(ch.getAttribute('d')||'');
          if(polys.length){
            addShape('poly',{polys:polys,closed:false},ch,inh2);
            shapes[shapes.length-1].matrix=m;
          }
        }else if(tag==='text'){
          var txt=(ch.textContent||'').trim();
          if(txt){
            addShape('text',{x:num697(ch.getAttribute('x'),0),y:num697(ch.getAttribute('y'),0),anchor:inh2['text-anchor']||'start',text:txt,size:num697(inh2['font-size'],16),weight:inh2['font-weight']||'bold',family:inh2['font-family']||'Arial'},ch,inh2);
            shapes[shapes.length-1].matrix=m;
          }
        }
      }
    }
    walk(root,[1,0,0,1,0,0]);
    if(!shapes.length)return null;
    return {vw:vw,vh:vh,vx:vx,vy:vy,shapes:shapes,defs:defs};
  }

  function applyTransform(m,tr){
    var out=m.slice();
    var re=/(translate|scale|rotate|matrix)\s*\(([^)]*)\)/gi,mm;
    while((mm=re.exec(tr))){
      var name=mm[1].toLowerCase(),vals=mm[2].trim().split(/[\s,]+/).map(function(v){return parseFloat(v);});
      var t=null;
      if(name==='translate')t=[1,0,0,1,vals[0]||0,vals[1]||0];
      else if(name==='scale')t=[vals[0]||1,0,0,vals.length>1?vals[1]:vals[0]||1,0,0];
      else if(name==='rotate'){
        var ang=(vals[0]||0)*Math.PI/180,c=Math.cos(ang),s=Math.sin(ang);
        t=[c,s,-s,c,0,0];
        if(vals.length>2){var cx0=vals[1],cy0=vals[2];t=[c,s,-s,c,cx0-(c*cx0-s*cy0),cy0-(s*cx0+c*cy0)];}
      }else if(name==='matrix'&&vals.length>=6)t=vals.slice(0,6);
      if(t)out=mulM(out,t);
    }
    return out;
  }
  function mulM(a,b){
    return [
      a[0]*b[0]+a[2]*b[1],
      a[1]*b[0]+a[3]*b[1],
      a[0]*b[2]+a[2]*b[3],
      a[1]*b[2]+a[3]*b[3],
      a[0]*b[4]+a[2]*b[5]+a[4],
      a[1]*b[4]+a[3]*b[5]+a[5]
    ];
  }
  function xf(m,x,y){return {x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]};}

  /* ---------- ألوان التدرجات ---------- */
  function resolveFill(ctx,fillVal,geom,defs,alphaMul){
    if(fillVal==null)return null;
    var s=String(fillVal);
    var m=s.match(/url\(#([^)]+)\)/);
    if(m&&defs[m[1]]){
      var g=defs[m[1]];
      if(!g.stops.length)return '#888888';
      var gr=null;
      if(g.type==='radialgradient'){
        gr=ctx.createRadialGradient(g.cx,g.cy,0,g.cx,g.cy,Math.max(0.01,g.r));
      }else{
        gr=ctx.createLinearGradient(g.x1,g.y1,g.x2,g.y2);
      }
      g.stops.forEach(function(st){try{gr.addColorStop(st.o,rgba697(st.c,st.a*alphaMul));}catch(e){}});
      return gr;
    }
    if(m)return '#888888';
    return rgba697(s,alphaMul);
  }

  /* ---------- طول الخطوط للرسم التدريجي ---------- */
  function polyLength(poly){
    var L=0;
    for(var i=1;i<poly.length;i++)L+=Math.hypot(poly[i].x-poly[i-1].x,poly[i].y-poly[i-1].y);
    return L;
  }
  function partialPoly(poly,frac){
    if(frac>=1)return poly;
    var total=polyLength(poly),target=total*frac,out=[poly[0]];
    var acc=0;
    for(var i=1;i<poly.length;i++){
      var seg=Math.hypot(poly[i].x-poly[i-1].x,poly[i].y-poly[i-1].y);
      if(acc+seg>=target){
        var t=seg>0?(target-acc)/seg:0;
        out.push({x:poly[i-1].x+(poly[i].x-poly[i-1].x)*t,y:poly[i-1].y+(poly[i].y-poly[i-1].y)*t});
        break;
      }
      out.push(poly[i]);acc+=seg;
    }
    return out;
  }

  /* ---------- تصنيف الحركة ---------- */
  function classify(parsed){
    var shapes=parsed.shapes;
    var kinds={};
    shapes.forEach(function(sh){kinds[sh.kind]=(kinds[sh.kind]||0)+1;});
    var isChart=false;
    var polys=shapes.filter(function(sh){return sh.kind==='poly';});
    if(polys.length){
      var totalPts=0;polys.forEach(function(sh){if(sh.geom.closed)return;sh.geom.polys.forEach(function(p){totalPts+=p.length;});});
      if(totalPts>=6)isChart=true;
    }
    var hasArc=false,hasNeedle=false;
    shapes.forEach(function(sh){
      if(sh.kind==='poly'){
        sh.geom.polys.forEach(function(poly){
          for(var i=1;i<poly.length;i++){
            var a=poly[i-1],b=poly[i];
            if(Math.abs(a.x-b.x)<2&&Math.abs(a.y-b.y)>20)hasNeedle=true;
          }
        });
      }
    });
    shapes.forEach(function(sh){
      if(sh.kind==='poly'&&sh.style.stroke&&(!sh.style.fill||sh.style.fill==='none')){
        sh.geom.polys.forEach(function(poly){
          if(poly.length>12){
            var xs=poly.map(function(p){return p.x;}),ys=poly.map(function(p){return p.y;});
            var w=Math.max.apply(null,xs)-Math.min.apply(null,xs);
            var h=Math.max.apply(null,ys)-Math.min.apply(null,ys);
            if(w>30&&h>15)hasArc=true;
          }
        });
      }
    });
    var isGauge=hasArc&&(hasNeedle||kinds.text>0);
    return {isChart:isChart&&!isGauge,isGauge:isGauge};
  }

  /* ---------- الرسم الحي ---------- */
  function drawParsed(ctx,parsed,el,t,opts){
    opts=opts||{};
    var vw=parsed.vw,vh=parsed.vh;
    var w=Math.max(1,+el.w||vw),h=Math.max(1,+el.h||vh);
    var sx=w/vw,sy=h/vh,s=Math.min(sx,sy);
    var ox=(w-vw*s)/2,oy=(h-vh*s)/2;
    var tt=Math.max(0,(+t||0)-(+el.start||0));
    var speed=+el.speed||1;
    var dyn=tt*speed;
    var cls=parsed._cls||(parsed._cls=classify(parsed));
    var shapes=parsed.shapes;

    ctx.save();
    ctx.translate(+el.x||0,+el.y||0);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    ctx.translate(ox,oy);ctx.scale(s,s);
    ctx.translate(-parsed.vx,-parsed.vy);

    var totalPolys=0;
    shapes.forEach(function(sh){if(sh.kind==='poly')totalPolys+=sh.geom.polys.length;});
    var polyIdx=0;

    function strokePaintFor(sh,alphaMul){
      if(!sh.style.stroke)return null;
      return resolveFill(ctx,sh.style.stroke,sh.geom,parsed.defs,alphaMul);
    }
    function fillPaintFor(sh,alphaMul){
      if(!sh.style.fill||sh.style.fill==='none')return null;
      return resolveFill(ctx,sh.style.fill,sh.geom,parsed.defs,alphaMul);
    }

    shapes.forEach(function(sh,si){
      var m=sh.matrix||[1,0,0,1,0,0];
      var st=sh.style;
      ctx.save();
      ctx.lineWidth=Math.max(0.5,st.sw/Math.max(0.2,s));
      ctx.lineCap=st.linecap||'butt';
      ctx.lineJoin=st.linejoin||'miter';
      ctx.globalAlpha=1;

      function tracePoly(poly,closeIt){
        ctx.beginPath();
        poly.forEach(function(pt,pi){
          var p2=xf(m,pt.x,pt.y);
          if(pi===0)ctx.moveTo(p2.x,p2.y);else ctx.lineTo(p2.x,p2.y);
        });
        if(closeIt)ctx.closePath();
      }

      if(sh.kind==='circle'||sh.kind==='ellipse'){
        var c=xf(m,sh.geom.cx,sh.geom.cy);
        var sc=Math.hypot(m[0],m[1])||1;
        var rx=(sh.kind==='circle'?sh.geom.r:sh.geom.rx)*sc;
        var ry=(sh.kind==='circle'?sh.geom.r:sh.geom.ry)*sc;
        var fp=fillPaintFor(sh,st.fo);
        var sp2=strokePaintFor(sh,st.so);
        ctx.beginPath();ctx.ellipse(c.x,c.y,Math.max(0.1,rx),Math.max(0.1,ry),0,0,TAU);
        if(fp){ctx.fillStyle=fp;ctx.fill();}
        if(sp2){ctx.strokeStyle=sp2;ctx.stroke();}
      }else if(sh.kind==='rect'){
        var g=sh.geom;
        var corners=[xf(m,g.x,g.y),xf(m,g.x+g.w,g.y),xf(m,g.x+g.w,g.y+g.h),xf(m,g.x,g.y+g.h)];
        var fp2=fillPaintFor(sh,st.fo);
        var sp3=strokePaintFor(sh,st.so);
        ctx.beginPath();
        corners.forEach(function(p2,pi){if(pi===0)ctx.moveTo(p2.x,p2.y);else ctx.lineTo(p2.x,p2.y);});
        ctx.closePath();
        if(fp2){ctx.fillStyle=fp2;ctx.fill();}
        if(sp3){ctx.strokeStyle=sp3;ctx.stroke();}
      }else if(sh.kind==='text'){
        var tp=xf(m,sh.geom.x,sh.geom.y);
        var fp3=fillPaintFor(sh,st.fo)||'#000000';
        ctx.fillStyle=fp3;
        ctx.font=(sh.geom.weight==='bold'?'700 ':'400 ')+sh.geom.size+'px '+(sh.geom.family||'Arial')+', Arial, sans-serif';
        ctx.textAlign=sh.geom.anchor==='middle'?'center':(sh.geom.anchor==='end'?'right':'left');
        ctx.textBaseline='alphabetic';
        ctx.fillText(sh.geom.text,tp.x,tp.y);
      }else if(sh.kind==='poly'){
        var polys=sh.geom.polys;
        var isStrokeOnly=!st.fill||st.fill==='none';
        var isDash=st.dash&&st.dash.trim()&&st.dash.trim()!=='none';

        polys.forEach(function(poly,pi){
          var myIdx=polyIdx++;
          var L=polyLength(poly);

          if(isDash&&isStrokeOnly&&!sh.geom.closed){
            /* إشارة متدفقة: إزاحة الخط المتقطع مع الزمن */
            var sp4=strokePaintFor(sh,st.so);
            if(sp4){
              ctx.save();
              ctx.strokeStyle=sp4;
              var dashVals=st.dash.split(/[\s,]+/).map(function(v){return parseFloat(v);}).filter(function(v){return isFinite(v)&&v>0;});
              if(dashVals.length===1)dashVals.push(dashVals[0]);
              if(dashVals.length){
                ctx.setLineDash(dashVals);
                var period=dashVals.reduce(function(a,b){return a+b;},0);
                ctx.lineDashOffset=-((dyn*36)%period);
              }
              tracePoly(poly,false);
              ctx.stroke();
              ctx.restore();
            }
            return;
          }

          if(cls.isChart&&isStrokeOnly&&!isDash&&!sh.geom.closed){
            /* رسم بياني: يظهر تدريجيًا مع الزمن، والنقاط عند الوصول */
            var frac=clamp697((dyn*0.35)-pi*0.06,0,1);
            if(frac<=0)return;
            var sp5=strokePaintFor(sh,st.so);
            var part=partialPoly(poly,frac);
            if(sp5){
              ctx.save();ctx.strokeStyle=sp5;
              tracePoly(part,false);ctx.stroke();ctx.restore();
            }
            if(frac<1&&part.length>1){
              var lastP=part[part.length-1];
              var lp=xf(m,lastP.x,lastP.y);
              ctx.save();ctx.beginPath();ctx.arc(lp.x,lp.y,Math.max(2,4/Math.max(0.2,s)),0,TAU);
              ctx.fillStyle=sp5||'#1f8ac0';ctx.fill();ctx.restore();
            }
            /* نقاط على الخط عند وصول الرسم إليها */
            if(L>0){
              var upto=frac*L,acc2=0;
              for(var qi=1;qi<poly.length;qi++){
                var seg2=Math.hypot(poly[qi].x-poly[qi-1].x,poly[qi].y-poly[qi-1].y);
                acc2+=seg2;
                if(acc2<=upto&&seg2>0){
                  var pp=xf(m,poly[qi].x,poly[qi].y);
                  ctx.save();ctx.beginPath();ctx.arc(pp.x,pp.y,Math.max(1.5,3/Math.max(0.2,s)),0,TAU);
                  ctx.fillStyle=sp5||'#1f8ac0';ctx.fill();ctx.restore();
                }
              }
            }
            return;
          }

          if(cls.isGauge&&poly.length>=2){
            /* إبرة العداد: خط عمودي طويل يدور حول قاعدته */
            var x0=poly[0].x,y0=poly[0].y,x1=poly[poly.length-1].x,y1=poly[poly.length-1].y;
            var isNeedle=Math.abs(x0-x1)<3&&Math.abs(y0-y1)>25;
            if(isNeedle){
              var ang2=(-70+55*(0.5+0.5*Math.sin(dyn*1.7)))*Math.PI/180;
              var len=Math.hypot(x1-x0,y1-y0);
              var base=xf(m,x0,y0);
              var tip={x:x0+Math.sin(ang2)*len,y:y0-Math.cos(ang2)*len};
              var tipT=xf(m,tip.x,tip.y);
              var sp6=strokePaintFor(sh,st.so);
              if(sp6){
                ctx.save();ctx.strokeStyle=sp6;
                ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(tipT.x,tipT.y);ctx.stroke();ctx.restore();
              }
              var fp6=fillPaintFor(sh,st.fo);
              if(fp6){
                ctx.save();ctx.fillStyle=fp6;
                ctx.beginPath();ctx.arc(base.x,base.y,Math.max(2,5/Math.max(0.2,s)),0,TAU);ctx.fill();ctx.restore();
              }
              return;
            }
          }

          /* رسم عادي */
          var fp7=fillPaintFor(sh,st.fo);
          var sp7=strokePaintFor(sh,st.so);
          tracePoly(poly,sh.geom.closed);
          if(fp7){ctx.fillStyle=fp7;ctx.fill();}
          if(sp7){ctx.strokeStyle=sp7;ctx.stroke();}
        });
      }
      ctx.restore();
    });

    ctx.restore();
  }

  /* ---------- محول القيم الديناميكية ---------- */
  function substitute(svgText,el,t){
    var dyn=Math.max(0,(+t||0)-(+el.start||0))*(+el.speed||1);
    return String(svgText||'')
      .replace(/\{\{t\}\}/gi,String(dyn.toFixed(3)))
      .replace(/\{\{p\}\}/gi,String((((dyn%1)+1)%1).toFixed(4)))
      .replace(/\{\{sin\}\}/gi,String(Math.sin(dyn*2.4).toFixed(3)))
      .replace(/\{\{gauge\}\}/gi,String(el.gaugeText||''))
      .replace(/\{\{unit\}\}/gi,String(el.gaugeUnit||''));
  }

  /* ---------- كاش التحليل ---------- */
  var cache=new Map();
  function getParsed(svgText,el,t){
    var sub=substitute(svgText,el,t);
    var dynamic=/\{\{(t|p|sin|gauge|unit)\}\}/i.test(String(svgText||''));
    if(dynamic){return parseSvg(sub);}
    var key=hash697(sub);
    var hit=cache.get(key);
    if(hit)return hit;
    var parsed=parseSvg(sub);
    if(parsed){
      parsed._cls=classify(parsed);
      if(cache.size>24){var first=cache.keys().next().value;cache.delete(first);}
      cache.set(key,parsed);
    }
    return parsed;
  }

  /* ---------- الربط فوق FX دون لمس النواة ---------- */
  function install(){
    try{
      if(typeof FX==='undefined'||!FX.draw||FX._pf697)return false;
      var prev=FX.draw.bind(FX);
      FX.draw=function(ctx,el,t){
        if(el&&el.animSvg&&el.fx==='svgOnly'){
          try{
            var parsed=getParsed(String(el.animSvg),el,t);
            if(parsed){drawParsed(ctx,parsed,el,t);return;}
          }catch(e){/* رجوع تلقائي للطريقة القديمة */}
        }
        return prev(ctx,el,t);
      };
      FX._pf697=true;
      try{FX.list.svgOnly='رسم SVG حي (أشكال حقيقية متحركة)';}catch(e){}
      return true;
    }catch(e){return false;}
  }
  if(!install()){
    var tries=0;
    var iv=setInterval(function(){
      tries++;
      if(install()||tries>40)clearInterval(iv);
    },250);
  }

  window.PF697={
    parse:parseSvg,
    drawParsed:drawParsed,
    getParsed:getParsed,
    classify:classify,
    substitute:substitute,
    _cache:cache
  };
  console.info('[PF697] Live SVG adapter ready (non-destructive).');
})();
