
(function primofiMotionV6() {
  if (window.__PRIMOFI_V63__ === true) return;
  if (typeof State === 'undefined' || !State.project) {
    if (!window.__PRIMOFI_V63_RETRY__) {
      window.__PRIMOFI_V63_RETRY__ = true;
      setTimeout(function() {
        window.__PRIMOFI_V63_RETRY__ = false;
        primofiMotionV6();
      }, 800);
    }
    return;
  }
  window.__PRIMOFI_V63__ = true;

  function log() {
    var a = Array.prototype.slice.call(arguments);
    a.unshift('[PF63]');
    console.log.apply(console, a);
  }
  function toast(m) {
    if (typeof window.toast === 'function') { try { window.toast(m); return; } catch(e){} }
    log('toast:', m);
  }
  function snap() {
    if (typeof History !== 'undefined' && History.snap) {
      try { History.snap(true); } catch(e){}
    }
  }
  function currentElements() {
    var p = State.project;
    if (!p) return [];
    if (p.scenes && p.scenes.length) {
      var sc = getActiveScene();
      if (sc) return sc.elements || [];
      return p.scenes[0].elements || [];
    }
    return p.elements || [];
  }
  function getActiveScene() {
    var p = State.project;
    if (!p || !p.scenes || !p.scenes.length) return null;
    if (p.activeScene) {
      var f = p.scenes.filter(function(s){ return s.id === p.activeScene; })[0];
      if (f) return f;
    }
    return p.scenes[0];
  }
  function totalDuration() {
    var p = State.project;
    if (!p) return 5;
    if (p.scenes && p.scenes.length) {
      return p.scenes.reduce(function(s, sc){ return s + (+sc.duration || 0); }, 0);
    }
    return +p.duration || 5;
  }
  function getEl(id) {
    var els = currentElements();
    return els.filter(function(e){ return e.id === id; })[0] || null;
  }
  function refresh() {
    try { if (typeof Renderer !== 'undefined' && Renderer.render) Renderer.render(); } catch(e){}
    try { if (typeof Overlay !== 'undefined' && Overlay.update) Overlay.update(); } catch(e){}
  }
  function refreshGeom() {
    refresh();
    try { if (typeof Inspector !== 'undefined' && Inspector.syncGeometry) Inspector.syncGeometry(); } catch(e){}
  }
  function refreshAll() {
    try { if (typeof Render !== 'undefined' && Render.all) Render.all(); } catch(e){}
  }

  /* ========== 1) SCENES ========== */
  function ensureScenes() {
    var p = State.project;
    if (!p) return;
    if (Array.isArray(p.scenes) && p.scenes.length) {
      p.version = 3;
      if (!p.activeScene) p.activeScene = p.scenes[0].id;
      p.elements = p.scenes[0].elements || [];
      p.duration = Math.max(+p.duration||1,totalDuration(),(window.PF69ContentEnd?window.PF69ContentEnd():0));
      return;
    }
    var dur = +p.duration || 5;
    var bg = p.bg || { type: 'gradient', c1: '#ffffff', c2: '#eaf6fc' };
    var sc = {
      id: 'sc_' + Date.now(),
      name: 'المشهد 1',
      duration: dur,
      bg: JSON.parse(JSON.stringify(bg)),
      elements: Array.isArray(p.elements) ? p.elements : []
    };
    p.scenes = [sc];
    p.transitions = p.transitions || [];
    p.activeScene = sc.id;
    p.elements = sc.elements;
    p.version = 3;
    log('Migrated to scenes');
  }
  ensureScenes();


  /* PFV19: رسم عنصر فيديو داخل أغلفة المشاهد (getVideoObj قد لا تكون في نطاق النواة) */
  function pfDrawVideoEl(ctx, el, localT){
    try{
      if(!el||el.type!=='video'||!el.src)return;
      var vo=null;
      try{ if(typeof getVideoObj==='function') vo=getVideoObj(el.src); }catch(eG){}
      if(!vo){
        var cache=window.__pfVideoCacheCore||(window.__pfVideoCacheCore={});
        vo=cache[el.src];
        if(!vo){
          var nv=document.createElement('video');
          nv.muted=true;nv.playsInline=true;nv.preload='auto';nv.loop=true;nv.src=el.src;
          vo={video:nv,ready:false,_pfLoop:false};
          cache[el.src]=vo;
          nv.addEventListener('loadeddata',function(){vo.ready=true;try{var _p=nv.play();if(_p&&_p.catch)_p.catch(function(){});}catch(e){}try{if(typeof Renderer!=='undefined'&&Renderer.request)Renderer.request();}catch(e){}});
          nv.addEventListener('canplay',function(){vo.ready=true;});
          try{var _p0=nv.play();if(_p0&&_p0.catch)_p0.catch(function(){});}catch(e){}
        }
      }
      if(!vo||!vo.video)return;
      var vv=vo.video;
      var lt=Math.max(0,(+localT||0)+(+el.trimStart||0));
      if(vo.ready||vv.readyState>=2){
        if(Math.abs((vv.currentTime||0)-lt)>0.08){try{vv.currentTime=lt;}catch(e){}}
        if(vv.paused){try{var _pp=vv.play();if(_pp&&_pp.catch)_pp.catch(function(){});}catch(e){}}
        ctx.drawImage(vv,el.x,el.y,el.w,el.h);
        if(!vo._pfLoop){
          vo._pfLoop=true;
          var tick=function(){
            try{if(typeof Renderer!=='undefined'&&Renderer.request)Renderer.request();}catch(e){}
            if(!vv.paused||vv.currentTime>0){requestAnimationFrame(tick);}else{vo._pfLoop=false;}
          };
          requestAnimationFrame(tick);
        }
      }
    }catch(e){}
  }

  /* اعتراض Scene.draw ليعرض المشهد النشط أو يدمج المعاينة */
  (function() {
    if (typeof Scene === 'undefined' || !Scene.draw) return;
    var origDraw = Scene.draw;
    Scene.draw = function(ctx, p, t, opts) {
      Scene._pf6Time = t;
      if (!p) return origDraw.call(Scene, ctx, p, t, opts);

      if (t != null && Array.isArray(p.scenes) && p.scenes.length) {
        var acc = 0, cur = null, localT = 0;
        for (var i = 0; i < p.scenes.length; i++) {
          var sc = p.scenes[i];
          var dur = +sc.duration || 0;
          if (t >= acc && t < acc + dur) { cur = sc; localT = t - acc; break; }
          acc += dur;
        }
        if (!cur) cur = p.scenes[p.scenes.length - 1];

        ctx.save();
        ctx.clearRect(0, 0, p.width, p.height);
        if (typeof BG !== 'undefined' && BG.draw) {
          BG.draw(ctx, p.width, p.height, cur.bg || p.bg, t);
        }
        var elements = cur.elements || [];
        for (var j = 0; j < elements.length; j++) {
          var el = elements[j];
          if (el.visible === false) continue;
          if (localT < (el.start || 0) || localT > (el.start || 0) + (el.duration || 5)) continue;
          var st = Scene.stateFor(el, localT);
          if (st.opacity <= 0.002) continue;
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, st.opacity));
          var cx = st.x + st.w / 2 + st.dx;
          var cy = st.y + st.h / 2 + st.dy;
          ctx.translate(cx, cy);
          ctx.rotate((st.rot || 0) * Math.PI / 180);
          ctx.scale(st.scale * (st.sx == null ? 1 : st.sx), st.scale);
          ctx.translate(-(st.x + st.w / 2), -(st.y + st.h / 2));
          if (st.blur > 0) ctx.filter = 'blur(' + st.blur + 'px)';
          try {
            if (el.type === 'text') Scene.drawText(ctx, el);
            else if (el.type === 'shape') Scene.drawShape(ctx, el);
            else if (el.type === 'image') Scene.drawImage(ctx, el);
            else if (el.type === 'video') pfDrawVideoEl(ctx, el, localT);
            else if (el.type === 'fx') FX.draw(ctx, el, localT);
          } catch(err) {}
          ctx.restore();
        }

        var nextScene = p.scenes[i + 1] || null;
        if (nextScene && p.transitions && p.transitions.length) {
          var tr = p.transitions.filter(function(tr){
            return tr && tr.between &&
              tr.between[0] === cur.id && tr.between[1] === nextScene.id;
          })[0];
          if (tr && +tr.duration > 0) {
            var trDur = +tr.duration;
            var trStart = (cur.duration || 0) - trDur;
            if (localT >= trStart) {
              var alpha = Math.min(1, (localT - trStart) / trDur);
              ctx.save();
              ctx.globalAlpha = alpha;
              if (typeof BG !== 'undefined' && BG.draw) {
                BG.draw(ctx, p.width, p.height, nextScene.bg || p.bg, t);
              }
              var nextEls = nextScene.elements || [];
              for (var k = 0; k < nextEls.length; k++) {
                var el2 = nextEls[k];
                if (el2.visible === false) continue;
                var lt2 = localT - trStart;
                if (lt2 < (el2.start || 0) || lt2 > (el2.start || 0) + (el2.duration || 5)) continue;
                var st2 = Scene.stateFor(el2, lt2);
                if (st2.opacity <= 0.002) continue;
                ctx.save();
                ctx.globalAlpha = Math.max(0, Math.min(1, st2.opacity * alpha));
                var cx2 = st2.x + st2.w / 2 + st2.dx;
                var cy2 = st2.y + st2.h / 2 + st2.dy;
                ctx.translate(cx2, cy2);
                ctx.rotate((st2.rot || 0) * Math.PI / 180);
                ctx.scale(st2.scale * (st2.sx == null ? 1 : st2.sx), st2.scale);
                ctx.translate(-(st2.x + st2.w / 2), -(st2.y + st2.h / 2));
                if (st2.blur > 0) ctx.filter = 'blur(' + st2.blur + 'px)';
                try {
                  if (el2.type === 'text') Scene.drawText(ctx, el2);
                  else if (el2.type === 'shape') Scene.drawShape(ctx, el2);
                  else if (el2.type === 'image') Scene.drawImage(ctx, el2);
                  else if (el2.type === 'video') pfDrawVideoEl(ctx, el2, lt2);
                  else if (el2.type === 'fx') FX.draw(ctx, el2, lt2);
                } catch(err) {}
                ctx.restore();
              }
              ctx.restore();
            }
          }
        }
        ctx.restore();
        return;
      }

      if (Array.isArray(p.scenes) && p.scenes.length) {
        var active = getActiveScene();
        if (active) {
          var pCopy = Object.assign({}, p, {
            elements: active.elements || [],
            bg: active.bg || p.bg
          });
          return origDraw.call(Scene, ctx, pCopy, t, opts);
        }
      }
      return origDraw.call(Scene, ctx, p, t, opts);
    };
  })();

  /* اعتراض Timeline */
  (function() {
    if (typeof Timeline === 'undefined' || !Timeline.render) return;
    var orig = Timeline.render;
    Timeline.render = function() {
      var active = getActiveScene();
      if (active) {
        var oldEls = State.project.elements;
        var oldDur = State.project.duration;
        State.project.elements = active.elements || [];
        State.project.duration = +active.duration || 5;
        try { return orig.call(Timeline); }
        finally {
          State.project.elements = oldEls;
          State.project.duration = oldDur;
        }
      }
      return orig.call(Timeline);
    };
  })();

  /* اعتراض Layers */
  (function() {
    if (typeof Layers === 'undefined' || !Layers.render) return;
    var orig = Layers.render;
    Layers.render = function() {
      var active = getActiveScene();
      if (active) {
        var old = State.project.elements;
        State.project.elements = active.elements || [];
        try { return orig.call(Layers); }
        finally { State.project.elements = old; }
      }
      return orig.call(Layers);
    };
  })();

  /* اعتراض Inspector */
  (function() {
    if (typeof Inspector === 'undefined') return;
    if (Inspector.syncGeometry) {
      var o1 = Inspector.syncGeometry;
      Inspector.syncGeometry = function() {
        var active = getActiveScene();
        if (active) {
          var old = State.project.elements;
          State.project.elements = active.elements || [];
          try { return o1.call(Inspector); }
          finally { State.project.elements = old; }
        }
        return o1.call(Inspector);
      };
    }
    if (Inspector.render) {
      var o2 = Inspector.render;
      Inspector.render = function() {
        var active = getActiveScene();
        if (active) {
          var old = State.project.elements;
          State.project.elements = active.elements || [];
          try { return o2.call(Inspector); }
          finally { State.project.elements = old; }
        }
        return o2.call(Inspector);
      };
    }
  })();

  /* اعتراض hitTest */
  (function() {
    if (typeof hitTest !== 'function') return;
    var orig = hitTest;
    window.hitTest = function(px, py) {
      var active = getActiveScene();
      if (active) {
        var old = State.project.elements;
        State.project.elements = active.elements || [];
        try { return orig(px, py); }
        finally { State.project.elements = old; }
      }
      return orig(px, py);
    };
  })();

  /* ========== 2) TRIM PATH ========== */
  function interpProp(kfs, prop, t, fb) {
    if (!kfs || !kfs.length) return fb;
    var list = kfs.filter(function(k){ return k && k[prop] != null && isFinite(k.t); })
                  .sort(function(a, b){ return a.t - b.t; });
    if (!list.length) return fb;
    if (t <= list[0].t) return +list[0][prop];
    if (t >= list[list.length - 1].t) return +list[list.length - 1][prop];
    for (var i = 0; i < list.length - 1; i++) {
      var a = list[i], b = list[i + 1];
      if (t >= a.t && t <= b.t) {
        var raw = (t - a.t) / ((b.t - a.t) || 1);
        var pe = raw;
        if (typeof Ease !== 'undefined' && Ease.apply) {
          try { pe = Ease.apply(b.ease || 'linear', raw); } catch(e) {}
        }
        return +a[prop] + (+b[prop] - +a[prop]) * pe;
      }
    }
    return fb;
  }
  (function() {
    if (typeof Scene === 'undefined' || !Scene.drawShape) return;
    var orig = Scene.drawShape;
    Scene.drawShape = function(ctx, el) {
      var trim = el && el.trim;
      if (!trim || !trim.on) return orig.call(Scene, ctx, el);
      var ts = Math.max(0, Math.min(1, +(trim.start || 0)));
      var te = trim.end != null ? Math.max(0, Math.min(1, +trim.end)) : 1;
      if (Scene._pf6Time != null && el.kf && el.kf.length) {
        ts = interpProp(el.kf, 'trimStart', Scene._pf6Time, ts);
        te = interpProp(el.kf, 'trimEnd', Scene._pf6Time, te);
        ts = Math.max(0, Math.min(1, ts));
        te = Math.max(0, Math.min(1, te));
      }
      if (te < ts) te = ts;
      var shp = el.shape || 'rect';
      ctx.save();
      if (shp === 'line') {
        var lh = +el.lineWidth || 6;
        var ly = el.y + el.h / 2 - lh / 2;
        var x1 = el.x + el.w * ts, x2 = el.x + el.w * te;
        if (x2 > x1) {
          ctx.fillStyle = el.color || '#26b5dc';
          ctx.fillRect(x1, ly, x2 - x1, lh);
        }
        ctx.restore();
        return;
      }
      if (shp === 'circle') {
        var cx = el.x + el.w / 2, cy = el.y + el.h / 2;
        var rx = el.w / 2, ry = el.h / 2;
        var sw = +el.strokeWidth || +el.lineWidth || 4;
        var a1 = -Math.PI / 2 + Math.PI * 2 * ts;
        var a2 = -Math.PI / 2 + Math.PI * 2 * te;
        ctx.strokeStyle = el.color || '#26b5dc';
        ctx.lineWidth = sw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (Math.abs(rx - ry) < 0.5) ctx.arc(cx, cy, rx, a1, a2);
        else ctx.ellipse(cx, cy, rx, ry, 0, a1, a2);
        ctx.stroke();
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.rect(el.x + el.w * ts, el.y - 10, el.w * (te - ts), el.h + 20);
      ctx.clip();
      orig.call(Scene, ctx, el);
      ctx.restore();
    };
  })();

  /* ========== 3) BG IMAGE ========== */
  (function() {
    if (typeof BG === 'undefined' || !BG.draw) return;
    var orig = BG.draw;
    BG.draw = function(ctx, W, H, bg, t) {
      if (bg && bg.type === 'image' && bg.imageSrc) {
        var c = null;
        if (typeof ImgCache !== 'undefined' && ImgCache.get) c = ImgCache.get(bg.imageSrc);
        if (!c) {
          var img = new Image();
          c = { img: img, loaded: false };
          img.onload = function() { c.loaded = true; refresh(); };
          img.onerror = function() { refresh(); };
          img.src = bg.imageSrc;
          if (typeof ImgCache !== 'undefined' && ImgCache.set) ImgCache.set(bg.imageSrc, c);
        }
        if (c.loaded) {
          var im = c.img;
          var iw = im.naturalWidth || im.width || 1;
          var ih = im.naturalHeight || im.height || 1;
          var fit = bg.imageFit || 'cover';
          ctx.save();
          if (fit === 'contain') {
            ctx.fillStyle = bg.c1 || '#ffffff';
            ctx.fillRect(0, 0, W, H);
            var cR = W / H, iR = iw / ih, dw, dh;
            if (iR > cR) { dw = W; dh = W / iR; } else { dh = H; dw = H * iR; }
            ctx.drawImage(im, (W - dw) / 2, (H - dh) / 2, dw, dh);
          } else if (fit === 'stretch') {
            ctx.drawImage(im, 0, 0, W, H);
          } else {
            var cR = W / H, iR = iw / ih, sx, sy, sw, sh;
            if (iR > cR) { sh = ih; sw = ih * cR; sx = (iw - sw) / 2; sy = 0; }
            else { sw = iw; sh = iw / cR; sx = 0; sy = (ih - sh) / 2; }
            ctx.drawImage(im, sx, sy, sw, sh, 0, 0, W, H);
          }
          if (bg.imageOverlay) {
            ctx.fillStyle = bg.imageOverlay;
            ctx.fillRect(0, 0, W, H);
          }
          ctx.restore();
          return;
        }
      }
      return orig.call(BG, ctx, W, H, bg, t);
    };
  })();

  /* ========== 4) TEXT ANIM ========== */
  (function() {
    if (typeof Scene === 'undefined' || !Scene.drawText) return;
    var origText = Scene.drawText;
    Scene.drawText = function(ctx, el) {
      var anim = el && el.textAnim;
      if (!anim || !anim.type || anim.type === 'none') return origText.call(Scene, ctx, el);
      var t = Scene._pf6Time;
      if (t == null) return origText.call(Scene, ctx, el);
      var dur = Math.max(0.1, +anim.duration || 1.5);
      var local = t - (el.start || 0);
      var p = Math.max(0, Math.min(1, local / dur));
      var full = String(el.text == null ? '' : el.text);
      if (anim.type === 'typewriter') {
        var n = Math.ceil(full.length * p);
        var clone = Object.assign({}, el, { text: full.slice(0, n) });
        return origText.call(Scene, ctx, clone);
      }
      if (anim.type === 'wordReveal') {
        var words = full.split(/\s+/);
        var count = Math.ceil(words.length * p);
        var clone = Object.assign({}, el, { text: words.slice(0, count).join(' ') });
        return origText.call(Scene, ctx, clone);
      }
      if (anim.type === 'charReveal') {
        ctx.save();
        ctx.beginPath();
        var rw = el.w * p;
        if (el.direction === 'rtl') ctx.rect(el.x + el.w - rw, el.y, rw, el.h);
        else ctx.rect(el.x, el.y, rw, el.h);
        ctx.clip();
        origText.call(Scene, ctx, el);
        ctx.restore();
        return;
      }
      return origText.call(Scene, ctx, el);
    };
  })();

  /* ========== 5) AUTO POS ========== */
  window._pf6DefaultPos = window._pf6DefaultPos || { x: 0.5, y: 0.5 };
  function autoPos(el) {
    if (!el) return;
    var p = State.project;
    var list = currentElements();
    var pref = window._pf6DefaultPos || { x: 0.5, y: 0.5 };
    function overlaps(cx, cy, cw, ch) {
      return list.some(function(o) {
        if (o.id === el.id || o.visible === false) return false;
        var m = 6;
        return !(cx + cw + m < o.x || cx - m > o.x + o.w ||
                 cy + ch + m < o.y || cy - m > o.y + o.h);
      });
    }
    if (!overlaps(el.x, el.y, el.w, el.h)) return;
    var tx = Math.max(0, Math.min(p.width - el.w, Math.round(p.width * pref.x - el.w / 2)));
    var ty = Math.max(0, Math.min(p.height - el.h, Math.round(p.height * pref.y - el.h / 2)));
    if (!overlaps(tx, ty, el.w, el.h)) { el.x = tx; el.y = ty; return; }
    for (var i = 1; i <= 24; i++) {
      var ang = i * 0.7, rad = 25 + i * 10;
      var nx = Math.max(0, Math.min(p.width - el.w, Math.round(tx + Math.cos(ang) * rad)));
      var ny = Math.max(0, Math.min(p.height - el.h, Math.round(ty + Math.sin(ang) * rad)));
      if (!overlaps(nx, ny, el.w, el.h)) { el.x = nx; el.y = ny; return; }
    }
    el.x = tx; el.y = ty;
  }
  function wrapAdd(name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig._pf6W) return;
    var wrapped = function() {
      var b = currentElements().length;
      var r = orig.apply(this, arguments);
      try {
        var list2 = currentElements();
        if (list2.length > b) {
          var n = list2[list2.length - 1];
          if (n && !n._pf6Pos) { autoPos(n); n._pf6Pos = true; refreshGeom(); }
        }
      } catch(e) {}
      return r;
    };
    wrapped._pf6W = true;
    window[name] = wrapped;
  }
  ['addText', 'addShape', 'addImageFile', 'addPresetText', 'addFx'].forEach(wrapAdd);

  /* ========== 6) FX SAVE ========== */
  var FX_KEY = 'primofi_v63_fx';
  var FX_PROPS = ['motion','kf','grad','shadow','stroke','glow','blur','fx','color','color2',
    'intensity','speed','count','textAnim','trim','fontFamily','fontSize','fontWeight',
    'letterSpacing','lineHeight','fit','zoom','offX','offY','imgRadius','radius','lineWidth','shape'];
  var SavedFX = {
    all: function(){ try { return JSON.parse(localStorage.getItem(FX_KEY) || '[]'); } catch(e){ return []; } },
    save: function(name, cfg) {
      var list = this.all();
      list.push({ id: 'fx_' + Date.now() + '_' + Math.random().toString(36).slice(2,6),
        name: name, config: cfg, savedAt: Date.now() });
      try { localStorage.setItem(FX_KEY, JSON.stringify(list)); } catch(e){}
    },
    remove: function(id) {
      var list = this.all().filter(function(x){ return x.id !== id; });
      try { localStorage.setItem(FX_KEY, JSON.stringify(list)); } catch(e){}
    }
  };
  function extractFX(el) {
    var c = {};
    FX_PROPS.forEach(function(k){ if (el[k] !== undefined) try { c[k] = JSON.parse(JSON.stringify(el[k])); } catch(e){} });
    return c;
  }
  function applyFX(el, cfg) {
    Object.keys(cfg).forEach(function(k){ try { el[k] = JSON.parse(JSON.stringify(cfg[k])); } catch(e){} });
  }

  /* ========== 7) LONG PRESS MENU ========== */
  function closeMenus() {
    var m = document.getElementById('pf63-ctx');
    if (m) m.remove();
  }
  function openCtx(x, y, el) {
    closeMenus();
    var menu = document.createElement('div');
    menu.id = 'pf63-ctx';
    menu.style.cssText = 'position:fixed;z-index:2147483600;background:#fff;border:1px solid #9fd0e4;border-radius:10px;box-shadow:0 14px 36px #092b5533;padding:6px;font-family:Tahoma,Arial,sans-serif;font-size:12px;min-width:190px;direction:rtl';
    menu.style.left = Math.min(x, window.innerWidth - 230) + 'px';
    menu.style.top = Math.min(y, window.innerHeight - 340) + 'px';

    var items = [
      { l: '✎ تحرير', f: function() {
        State.sel = [el.id];
        try { if (typeof Render !== 'undefined' && Render.selection) Render.selection(); } catch(e){}
        setTimeout(function(){
          var t = document.getElementById('insText');
          if (t) { t.focus(); t.select(); }
        }, 60);
      }},
      { l: '⧉ تكرار', f: function() {
        State.sel = [el.id];
        if (typeof dupSel === 'function') dupSel();
      }},
      { l: '📋 نسخ المؤثر', f: function() {
        window._pf63Clip = extractFX(el);
        toast('تم نسخ المؤثر');
      }},
      { l: '📥 لصق مؤثر', f: function() {
        if (!window._pf63Clip) { toast('الحافظة فارغة'); return; }
        snap();
        applyFX(el, window._pf63Clip);
        refreshAll();
        toast('تم اللصق');
      }},
      { l: '💾 حفظ المؤثر', f: function() {
        var n = prompt('اسم المؤثر:', el.name || el.type);
        if (!n) return;
        SavedFX.save(n, extractFX(el));
        toast('تم الحفظ: ' + n);
      }},
      { l: '🎯 توسيط', f: function() {
        State.sel = [el.id];
        if (typeof centerSel === 'function') centerSel();
      }},
      { l: el.visible === false ? '👁 إظهار' : '🚫 إخفاء', f: function() {
        el.visible = el.visible === false ? true : false;
        refresh();
      }},
      { l: el.locked ? '🔓 فتح' : '🔒 قفل', f: function() {
        el.locked = !el.locked;
        refresh();
      }},
      { l: '🗑 حذف', f: function() {
        State.sel = [el.id];
        if (typeof delSel === 'function') delSel();
      }}
    ];
    items.forEach(function(it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = it.l;
      b.style.cssText = 'display:block;width:100%;text-align:right;background:#fff;border:0;padding:7px 10px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;color:#102c49';
      b.onmouseenter = function(){ b.style.background = '#f0f9fd'; };
      b.onmouseleave = function(){ b.style.background = '#fff'; };
      b.onclick = function(){ it.f(); menu.remove(); };
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    setTimeout(function() {
      var close = function(e) {
        if (!menu.contains(e.target)) {
          menu.remove();
          document.removeEventListener('pointerdown', close, true);
        }
      };
      document.addEventListener('pointerdown', close, true);
    }, 80);
  }
  function attachLP() {
    var view = document.getElementById('view');
    if (!view || view._pf63LP) return;
    view._pf63LP = true;
    var timer = null, sx = 0, sy = 0;
    view.addEventListener('pointerdown', function(ev) {
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      sx = ev.clientX; sy = ev.clientY;
      timer = setTimeout(function() {
        try {
          if (typeof stagePoint !== 'function' || typeof hitTest !== 'function') return;
          var pt = stagePoint(ev);
          var hit = hitTest(pt.x, pt.y);
          if (hit) {
            State.sel = [hit.id];
            try { if (typeof Render !== 'undefined' && Render.selection) Render.selection(); } catch(e){}
            openCtx(ev.clientX, ev.clientY, hit);
          }
        } catch(e){ log('LP err', e); }
      }, 550);
    });
    view.addEventListener('pointermove', function(ev) {
      if (timer && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
        clearTimeout(timer); timer = null;
      }
    });
    view.addEventListener('pointerup', function() { if (timer) { clearTimeout(timer); timer = null; } });
    view.addEventListener('pointercancel', function() { if (timer) { clearTimeout(timer); timer = null; } });
  }

  /* ========== 8) SCENE BAR ========== */
  function buildSceneBar() {
    if (document.getElementById('pf63-scene-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'pf63-scene-bar';
    bar.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:200;display:flex;gap:6px;background:#fff;border:1px solid #9fd0e4;border-radius:10px;padding:6px 8px;box-shadow:0 6px 20px #092b5522;font-family:Tahoma,Arial,sans-serif;font-size:11px;max-width:95vw;overflow-x:auto;direction:rtl';
    document.body.appendChild(bar);
    renderSceneBar();
  }
  function renderSceneBar() {
    var bar = document.getElementById('pf63-scene-bar');
    if (!bar) return;
    bar.innerHTML = '';
    var p = State.project;
    if (!p.scenes) return;
    var label = document.createElement('span');
    label.textContent = '🎬';
    label.style.cssText = 'font-size:14px;padding:0 4px';
    bar.appendChild(label);
    p.scenes.forEach(function(sc, i) {
      var b = document.createElement('button');
      b.type = 'button';
      var active = p.activeScene === sc.id;
      b.textContent = (i + 1) + '. ' + (sc.name || ('مشهد ' + (i + 1)));
      b.style.cssText = 'padding:5px 10px;border:1px solid ' + (active ? '#087fbd' : '#d7e6ef') +
        ';border-radius:7px;background:' + (active ? '#087fbd' : '#f7fbfe') +
        ';color:' + (active ? '#fff' : '#102c49') + ';cursor:pointer;font-family:inherit;font-size:11px;white-space:nowrap';
      b.onclick = function() { switchScene(sc.id); };
      b.oncontextmenu = function(ev) {
        ev.preventDefault();
        sceneContextMenu(ev.clientX, ev.clientY, sc);
      };
      bar.appendChild(b);
    });
    var addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.textContent = '+ مشهد';
    addBtn.style.cssText = 'padding:5px 10px;border:1px dashed #087fbd;border-radius:7px;background:#f0f9fd;color:#087fbd;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700';
    addBtn.onclick = addScene;
    bar.appendChild(addBtn);

    var allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.textContent = '▶ معاينة الكل';
    allBtn.style.cssText = 'padding:5px 10px;border:1px solid #26b5dc;border-radius:7px;background:#092b55;color:#fff;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700';
    allBtn.onclick = function() {
      State.live = true;
      State.time = 0;
      if (typeof Playback !== 'undefined' && Playback.play) Playback.play();
    };
    bar.appendChild(allBtn);
  }
  function switchScene(id) {
    var p = State.project;
    if (!p.scenes) return;
    var sc = p.scenes.filter(function(s){ return s.id === id; })[0];
    if (!sc) return;
    p.activeScene = id;
    p.elements = sc.elements || [];
    p.duration = +sc.duration || 5;
    State.sel = [];
    State.bgSelected = false;
    State.keySel = null;
    State.live = false;
    State.time = 0;
    refreshAll();
    try { if (typeof Timeline !== 'undefined' && Timeline.render) Timeline.render(); } catch(e){}
    try { if (typeof Layers !== 'undefined' && Layers.render) Layers.render(); } catch(e){}
    try { if (typeof Inspector !== 'undefined' && Inspector.render) Inspector.render(); } catch(e){}
    renderSceneBar();
    toast('المشهد: ' + (sc.name || id));
  }
  function addScene() {
    var p = State.project;
    if (!p.scenes) p.scenes = [];
    var name = prompt('اسم المشهد:', 'مشهد ' + (p.scenes.length + 1));
    if (!name) return;
    snap();
    var sc = {
      id: 'sc_' + Date.now(),
      name: name,
      duration: 10,
      bg: JSON.parse(JSON.stringify(p.bg || { type: 'gradient', c1: '#ffffff', c2: '#eaf6fc' })),
      elements: []
    };
    p.scenes.push(sc);
    switchScene(sc.id);
    renderSceneBar();
    toast('تمت إضافة مشهد');
  }
  function sceneContextMenu(x, y, sc) {
    var old = document.getElementById('pf63-sc-ctx');
    if (old) old.remove();
    var menu = document.createElement('div');
    menu.id = 'pf63-sc-ctx';
    menu.style.cssText = 'position:fixed;z-index:2147483500;background:#fff;border:1px solid #9fd0e4;border-radius:10px;box-shadow:0 14px 36px #092b5533;padding:6px;font-family:Tahoma,Arial,sans-serif;font-size:12px;min-width:180px;direction:rtl';
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    var items = [
      { l: '✎ إعادة تسمية', f: function() {
        var n = prompt('الاسم الجديد:', sc.name);
        if (!n) return;
        snap(); sc.name = n; renderSceneBar();
      }},
      { l: '⏱ تغيير المدة', f: function() {
        var d = prompt('المدة (ثانية):', sc.duration);
        if (!d) return;
        snap(); sc.duration = Math.max(0.5, +d || 5);
        State.project.duration = totalDuration();
        if (State.project.activeScene === sc.id) State.project.duration = sc.duration;
        renderSceneBar();
      }},
      { l: '⧉ تكرار المشهد', f: function() {
        snap();
        var clone = JSON.parse(JSON.stringify(sc));
        clone.id = 'sc_' + Date.now();
        clone.name = sc.name + ' (نسخة)';
        var idx = State.project.scenes.indexOf(sc);
        State.project.scenes.splice(idx + 1, 0, clone);
        renderSceneBar();
        toast('تم التكرار');
      }},
      { l: '🗑 حذف المشهد', f: function() {
        if (State.project.scenes.length <= 1) { toast('لا يمكن حذف المشهد الأخير'); return; }
        if (!confirm('حذف "' + sc.name + '"؟')) return;
        snap();
        State.project.scenes = State.project.scenes.filter(function(s){ return s.id !== sc.id; });
        if (State.project.activeScene === sc.id) {
          switchScene(State.project.scenes[0].id);
        }
        renderSceneBar();
        toast('تم الحذف');
      }}
    ];
    items.forEach(function(it) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = it.l;
      b.style.cssText = 'display:block;width:100%;text-align:right;background:#fff;border:0;padding:7px 10px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;color:#102c49';
      b.onmouseenter = function(){ b.style.background = '#f0f9fd'; };
      b.onmouseleave = function(){ b.style.background = '#fff'; };
      b.onclick = function(){ it.f(); menu.remove(); };
      menu.appendChild(b);
    });
    document.body.appendChild(menu);
    setTimeout(function() {
      var close = function(e) {
        if (!menu.contains(e.target)) {
          menu.remove();
          document.removeEventListener('pointerdown', close, true);
        }
      };
      document.addEventListener('pointerdown', close, true);
    }, 60);
  }

  /* flush */
  function flushScene() {
    var p = State.project;
    if (!p.scenes) return;
    var sc = getActiveScene();
    if (sc) sc.elements = p.elements;
    p.duration = Math.max(+p.duration||1,totalDuration(),(window.PF69ContentEnd?window.PF69ContentEnd():0));
  }
  setInterval(flushScene, 1500);
  document.addEventListener('keydown', function(e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') setTimeout(flushScene, 50);
  });
  window.addEventListener('beforeunload', flushScene);

  /* ========== 9) PASTE ========== */
  function detectFormat(s) {
    if (!s) return 'unknown';
    s = s.trim();
    if (s.charAt(0) === '{' || s.charAt(0) === '[') {
      try {
        var o = JSON.parse(s);
        if (o.scenes) return 'primo-scenes';
        if (o.version && Array.isArray(o.elements)) return 'primo-json';
        return 'json';
      } catch(e) { return 'json-invalid'; }
    }
    if (/^<svg[\s>]/i.test(s)) return 'svg';
    if (/^<!?doctype html/i.test(s) || /<html[\s>]/i.test(s)) return 'html';
    return 'unknown';
  }
  function utf8B64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function pasteSVG(src) {
    var s = src.trim();
    if (!/xmlns\s*=/.test(s)) s = s.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
    var url = 'data:image/svg+xml;base64,' + utf8B64(s);
    snap();
    var p = State.project;
    var el = (typeof defaultEl === 'function') ? defaultEl('image') : {};
    el.type = 'image';
    el.src = url;
    el.name = 'SVG ملصق';
    el.w = Math.min(p.width * 0.6, 400);
    el.h = Math.min(p.height * 0.6, 400);
    el.x = Math.round((p.width - el.w) / 2);
    el.y = Math.round((p.height - el.h) / 2);
    el.fit = 'contain'; el.zoom = 1; el.offX = 0; el.offY = 0; el.imgRadius = 0;
    el.start = 0; el.duration = +p.duration || 5;
    el.motion = { in: { type: 'fade', duration: 0.6, easing: 'easeOut' }, out: { type: 'none', duration: 0.4, easing: 'easeIn' } };
    el.kf = el.kf || [];
    currentElements().push(el);
    State.sel = [el.id];
    State.live = false;
    refreshAll();
    toast('تمت إضافة SVG');
  }
  function pasteJSONScene(parsed) {
    try {
      var mig = (typeof migrate === 'function') ? migrate(parsed) : parsed;
      if (!mig.scenes) {
        var dur = +mig.duration || 5;
        var sc = {
          id: 'sc_' + Date.now(),
          name: mig.name || 'مشهد',
          duration: dur,
          bg: mig.bg || { type: 'gradient', c1: '#ffffff', c2: '#eaf6fc' },
          elements: mig.elements || []
        };
        mig.scenes = [sc];
        mig.transitions = [];
        mig.activeScene = sc.id;
        mig.version = 3;
      }
      snap();
      State.project = mig;
      ensureScenes();
      State.sel = [];
      State.bgSelected = false;
      State.keySel = null;
      State.live = false;
      State.time = 0;
      refreshAll();
      try { if (typeof Timeline !== 'undefined' && Timeline.render) Timeline.render(); } catch(e){}
      try { if (typeof Layers !== 'undefined' && Layers.render) Layers.render(); } catch(e){}
      try { if (typeof Inspector !== 'undefined' && Inspector.render) Inspector.render(); } catch(e){}
      renderSceneBar();
      var sc = getActiveScene();
      toast('المشهد: ' + (sc.name || '') + ' (' + (sc.elements.length) + ' عنصر)');
    } catch(e) { toast('فشل JSON: ' + e.message); }
  }
  function pasteJSONAsNewScene(parsed) {
    try {
      var mig = (typeof migrate === 'function') ? migrate(parsed) : parsed;
      snap();
      if (!State.project.scenes) ensureScenes();
      var sc = {
        id: 'sc_' + Date.now(),
        name: mig.name || ('مشهد ' + (State.project.scenes.length + 1)),
        duration: +mig.duration || 5,
        bg: mig.bg || { type: 'gradient', c1: '#ffffff', c2: '#eaf6fc' },
        elements: mig.elements || []
      };
      State.project.scenes.push(sc);
      switchScene(sc.id);
      renderSceneBar();
      toast('مشهد جديد: ' + sc.name);
    } catch(e) { toast('فشل: ' + e.message); }
  }
  function handlePaste(src, mode) {
    var fmt = detectFormat(src);
    log('Paste fmt:', fmt, 'mode:', mode);
    if (fmt === 'primo-json' || fmt === 'primo-scenes') {
      try {
        var parsed = JSON.parse(src);
        if (mode === 'new-scene') pasteJSONAsNewScene(parsed);
        else pasteJSONScene(parsed);
        return 'loaded';
      } catch(e) { toast('JSON خطأ: ' + e.message); return 'error'; }
    }
    if (fmt === 'svg') {
      try { pasteSVG(src); return 'loaded'; }
      catch(e) { toast('SVG خطأ: ' + e.message); return 'error'; }
    }
    toast('الصيغة غير معروفة'); return 'unknown';
  }

  /* ========== 10) PANEL ========== */
  var btn = document.createElement('button');
  btn.id = 'pf63-btn';
  btn.type = 'button';
  btn.textContent = '⚡ v6.3';
  btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483600;background:#092b55;color:#fff;border:2px solid #26b5dc;border-radius:999px;padding:9px 15px;font-family:Tahoma,Arial,sans-serif;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 8px 22px #092b5544;direction:rtl';
  document.body.appendChild(btn);

  var panel = document.createElement('div');
  panel.id = 'pf63-panel';
  panel.style.cssText = 'display:none;position:fixed;right:14px;bottom:60px;z-index:2147483601;width:min(94vw,460px);max-height:82vh;overflow:auto;background:#fff;border:1px solid #9fd0e4;border-radius:14px;padding:12px;box-shadow:0 18px 48px #092b5533;font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#102c49;font-size:12px';
  document.body.appendChild(panel);

  var tabsBar = document.createElement('div');
  tabsBar.style.cssText = 'display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap';
  panel.appendChild(tabsBar);
  var TABS = [
    { id: 'paste', l: '📋 لصق' },
    { id: 'scenes', l: '🎬 مشاهد' },
    { id: 'bg', l: '🖼 خلفية' },
    { id: 'text', l: '✍ نص' },
    { id: 'fx', l: '✨ مؤثر' },
    { id: 'pos', l: '📍 موضع' }
  ];
  var panes = {};
  TABS.forEach(function(t, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = t.l;
    b.style.cssText = 'flex:1;min-width:55px;padding:7px 4px;border:1px solid #d7e6ef;border-radius:8px;background:#f7fbfe;color:#102c49;font-family:inherit;font-size:11px;font-weight:700;cursor:pointer';
    b.onclick = function() {
      Object.keys(panes).forEach(function(k){ panes[k].style.display = 'none'; });
      Array.prototype.forEach.call(tabsBar.children, function(c){ c.style.background = '#f7fbfe'; c.style.color = '#102c49'; });
      panes[t.id].style.display = 'block';
      b.style.background = '#087fbd'; b.style.color = '#fff';
    };
    tabsBar.appendChild(b);
    if (i === 0) setTimeout(function(){ b.click(); }, 0);
  });
  function makePane(id, html) {
    var p = document.createElement('div');
    p.innerHTML = html;
    p.style.display = 'none';
    panel.appendChild(p);
    panes[id] = p;
    return p;
  }

  /* لصق */
  makePane('paste',
    '<div style="margin-bottom:8px;font-weight:700">الصق كود من AI</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:8px">JSON → مشروع/مشهد • SVG → عنصر</div>' +
    '<textarea id="pf6-paste-in" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:8px;padding:8px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left"></textarea>' +
    '<div style="display:flex;gap:4px;margin-top:6px">' +
      '<button type="button" id="pf6-paste-replace" style="flex:1;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;font-size:12px">🔄 استبدال</button>' +
      '<button type="button" id="pf6-paste-new" style="flex:1;padding:9px;background:#092b55;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;font-size:12px">➕ مشهد جديد</button>' +
    '</div>' +
    '<div id="pf6-paste-info" style="margin-top:8px;font-size:11px;color:#6b8296"></div>'
  );
  panes.paste.querySelector('#pf6-paste-replace').onclick = function() {
    var s = panes.paste.querySelector('#pf6-paste-in').value;
    if (!s.trim()) { toast('الصق شيئًا'); return; }
    handlePaste(s, 'replace');
  };
  panes.paste.querySelector('#pf6-paste-new').onclick = function() {
    var s = panes.paste.querySelector('#pf6-paste-in').value;
    if (!s.trim()) { toast('الصق شيئًا'); return; }
    handlePaste(s, 'new-scene');
  };

  /* مشاهد */
  makePane('scenes',
    '<div style="margin-bottom:8px;font-weight:700">إدارة المشاهد</div>' +
    '<div id="pf6-scenes-list" style="margin-bottom:8px"></div>' +
    '<button type="button" id="pf6-add-scene" style="width:100%;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer">➕ مشهد جديد</button>' +
    '<div style="margin-top:10px;font-size:11px;color:#6b8296">💡 انقر على المشهد لتحريره. اضغط يمين للخيارات.</div>'
  );
  function refreshScenesList() {
    var list = panes.scenes.querySelector('#pf6-scenes-list');
    if (!list) return;
    var p = State.project;
    if (!p.scenes) return;
    list.innerHTML = '';
    p.scenes.forEach(function(sc, i) {
      var row = document.createElement('div');
      var active = p.activeScene === sc.id;
      row.style.cssText = 'display:flex;gap:6px;align-items:center;padding:8px;margin:4px 0;border:1px solid ' + (active ? '#087fbd' : '#d7e6ef') + ';border-radius:8px;background:' + (active ? '#eaf7fd' : '#fbfdff') + ';cursor:pointer';
      row.innerHTML = '<span style="font-weight:700">' + (i+1) + '.</span>' +
        '<span style="flex:1">' + (sc.name || 'مشهد') + '</span>' +
        '<span style="font-size:10px;color:#6b8296">' + (sc.duration || 0) + 'ث</span>';
      row.onclick = function(){ switchScene(sc.id); refreshScenesList(); };
      list.appendChild(row);
    });
  }
  refreshScenesList();
  panes.scenes.querySelector('#pf6-add-scene').onclick = function() {
    addScene();
    refreshScenesList();
  };

  /* خلفية */
  makePane('bg',
    '<div style="margin-bottom:8px;font-weight:700">خلفية المشهد الحالي</div>' +
    '<input type="file" id="pf6-bg-file" accept="image/*" style="width:100%;box-sizing:border-box;border:1.5px dashed #087fbd;border-radius:9px;padding:9px;margin-bottom:6px;background:#f5fbff;font-family:inherit">' +
    '<div id="pf6-bg-prev" style="display:none;margin:6px 0"><img id="pf6-bg-img" style="width:100%;border-radius:9px;border:1px solid #d7e6ef;max-height:150px;object-fit:contain;background:#f7fbfe"></div>' +
    '<label style="display:block;margin:8px 0;font-size:11px;color:#6b8296">الملاءمة<select id="pf6-bg-fit" style="width:100%;margin-top:4px;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:12px"><option value="cover">تغطية</option><option value="contain">احتواء</option><option value="stretch">تمديد</option></select></label>' +
    '<div style="display:flex;gap:6px;margin-top:8px">' +
      '<button type="button" id="pf6-bg-apply" style="flex:1;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer">تطبيق</button>' +
      '<button type="button" id="pf6-bg-clear" style="padding:9px 14px;background:#6c7a89;color:#fff;border:0;border-radius:9px;font-family:inherit;cursor:pointer">إزالة</button>' +
    '</div>'
  );
  var bgUrl = '';
  panes.bg.querySelector('#pf6-bg-file').onchange = function(ev) {
    var f = ev.target.files && ev.target.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function() {
      bgUrl = String(rd.result || '');
      panes.bg.querySelector('#pf6-bg-prev').style.display = 'block';
      panes.bg.querySelector('#pf6-bg-img').src = bgUrl;
    };
    rd.readAsDataURL(f);
  };
  panes.bg.querySelector('#pf6-bg-apply').onclick = function() {
    if (!bgUrl) { toast('اختر صورة'); return; }
    snap();
    var sc = getActiveScene();
    if (sc) {
      sc.bg = sc.bg || {};
      sc.bg.type = 'image';
      sc.bg.imageSrc = bgUrl;
      sc.bg.imageFit = panes.bg.querySelector('#pf6-bg-fit').value;
    }
    refreshAll();
    toast('خلفية المشهد محدّثة');
  };
  panes.bg.querySelector('#pf6-bg-clear').onclick = function() {
    snap();
    var sc = getActiveScene();
    if (sc && sc.bg) {
      delete sc.bg.imageSrc;
      delete sc.bg.imageFit;
      sc.bg.type = 'gradient';
    }
    bgUrl = '';
    panes.bg.querySelector('#pf6-bg-prev').style.display = 'none';
    refreshAll();
    toast('أُزيلت');
  };

  /* نص */
  makePane('text',
    '<div style="margin-bottom:8px;font-weight:700">تأثير حركي للنصوص</div>' +
    '<label style="display:block;margin:8px 0;font-size:11px;color:#6b8296">النوع<select id="pf6-ta-type" style="width:100%;margin-top:4px;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:12px"><option value="none">بدون</option><option value="typewriter">آلة كاتبة</option><option value="wordReveal">ظهور الكلمات</option><option value="charReveal">ظهور بالقص</option></select></label>' +
    '<label style="display:block;margin:8px 0;font-size:11px;color:#6b8296">المدة (ث)<input type="number" id="pf6-ta-dur" value="1.5" min="0.2" max="10" step="0.1" style="width:100%;margin-top:4px;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:12px"></label>' +
    '<button type="button" id="pf6-ta-apply" style="width:100%;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;margin-top:6px">تطبيق</button>' +
    '<button type="button" id="pf6-ta-clear" style="width:100%;padding:9px;background:#6c7a89;color:#fff;border:0;border-radius:9px;font-family:inherit;cursor:pointer;margin-top:4px">إزالة</button>'
  );
  panes.text.querySelector('#pf6-ta-apply').onclick = function() {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    var t = panes.text.querySelector('#pf6-ta-type').value;
    var d = parseFloat(panes.text.querySelector('#pf6-ta-dur').value) || 1.5;
    snap();
    els.forEach(function(e) {
      if (e.type !== 'text') return;
      if (t === 'none') delete e.textAnim;
      else e.textAnim = { type: t, duration: d };
    });
    refreshAll();
    toast('تم التطبيق');
  };
  panes.text.querySelector('#pf6-ta-clear').onclick = function() {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    els.forEach(function(e){ delete e.textAnim; });
    refreshAll();
    toast('تمت الإزالة');
  };

  /* مؤثرات */
  makePane('fx',
    '<div style="margin-bottom:8px;font-weight:700">مؤثرات محفوظة</div>' +
    '<div id="pf6-fx-list" style="margin-bottom:8px"></div>' +
    '<button type="button" id="pf6-fx-save" style="width:100%;padding:9px;background:#092b55;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer">💾 حفظ مؤثر العنصر المحدد</button>'
  );
  function refreshFXList() {
    var list = panes.fx.querySelector('#pf6-fx-list');
    if (!list) return;
    var saved = SavedFX.all();
    if (!saved.length) {
      list.innerHTML = '<div style="padding:12px;text-align:center;color:#6b8296;font-size:11px;border:1px dashed #d7e6ef;border-radius:9px">لا مؤثرات محفوظة</div>';
      return;
    }
    list.innerHTML = '';
    saved.forEach(function(fx) {
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:4px;margin:3px 0;align-items:center';
      var a = document.createElement('button');
      a.type = 'button';
      a.textContent = fx.name;
      a.style.cssText = 'flex:1;text-align:right;padding:8px 10px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px';
      a.onclick = function() {
        var els = State.sel.map(getEl).filter(Boolean);
        if (!els.length) { toast('حدد عنصرًا'); return; }
        snap();
        els.forEach(function(e){ applyFX(e, fx.config); });
        refreshAll();
        toast('تم تطبيق: ' + fx.name);
      };
      var d = document.createElement('button');
      d.type = 'button';
      d.textContent = '×';
      d.style.cssText = 'padding:7px 11px;background:#fff;border:1px solid #d7e6ef;border-radius:8px;cursor:pointer;color:#c04545;font-family:inherit';
      d.onclick = function(){ SavedFX.remove(fx.id); refreshFXList(); };
      row.appendChild(a); row.appendChild(d); list.appendChild(row);
    });
  }
  refreshFXList();
  panes.fx.querySelector('#pf6-fx-save').onclick = function() {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    var el = els[els.length - 1];
    var n = prompt('اسم المؤثر:', el.name || el.type);
    if (!n) return;
    SavedFX.save(n, extractFX(el));
    refreshFXList();
    toast('تم الحفظ: ' + n);
  };

  /* مواضع */
  makePane('pos',
    '<div style="margin-bottom:8px;font-weight:700">موضع العناصر الجديدة</div>' +
    '<div id="pf6-pos-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:12px"></div>' +
    '<div style="margin-bottom:8px;font-weight:700">نقل العنصر المحدد</div>' +
    '<div id="pf6-pos-grid-move" style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-bottom:8px"></div>' +
    '<button type="button" id="pf6-pos-center" style="width:100%;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer">🎯 توسيط</button>'
  );
  function fillGrid(cont, pick) {
    var pos = [
      ['↖', 0, 0], ['↑', 0.5, 0], ['↗', 1, 0],
      ['←', 0, 0.5], ['⊕', 0.5, 0.5], ['→', 1, 0.5],
      ['↙', 0, 1], ['↓', 0.5, 1], ['↘', 1, 1]
    ];
    pos.forEach(function(po) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = po[0];
      b.dataset.px = po[1]; b.dataset.py = po[2];
      b.style.cssText = 'padding:12px 4px;border:1px solid #d7e6ef;border-radius:8px;background:#f7fbfe;font-family:inherit;font-size:16px;cursor:pointer;color:#102c49';
      b.onclick = function(){ pick(po[1], po[2], b); };
      cont.appendChild(b);
    });
  }
  fillGrid(panes.pos.querySelector('#pf6-pos-grid'), function(px, py, b) {
    window._pf6DefaultPos = { x: px, y: py };
    Array.prototype.forEach.call(panes.pos.querySelector('#pf6-pos-grid').children, function(c) {
      c.style.background = '#f7fbfe'; c.style.color = '#102c49';
    });
    b.style.background = '#087fbd'; b.style.color = '#fff';
    toast('موضع جديد محدد');
  });
  fillGrid(panes.pos.querySelector('#pf6-pos-grid-move'), function(px, py, b) {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    var p = State.project;
    els.forEach(function(e) {
      if (e.locked) return;
      e.x = Math.round(p.width * px - e.w / 2);
      e.y = Math.round(p.height * py - e.h / 2);
    });
    refreshGeom();
    toast('تم النقل');
  });
  panes.pos.querySelector('#pf6-pos-center').onclick = function() {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    var p = State.project;
    els.forEach(function(e) {
      if (e.locked) return;
      e.x = Math.round((p.width - e.w) / 2);
      e.y = Math.round((p.height - e.h) / 2);
    });
    refreshGeom();
    toast('توسيط');
  };

  btn.onclick = function() {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    if (panel.style.display !== 'none') refreshScenesList();
  };

  /* ========== BOOT ========== */
  buildSceneBar();
  attachLP();
  setTimeout(attachLP, 800);
  setTimeout(buildSceneBar, 800);

  log('✅ v6.3 ready — scenes:', State.project.scenes.length);
})();
