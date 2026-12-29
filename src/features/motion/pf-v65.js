
(function primofiMotionV65() {
  if (window.__PRIMOFI_V65__ === true) return;
  if (window.__PRIMOFI_V64__ !== true) {
    if (!window.__PRIMOFI_V65_RETRY__) {
      window.__PRIMOFI_V65_RETRY__ = true;
      setTimeout(function() { window.__PRIMOFI_V65_RETRY__ = false; primofiMotionV65(); }, 500);
    }
    return;
  }
  window.__PRIMOFI_V65__ = true;

  function log() { var a = [].slice.call(arguments); a.unshift('[PF65]'); console.log.apply(console, a); }
  function toast(m) { if (typeof window.toast === 'function') { try { window.toast(m); return; } catch(e){} } log(m); }
  function snap() { if (typeof History !== 'undefined' && History.snap) { try { History.snap(true); } catch(e){} } }
  function currentElements() {
    var p = State.project; if (!p) return [];
    if (p.scenes && p.scenes.length) {
      var sc = null;
      if (p.activeScene) sc = p.scenes.filter(function(s) { return s.id === p.activeScene; })[0];
      if (!sc) sc = p.scenes[0];
      return sc ? (sc.elements || []) : [];
    }
    return p.elements || [];
  }
  function getActiveScene() {
    var p = State.project; if (!p || !p.scenes || !p.scenes.length) return null;
    if (p.activeScene) { var f = p.scenes.filter(function(s) { return s.id === p.activeScene; })[0]; if (f) return f; }
    return p.scenes[0];
  }
  function refreshAll() { try { if (typeof Render !== 'undefined' && Render.all) Render.all(); } catch(e){} }
  function rgba(hex, a) {
    if (!hex || typeof hex !== 'string') return 'rgba(38,181,220,' + a + ')';
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var n = parseInt(h.substr(0, 6), 16);
    if (isNaN(n)) return 'rgba(38,181,220,' + a + ')';
    return 'rgba(' + ((n>>16)&255) + ',' + ((n>>8)&255) + ',' + (n&255) + ',' + a + ')';
  }
  function utf8B64(str) {
    var bytes = new TextEncoder().encode(str); var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function encodeSvg(svg) { return 'data:image/svg+xml;base64,' + utf8B64(svg); }
  function decodeSvg(src) {
    if (!src || typeof src !== 'string') return '';
    if (src.indexOf('data:image/svg+xml;base64,') === 0) { try { return atob(src.substring('data:image/svg+xml;base64,'.length)); } catch(e){ return ''; } }
    if (src.indexOf('data:image/svg+xml;utf8,') === 0) { try { return decodeURIComponent(src.substring('data:image/svg+xml;utf8,'.length)); } catch(e){ return ''; } }
    if (src.indexOf('data:image/svg+xml,') === 0) { try { return decodeURIComponent(src.substring('data:image/svg+xml,'.length)); } catch(e){ return ''; } }
    return '';
  }
  function escHtml(s) { return String(s).replace(/[&<>"']/g, function(c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }

  /* ===================================================================
     1) FX EXTENSION — 5 new types
     =================================================================== */
  (function() {
    if (typeof FX === 'undefined' || typeof FX.draw !== 'function') return;
    var orig = FX.draw;
    FX.draw = function(ctx, el, t) {
      var type = el.fx || 'waves';
      var tt = t || 0;
      var w = Math.max(1, el.w), h = Math.max(1, el.h);
      var col = el.color || '#26b5dc';
      var col2 = el.color2 || '#087fbd';
      var it = el.intensity == null ? 0.6 : +el.intensity;
      var sp = el.speed == null ? 1 : +el.speed;
      var n = Math.max(4, Math.min(90, el.count == null ? 26 : +el.count));

      if (type === 'orbitGlow') {
        ctx.save();
        var cx = w / 2, cy = h / 2;
        var rad = Math.min(w, h) * 0.4;
        var angle = (tt * sp * 1.2) % (Math.PI * 2);
        var baseR = Math.min(w, h) * 0.09;
        for (var i = 1; i <= 8; i++) {
          var ang2 = angle - i * 0.09;
          var x2 = cx + Math.cos(ang2) * rad;
          var y2 = cy + Math.sin(ang2) * rad;
          var alpha = (1 - i / 8) * it * 0.9;
          var g2 = ctx.createRadialGradient(x2, y2, 0, x2, y2, baseR * 1.7);
          g2.addColorStop(0, rgba(col, alpha));
          g2.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = g2;
          ctx.beginPath(); ctx.arc(x2, y2, baseR * 1.7, 0, Math.PI * 2); ctx.fill();
        }
        var x = cx + Math.cos(angle) * rad;
        var y = cy + Math.sin(angle) * rad;
        var g = ctx.createRadialGradient(x, y, 0, x, y, baseR * 2.5);
        g.addColorStop(0, rgba('#ffffff', it));
        g.addColorStop(0.35, rgba(col, it));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, baseR * 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }

      if (type === 'shine') {
        ctx.save();
        ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
        var band = Math.max(w, h) * 0.28;
        var pos = ((tt * sp * 0.6) % 1.7) * (w + band * 2) - band;
        var slant = h * 0.75;
        var gg = ctx.createLinearGradient(pos, 0, pos + band, 0);
        gg.addColorStop(0, rgba(col, 0));
        gg.addColorStop(0.5, rgba(col, it * 0.95));
        gg.addColorStop(1, rgba(col, 0));
        ctx.transform(1, 0, -slant / band, 1, 0, 0);
        ctx.fillStyle = gg;
        ctx.fillRect(pos, 0, band, h * 3);
        ctx.restore();
        return;
      }

      if (type === 'sparks') {
        ctx.save();
        for (var s = 0; s < n; s++) {
          var phase = ((tt * sp * 0.8 + s * 0.37) % 1);
          var sx = ((s * 37) % 100) / 100 * w;
          var sy = h - phase * h * 1.15;
          var sa = Math.sin(phase * Math.PI) * it;
          if (sa <= 0.02) continue;
          var sr = 2 + (s % 3);
          var gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 4);
          gr.addColorStop(0, rgba('#ffffff', sa));
          gr.addColorStop(0.4, rgba(col, sa * 0.9));
          gr.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = gr;
          ctx.beginPath(); ctx.arc(sx, sy, sr * 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
      }

      if (type === 'aura') {
        ctx.save();
        var cx2 = w / 2, cy2 = h / 2;
        var baseR2 = Math.min(w, h) * 0.6;
        var pulse = 0.85 + 0.15 * Math.sin(tt * sp * 3);
        var ga = ctx.createRadialGradient(cx2, cy2, 0, cx2, cy2, baseR2 * pulse);
        ga.addColorStop(0, rgba(col, it * 0.65));
        ga.addColorStop(0.5, rgba(col, it * 0.22));
        ga.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = ga;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        return;
      }

      if (type === 'borderBeam') {
        ctx.save();
        var perim = 2 * (w + h);
        var pos2 = (tt * sp * 0.4 * perim) % perim;
        var segLen = Math.min(perim * 0.28, 200);
        ctx.strokeStyle = rgba(col, it);
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        var start = pos2;
        var end = pos2 + segLen;
        function perimPoint(p) {
          p = ((p % perim) + perim) % perim;
          if (p < w) return { x: p, y: 0 };
          if (p < w + h) return { x: w, y: p - w };
          if (p < 2 * w + h) return { x: w - (p - w - h), y: h };
          return { x: 0, y: h - (p - 2 * w - h) };
        }
        var p0 = perimPoint(start);
        ctx.moveTo(p0.x, p0.y);
        var cur = start;
        var step = Math.min(20, segLen / 6);
        while (cur < end) {
          cur = Math.min(cur + step, end);
          var pp = perimPoint(cur);
          ctx.lineTo(pp.x, pp.y);
        }
        ctx.stroke();
        ctx.restore();
        return;
      }

      return orig.call(FX, ctx, el, t);
    };
    log('FX extended with 5 new types');
  })();

  /* ===================================================================
     2) overlayFx rendering — any element can have overlay FX
     =================================================================== */
  (function() {
    if (typeof Scene === 'undefined' || !Scene.draw) return;
    var orig = Scene.draw;
    Scene.draw = function(ctx, p, t, opts) {
      orig.call(Scene, ctx, p, t, opts);
      if (t == null) return;
      var scenes = (p.scenes && p.scenes.length) ? p.scenes : [{ elements: p.elements || [], duration: p.duration || 5 }];
      var acc = 0;
      for (var i = 0; i < scenes.length; i++) {
        var sc = scenes[i];
        var dur = sc.duration || 0;
        if (t >= acc && t < acc + dur) {
          var localT = t - acc;
          var els = sc.elements || [];
          for (var j = 0; j < els.length; j++) {
            var el = els[j];
            if (!el.overlayFx || el.visible === false) continue;
            if (localT < (el.start || 0) || localT > (el.start || 0) + (el.duration || 5)) continue;
            var st = Scene.stateFor(el, localT);
            if (st.opacity <= 0.002) continue;
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, st.opacity));
            var cx = st.x + st.w / 2 + st.dx;
            var cy = st.y + st.h / 2 + st.dy;
            ctx.translate(cx, cy);
            ctx.rotate((st.rot || 0) * Math.PI / 180);
            ctx.scale(st.scale, st.scale);
            ctx.translate(-st.w / 2, -st.h / 2);
            var fxo = {
              x: 0, y: 0, w: st.w, h: st.h,
              fx: el.overlayFx,
              color: el.overlayFxColor || el.color || '#26B5DC',
              color2: el.overlayFxColor2 || el.color2 || '#53D3F2',
              intensity: el.overlayFxIntensity == null ? 0.8 : +el.overlayFxIntensity,
              speed: el.overlayFxSpeed == null ? 1 : +el.overlayFxSpeed,
              count: el.overlayFxCount || 20
            };
            try { FX.draw(ctx, fxo, localT); } catch(e) {}
            ctx.restore();
          }
          return;
        }
        acc += dur;
      }
    };
    log('overlayFx rendering enabled');
  })();

  /* ===================================================================
     3) VIVID presets — glossy/luminous look
     =================================================================== */
  function brighten(hex, factor) {
    if (!hex || hex[0] !== '#') return hex;
    var h = hex.slice(1);
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    var r = parseInt(h.substr(0, 2), 16);
    var g = parseInt(h.substr(2, 2), 16);
    var b = parseInt(h.substr(4, 2), 16);
    if (isNaN(r) || isNaN(g) || isNaN(b)) return hex;
    r = Math.min(255, Math.round(r * factor));
    g = Math.min(255, Math.round(g * factor));
    b = Math.min(255, Math.round(b * factor));
    return '#' + [r, g, b].map(function(v) { return v.toString(16).padStart(2, '0'); }).join('');
  }
  function makeVivid(el, style) {
    if (!el) { toast('حدد عنصرًا'); return; }
    snap();
    var c = el.color || '#26B5DC';
    if (style === 'gloss') {
      el.grad = { on: true, c1: brighten(c, 1.35), c2: brighten(c, 0.82), angle: 135 };
      el.glow = { on: true, color: c, size: 22 };
      el.shadow = { on: true, color: 'rgba(0,0,0,0.35)', blur: 14, x: 0, y: 6 };
    } else if (style === 'neon') {
      el.glow = { on: true, color: brighten(c, 1.2), size: 30 };
      el.overlayFx = 'aura';
      el.overlayFxColor = c;
      el.overlayFxIntensity = 0.85;
    } else if (style === 'shine') {
      el.overlayFx = 'shine';
      el.overlayFxColor = '#FFFFFF';
      el.overlayFxIntensity = 0.9;
      el.overlayFxSpeed = 1;
    } else if (style === 'cinematic') {
      el.glow = { on: true, color: c, size: 18 };
      el.overlayFx = 'orbitGlow';
      el.overlayFxColor = brighten(c, 1.2);
      el.overlayFxIntensity = 0.85;
      el.shadow = { on: true, color: 'rgba(0,0,0,0.5)', blur: 20, x: 0, y: 8 };
    } else if (style === 'clear') {
      if (el.overlayFx) delete el.overlayFx;
      if (el.glow) el.glow.on = false;
      if (el.grad) el.grad.on = false;
    }
    refreshAll();
    toast('تم التطبيق: ' + style);
  }

  /* ===================================================================
     4) Global apply
     =================================================================== */
  function applyBgToAll() {
    var sc = getActiveScene();
    if (!sc) { toast('لا مشهد نشط'); return; }
    if (!State.project.scenes || State.project.scenes.length < 2) { toast('مشهد واحد فقط'); return; }
    snap();
    var bg = JSON.parse(JSON.stringify(sc.bg || State.project.bg || {}));
    State.project.scenes.forEach(function(s) { s.bg = JSON.parse(JSON.stringify(bg)); });
    refreshAll();
    toast('الخلفية طُبقت على ' + State.project.scenes.length + ' مشهد');
  }
  function applyLogoToAll() {
    var els = currentElements().filter(function(e) {
      return e.type === 'image' && /logo|شعار|primo/i.test(e.name || '');
    });
    if (!els.length) { toast('لا عنصر باسم "شعار"'); return; }
    if (!State.project.scenes || State.project.scenes.length < 2) { toast('مشهد واحد فقط'); return; }
    var logoEl = els[0];
    snap();
    var count = 0;
    State.project.scenes.forEach(function(sc) {
      if (!sc.elements) sc.elements = [];
      var hasLogo = sc.elements.some(function(e) {
        return e.type === 'image' && /logo|شعار|primo/i.test(e.name || '');
      });
      if (hasLogo) {
        sc.elements.forEach(function(e) {
          if (e.type === 'image' && /logo|شعار|primo/i.test(e.name || '')) {
            e.src = logoEl.src; e.w = logoEl.w; e.h = logoEl.h; e.fit = logoEl.fit;
          }
        });
        count++;
        return;
      }
      var clone = JSON.parse(JSON.stringify(logoEl));
      clone.id = 'el_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
      clone.duration = +sc.duration || 5;
      clone.start = 0;
      sc.elements.unshift(clone);
      count++;
    });
    refreshAll();
    toast('الشعار طُبّق على ' + count + ' مشهد');
  }
  function applyElementToAll() {
    var els = State.sel.map(function(id) {
      return currentElements().filter(function(e) { return e.id === id; })[0];
    }).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    if (!State.project.scenes || State.project.scenes.length < 2) { toast('مشهد واحد فقط'); return; }
    snap();
    var el = els[0];
    var count = 0;
    State.project.scenes.forEach(function(sc) {
      if (sc.id === State.project.activeScene) return;
      if (!sc.elements) sc.elements = [];
      var existing = sc.elements.filter(function(e) { return e.name === el.name; })[0];
      if (existing) {
        Object.keys(el).forEach(function(k) {
          if (['id'].indexOf(k) >= 0) return;
          try { existing[k] = JSON.parse(JSON.stringify(el[k])); } catch(e){}
        });
      } else {
        var clone = JSON.parse(JSON.stringify(el));
        clone.id = 'el_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
        sc.elements.push(clone);
      }
      count++;
    });
    refreshAll();
    toast('نُسخ إلى ' + count + ' مشهد آخر');
  }

  /* ===================================================================
     5) SVG Editor v2 — direct manipulation
     =================================================================== */
  var SVG_TPL_KEY = 'pf65_svg_tpls';
  function getCustomTemplates() { try { return JSON.parse(localStorage.getItem(SVG_TPL_KEY) || '{}'); } catch(e) { return {}; } }
  function saveCustomTemplate(name, svg) {
    var c = getCustomTemplates(); c[name] = svg;
    try { localStorage.setItem(SVG_TPL_KEY, JSON.stringify(c)); } catch(e){}
  }
  var SVG_TEMPLATES = {
    modem: { name: 'مودم محمول', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F4F6F9"/><stop offset="100%" stop-color="#D8DEE8"/></linearGradient></defs><rect x="78" y="30" width="204" height="310" rx="36" fill="url(#b)" stroke="#94A3B8" stroke-width="4"/><rect x="98" y="58" width="164" height="200" rx="18" fill="#0B1220"/><text x="180" y="118" fill="#53D3F2" font-family="Arial" font-size="18" font-weight="bold" text-anchor="middle">4G LTE CAT6</text><text x="180" y="162" fill="#FFFFFF" font-family="Arial" font-size="34" font-weight="bold" text-anchor="middle">16:52</text><text x="180" y="204" fill="#2ECC71" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle">10,000mAh</text><circle cx="145" cy="295" r="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/><circle cx="215" cy="295" r="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/></svg>' },
    tower: { name: 'برج شبكة', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><polygon points="80,280 220,280 180,270 120,270" fill="#4A5568"/><polygon points="120,270 180,270 165,80 135,80" fill="#2D3748" stroke="#1A202C" stroke-width="2"/><line x1="150" y1="80" x2="150" y2="30" stroke="#1A202C" stroke-width="4"/><circle cx="150" cy="30" r="8" fill="#E67E22"/><path d="M180 40 Q210 70 180 100" fill="none" stroke="#26B5DC" stroke-width="3" opacity="0.9"/><path d="M195 30 Q235 70 195 110" fill="none" stroke="#26B5DC" stroke-width="2.5" opacity="0.6"/><path d="M120 40 Q90 70 120 100" fill="none" stroke="#26B5DC" stroke-width="3" opacity="0.9"/></svg>' },
    car: { name: 'سيارة', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect x="40" y="80" width="240" height="55" rx="14" fill="#2C3E50"/><rect x="90" y="50" width="140" height="42" rx="10" fill="#34495E"/><rect x="100" y="56" width="55" height="30" rx="4" fill="#53D3F2"/><rect x="165" y="56" width="55" height="30" rx="4" fill="#53D3F2"/><circle cx="105" cy="135" r="26" fill="#1A252F" stroke="#0A1420" stroke-width="4"/><circle cx="215" cy="135" r="26" fill="#1A252F" stroke="#0A1420" stroke-width="4"/></svg>' },
    house: { name: 'منزل', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260"><polygon points="30,140 180,30 330,140" fill="#C0392B"/><rect x="60" y="140" width="240" height="110" fill="#ECF0F1" stroke="#7F8C8D" stroke-width="3"/><rect x="155" y="170" width="50" height="80" fill="#8B4513"/><rect x="85" y="160" width="50" height="50" fill="#53D3F2" stroke="#092B55" stroke-width="3"/><rect x="225" y="160" width="50" height="50" fill="#53D3F2" stroke="#092B55" stroke-width="3"/></svg>' },
    arrow: { name: 'سهم', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80"><path d="M10 40 L150 40 L150 15 L190 40 L150 65 L150 40" fill="#26B5DC" stroke="#092B55" stroke-width="3" stroke-linejoin="round"/></svg>' },
    badge: { name: 'شارة نصية', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80"><rect x="5" y="5" width="290" height="70" rx="35" fill="#0068A5" stroke="#092B55" stroke-width="3"/><text x="150" y="48" fill="#FFFFFF" font-family="Tahoma" font-size="28" font-weight="bold" text-anchor="middle">النص هنا</text></svg>' },
    speedometer: { name: 'عداد سرعة', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><path d="M 60 200 A 140 140 0 0 1 340 200" fill="none" stroke="#D7E6EF" stroke-width="14" stroke-linecap="round"/><path d="M 60 200 A 140 140 0 0 1 200 60" fill="none" stroke="#26B5DC" stroke-width="14" stroke-linecap="round"/><line x1="200" y1="200" x2="260" y2="90" stroke="#E67E22" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="200" r="18" fill="#092B55"/><text x="200" y="180" font-family="Arial" font-size="42" font-weight="bold" fill="#092B55" text-anchor="middle">100</text><text x="200" y="215" font-family="Arial" font-size="14" fill="#6B8296" text-anchor="middle">Mbps</text></svg>' },
    wifi: { name: 'واي فاي', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M 20 80 Q 100 0 180 80" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 50 110 Q 100 50 150 110" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 80 140 Q 100 100 120 140" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="170" r="12" fill="#26B5DC"/></svg>' }
  };

  function openSvgEditorV2() {
    var old = document.getElementById('pf65-svg-modal'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'pf65-svg-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:#04182caa;display:flex;align-items:center;justify-content:center;z-index:2147483600;padding:10px;direction:rtl';
    modal.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:960px;width:100%;max-height:96vh;overflow:hidden;padding:0;box-shadow:0 20px 60px #0005;font-family:Tahoma,Arial,sans-serif;font-size:12px;display:flex;flex-direction:column">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #d7e6ef;background:#f7fbfe">' +
        '<h2 style="margin:0;font-size:14px;color:#092b55">🎨 محرر SVG Pro</h2>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" id="pf65-toggle-code" style="padding:6px 10px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px">📝 كود</button>' +
          '<button type="button" id="pf65-close" style="padding:6px 10px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:13px;color:#c04545">✕</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex:1;overflow:hidden;min-height:0">' +
        '<div style="flex:1;display:flex;flex-direction:column;overflow:hidden;padding:10px;min-width:0">' +
          '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">' +
            '<select id="pf65-tpl" style="flex:1;min-width:110px;padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px"></select>' +
            '<button type="button" id="pf65-load" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">📥 من المحدد</button>' +
            '<button type="button" id="pf65-import" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">🖼 استيراد صورة</button>' +
            '<button type="button" id="pf65-savetpl" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">💾 قالب</button>' +
          '</div>' +
          '<div id="pf65-prev" style="flex:1;min-height:180px;border:1px solid #d7e6ef;border-radius:8px;padding:10px;background:repeating-conic-gradient(#dfe7ef 0% 25%, #fff 0% 50%) 50%/14px 14px;overflow:auto;display:flex;align-items:center;justify-content:center"></div>' +
          '<div id="pf65-code-wrap" style="display:none;margin-top:6px">' +
            '<textarea id="pf65-code" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:7px;padding:7px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left;background:#0b1f3a;color:#e6f6ff"></textarea>' +
            '<button type="button" id="pf65-apply-code" style="width:100%;padding:7px;margin-top:4px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">تطبيق الكود</button>' +
          '</div>' +
        '</div>' +
        '<div style="width:250px;border-inline-start:1px solid #d7e6ef;padding:10px;overflow:auto;background:#f7fbfe;flex-shrink:0">' +
          '<div id="pf65-panel"><div style="color:#6b8296;font-size:11px;text-align:center;padding:30px 10px">انقر على أي عنصر في المعاينة لتعديله</div></div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:5px;padding:10px 14px;border-top:1px solid #d7e6ef;background:#f7fbfe;flex-wrap:wrap">' +
        '<button type="button" id="pf65-apply" style="flex:1;min-width:110px;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">تطبيق على المحدد</button>' +
        '<button type="button" id="pf65-insert" style="flex:1;min-width:110px;padding:9px;background:#092b55;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">➕ عنصر جديد</button>' +
        '<button type="button" id="pf65-all" style="flex:1;min-width:110px;padding:9px;background:#2ECC71;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">🌐 كل المشاهد</button>' +
      '</div>' +
      '<div id="pf65-info" style="padding:5px 14px;font-size:11px;color:#6b8296;background:#f7fbfe;border-top:1px solid #d7e6ef;min-height:20px"></div>' +
    '</div>';
    document.body.appendChild(modal);

    var preview = document.getElementById('pf65-prev');
    var panel = document.getElementById('pf65-panel');
    var codeTa = document.getElementById('pf65-code');
    var codeWrap = document.getElementById('pf65-code-wrap');
    var info = document.getElementById('pf65-info');
    var tplSel = document.getElementById('pf65-tpl');
    var svgEl = null;
    var selNode = null;
    var highlightEl = null;

    function fillTplSel() {
      tplSel.innerHTML = '<option value="">— اختر قالب —</option>';
      Object.keys(SVG_TEMPLATES).forEach(function(k) {
        var o = document.createElement('option'); o.value = 'b:' + k; o.textContent = '📦 ' + SVG_TEMPLATES[k].name;
        tplSel.appendChild(o);
      });
      var c = getCustomTemplates();
      Object.keys(c).forEach(function(n) {
        var o = document.createElement('option'); o.value = 'c:' + n; o.textContent = '💾 ' + n;
        tplSel.appendChild(o);
      });
    }
    fillTplSel();

    function setSvg(svgStr) {
      preview.innerHTML = '';
      svgEl = null; selNode = null; highlightEl = null;
      try {
        var parser = new DOMParser();
        var doc = parser.parseFromString(svgStr, 'image/svg+xml');
        var err = doc.querySelector('parsererror');
        if (err) { info.textContent = '⚠️ خطأ في الصيغة'; return; }
        var root = doc.documentElement;
        if (!root || root.nodeName.toLowerCase() !== 'svg') { info.textContent = '⚠️ ليس SVG'; return; }
        root = document.importNode(root, true);
        if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        if (!root.getAttribute('viewBox')) {
          var w = root.getAttribute('width') || '300';
          var h = root.getAttribute('height') || '200';
          root.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        }
        root.style.maxWidth = '100%';
        root.style.maxHeight = '380px';
        root.style.width = 'auto';
        root.style.height = 'auto';
        root.style.display = 'block';
        attachHandlers(root);
        preview.appendChild(root);
        svgEl = root;
        codeTa.value = serializeSvg(root);
        renderPanel();
      } catch(e) {
        info.textContent = '⚠️ ' + e.message;
      }
    }

    function attachHandlers(root) {
      root.addEventListener('click', function(ev) {
        if (ev.target === root) { selNode = null; renderPanel(); return; }
        var t = ev.target;
        var tag = t.nodeName.toLowerCase();
        if (['defs','desc','metadata','title','lineargradient','radialgradient','stop'].indexOf(tag) >= 0) return;
        selNode = t;
        renderPanel();
        ev.stopPropagation();
      });
    }

    function serializeSvg(root) {
      var clone = root.cloneNode(true);
      var hl = clone.querySelector('.pf-hl');
      if (hl) hl.remove();
      clone.querySelectorAll('.pf-hl').forEach(function(n) { n.remove(); });
      var s = new XMLSerializer().serializeToString(clone);
      return s;
    }

    function updateHighlight() {
      if (highlightEl) { highlightEl.remove(); highlightEl = null; }
      if (!selNode || !svgEl) return;
      try {
        var er = selNode.getBoundingClientRect();
        var sr = svgEl.getBoundingClientRect();
        var vb = svgEl.viewBox.baseVal;
        if (!vb || !vb.width) return;
        var sx = vb.width / sr.width, sy = vb.height / sr.height;
        var x = (er.left - sr.left) * sx + vb.x;
        var y = (er.top - sr.top) * sy + vb.y;
        var w = er.width * sx, h = er.height * sy;
        var hl = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        hl.setAttribute('x', x - 2); hl.setAttribute('y', y - 2);
        hl.setAttribute('width', w + 4); hl.setAttribute('height', h + 4);
        hl.setAttribute('fill', 'none');
        hl.setAttribute('stroke', '#26B5DC');
        hl.setAttribute('stroke-width', '2');
        hl.setAttribute('stroke-dasharray', '4,3');
        hl.setAttribute('class', 'pf-hl');
        hl.setAttribute('pointer-events', 'none');
        svgEl.appendChild(hl);
        highlightEl = hl;
      } catch(e){}
    }

    function renderPanel() {
      updateHighlight();
      if (!selNode) {
        panel.innerHTML = '<div style="color:#6b8296;font-size:11px;text-align:center;padding:30px 10px">انقر على أي عنصر في المعاينة<br>لتظهر خيارات التعديل</div>';
        return;
      }
      var tag = selNode.nodeName.toLowerCase();
      var h = '';
      h += '<div style="font-weight:700;color:#092b55;margin-bottom:8px;font-size:11px">🎯 العنصر: &lt;' + tag + '&gt;</div>';

      // Fill
      if (tag !== 'image' && tag !== 'line') {
        var fill = selNode.getAttribute('fill') || '';
        var isGrad = fill.indexOf('url(') === 0;
        if (!isGrad) {
          h += '<label style="display:block;margin:5px 0;font-size:11px;color:#6b8296">اللون' +
            '<input type="color" data-attr="fill" value="' + (fill && fill.charAt(0) === '#' ? fill : '#26B5DC') + '" style="width:100%;height:30px;border:1px solid #d7e6ef;border-radius:6px;margin-top:2px;cursor:pointer"></label>';
          h += '<label style="display:flex;align-items:center;gap:4px;font-size:10px;color:#6b8296"><input type="checkbox" data-attr="fill-none"' + (fill === 'none' ? ' checked' : '') + '> بدون لون</label>';
        } else {
          h += '<div style="font-size:10px;color:#6b8296;margin:5px 0">🎨 يستخدم تدرجًا</div>';
        }
      }

      // Stroke
      if (tag !== 'image') {
        var stroke = selNode.getAttribute('stroke') || '';
        var sw = parseFloat(selNode.getAttribute('stroke-width')) || 0;
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">الحد (Stroke)</div>';
        h += '<input type="color" data-attr="stroke" value="' + (stroke && stroke.charAt(0) === '#' ? stroke : '#092B55') + '" style="width:100%;height:28px;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer">';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">السماكة<input type="number" data-attr="stroke-width" value="' + sw + '" min="0" max="30" step="0.5" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      }

      // Opacity
      var op = selNode.getAttribute('opacity') != null ? selNode.getAttribute('opacity') : (selNode.getAttribute('fill-opacity') != null ? selNode.getAttribute('fill-opacity') : '1');
      h += '<label style="display:block;margin:5px 0;font-size:10px;color:#6b8296">الشفافية<input type="number" data-attr="opacity" value="' + op + '" min="0" max="1" step="0.05" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';

      // Text
      if (tag === 'text' || tag === 'tspan') {
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">📝 نص</div>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">المحتوى<textarea data-attr="textContent" rows="2" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px">' + escHtml(selNode.textContent || '') + '</textarea></label>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">الخط<input type="text" data-attr="font-family" value="' + escHtml(selNode.getAttribute('font-family') || '') + '" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px" placeholder="Arial, Tahoma"></label>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">الحجم<input type="number" data-attr="font-size" value="' + (parseFloat(selNode.getAttribute('font-size')) || 16) + '" min="4" max="300" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
        var fw = selNode.getAttribute('font-weight') || '';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">السماكة<select data-attr="font-weight" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"><option value="">افتراضي</option><option value="normal"' + (fw === 'normal' ? ' selected' : '') + '>عادي</option><option value="bold"' + (fw === 'bold' ? ' selected' : '') + '>عريض</option><option value="900"' + (fw === '900' ? ' selected' : '') + '>سماكة قصوى</option></select></label>';
      }

      // Position/size
      var posAttrs = [];
      if (tag === 'rect' || tag === 'image') posAttrs = ['x', 'y', 'width', 'height'];
      else if (tag === 'circle') posAttrs = ['cx', 'cy', 'r'];
      else if (tag === 'ellipse') posAttrs = ['cx', 'cy', 'rx', 'ry'];
      else if (tag === 'line') posAttrs = ['x1', 'y1', 'x2', 'y2'];
      else if (tag === 'text' || tag === 'tspan') posAttrs = ['x', 'y'];
      if (tag === 'rect') posAttrs.push('rx');
      if (posAttrs.length) {
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">📐 الأبعاد</div>';
        posAttrs.forEach(function(a) {
          var val = selNode.getAttribute(a) || 0;
          h += '<label style="display:block;margin:3px 0;font-size:10px;color:#6b8296">' + a +
            '<input type="number" data-attr="' + a + '" value="' + val + '" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
        });
      }

      // Actions
      h += '<div style="margin:10px 0 4px;padding-top:8px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">⚙️ إجراءات</div>';
      h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' +
        '<button type="button" data-action="dup" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⧉ تكرار</button>' +
        '<button type="button" data-action="del" style="padding:6px;background:#fff;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px;color:#c04545">🗑 حذف</button>' +
        '<button type="button" data-action="fwd" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⬆ للأمام</button>' +
        '<button type="button" data-action="back" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⬇ للخلف</button>' +
      '</div>';
      h += '<div style="margin:10px 0 4px;padding-top:8px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">✨ تأثيرات</div>';
      h += '<button type="button" data-action="vivid-gloss" style="width:100%;padding:6px;margin:2px 0;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">💎 لمعة ساطعة</button>';
      h += '<button type="button" data-action="vivid-neon" style="width:100%;padding:6px;margin:2px 0;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">🌟 نيون</button>';

      panel.innerHTML = h;
      bindPanel();
    }

    function bindPanel() {
      panel.querySelectorAll('[data-attr]').forEach(function(input) {
        input.addEventListener('input', function() {
          if (!selNode) return;
          var a = this.getAttribute('data-attr');
          if (a === 'textContent') selNode.textContent = this.value;
          else if (a === 'fill-none') selNode.setAttribute('fill', this.checked ? 'none' : '#26B5DC');
          else if (a === 'fill' || a === 'stroke') selNode.setAttribute(a, this.value);
          else if (a === 'stroke-width' || a === 'opacity' ||
                   a === 'font-size' || a === 'x' || a === 'y' ||
                   a === 'width' || a === 'height' || a === 'cx' ||
                   a === 'cy' || a === 'r' || a === 'rx' || a === 'ry' ||
                   a === 'x1' || a === 'y1' || a === 'x2' || a === 'y2') {
            selNode.setAttribute(a, this.value);
          }
          else if (a === 'font-family' || a === 'font-weight') {
            if (this.value) selNode.setAttribute(a, this.value);
            else selNode.removeAttribute(a);
          }
          updateHighlight();
        });
      });
      panel.querySelectorAll('[data-action]').forEach(function(btn) {
        btn.addEventListener('click', function() {
          if (!selNode) return;
          var a = this.getAttribute('data-action');
          if (a === 'del') { selNode.remove(); selNode = null; renderPanel(); }
          else if (a === 'dup') {
            var clone = selNode.cloneNode(true);
            var tag = clone.nodeName.toLowerCase();
            if (tag === 'rect' || tag === 'image') {
              clone.setAttribute('x', (parseFloat(clone.getAttribute('x')) || 0) + 12);
              clone.setAttribute('y', (parseFloat(clone.getAttribute('y')) || 0) + 12);
            } else if (tag === 'circle' || tag === 'ellipse') {
              clone.setAttribute('cx', (parseFloat(clone.getAttribute('cx')) || 0) + 12);
              clone.setAttribute('cy', (parseFloat(clone.getAttribute('cy')) || 0) + 12);
            } else {
              clone.setAttribute('transform', 'translate(12,12)');
            }
            selNode.parentNode.insertBefore(clone, selNode.nextSibling);
            selNode = clone;
            renderPanel();
          }
          else if (a === 'fwd') { var n = selNode.nextElementSibling; if (n) selNode.parentNode.insertBefore(n, selNode); }
          else if (a === 'back') { var p = selNode.previousElementSibling; if (p) selNode.parentNode.insertBefore(selNode, p); }
          else if (a === 'vivid-gloss') {
            var c = selNode.getAttribute('fill') || '#26B5DC';
            selNode.setAttribute('stroke', c);
            selNode.setAttribute('stroke-width', '2');
          }
          else if (a === 'vivid-neon') {
            var c2 = selNode.getAttribute('fill') || '#26B5DC';
            selNode.setAttribute('filter', 'url(#pf-neon)');
            var defs = svgEl.querySelector('defs');
            if (!defs) { defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs'); svgEl.insertBefore(defs, svgEl.firstChild); }
            if (!defs.querySelector('#pf-neon')) {
              defs.innerHTML += '<filter id="pf-neon"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
            }
          }
        });
      });
    }

    document.getElementById('pf65-close').onclick = function() { modal.remove(); };
    document.getElementById('pf65-toggle-code').onclick = function() {
      var isHidden = codeWrap.style.display === 'none';
      codeWrap.style.display = isHidden ? 'block' : 'none';
      if (isHidden && svgEl) codeTa.value = serializeSvg(svgEl);
    };
    document.getElementById('pf65-apply-code').onclick = function() {
      var code = codeTa.value.trim();
      if (!code || code.indexOf('<svg') < 0) { info.textContent = '⚠️ كود فارغ'; return; }
      setSvg(code);
      info.textContent = '✅ طُبّق';
    };

    tplSel.onchange = function() {
      var v = this.value; if (!v) return;
      if (v.indexOf('b:') === 0) {
        var k = v.substring(2); if (SVG_TEMPLATES[k]) { setSvg(SVG_TEMPLATES[k].svg); info.textContent = '✅ قالب: ' + SVG_TEMPLATES[k].name; }
      } else if (v.indexOf('c:') === 0) {
        var n = v.substring(2); var c = getCustomTemplates(); if (c[n]) { setSvg(c[n]); info.textContent = '✅ قالب: ' + n; }
      }
    };

    document.getElementById('pf65-load').onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصرًا'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد عنصر صورة'; return; }
      var s = decodeSvg(el.src);
      if (!s) { info.textContent = '⚠️ ليس SVG'; return; }
      setSvg(s);
      info.textContent = '✅ تم التحميل';
    };

    document.getElementById('pf65-import').onclick = function() {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = function(ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function() {
          if (!svgEl) { info.textContent = '⚠️ ارفع SVG أولاً'; return; }
          var url = String(rd.result);
          var ns = 'http://www.w3.org/2000/svg';
          var img = document.createElementNS(ns, 'image');
          img.setAttribute('href', url);
          var vb = svgEl.viewBox.baseVal;
          var w = (vb && vb.width) ? vb.width * 0.4 : 120;
          var h = (vb && vb.height) ? vb.height * 0.4 : 120;
          img.setAttribute('x', (vb && vb.width ? vb.width - w : 100) - 10);
          img.setAttribute('y', (vb && vb.height ? vb.height - h : 100) - 10);
          img.setAttribute('width', w);
          img.setAttribute('height', h);
          img.setAttribute('preserveAspectRatio', 'xMidYMid meet');
          img.style.cursor = 'pointer';
          svgEl.appendChild(img);
          selNode = img;
          renderPanel();
          info.textContent = '✅ أُضيفت الصورة — يمكنك تعديلها';
        };
        rd.readAsDataURL(f);
      };
      inp.click();
    };

    document.getElementById('pf65-savetpl').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ ارفع SVG أولاً'; return; }
      var n = prompt('اسم القالب:'); if (!n) return;
      saveCustomTemplate(n, serializeSvg(svgEl));
      fillTplSel();
      info.textContent = '✅ حُفظ: ' + n;
    };

    document.getElementById('pf65-apply').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ لا SVG'; return; }
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصرًا في المشروع'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد عنصر صورة'; return; }
      snap();
      el.src = encodeSvg(serializeSvg(svgEl));
      refreshAll();
      info.textContent = '✅ طُبّق على العنصر';
      modal.remove();
      toast('تم تطبيق SVG');
    };

    document.getElementById('pf65-insert').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ لا SVG'; return; }
      snap();
      var p = State.project;
      var el = (typeof defaultEl === 'function') ? defaultEl('image') : {};
      el.type = 'image';
      el.src = encodeSvg(serializeSvg(svgEl));
      el.name = 'SVG ' + (currentElements().length + 1);
      el.w = Math.min(p.width * 0.6, 360);
      el.h = Math.min(p.height * 0.6, 360);
      el.x = Math.round((p.width - el.w) / 2);
      el.y = Math.round((p.height - el.h) / 2);
      el.fit = 'contain'; el.zoom = 1; el.offX = 0; el.offY = 0; el.imgRadius = 0;
      el.start = 0; el.duration = +p.duration || 5;
      el.motion = { in: { type: 'fade', duration: 0.5, easing: 'easeOut' }, out: { type: 'none', duration: 0.4, easing: 'easeIn' } };
      el.kf = el.kf || [];
      currentElements().push(el);
      State.sel = [el.id]; State.live = false;
      refreshAll();
      modal.remove();
      toast('أُضيف SVG جديد');
    };

    document.getElementById('pf65-all').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ لا SVG'; return; }
      if (!State.project.scenes || State.project.scenes.length < 2) { info.textContent = '⚠️ مشهد واحد فقط'; return; }
      snap();
      var svgSrc = encodeSvg(serializeSvg(svgEl));
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      var baseName = els.length ? (els[0].name || 'SVG') : 'SVG';
      var count = 0;
      State.project.scenes.forEach(function(sc) {
        if (sc.id === State.project.activeScene) return;
        if (!sc.elements) sc.elements = [];
        var existing = sc.elements.filter(function(e) { return e.name === baseName; })[0];
        if (existing) { existing.src = svgSrc; }
        else {
          var clone = els.length ? JSON.parse(JSON.stringify(els[0])) : { x: 90, y: 200, w: 360, h: 360, fit: 'contain', start: 0, type: 'image', motion: { in: { type: 'fade', duration: 0.5 }, out: { type: 'none', duration: 0.4 } }, kf: [] };
          clone.id = 'el_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
          clone.src = svgSrc;
          clone.name = baseName;
          clone.duration = +sc.duration || 5;
          clone.start = 0;
          sc.elements.push(clone);
        }
        count++;
      });
      refreshAll();
      info.textContent = '✅ طُبّق على ' + count + ' مشهد';
      toast('SVG في جميع المشاهد');
      modal.remove();
    };

    // Auto-load current
    try {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (els.length && els[0].type === 'image') {
        var s = decodeSvg(els[0].src);
        if (s) { setSvg(s); info.textContent = '✅ محمّل من العنصر المحدد'; }
      }
    } catch(e){}

    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', esc); }
    });
  }

  /* ===================================================================
     6) Intercept old SVG button
     =================================================================== */
  document.addEventListener('click', function(e) {
    var btn = e.target.closest && e.target.closest('button[title="محرر SVG"]');
    if (btn) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSvgEditorV2();
    }
  }, true);

  /* ===================================================================
     7) v6.5 mini panel — vivid, FX, global apply
     =================================================================== */
  var mini = document.createElement('button');
  mini.id = 'pf65-mini';
  mini.type = 'button';
  mini.textContent = '✨6.5';
  mini.title = 'أدوات v6.5';
  mini.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:2147483600;background:#2ECC71;color:#fff;border:2px solid #fff;border-radius:999px;padding:8px 14px;font-family:Tahoma,Arial,sans-serif;font-size:12px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,0.3);direction:rtl';
  document.body.appendChild(mini);

  var mpanel = document.createElement('div');
  mpanel.id = 'pf65-mini-panel';
  mpanel.style.cssText = 'display:none;position:fixed;left:14px;bottom:58px;z-index:2147483601;width:min(94vw,340px);max-height:70vh;overflow:auto;background:#fff;border:1px solid #2ECC71;border-radius:12px;padding:12px;box-shadow:0 12px 36px rgba(0,0,0,0.25);font-family:Tahoma,Arial,sans-serif;font-size:12px;direction:rtl;color:#102c49';
  mpanel.innerHTML =
    '<div style="font-weight:700;font-size:13px;color:#2ECC71;margin-bottom:8px">✨ أدوات v6.5</div>' +
    '<div style="font-size:11px;color:#6b8296;margin-bottom:6px">💎 بريستات اللمعان (للعنصر المحدد)</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:8px">' +
      '<button type="button" data-vivid="gloss" style="padding:8px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">💎 لمعة</button>' +
      '<button type="button" data-vivid="neon" style="padding:8px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">🌟 نيون</button>' +
      '<button type="button" data-vivid="shine" style="padding:8px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">✨ بريق</button>' +
      '<button type="button" data-vivid="cinematic" style="padding:8px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">🎬 سينمائي</button>' +
      '<button type="button" data-vivid="clear" style="grid-column:1/-1;padding:6px;background:#fff;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px;color:#c04545">🧹 إزالة التأثيرات</button>' +
    '</div>' +
    '<div style="font-size:11px;color:#6b8296;margin:8px 0 4px">🎯 FX متقدم — للعنصر المحدد</div>' +
    '<select id="pf65-fx-sel" style="width:100%;padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px;margin-bottom:4px">' +
      '<option value="">— اختر —</option>' +
      '<option value="orbitGlow">⭕ معان يدور</option>' +
      '<option value="shine">✨ لمعة قطرية</option>' +
      '<option value="sparks">🔥 شرارات</option>' +
      '<option value="aura">☁️ هالة نابضة</option>' +
      '<option value="borderBeam">📏 خط متوهج</option>' +
    '</select>' +
    '<div style="display:flex;gap:4px;margin-bottom:8px">' +
      '<button type="button" id="pf65-fx-apply" style="flex:1;padding:7px;background:#087fbd;color:#fff;border:0;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700">تطبيق</button>' +
      '<button type="button" id="pf65-fx-remove" style="padding:7px 12px;background:#fff;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px;color:#c04545">إزالة</button>' +
    '</div>' +
    '<div style="font-size:11px;color:#6b8296;margin:8px 0 4px">🌐 تطبيق على كل المشاهد</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' +
      '<button type="button" id="pf65-global-bg" style="padding:7px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">🖼 الخلفية</button>' +
      '<button type="button" id="pf65-global-logo" style="padding:7px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">🖼 الشعار</button>' +
      '<button type="button" id="pf65-global-el" style="grid-column:1/-1;padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">🎯 العنصر المحدد</button>' +
    '</div>' +
    '<div id="pf65-mini-info" style="margin-top:8px;font-size:10px;color:#6b8296;text-align:center"></div>';
  document.body.appendChild(mpanel);

  mini.onclick = function() {
    mpanel.style.display = mpanel.style.display === 'none' ? 'block' : 'none';
  };

  mpanel.querySelectorAll('[data-vivid]').forEach(function(btn) {
    btn.onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { toast('حدد عنصرًا'); return; }
      makeVivid(els[els.length - 1], this.getAttribute('data-vivid'));
    };
  });

  document.getElementById('pf65-fx-apply').onclick = function() {
    var v = document.getElementById('pf65-fx-sel').value;
    if (!v) { toast('اختر FX'); return; }
    var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    els.forEach(function(e) {
      e.overlayFx = v;
      if (!e.overlayFxColor) e.overlayFxColor = e.color || '#26B5DC';
      if (e.overlayFxIntensity == null) e.overlayFxIntensity = 0.8;
      if (e.overlayFxSpeed == null) e.overlayFxSpeed = 1;
    });
    refreshAll();
    toast('طُبّق: ' + v);
  };

  document.getElementById('pf65-fx-remove').onclick = function() {
    var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
    if (!els.length) { toast('حدد عنصرًا'); return; }
    snap();
    els.forEach(function(e) { delete e.overlayFx; });
    refreshAll();
    toast('أُزيل FX');
  };

  document.getElementById('pf65-global-bg').onclick = applyBgToAll;
  document.getElementById('pf65-global-logo').onclick = applyLogoToAll;
  document.getElementById('pf65-global-el').onclick = applyElementToAll;

  log('✅ v6.5 ready');
})();
