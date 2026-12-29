
(function () {
  'use strict';

  /* B) Ensure #stageWrap is wrapped inside #fitbox */
  var swNode = document.getElementById('stageWrap');
  if (swNode && !document.getElementById('fitbox') && swNode.parentNode) {
    var fbNode = document.createElement('div');
    fbNode.id = 'fitbox';
    swNode.parentNode.insertBefore(fbNode, swNode);
    fbNode.appendChild(swNode);
  }

  /* C & D) Replace Renderer.fit() verbatim while keeping render(), request(), and stagePoint(ev) untouched */
  if (typeof Renderer !== 'undefined' && Renderer) {
    Renderer.fit = function fit() {
      const p = State.project, ws = $('#workspace'), st = $('#stage'), sw = $('#stageWrap'), fb = $('#fitbox');
      if (!p || !ws || !st || !sw) return;
      const availW = Math.max(120, ws.clientWidth - 24);
      const availH = Math.max(120, ws.clientHeight - 24);
      let sc = Math.min(availW / p.width, availH / p.height);
      if (!isFinite(sc) || sc <= 0) sc = 0.5;
      sc = Math.max(0.25, Math.min(sc, 1.8));
      State.scale = sc;
      st.style.width = p.width + 'px'; st.style.height = p.height + 'px';
      st.style.transform = 'none'; st.style.left = '0'; st.style.top = '0';
      sw.style.width = p.width + 'px'; sw.style.height = p.height + 'px';
      sw.style.transform = 'scale(' + sc + ')';
      sw.style.transformOrigin = '0 0';
      sw.style.margin = '0';
      sw.style.maxWidth = 'none';
      if (fb) {
        fb.style.width = (p.width * sc) + 'px';
        fb.style.height = (p.height * sc) + 'px';
        fb.style.margin = 'auto';
      }
      const v = this.view; if (v) { v.style.width = p.width + 'px'; v.style.height = p.height + 'px'; }
      const ov = $('#overlay'); if (ov) { ov.style.width = p.width + 'px'; ov.style.height = p.height + 'px'; }
    };
  }

  /* E) Re-run fit() after layout settles + ResizeObserver on #workspace */
  function runRefit() {
    if (typeof Renderer !== 'undefined' && Renderer.fit) {
      Renderer.fit();
      Renderer.render();
      if (typeof Overlay !== 'undefined' && Overlay.update) Overlay.update();
    }
  }
  requestAnimationFrame(runRefit);
  setTimeout(runRefit, 180);
  setTimeout(runRefit, 600);
  if (window.ResizeObserver) {
    var wsObsNode = document.getElementById('workspace');
    if (wsObsNode) {
      new ResizeObserver(function () { requestAnimationFrame(runRefit); }).observe(wsObsNode);
    }
  }

  /* v2.2 Upgrade: Unlimited duration, dual KF mode, local video, extended Anim/FX, AI tasks */
  ['tlDuration', 'videoLength', 'aiDuration'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.removeAttribute('max');
  });

  if (typeof Anim !== 'undefined' && Anim.list && Anim.preset) {
    Object.assign(Anim.list, {
      swingIn: 'تأرجح للدخول',
      elasticPop: 'انبثاق مرن',
      spiralIn: 'دخول حلزوني',
      glitchShift: 'اهتزاز رقمي',
      curtainX: 'ستارة أفقية',
      curtainY: 'ستارة رأسية',
      cornerTL: 'دخول من الزاوية العلوية اليسرى',
      cornerTR: 'دخول من الزاوية العلوية اليمنى',
      cornerBL: 'دخول من الزاوية السفلية اليسرى',
      cornerBR: 'دخول من الزاوية السفلية اليمنى',
      floatPulse: 'طفو ناعم'
    });
    var origPreset = Anim.preset.bind(Anim);
    Anim.preset = function (type, p, el) {
      var w = (el && el.w) || 160;
      var h = (el && el.h) || 90;
      switch (type) {
        case 'swingIn': return { opacity: p, rot: (1 - p) * 24, dy: (1 - p) * -28, scale: 0.9 + 0.1 * p };
        case 'elasticPop': return { opacity: Math.min(1, p * 1.5), scale: 0.35 + 0.65 * p, rot: (1 - p) * -8 };
        case 'spiralIn': return { opacity: p, rot: (1 - p) * -140, scale: 0.25 + 0.75 * p };
        case 'glitchShift': return { opacity: p, dx: (1 - p) * Math.sin(p * Math.PI * 9) * 28, sx: 1 + (1 - p) * Math.cos(p * Math.PI * 7) * 0.14 };
        case 'curtainX': return { opacity: Math.min(1, p * 1.4), sx: Math.max(0.02, p) };
        case 'curtainY': return { opacity: Math.min(1, p * 1.4), scale: Math.max(0.05, p) };
        case 'cornerTL': return { opacity: p, dx: (1 - p) * -(w * 0.6 + 220), dy: (1 - p) * -(h * 0.6 + 280), rot: (1 - p) * -14, scale: 0.76 + 0.24 * p };
        case 'cornerTR': return { opacity: p, dx: (1 - p) * (w * 0.6 + 220), dy: (1 - p) * -(h * 0.6 + 280), rot: (1 - p) * 14, scale: 0.76 + 0.24 * p };
        case 'cornerBL': return { opacity: p, dx: (1 - p) * -(w * 0.6 + 220), dy: (1 - p) * (h * 0.6 + 280), rot: (1 - p) * -12, scale: 0.76 + 0.24 * p };
        case 'cornerBR': return { opacity: p, dx: (1 - p) * (w * 0.6 + 220), dy: (1 - p) * (h * 0.6 + 280), rot: (1 - p) * 12, scale: 0.76 + 0.24 * p };
        case 'floatPulse': return { opacity: Math.min(1, p * 1.3), dy: Math.sin(p * Math.PI * 2) * 10, scale: 0.94 + 0.06 * p };
        default: return origPreset(type, p, el);
      }
    };
  }

  if (typeof FX !== 'undefined' && FX.list) {
    Object.assign(FX.list, {
      scanlines: 'خطوط مسح سينمائية',
      vignette: 'تعتيم حواف درامي',
      confetti: 'شرارات احتفالية'
    });
    var origFxDraw = FX.draw.bind(FX);
    FX.draw = function (ctx, el, t) {
      var type = el.fx;
      if (type !== 'scanlines' && type !== 'vignette' && type !== 'confetti') {
        return origFxDraw(ctx, el, t);
      }
      var w = Math.max(1, el.w), h = Math.max(1, el.h), tt = t || 0;
      var col = el.color || '#26b5dc', col2 = el.color2 || '#087fbd';
      var it = el.intensity == null ? 0.6 : +el.intensity;
      var sp = el.speed == null ? 1 : +el.speed;
      ctx.save();
      ctx.translate(el.x, el.y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      if (type === 'scanlines') {
        var offset = (tt * sp * 24) % 8;
        ctx.fillStyle = rgba(col, 0.14 * it);
        for (var y = offset; y < h; y += 8) ctx.fillRect(0, y, w, 2);
      } else if (type === 'vignette') {
        var g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, rgba(col, 0.72 * it));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (type === 'confetti') {
        var rnd = rng(hashStr(String(el.id)));
        var n = clamp(el.count == null ? 28 : +el.count, 6, 90);
        for (var i = 0; i < n; i++) {
          var bx = rnd() * w, by = rnd() * h, sz = 4 + rnd() * 6, spd = 25 + rnd() * 55;
          var py = (by + tt * sp * spd) % h;
          var px = bx + Math.sin(tt * sp * 2 + i) * 14;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(tt * sp * 2 + i);
          ctx.fillStyle = rgba(i % 2 === 0 ? col : col2, 0.85 * it);
          ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2);
          ctx.restore();
        }
      }
      ctx.restore();
    };
  }

  var VideoCache = new Map();
  function getVideoObj(src) {
    var entry = VideoCache.get(src);
    if (!entry) {
      var v = document.createElement('video');
      v.src = src;
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      entry = { video: v, ready: false };
      v.addEventListener('loadeddata', function () {
        entry.ready = true;
        try { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e) {}
        if (typeof Renderer !== 'undefined') { try { Renderer.request(); } catch (e) {} }
        try { if (typeof Render !== 'undefined') Render.selection(); } catch (e) {}
      });
      v.addEventListener('canplay', function () { entry.ready = true; try { if (typeof Render !== 'undefined') Render.selection(); } catch (e) {} });
      VideoCache.set(src, entry);
    }
    return entry;
  }

  window.addVideoFile = function (ev) {
    var f = ev && ev.target && ev.target.files ? ev.target.files[0] : null;
    if (!f) return;
    ev.target.value = '';
    var url = URL.createObjectURL(f);
    var _reader = new FileReader(); _reader.onload = function () { window.__pfLastVideoDataUrl = String(_reader.result || ''); }; try { _reader.readAsDataURL(f); } catch (e) {}
    var v = document.createElement('video');
    v.src = url;
    v.muted = true;
    v.playsInline = true;
    v.preload = 'metadata';
    v.onloadedmetadata = function () {
      var clipDur = Math.max(0.5, Math.round((v.duration || 5) * 100) / 100);
      if (clipDur > State.project.duration) State.project.duration = clipDur;
      History.snap(true);
      var e = defaultEl('image');
      e.type = 'video';
      e.src = window.__pfLastVideoDataUrl || url;
      e.name = f.name || 'فيديو';
      e.imgName = f.name || 'فيديو';
      e.w = Math.round(State.project.width * 0.85);
      e.h = v.videoWidth ? Math.round(e.w * v.videoHeight / v.videoWidth) : 300;
      e.x = Math.round((State.project.width - e.w) / 2);
      e.y = Math.round((State.project.height - e.h) / 2);
      e.start = r2(State.time || 0);
      e.duration = clipDur;
      e.trimStart = 0;
      e.volume = 0;
      if (e.start + e.duration > State.project.duration) State.project.duration = r2(e.start + e.duration);
      State.project.elements.push(e);
      State.sel = [e.id];
      State.bgSelected = false;
      State.keySel = null;
      Render.all();
      toast('تمت إضافة الفيديو (' + clipDur + ' ث)');
    };
  };

  var vidInput = document.createElement('input');
  vidInput.type = 'file';
  vidInput.id = 'videoClipFile';
  vidInput.accept = 'video/*';
  vidInput.hidden = true;
  vidInput.addEventListener('change', window.addVideoFile);
  document.body.appendChild(vidInput);

  var addGrid = document.querySelector('#tab-add .grid2');
  if (addGrid) {
    var addBtn = document.createElement('button');
    addBtn.textContent = '＋ فيديو';
    addBtn.onclick = function () { vidInput.click(); };
    addGrid.appendChild(addBtn);
  }
  var toolbar = document.querySelector('.toolbar');
  if (toolbar) {
    var tbBtn = document.createElement('button');
    tbBtn.textContent = '＋ فيديو';
    tbBtn.onclick = function () { vidInput.click(); };
    toolbar.insertBefore(tbBtn, toolbar.children[3] || null);
  }

  function computeRequiredDuration(list, fallback) {
    var maxEnd = Number(fallback) || 5;
    (list || []).forEach(function (el) {
      if (!el || typeof el !== 'object') return;
      var s = Math.max(0, +el.start || 0);
      var d = Math.max(0.2, +el.duration || 0);
      if (s + d > maxEnd) maxEnd = s + d;
    });
    return Math.max(1, Math.round(maxEnd * 100) / 100);
  }

  function normalizeKeyframesForElement(el) {
    if (!el || !Array.isArray(el.kf) || !el.kf.length) return;
    var minT = Math.min.apply(null, el.kf.map(function (k) { return +k.t || 0; }));
    var maxT = Math.max.apply(null, el.kf.map(function (k) { return +k.t || 0; }));
    if (el.start > 0.05 && minT >= 0 && maxT <= el.duration + 0.05) {
      el.kf.forEach(function (k) { k.t = Math.round((el.start + (+k.t || 0)) * 100) / 100; });
    }
  }

  var origMigrate = window.migrate;
  if (typeof origMigrate === 'function') {
    window.migrate = function (p) {
      if (p && Array.isArray(p.elements)) {
        p = Object.assign({}, p, { duration: computeRequiredDuration(p.elements, p.duration || 5) });
      }
      var res = origMigrate(p);
      if (p && Array.isArray(p.elements)) {
        res.duration = computeRequiredDuration(p.elements, p.duration || res.duration);
        res.elements.forEach(function (el, idx) {
          var raw = p.elements[idx];
          if (raw && raw.type === 'video') {
            el.type = 'video';
            el.src = raw.src || '';
            el.trimStart = +raw.trimStart || 0;
            el.start = Math.max(0, +raw.start || 0);
            el.duration = Math.max(0.2, +raw.duration || res.duration);
          } else if (raw && isFinite(+raw.start) && isFinite(+raw.duration)) {
            el.start = Math.max(0, +raw.start);
            el.duration = Math.max(0.2, +raw.duration);
          }
          normalizeKeyframesForElement(el);
        });
      }
      return res;
    };
  }

  if (typeof Scene !== 'undefined' && Scene.draw) {
    var origDraw = Scene.draw.bind(Scene);
    Scene.draw = function (ctx, p, t, opts) {
      origDraw(ctx, p, t, opts);
      var curT = t == null ? 0 : t;
      (p.elements || []).forEach(function (el) {
        if (el.type !== 'video' || el.visible === false || !el.src) return;
        if (t != null && (curT < el.start || curT > el.start + el.duration)) return;
        var vo = getVideoObj(el.src);
        var localT = Math.max(0, (curT - el.start) + (+el.trimStart || 0));
        if (vo.ready && Math.abs((vo.video.currentTime || 0) - localT) > 0.08) {
          try { vo.video.currentTime = localT; } catch (e) {}
        }
        if (!vo.ready) { try{var _p2=vo.video.play();if(_p2&&_p2.catch)_p2.catch(function(){});}catch(e){} try{if(typeof Renderer!=='undefined')Renderer.request();}catch(e){} return; }
        var st = Scene.stateFor(el, t);
        if (st.opacity <= 0.002) return;
        ctx.save();
        ctx.globalAlpha = clamp(st.opacity, 0, 1);
        var cx = st.x + st.w / 2 + st.dx, cy = st.y + st.h / 2 + st.dy;
        ctx.translate(cx, cy);
        ctx.rotate((st.rot || 0) * Math.PI / 180);
        ctx.scale(st.scale * (st.sx == null ? 1 : st.sx), st.scale);
        ctx.translate(-(st.x + st.w / 2), -(st.y + st.h / 2));
        if (st.blur > 0) ctx.filter = 'blur(' + st.blur + 'px)';
        try { ctx.drawImage(vo.video, el.x, el.y, el.w, el.h); } catch (e) {}
        ctx.restore();
      });
    };
  }

  var origImportJSON = window.importJSONObj;
  if (typeof origImportJSON === 'function') {
    window.importJSONObj = function (obj) {
      var list = Array.isArray(obj)
        ? obj
        : (obj && Array.isArray(obj.elements)
          ? obj.elements
          : (obj && obj.project && Array.isArray(obj.project.elements) ? obj.project.elements : null));
      if (list && list.length) {
        var needed = computeRequiredDuration(list, Math.max(State.project.duration, +(obj && obj.duration) || 0));
        if (needed > State.project.duration) State.project.duration = needed;
      }
      var out = origImportJSON(obj);
      if (State.project && Array.isArray(State.project.elements)) {
        State.project.elements.forEach(normalizeKeyframesForElement);
        syncHeader();
        Timeline.render();
      }
      return out;
    };
  }

  var td = document.getElementById('tlDuration');
  if (td) {
    var cloneTd = td.cloneNode(true);
    td.parentNode.replaceChild(cloneTd, td);
    cloneTd.max = '300';
    cloneTd.addEventListener('change', function (e) {
      var v = clamp(Math.max(+e.target.value || 5, window.PF69ContentEnd ? window.PF69ContentEnd() : 0), 1, 300);
      e.target.value = v;
      History.snap(true);
      State.project.duration = v;
      if (State.project.scene3d) State.project.scene3d.durationPinned = false;
      State.time = clamp(State.time, 0, v);
      var d3 = document.getElementById('pf68-duration'); if (d3) d3.value = v;
      Render.all();
      if (window.PF68 && PF68.enabled) PF68.renderAt(State.time);
      if (window.Autosave) Autosave.schedule();
    });
  }

  var aiTask = document.getElementById('aiTask');
  if (aiTask) {
    [
      ['charGather', 'تجميع نص أو رقم خانةً بخانة من الزوايا الأربع'],
      ['chessReveal', 'كشف صورة بأقنعة شطرنجية متتابعة'],
      ['multiScene', 'مشاهد إعلانية طويلة متعددة المراحل (JSON كامل)']
    ].forEach(function (pair) {
      var opt = document.createElement('option');
      opt.value = pair[0];
      opt.textContent = pair[1];
      aiTask.appendChild(opt);
    });
  }
})();
