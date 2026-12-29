
(function primofiMotionV6() {
  if (window.__PRIMOFI_V6__ === true) return;
  if (typeof State === 'undefined' || !State.project) {
    if (!window.__PRIMOFI_V6_RETRY__) {
      window.__PRIMOFI_V6_RETRY__ = true;
      setTimeout(function() {
        window.__PRIMOFI_V6_RETRY__ = false;
        primofiMotionV6();
      }, 800);
    }
    return;
  }
  window.__PRIMOFI_V6__ = true;

  function log() {
    var a = Array.prototype.slice.call(arguments);
    a.unshift('[PF6]');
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
  function getEl(id) {
    if (typeof findEl === 'function') return findEl(id);
    if (State && State.project && State.project.elements) {
      return State.project.elements.filter(function(e){ return e.id === id; })[0];
    }
    return null;
  }
  function refresh() {
    try { if (typeof Renderer !== 'undefined' && Renderer.render) Renderer.render(); } catch(e){}
    try { if (typeof Overlay !== 'undefined' && Overlay.update) Overlay.update(); } catch(e){}
  }
  function refreshGeom() {
    try { if (typeof Renderer !== 'undefined' && Renderer.render) Renderer.render(); } catch(e){}
    try { if (typeof Overlay !== 'undefined' && Overlay.update) Overlay.update(); } catch(e){}
    try { if (typeof Inspector !== 'undefined' && Inspector.syncGeometry) Inspector.syncGeometry(); } catch(e){}
  }
  function refreshAll() {
    try { if (typeof Render !== 'undefined' && Render.all) Render.all(); } catch(e){}
  }

  /* ============ 1. خلفية من صورة ============ */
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
    log('BG extended');
  })();

  /* ============ 2. نص حركي ============ */
  (function() {
    if (typeof Scene === 'undefined') return;
    if (Scene.draw && !Scene._pf6Time) {
      var origDraw = Scene.draw;
      Scene.draw = function(ctx, p, t, opts) {
        Scene._pf6Time = t;
        return origDraw.call(Scene, ctx, p, t, opts);
      };
      Scene._pf6Time = null;
    }
    if (!Scene.drawText) return;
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
    log('Text anims extended');
  })();

  /* ============ 3. Trim Path ============ */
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
    log('Trim path extended');
  })();

  /* ============ 4. مواضع تلقائية ============ */
  window._pf6DefaultPos = window._pf6DefaultPos || { x: 0.5, y: 0.5 };
  function autoPos(el) {
    if (!el || !State.project || !Array.isArray(State.project.elements)) return;
    var p = State.project;
    var pref = window._pf6DefaultPos || { x: 0.5, y: 0.5 };
    function overlaps(cx, cy, cw, ch) {
      return p.elements.some(function(o) {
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
      var b = State.project && State.project.elements ? State.project.elements.length : 0;
      var r = orig.apply(this, arguments);
      try {
        var a = State.project && State.project.elements ? State.project.elements.length : 0;
        if (a > b) {
          var n = State.project.elements[State.project.elements.length - 1];
          if (n && !n._pf6Pos) { autoPos(n); n._pf6Pos = true; refreshGeom(); }
        }
      } catch(e) { log('wrapAdd err', e); }
      return r;
    };
    wrapped._pf6W = true;
    window[name] = wrapped;
  }
  ['addText','addShape','addImageFile','addPresetText','addFx'].forEach(wrapAdd);

  /* ============ 5. مؤثرات محفوظة ============ */
  var FX_KEY = 'primofi_v6_fx';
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

  /* ============ 6. القائمة المنسدلة ============ */
  function closeMenus() { var m = document.getElementById('pf6-ctx'); if (m) m.remove(); }
  function openCtx(x, y, el) {
    closeMenus();
    var menu = document.createElement('div');
    menu.id = 'pf6-ctx';
    menu.style.cssText = 'position:fixed;z-index:2147483600;background:#fff;border:1px solid #9fd0e4;border-radius:10px;box-shadow:0 14px 36px #092b5533;padding:6px;font-family:Tahoma,Arial,sans-serif;font-size:12px;min-width:190px;direction:rtl';
    menu.style.left = Math.min(x, window.innerWidth - 230) + 'px';
    menu.style.top = Math.min(y, window.innerHeight - 340) + 'px';
    var items = [
      { l: '✎ تحرير', f: function() {
        State.sel = [el.id];
        try { if (typeof Render !== 'undefined' && Render.selection) Render.selection(); } catch(e){}
        setTimeout(function(){ var t = document.getElementById('insText'); if (t) { t.focus(); t.select(); } }, 60);
      }},
      { l: '⧉ تكرار', f: function() { State.sel = [el.id]; if (typeof dupSel === 'function') dupSel(); }},
      { l: '📋 نسخ المؤثر', f: function() { window._pf6Clip = extractFX(el); toast('تم نسخ المؤثر'); }},
      { l: '📥 لصق مؤثر', f: function() {
        if (!window._pf6Clip) { toast('الحافظة فارغة'); return; }
        snap(); applyFX(el, window._pf6Clip); refreshAll(); toast('تم اللصق');
      }},
      { l: '💾 حفظ المؤثر', f: function() {
        var n = prompt('اسم المؤثر:', el.name || el.type);
        if (!n) return;
        SavedFX.save(n, extractFX(el)); refreshFXList(); toast('تم الحفظ: ' + n);
      }},
      { l: '🎯 توسيط', f: function() { State.sel = [el.id]; if (typeof centerSel === 'function') centerSel(); }},
      { l: el.visible === false ? '👁 إظهار' : '🚫 إخفاء', f: function() { el.visible = el.visible === false ? true : false; refresh(); }},
      { l: el.locked ? '🔓 فتح' : '🔒 قفل', f: function() { el.locked = !el.locked; refresh(); }},
      { l: '🗑 حذف', f: function() { State.sel = [el.id]; if (typeof delSel === 'function') delSel(); }}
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
    if (!view || view._pf6LP) return;
    view._pf6LP = true;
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
      if (timer && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) { clearTimeout(timer); timer = null; }
    });
    view.addEventListener('pointerup', function() { if (timer) { clearTimeout(timer); timer = null; } });
    view.addEventListener('pointercancel', function() { if (timer) { clearTimeout(timer); timer = null; } });
  }

  /* ============ 7. اللصق الشامل ============ */
  function detectFormat(s) {
    if (!s) return 'unknown';
    s = s.trim();
    if (s.charAt(0) === '{' || s.charAt(0) === '[') {
      try {
        var o = JSON.parse(s);
        if (o.version && Array.isArray(o.elements)) return 'primo-json';
        if (o.v && o.layers) return 'lottie';
        if (Array.isArray(o.elements)) return 'primo-json';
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
    el.start = 0; el.duration = p.duration || 5;
    el.motion = { in: { type: 'fade', duration: 0.6, easing: 'easeOut' }, out: { type: 'none', duration: 0.4, easing: 'easeIn' } };
    el.kf = el.kf || [];
    p.elements.push(el);
    State.sel = [el.id];
    State.live = false;
    refreshAll();
    toast('تمت إضافة SVG');
  }
  function pasteJSON(parsed) {
    try {
      var mig = (typeof migrate === 'function') ? migrate(parsed) : parsed;
      snap();
      State.project = mig;
      State.sel = [];
      State.bgSelected = false;
      State.keySel = null;
      State.live = false;
      State.time = 0;
      refreshAll();
      try { if (typeof Timeline !== 'undefined' && Timeline.render) Timeline.render(); } catch(e){}
      try { if (typeof Layers !== 'undefined' && Layers.render) Layers.render(); } catch(e){}
      try { if (typeof Inspector !== 'undefined' && Inspector.render) Inspector.render(); } catch(e){}
      toast('تم تحميل المشروع (' + (mig.elements || []).length + ' عنصر)');
    } catch(e) { toast('فشل JSON: ' + e.message); }
  }
  function handlePaste(src) {
    var fmt = detectFormat(src);
    log('Paste fmt:', fmt);
    if (fmt === 'primo-json') {
      try { pasteJSON(JSON.parse(src)); return 'loaded'; }
      catch(e) { toast('JSON خطأ: ' + e.message); return 'error'; }
    }
    if (fmt === 'svg') {
      try { pasteSVG(src); return 'loaded'; }
      catch(e) { toast('SVG خطأ: ' + e.message); return 'error'; }
    }
    if (fmt === 'lottie') {
      toast('Lottie مكتشف — استخدم SVG مؤقتًا (قيد التطوير)');
      return 'recognized';
    }
    if (fmt === 'html') { toast('HTML: استخدم SVG من AI'); return 'unsupported'; }
    toast('الصيغة غير معروفة'); return 'unknown';
  }

  /* ============ 8. Prompts جاهزة ============ */
  var PROMPTS = {
    ad: {
      title: '📢 إعلان قصير (15 ثانية)',
      hint: 'لإعلانات المنتجات والخدمات',
      text: 'أنت مصمم موشن جرافيك. سأصف إعلانًا، وأنت تولّد JSON صالح بمخطط PrimoFi.\n\n== المخطط ==\n{\n  "version": 2, "format": "9:16", "duration": 15,\n  "bg": { "type": "gradient", "c1": "#092b55", "c2": "#087fbd", "accent": "#26b5dc" },\n  "elements": [\n    {\n      "type": "text", "text": "النص",\n      "x": 60, "y": 300, "w": 420, "h": 120,\n      "fontSize": 42, "fontWeight": "bold", "color": "#ffffff",\n      "direction": "rtl", "align": "center",\n      "start": 0, "duration": 5,\n      "motion": { "in": { "type": "rise", "duration": 0.6, "easing": "easeOut" }, "out": { "type": "fade", "duration": 0.4, "easing": "easeIn" } }\n    }\n  ]\n}\n\n== الخصائص المتاحة ==\n- type: text | shape | image | fx\n- x, y, w, h (اللوحة 540×960 لـ 9:16)\n- start, duration (ثانية)\n- motion.in/out.type: none | fade | rise | drop | slideRight | slideLeft | zoomIn | zoomOut | pop | rotateIn | flipIn | blurIn\n- easing: linear | easeIn | easeOut | easeInOut | backOut | elastic | bounce\n- shape: rect | circle | line | pill | triangle\n- color, grad, shadow, stroke, glow, blur\n- textAnim: { "type": "typewriter" | "wordReveal" | "charReveal", "duration": 1.5 }\n- trim: { "on": true, "start": 0, "end": 1 } (للخطوط والدوائر)\n\n== قواعد ==\n1. direction: "rtl" للنصوص العربية\n2. لا تزد عن 15 عنصرًا\n3. كل عنصر له start و duration\n4. أخرج JSON فقط بدون شرح\n\n== الإعلان ==\n[اكتب هنا: المنتج، الجمهور، الرسالة، الألوان المفضلة]'
    },
    explain: {
      title: '📚 شرح تعليمي (30 ثانية)',
      hint: 'للشروحات والمفاهيم',
      text: 'أنت مصمم محتوى تعليمي. سأصف مفهومًا، وأنت تولّد JSON بمخطط PrimoFi لشرحه.\n\n== المخطط ==\n{\n  "version": 2, "format": "16:9", "duration": 30,\n  "bg": { "type": "soft", "c1": "#ffffff", "c2": "#eaf6fc" },\n  "elements": [\n    {\n      "type": "text", "text": "المفهوم",\n      "x": 100, "y": 60, "w": 760, "h": 80,\n      "fontSize": 48, "fontWeight": "bold", "color": "#092b55",\n      "direction": "rtl", "align": "center",\n      "start": 0, "duration": 30,\n      "motion": { "in": { "type": "fade", "duration": 0.8 }, "out": { "type": "none" } }\n    },\n    {\n      "type": "text", "text": "النقطة الأولى",\n      "x": 100, "y": 200, "w": 700, "h": 60,\n      "fontSize": 28, "color": "#087fbd",\n      "direction": "rtl", "align": "right",\n      "start": 2, "duration": 10,\n      "motion": { "in": { "type": "slideRight", "duration": 0.5 }, "out": { "type": "fade", "duration": 0.4 } }\n    }\n  ]\n}\n\n[نفس القواعد: 15 عنصرًا كحد أقصى، rtl، JSON فقط]\n\n== المفهوم ==\n[اكتب المفهوم + 3-5 نقاط]'
    },
    product: {
      title: '🛍️ استعراض منتج (20 ثانية)',
      hint: 'لعرض مميزات منتج',
      text: 'أنت مصمم إعلانات منتجات. سأصف منتجًا، وأنت تولّد JSON بمخطط PrimoFi.\n\n== المخطط ==\n{\n  "version": 2, "format": "9:16", "duration": 20,\n  "bg": { "type": "gradient", "c1": "#f8fbff", "c2": "#d8ecf7" },\n  "elements": [\n    {\n      "type": "text", "text": "اسم المنتج",\n      "x": 40, "y": 80, "w": 460, "h": 90,\n      "fontSize": 48, "fontWeight": "bold", "color": "#092b55",\n      "direction": "rtl", "align": "center",\n      "start": 0, "duration": 20,\n      "textAnim": { "type": "typewriter", "duration": 1.5 }\n    },\n    {\n      "type": "shape", "shape": "pill",\n      "x": 60, "y": 200, "w": 420, "h": 60,\n      "color": "#087fbd", "radius": 30,\n      "start": 2, "duration": 6,\n      "motion": { "in": { "type": "slideRight", "duration": 0.5 }, "out": { "type": "fade", "duration": 0.4 } }\n    },\n    {\n      "type": "text", "text": "الميزة 1",\n      "x": 60, "y": 215, "w": 420, "h": 40,\n      "fontSize": 24, "color": "#ffffff",\n      "direction": "rtl", "align": "center",\n      "start": 2, "duration": 6,\n      "motion": { "in": { "type": "fade", "duration": 0.5 }, "out": { "type": "fade", "duration": 0.4 } }\n    }\n  ]\n}\n\n[نفس القواعد]\n\n== المنتج ==\n[الاسم، 3-5 مميزات، الجمهور]'
    },
    social: {
      title: '📱 منشور سوشيال (10 ثوان)',
      hint: 'لإنستغرام/تويتر',
      text: 'أنت مصمم محتوى سوشيال. سأكتب فكرة، وأنت تولّد JSON بمخطط PrimoFi لمنشور 10 ثوان.\n\n== المخطط ==\n{\n  "version": 2, "format": "1:1", "duration": 10,\n  "bg": { "type": "gradient", "c1": "#092b55", "c2": "#087fbd" },\n  "elements": [\n    {\n      "type": "text", "text": "النص الرئيسي",\n      "x": 60, "y": 180, "w": 420, "h": 180,\n      "fontSize": 48, "fontWeight": "bold", "color": "#ffffff",\n      "direction": "rtl", "align": "center",\n      "start": 0, "duration": 10,\n      "textAnim": { "type": "wordReveal", "duration": 1.5 },\n      "motion": { "in": { "type": "pop", "duration": 0.5, "easing": "backOut" }, "out": { "type": "none" } }\n    }\n  ]\n}\n\n[نفس القواعد]\n\n== الفكرة ==\n[اقتراح، نص، مزاج]'
    },
    intro: {
      title: '🎬 افتتاحية (5 ثوان)',
      hint: 'بداية فيديو أو عرض',
      text: 'أنت مصمم افتتاحيات فيديو. سأكتب موضوعًا، وأنت تولّد JSON بمخطط PrimoFi لافتتاحية 5 ثوان.\n\n== المخطط ==\n{\n  "version": 2, "format": "16:9", "duration": 5,\n  "bg": { "type": "dark", "c1": "#04162c", "c2": "#0a3058" },\n  "elements": [\n    {\n      "type": "shape", "shape": "line",\n      "x": 200, "y": 280, "w": 560, "h": 6,\n      "lineWidth": 6, "color": "#26b5dc",\n      "start": 0, "duration": 5,\n      "trim": { "on": true, "start": 0, "end": 1 },\n      "kf": [\n        { "id": "k1", "t": 0, "trimEnd": 0, "ease": "easeOut" },\n        { "id": "k2", "t": 2, "trimEnd": 1 }\n      ]\n    },\n    {\n      "type": "text", "text": "العنوان",\n      "x": 200, "y": 250, "w": 560, "h": 60,\n      "fontSize": 42, "fontWeight": "bold", "color": "#ffffff",\n      "direction": "rtl", "align": "center",\n      "start": 1.5, "duration": 3.5,\n      "motion": { "in": { "type": "fade", "duration": 0.8 }, "out": { "type": "none" } }\n    }\n  ]\n}\n\n[نفس القواعد]\n\n== الموضوع ==\n[العنوان، الأسلوب (سينمائي/تقني/ودود)]'
    }
  };

  /* ============ 9. اللوحة ============ */
  if (document.getElementById('pf6-btn')) return;
  var btn = document.createElement('button');
  btn.id = 'pf6-btn';
  btn.type = 'button';
  btn.textContent = '⚡ v6.0';
  btn.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483600;background:#092b55;color:#fff;border:2px solid #26b5dc;border-radius:999px;padding:9px 15px;font-family:Tahoma,Arial,sans-serif;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 8px 22px #092b5544;direction:rtl';
  document.body.appendChild(btn);

  var panel = document.createElement('div');
  panel.id = 'pf6-panel';
  panel.style.cssText = 'display:none;position:fixed;right:14px;bottom:60px;z-index:2147483601;width:min(94vw,460px);max-height:82vh;overflow:auto;background:#fff;border:1px solid #9fd0e4;border-radius:14px;padding:12px;box-shadow:0 18px 48px #092b5533;font-family:Tahoma,Arial,sans-serif;direction:rtl;color:#102c49;font-size:12px';
  document.body.appendChild(panel);

  var tabsBar = document.createElement('div');
  tabsBar.style.cssText = 'display:flex;gap:4px;margin-bottom:10px;flex-wrap:wrap';
  panel.appendChild(tabsBar);
  var TABS = [
    { id: 'paste', l: '📋 لصق' },
    { id: 'prompts', l: '🎓 AI' },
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

  /* --- لصق --- */
  makePane('paste',
    '<div style="margin-bottom:8px;font-weight:700">الصق كود من AI</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:8px">يدعم: JSON (PrimoFi) • SVG • يكتشف Lottie</div>' +
    '<textarea id="pf6-paste-in" rows="7" placeholder="الصق هنا..." style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:8px;padding:8px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left"></textarea>' +
    '<button type="button" id="pf6-paste-btn" style="width:100%;padding:10px;background:#087fbd;color:#fff;border:0;border-radius:9px;font-family:inherit;font-weight:700;cursor:pointer;margin-top:6px">🔍 اكتشاف وإضافة</button>' +
    '<div id="pf6-paste-info" style="margin-top:8px;font-size:11px;color:#6b8296"></div>'
  );
  panes.paste.querySelector('#pf6-paste-btn').onclick = function() {
    var s = panes.paste.querySelector('#pf6-paste-in').value;
    if (!s.trim()) { toast('الصق شيئًا'); return; }
    var fmt = detectFormat(s);
    panes.paste.querySelector('#pf6-paste-info').textContent = 'الصيغة: ' + fmt;
    handlePaste(s);
  };

  /* --- AI --- */
  var pListHTML = '<div style="margin-bottom:8px;font-weight:700">Prompts جاهزة</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:8px">انسخ → ChatGPT/Claude → أضف فكرتك → الصق JSON في تبويب لصق</div>' +
    '<div id="pf6-prompts"></div>';
  makePane('prompts', pListHTML);
  var pList = panes.prompts.querySelector('#pf6-prompts');
  Object.keys(PROMPTS).forEach(function(k) {
    var pr = PROMPTS[k];
    var card = document.createElement('div');
    card.style.cssText = 'border:1px solid #d7e6ef;border-radius:9px;padding:10px;margin:6px 0;background:#fbfdff';
    card.innerHTML = '<div style="font-weight:700;margin-bottom:4px">' + pr.title + '</div>' +
      '<div style="font-size:10px;color:#6b8296;margin-bottom:6px">' + pr.hint + '</div>';
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = '📋 نسخ';
    b.style.cssText = 'width:100%;padding:8px;background:#087fbd;color:#fff;border:0;border-radius:7px;font-family:inherit;font-weight:700;cursor:pointer;font-size:12px';
    b.onclick = function() {
      copyTxt(pr.text, b, '📋 نسخ', '✅ تم!');
    };
    card.appendChild(b);
    pList.appendChild(card);
  });
  function copyTxt(txt, btnEl, lbl, ok) {
    var done = function() {
      if (btnEl) { btnEl.textContent = ok; setTimeout(function(){ btnEl.textContent = lbl; }, 2000); }
      toast('تم النسخ');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done).catch(function(){ fallbackCopy(txt, done); });
    } else fallbackCopy(txt, done);
  }
  function fallbackCopy(txt, cb) {
    try {
      var ta = document.createElement('textarea');
      ta.value = txt;
      ta.style.cssText = 'position:fixed;left:-9999px';
      document.body.appendChild(ta); ta.select();
      document.execCommand('copy'); ta.remove();
      if (cb) cb();
    } catch(e){}
  }

  /* --- خلفية --- */
  makePane('bg',
    '<div style="margin-bottom:8px;font-weight:700">خلفية من صورة</div>' +
    '<input type="file" id="pf6-bg-file" accept="image/*" style="width:100%;box-sizing:border-box;border:1.5px dashed #087fbd;border-radius:9px;padding:9px;margin-bottom:6px;background:#f5fbff;font-family:inherit">' +
    '<div id="pf6-bg-prev" style="display:none;margin:6px 0"><img id="pf6-bg-img" style="width:100%;border-radius:9px;border:1px solid #d7e6ef;max-height:150px;object-fit:contain;background:#f7fbfe"></div>' +
    '<label style="display:block;margin:8px 0;font-size:11px;color:#6b8296">الملاءمة<select id="pf6-bg-fit" style="width:100%;margin-top:4px;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:12px"><option value="cover">تغطية</option><option value="contain">احتواء</option><option value="stretch">تمديد</option></select></label>' +
    '<label style="display:flex;align-items:center;gap:6px;margin:6px 0;font-size:11px;color:#6b8296"><input type="checkbox" id="pf6-bg-ov"> تظليل</label>' +
    '<label style="display:block;margin:6px 0;font-size:11px;color:#6b8296">لون التظليل<input type="color" id="pf6-bg-ovc" value="#000000" style="width:100%;height:32px;margin-top:4px;border:1px solid #d7e6ef;border-radius:8px"></label>' +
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
    State.project.bg = State.project.bg || {};
    State.project.bg.type = 'image';
    State.project.bg.imageSrc = bgUrl;
    State.project.bg.imageFit = panes.bg.querySelector('#pf6-bg-fit').value;
    if (panes.bg.querySelector('#pf6-bg-ov').checked) {
      State.project.bg.imageOverlay = panes.bg.querySelector('#pf6-bg-ovc').value;
    } else delete State.project.bg.imageOverlay;
    refreshAll();
    toast('تم التطبيق');
  };
  panes.bg.querySelector('#pf6-bg-clear').onclick = function() {
    snap();
    if (State.project.bg) {
      delete State.project.bg.imageSrc;
      delete State.project.bg.imageFit;
      delete State.project.bg.imageOverlay;
      State.project.bg.type = 'gradient';
    }
    bgUrl = '';
    panes.bg.querySelector('#pf6-bg-prev').style.display = 'none';
    refreshAll();
    toast('تمت الإزالة');
  };

  /* --- نص --- */
  makePane('text',
    '<div style="margin-bottom:8px;font-weight:700">تأثير حركي للنصوص</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:8px">حدد عنصرًا نصيًا ثم اختر التأثير</div>' +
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
    toast('تم التطبيق — جرّب المعاينة');
  };
  panes.text.querySelector('#pf6-ta-clear').onclick = function() {
    var els = State.sel.map(getEl).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    els.forEach(function(e){ delete e.textAnim; });
    refreshAll();
    toast('تمت الإزالة');
  };

  /* --- مؤثرات --- */
  makePane('fx',
    '<div style="margin-bottom:8px;font-weight:700">مؤثرات محفوظة</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:6px">تُحفظ محليًا، تبقى بعد إعادة الفتح</div>' +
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

  /* --- مواضع --- */
  makePane('pos',
    '<div style="margin-bottom:8px;font-weight:700">موضع العناصر الجديدة</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:6px">موضع كل عنصر جديد</div>' +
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
    toast('موضع العناصر الجديدة');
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
    toast('تم التوسيط');
  };

  btn.onclick = function() {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  };

  /* --- Boot --- */
  attachLP();
  setTimeout(attachLP, 800);
  var grid = panes.pos.querySelector('#pf6-pos-grid');
  if (grid) {
    var pr = window._pf6DefaultPos || { x: 0.5, y: 0.5 };
    Array.prototype.forEach.call(grid.children, function(c) {
      if (parseFloat(c.dataset.px) === pr.x && parseFloat(c.dataset.py) === pr.y) {
        c.style.background = '#087fbd'; c.style.color = '#fff';
      }
    });
  }
  log('✅ v6.0 ready');
})();
