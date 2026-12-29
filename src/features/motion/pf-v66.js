
(function primofiMotionV66() {
  if (window.__PRIMOFI_V66__ === true) return;
  if (window.__PRIMOFI_V65__ !== true) {
    if (!window.__PRIMOFI_V66_RETRY__) {
      window.__PRIMOFI_V66_RETRY__ = true;
      setTimeout(function() { window.__PRIMOFI_V66_RETRY__ = false; primofiMotionV66(); }, 500);
    }
    return;
  }
  window.__PRIMOFI_V66__ = true;

  function log() { var a = [].slice.call(arguments); a.unshift('[PF66]'); console.log.apply(console, a); }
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

  /* ==================================================================
     1) FX — clipping + alphaBounds + 5 new FX
     ================================================================== */
  (function() {
    if (typeof FX === 'undefined' || !FX.draw) return;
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
      var isOverlay = el.type !== 'fx';

      /* --- new FX types (drawn with element-relative coords) --- */
      if (type === 'pulseRings') {
        ctx.save();
        ctx.beginPath(); ctx.rect(el.x, el.y, w, h); ctx.clip();
        var cx = el.x + w/2, cy = el.y + h/2;
        var maxR = Math.min(w, h) * 0.55;
        for (var i = 0; i < 4; i++) {
          var ph = ((tt * sp * 0.4 + i * 0.25) % 1);
          var r = maxR * ph;
          var alpha = (1 - ph) * it;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = rgba(col, alpha);
          ctx.lineWidth = 3 + (1 - ph) * 5;
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (type === 'glitter') {
        ctx.save();
        ctx.beginPath(); ctx.rect(el.x, el.y, w, h); ctx.clip();
        var seed = (typeof hashStr === 'function') ? hashStr(String(el.id)) : 12345;
        for (var j = 0; j < n; j++) {
          var s = ((seed + j * 7919) & 0xFFFF);
          var gx = el.x + ((s % 997) / 997) * w;
          var gy = el.y + ((s * 13 % 997) / 997) * h;
          var gp = ((tt * sp * 2 + j * 0.7) % 1);
          var ga = Math.sin(gp * Math.PI) * it;
          if (ga <= 0.05) continue;
          var gr = 2 + (j % 3);
          var grd = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr * 4);
          grd.addColorStop(0, rgba('#FFFFFF', ga));
          grd.addColorStop(0.4, rgba(col, ga * 0.9));
          grd.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = grd;
          ctx.beginPath(); ctx.arc(gx, gy, gr * 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
      }

      if (type === 'neonFlicker') {
        ctx.save();
        var flicker = 0.75 + 0.25 * Math.sin(tt * 15 * sp) * Math.sin(tt * 7 * sp + 1);
        ctx.strokeStyle = rgba(col, it * flicker);
        ctx.lineWidth = 3;
        ctx.shadowColor = col;
        ctx.shadowBlur = 14 * flicker;
        var r2 = Math.min(8, w/2, h/2);
        ctx.beginPath();
        if (r2 > 0.5) {
          ctx.moveTo(el.x + r2, el.y);
          ctx.lineTo(el.x + w - r2, el.y);
          ctx.quadraticCurveTo(el.x + w, el.y, el.x + w, el.y + r2);
          ctx.lineTo(el.x + w, el.y + h - r2);
          ctx.quadraticCurveTo(el.x + w, el.y + h, el.x + w - r2, el.y + h);
          ctx.lineTo(el.x + r2, el.y + h);
          ctx.quadraticCurveTo(el.x, el.y + h, el.x, el.y + h - r2);
          ctx.lineTo(el.x, el.y + r2);
          ctx.quadraticCurveTo(el.x, el.y, el.x + r2, el.y);
          ctx.closePath();
        } else {
          ctx.rect(el.x, el.y, w, h);
        }
        ctx.stroke();
        ctx.restore();
        return;
      }

      if (type === 'beamSweep') {
        ctx.save();
        ctx.beginPath(); ctx.rect(el.x, el.y, w, h); ctx.clip();
        var diag = w + h;
        var pos = ((tt * sp * 0.5) % 1) * diag * 1.4 - diag * 0.2;
        var band = Math.max(w, h) * 0.15;
        ctx.translate(el.x, el.y);
        ctx.rotate(-Math.PI / 4);
        var g = ctx.createLinearGradient(pos, 0, pos + band, 0);
        g.addColorStop(0, rgba(col, 0));
        g.addColorStop(0.5, rgba(col, it * 0.95));
        g.addColorStop(1, rgba(col, 0));
        ctx.fillStyle = g;
        ctx.fillRect(pos, -diag, band, diag * 2);
        ctx.restore();
        return;
      }

      if (type === 'bubbleFloat') {
        ctx.save();
        ctx.beginPath(); ctx.rect(el.x, el.y, w, h); ctx.clip();
        var seed2 = (typeof hashStr === 'function') ? hashStr(String(el.id)) : 11111;
        for (var k = 0; k < Math.min(n, 20); k++) {
          var s2 = (seed2 + k * 3571);
          var bx = el.x + ((s2 % 997) / 997) * w;
          var bp = ((tt * sp * 0.3 + k * 0.13) % 1);
          var by = el.y + h * (1 - bp);
          var bsize = 3 + (k % 5) * 2;
          var balpha = Math.sin(bp * Math.PI) * it * 0.8;
          if (balpha <= 0.05) continue;
          var bg = ctx.createRadialGradient(bx - bsize*0.3, by - bsize*0.3, 0, bx, by, bsize * 2);
          bg.addColorStop(0, rgba('#FFFFFF', balpha * 0.9));
          bg.addColorStop(0.5, rgba(col, balpha * 0.5));
          bg.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = bg;
          ctx.beginPath(); ctx.arc(bx, by, bsize * 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        return;
      }

      /* --- overlayFx: shrink by inset or alphaBounds, then clip --- */
      if (isOverlay) {
        var inset = +el.overlayFxInset || 0;
        var cb = el._alphaBounds;
        var sx = el.x, sy = el.y, sw = w, sh = h;
        if (cb) {
          sx = el.x + w * cb.x;
          sy = el.y + h * cb.y;
          sw = w * cb.w;
          sh = h * cb.h;
        }
        if (inset > 0) {
          sx += sw * inset;
          sy += sh * inset;
          sw *= (1 - 2 * inset);
          sh *= (1 - 2 * inset);
        }
        var newEl = Object.assign({}, el, { x: sx, y: sy, w: sw, h: sh });
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx, sy, sw, sh);
        ctx.clip();
        var result = orig.call(FX, ctx, newEl, t);
        ctx.restore();
        return result;
      }

      return orig.call(FX, ctx, el, t);
    };
    log('FX extended: 5 new + clipping + alphaBounds');
  })();

  /* ==================================================================
     2) Alpha detection for images
     ================================================================== */
  function detectAlpha(el) {
    if (!el || el.type !== 'image' || !el.src) return;
    if (el._pf66Detecting) return;
    el._pf66Detecting = true;
    var img = new Image();
    img.onload = function() {
      try {
        var w = img.naturalWidth || img.width;
        var h = img.naturalHeight || img.height;
        var MAX = 400;
        var scale = 1;
        if (w > MAX || h > MAX) scale = Math.min(MAX/w, MAX/h);
        var cw = Math.max(1, Math.round(w * scale));
        var ch = Math.max(1, Math.round(h * scale));
        var cv = document.createElement('canvas');
        cv.width = cw; cv.height = ch;
        var ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cw, ch);
        var data = ctx.getImageData(0, 0, cw, ch).data;
        var minX = cw, minY = ch, maxX = -1, maxY = -1;
        var hasAlpha = false;
        for (var y = 0; y < ch; y++) {
          for (var x = 0; x < cw; x++) {
            var idx = (y * cw + x) * 4;
            var a = data[idx + 3];
            if (a < 240) hasAlpha = true;
            if (a > 20) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        el._pf66Detecting = false;
        if (maxX < minX || maxY < minY) { log('alpha: empty image'); return; }
        el._hasTransparency = hasAlpha;
        el._alphaBounds = {
          x: minX / cw,
          y: minY / ch,
          w: (maxX - minX + 1) / cw,
          h: (maxY - minY + 1) / ch
        };
        refreshAll();
        log('alpha detected:', el.name, el._alphaBounds);
        try { if (typeof Autosave !== 'undefined' && Autosave.schedule) Autosave.schedule(); } catch(e){}
      } catch(e) {
        el._pf66Detecting = false;
        log('detectAlpha err', e);
      }
    };
    img.onerror = function() { el._pf66Detecting = false; };
    img.src = el.src;
  }

  /* Hook addImageFile to auto-detect */
  (function() {
    var orig = window.addImageFile;
    if (typeof orig !== 'function') return;
    window.addImageFile = function() {
      var r = orig.apply(this, arguments);
      setTimeout(function() {
        var els = currentElements();
        if (els.length) {
          var newEl = els[els.length - 1];
          if (newEl && newEl.type === 'image' && newEl.src && !newEl._alphaBounds) {
            detectAlpha(newEl);
          }
        }
      }, 200);
      return r;
    };
    log('addImageFile wrapped for auto-detect');
  })();

  /* ==================================================================
     3) Patch Scene.drawImage — stroke uses alphaBounds
     ================================================================== */
  (function() {
    if (typeof Scene === 'undefined' || !Scene.drawImage) return;
    var orig = Scene.drawImage;
    Scene.drawImage = function(ctx, el) {
      var stroke = el.stroke;
      if (stroke && stroke.on && el._alphaBounds && !stroke.force) {
        var savedStroke = el.stroke;
        el.stroke = Object.assign({}, stroke, { on: false });
        try { orig.call(Scene, ctx, el); }
        finally { el.stroke = savedStroke; }
        var cb = el._alphaBounds;
        var x = el.x + el.w * cb.x;
        var y = el.y + el.h * cb.y;
        var w = el.w * cb.w;
        var h = el.h * cb.h;
        ctx.save();
        ctx.strokeStyle = stroke.color || '#092b55';
        ctx.lineWidth = +stroke.width || 1;
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
        return;
      }
      return orig.call(Scene, ctx, el);
    };
    log('Scene.drawImage patched for alpha stroke');
  })();

  /* ==================================================================
     4) SVG EDITOR v3 — with transform controls + element list
     ================================================================== */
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
    wifi: { name: 'واي فاي', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M 20 80 Q 100 0 180 80" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 50 110 Q 100 50 150 110" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 80 140 Q 100 100 120 140" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="170" r="12" fill="#26B5DC"/></svg>' },
    battery: { name: 'بطارية', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><rect x="20" y="20" width="150" height="60" rx="8" fill="#F7FBFE" stroke="#092B55" stroke-width="4"/><rect x="172" y="38" width="12" height="24" rx="3" fill="#092B55"/><rect x="30" y="30" width="100" height="40" rx="4" fill="#2ECC71"/><rect x="30" y="30" width="60" height="40" rx="4" fill="#27AE60"/><text x="100" y="58" fill="#FFFFFF" font-family="Arial" font-size="20" font-weight="bold" text-anchor="middle">80%</text></svg>' },
    shield: { name: 'درع', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220"><path d="M100 20 L170 60 L170 130 Q170 190 100 210 Q30 190 30 130 L30 60 Z" fill="#0068A5" stroke="#092B55" stroke-width="4"/><path d="M100 20 L170 60 L170 130 Q170 190 100 210 Q30 190 30 130 L30 60 Z" fill="url(#sg)" opacity="0.6"/><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#53D3F2"/><stop offset="100%" stop-color="#0068A5"/></linearGradient></defs><path d="M70 120 L90 140 L130 95" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    plug: { name: 'قابس كهرباء', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect x="70" y="30" width="60" height="60" rx="8" fill="#E67E22" stroke="#092B55" stroke-width="4"/><rect x="85" y="90" width="30" height="40" fill="#34495E" stroke="#092B55" stroke-width="3"/><line x1="100" y1="130" x2="100" y2="180" stroke="#092B55" stroke-width="8"/><line x1="85" y1="15" x2="85" y2="30" stroke="#092B55" stroke-width="4"/><line x1="115" y1="15" x2="115" y2="30" stroke="#092B55" stroke-width="4"/><path d="M40 60 Q55 80 40 100 M160 60 Q145 80 160 100" fill="none" stroke="#E67E22" stroke-width="3" opacity="0.7"/></svg>' },
    person: { name: 'شخص', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 240"><circle cx="80" cy="45" r="35" fill="#F4C9A8"/><rect x="45" y="90" width="70" height="90" rx="14" fill="#26B5DC"/><rect x="20" y="100" width="22" height="65" rx="10" fill="#F4C9A8"/><rect x="118" y="100" width="22" height="65" rx="10" fill="#F4C9A8"/><rect x="50" y="180" width="26" height="55" rx="10" fill="#092B55"/><rect x="84" y="180" width="26" height="55" rx="10" fill="#092B55"/></svg>' },
    rocket: { name: 'صاروخ', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 260"><path d="M80 20 Q120 80 120 140 L120 180 L40 180 L40 140 Q40 80 80 20 Z" fill="#ECF0F1" stroke="#092B55" stroke-width="3"/><circle cx="80" cy="90" r="14" fill="#53D3F2" stroke="#092B55" stroke-width="2"/><path d="M40 180 L20 210 L40 210 Z M120 180 L140 210 L120 210 Z" fill="#C0392B"/><path d="M60 210 Q80 260 100 210" fill="#E67E22" opacity="0.9"/></svg>' },
    star: { name: 'نجمة', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="100,10 125,75 195,75 140,120 160,185 100,145 40,185 60,120 5,75 75,75" fill="#F4C9A8" stroke="#E67E22" stroke-width="3" stroke-linejoin="round"/></svg>' },
    wave: { name: 'موجة', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 100"><path d="M0 50 Q50 10 100 50 T200 50 T300 50 T400 50" fill="none" stroke="#26B5DC" stroke-width="6" stroke-linecap="round"/><path d="M0 70 Q50 30 100 70 T200 70 T300 70 T400 70" fill="none" stroke="#53D3F2" stroke-width="4" stroke-linecap="round" opacity="0.7"/></svg>' },
    circuit: { name: 'دائرة إلكترونية', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><path d="M50 50 L250 50 L250 150 L150 150 L150 250 L50 250 Z" fill="none" stroke="#26B5DC" stroke-width="3"/><circle cx="50" cy="50" r="8" fill="#26B5DC"/><circle cx="250" cy="50" r="8" fill="#26B5DC"/><circle cx="250" cy="150" r="8" fill="#53D3F2"/><circle cx="150" cy="150" r="8" fill="#53D3F2"/><circle cx="150" cy="250" r="8" fill="#26B5DC"/><circle cx="50" cy="250" r="8" fill="#26B5DC"/></svg>' },
    hexagon: { name: 'مسدس', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><polygon points="100,10 190,55 190,145 100,190 10,145 10,55" fill="#0068A5" stroke="#53D3F2" stroke-width="4"/><polygon points="100,40 160,70 160,130 100,160 40,130 40,70" fill="#092B55" stroke="#26B5DC" stroke-width="2"/><text x="100" y="115" fill="#FFFFFF" font-family="Arial" font-size="28" font-weight="bold" text-anchor="middle">CAT6</text></svg>' },
    checkmark: { name: 'علامة صح', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="#2ECC71" stroke="#27AE60" stroke-width="4"/><path d="M50 105 L85 140 L150 65" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    priceTag: { name: 'بطاقة سعر', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 280"><path d="M100 20 L180 100 L180 260 L20 260 L20 100 Z" fill="#FFFFFF" stroke="#092B55" stroke-width="4"/><circle cx="100" cy="70" r="12" fill="#092B55"/><text x="100" y="160" fill="#E67E22" font-family="Arial" font-size="42" font-weight="bold" text-anchor="middle">50%</text><text x="100" y="200" fill="#6B8296" font-family="Tahoma" font-size="16" text-anchor="middle">خصم</text></svg>' },
    globe: { name: 'كرة أرضية', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><circle cx="100" cy="100" r="90" fill="#26B5DC" stroke="#092B55" stroke-width="3"/><path d="M10 100 Q100 0 190 100" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.5"/><path d="M10 100 Q100 200 190 100" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.5"/><path d="M100 10 Q50 100 100 190" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.5"/><path d="M100 10 Q150 100 100 190" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.5"/><line x1="10" y1="100" x2="190" y2="100" stroke="#FFFFFF" stroke-width="2" opacity="0.5"/></svg>' }
  };

  /* --- transform helpers --- */
  function parseTransform(str) {
    var r = { dx: 0, dy: 0, rot: 0, scale: 1 };
    if (!str) return r;
    var m;
    m = str.match(/translate\(\s*([-\d.]+)[\s,]+([-\d.]+)\s*\)/);
    if (m) { r.dx = parseFloat(m[1]) || 0; r.dy = parseFloat(m[2]) || 0; }
    m = str.match(/rotate\(\s*([-\d.]+)/);
    if (m) { r.rot = parseFloat(m[1]) || 0; }
    m = str.match(/scale\(\s*([-\d.]+)/);
    if (m) { r.scale = parseFloat(m[1]) || 1; }
    return r;
  }
  function applyTransform(el, r) {
    var parts = [];
    if (r.dx || r.dy) parts.push('translate(' + r.dx + ' ' + r.dy + ')');
    if (r.rot || r.scale !== 1) {
      var bbox;
      try { bbox = el.getBBox(); } catch(e) { bbox = { x: 0, y: 0, width: 100, height: 100 }; }
      var cx = bbox.x + bbox.width / 2;
      var cy = bbox.y + bbox.height / 2;
      parts.push('translate(' + cx + ' ' + cy + ')');
      if (r.rot) parts.push('rotate(' + r.rot + ')');
      if (r.scale !== 1) parts.push('scale(' + r.scale + ')');
      parts.push('translate(' + (-cx) + ' ' + (-cy) + ')');
    }
    if (parts.length) el.setAttribute('transform', parts.join(' '));
    else el.removeAttribute('transform');
  }

  function openSvgEditorV3() {
    var old = document.getElementById('pf66-svg-modal'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'pf66-svg-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:#04182caa;display:flex;align-items:center;justify-content:center;z-index:2147483600;padding:10px;direction:rtl';
    modal.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:1000px;width:100%;max-height:96vh;overflow:hidden;padding:0;box-shadow:0 20px 60px #0005;font-family:Tahoma,Arial,sans-serif;font-size:12px;display:flex;flex-direction:column">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #d7e6ef;background:#f7fbfe">' +
        '<h2 style="margin:0;font-size:14px;color:#092b55">🎨 محرر SVG Pro v6.6</h2>' +
        '<div style="display:flex;gap:6px">' +
          '<button type="button" id="pf66-toggle-code" style="padding:6px 10px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px">📝 كود</button>' +
          '<button type="button" id="pf66-close" style="padding:6px 10px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:13px;color:#c04545">✕</button>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex:1;overflow:hidden;min-height:0">' +
        '<div style="flex:1;display:flex;flex-direction:column;overflow:hidden;padding:10px;min-width:0">' +
          '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px">' +
            '<select id="pf66-tpl" style="flex:1;min-width:120px;padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px"></select>' +
            '<button type="button" id="pf66-load" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">📥 من المحدد</button>' +
            '<button type="button" id="pf66-import-img" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">🖼 صورة</button>' +
            '<button type="button" id="pf66-import-svg" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">📄 ملف SVG</button>' +
            '<button type="button" id="pf66-savetpl" style="padding:6px 9px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">💾 قالب</button>' +
          '</div>' +
          '<div id="pf66-prev" style="flex:1;min-height:180px;border:1px solid #d7e6ef;border-radius:8px;padding:10px;background:repeating-conic-gradient(#dfe7ef 0% 25%, #fff 0% 50%) 50%/14px 14px;overflow:auto;display:flex;align-items:center;justify-content:center"></div>' +
          '<div id="pf66-code-wrap" style="display:none;margin-top:6px">' +
            '<textarea id="pf66-code" rows="7" style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:7px;padding:7px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left;background:#0b1f3a;color:#e6f6ff"></textarea>' +
            '<button type="button" id="pf66-apply-code" style="width:100%;padding:7px;margin-top:4px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px">تطبيق الكود</button>' +
          '</div>' +
        '</div>' +
        '<div style="width:280px;border-inline-start:1px solid #d7e6ef;padding:10px;overflow:auto;background:#f7fbfe;flex-shrink:0">' +
          '<div id="pf66-panel"><div style="color:#6b8296;font-size:11px;text-align:center;padding:30px 10px">انقر على أي عنصر في المعاينة أو من القائمة أدناه</div></div>' +
          '<div style="margin-top:10px;padding-top:10px;border-top:1px solid #d7e6ef">' +
            '<div style="font-weight:700;font-size:11px;color:#087fbd;margin-bottom:4px">🎯 كل العناصر</div>' +
            '<div id="pf66-elem-list" style="max-height:180px;overflow:auto;border:1px solid #d7e6ef;border-radius:6px;padding:4px;background:#fff;font-size:10px"></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;gap:5px;padding:10px 14px;border-top:1px solid #d7e6ef;background:#f7fbfe;flex-wrap:wrap">' +
        '<button type="button" id="pf66-apply" style="flex:1;min-width:110px;padding:9px;background:#087fbd;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">تطبيق على المحدد</button>' +
        '<button type="button" id="pf66-insert" style="flex:1;min-width:110px;padding:9px;background:#092b55;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">➕ عنصر جديد</button>' +
        '<button type="button" id="pf66-all" style="flex:1;min-width:110px;padding:9px;background:#2ECC71;color:#fff;border:0;border-radius:8px;cursor:pointer;font-family:inherit;font-weight:700;font-size:12px">🌐 كل المشاهد</button>' +
      '</div>' +
      '<div id="pf66-info" style="padding:5px 14px;font-size:11px;color:#6b8296;background:#f7fbfe;border-top:1px solid #d7e6ef;min-height:20px"></div>' +
    '</div>';
    document.body.appendChild(modal);

    var preview = document.getElementById('pf66-prev');
    var panel = document.getElementById('pf66-panel');
    var elemLst = document.getElementById('pf66-elem-list');
    var codeTa = document.getElementById('pf66-code');
    var codeWrap = document.getElementById('pf66-code-wrap');
    var info = document.getElementById('pf66-info');
    var tplSel = document.getElementById('pf66-tpl');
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
        /* Force pointer-events on all child elements */
        root.querySelectorAll('*').forEach(function(node) {
          var tag = node.nodeName.toLowerCase();
          if (['defs','lineargradient','radialgradient','stop','filter','title','desc','metadata'].indexOf(tag) >= 0) return;
          try {
            if (!node.style.pointerEvents) node.style.pointerEvents = 'all';
          } catch(e){}
        });
        attachHandlers(root);
        preview.appendChild(root);
        svgEl = root;
        codeTa.value = serializeSvg(root);
        renderPanel();
        renderElemList();
      } catch(e) {
        info.textContent = '⚠️ ' + e.message;
      }
    }

    function attachHandlers(root) {
      root.addEventListener('click', function(ev) {
        if (ev.target === root) { selNode = null; renderPanel(); return; }
        var t = ev.target;
        var tag = t.nodeName.toLowerCase();
        if (['defs','desc','metadata','title','lineargradient','radialgradient','stop','filter'].indexOf(tag) >= 0) return;
        selNode = t;
        renderPanel();
        renderElemList();
        ev.stopPropagation();
      });
    }

    function serializeSvg(root) {
      var clone = root.cloneNode(true);
      clone.querySelectorAll('.pf-hl').forEach(function(n) { n.remove(); });
      return new XMLSerializer().serializeToString(clone);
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

    function renderElemList() {
      if (!svgEl) { elemLst.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:8px">—</div>'; return; }
      elemLst.innerHTML = '';
      var all = svgEl.querySelectorAll('*');
      var idx = 0;
      all.forEach(function(node) {
        var tag = node.nodeName.toLowerCase();
        if (['defs','lineargradient','radialgradient','stop','filter','title','desc','metadata'].indexOf(tag) >= 0) return;
        var isSel = node === selNode;
        var row = document.createElement('div');
        var hint = '';
        var id = node.getAttribute('id');
        if (id) hint = ' #' + id;
        else if (tag === 'text' || tag === 'tspan') hint = ' "' + (node.textContent || '').slice(0, 15) + '"';
        row.textContent = (idx++) + ' <' + tag + '>' + hint;
        row.style.cssText = 'padding:3px 6px;border-radius:4px;cursor:pointer;font-family:Courier New,monospace;font-size:10px;' +
          (isSel ? 'background:#087fbd;color:#fff;font-weight:700' : 'color:#102c49');
        row.onmouseenter = function() { if (!isSel) row.style.background = '#eaf7fd'; };
        row.onmouseleave = function() { if (!isSel) row.style.background = ''; };
        row.onclick = function() {
          selNode = node;
          renderPanel();
          renderElemList();
        };
        elemLst.appendChild(row);
      });
      if (idx === 0) elemLst.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:8px">—</div>';
    }

    function renderPanel() {
      updateHighlight();
      renderElemList();
      if (!selNode) {
        panel.innerHTML = '<div style="color:#6b8296;font-size:11px;text-align:center;padding:30px 10px">انقر على أي عنصر في المعاينة<br>أو اختر من قائمة العناصر أدناه</div>';
        return;
      }
      var tag = selNode.nodeName.toLowerCase();
      var h = '';
      h += '<div style="font-weight:700;color:#092b55;margin-bottom:8px;font-size:11px">🎯 &lt;' + tag + '&gt;</div>';

      /* --- TRANSFORM (NEW) --- */
      var tf = parseTransform(selNode.getAttribute('transform') || '');
      h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">📐 تحريك وتحويل</div>';
      h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">';
      h += '<label style="font-size:10px;color:#6b8296">أفقياً (dx)<input type="number" data-tf="dx" value="' + tf.dx + '" step="1" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      h += '<label style="font-size:10px;color:#6b8296">رأسياً (dy)<input type="number" data-tf="dy" value="' + tf.dy + '" step="1" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      h += '<label style="font-size:10px;color:#6b8296">دوران (°)<input type="number" data-tf="rot" value="' + tf.rot + '" step="5" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      h += '<label style="font-size:10px;color:#6b8296">تكبير (×)<input type="number" data-tf="scale" value="' + tf.scale + '" step="0.1" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      h += '</div>';
      h += '<button type="button" data-tf-reset style="width:100%;padding:5px;margin-top:4px;background:#fff;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px;color:#c04545">🔄 إعادة ضبط التحويل</button>';

      /* --- FILL --- */
      if (tag !== 'image' && tag !== 'line') {
        var fill = selNode.getAttribute('fill') || '';
        var isGrad = fill.indexOf('url(') === 0;
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">🎨 اللون</div>';
        if (!isGrad) {
          h += '<input type="color" data-attr="fill" value="' + (fill && fill.charAt(0) === '#' ? fill : '#26B5DC') + '" style="width:100%;height:30px;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer">';
          h += '<label style="display:flex;align-items:center;gap:4px;font-size:10px;color:#6b8296;margin-top:3px"><input type="checkbox" data-attr="fill-none"' + (fill === 'none' ? ' checked' : '') + '> بدون لون</label>';
        } else {
          h += '<div style="font-size:10px;color:#6b8296">🎨 يستخدم تدرجاً — عدّل الكود لتغييره</div>';
        }
      }

      /* --- STROKE --- */
      if (tag !== 'image') {
        var stroke = selNode.getAttribute('stroke') || '';
        var sw = parseFloat(selNode.getAttribute('stroke-width')) || 0;
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">الحد (Stroke)</div>';
        h += '<input type="color" data-attr="stroke" value="' + (stroke && stroke.charAt(0) === '#' ? stroke : '#092B55') + '" style="width:100%;height:28px;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer">';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">السماكة<input type="number" data-attr="stroke-width" value="' + sw + '" min="0" max="30" step="0.5" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
      }

      /* --- OPACITY --- */
      var op = selNode.getAttribute('opacity') != null ? selNode.getAttribute('opacity') : (selNode.getAttribute('fill-opacity') != null ? selNode.getAttribute('fill-opacity') : '1');
      h += '<label style="display:block;margin:5px 0;font-size:10px;color:#6b8296">الشفافية<input type="number" data-attr="opacity" value="' + op + '" min="0" max="1" step="0.05" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';

      /* --- TEXT --- */
      if (tag === 'text' || tag === 'tspan') {
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">📝 نص</div>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">المحتوى<textarea data-attr="textContent" rows="2" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px">' + escHtml(selNode.textContent || '') + '</textarea></label>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">الخط<input type="text" data-attr="font-family" value="' + escHtml(selNode.getAttribute('font-family') || '') + '" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px" placeholder="Arial, Tahoma"></label>';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">الحجم<input type="number" data-attr="font-size" value="' + (parseFloat(selNode.getAttribute('font-size')) || 16) + '" min="4" max="300" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
        var fw = selNode.getAttribute('font-weight') || '';
        h += '<label style="display:block;margin:4px 0;font-size:10px;color:#6b8296">السماكة<select data-attr="font-weight" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"><option value="">افتراضي</option><option value="normal"' + (fw === 'normal' ? ' selected' : '') + '>عادي</option><option value="bold"' + (fw === 'bold' ? ' selected' : '') + '>عريض</option><option value="900"' + (fw === '900' ? ' selected' : '') + '>سماكة قصوى</option></select></label>';
      }

      /* --- POSITION/SIZE --- */
      var posAttrs = [];
      if (tag === 'rect' || tag === 'image') posAttrs = ['x', 'y', 'width', 'height'];
      else if (tag === 'circle') posAttrs = ['cx', 'cy', 'r'];
      else if (tag === 'ellipse') posAttrs = ['cx', 'cy', 'rx', 'ry'];
      else if (tag === 'line') posAttrs = ['x1', 'y1', 'x2', 'y2'];
      else if (tag === 'text' || tag === 'tspan') posAttrs = ['x', 'y'];
      if (tag === 'rect') posAttrs.push('rx');
      if (posAttrs.length) {
        h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">📏 أبعاد</div>';
        posAttrs.forEach(function(a) {
          var val = selNode.getAttribute(a) || 0;
          h += '<label style="display:block;margin:3px 0;font-size:10px;color:#6b8296">' + a +
            '<input type="number" data-attr="' + a + '" value="' + val + '" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>';
        });
      }

      /* --- ACTIONS --- */
      h += '<div style="margin:10px 0 4px;padding-top:8px;border-top:1px solid #d7e6ef;font-weight:700;font-size:10px;color:#087fbd">⚙️ إجراءات</div>';
      h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' +
        '<button type="button" data-action="dup" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⧉ تكرار</button>' +
        '<button type="button" data-action="del" style="padding:6px;background:#fff;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px;color:#c04545">🗑 حذف</button>' +
        '<button type="button" data-action="fwd" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⬆ للأمام</button>' +
        '<button type="button" data-action="back" style="padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:6px;cursor:pointer;font-family:inherit;font-size:10px">⬇ للخلف</button>' +
      '</div>';

      panel.innerHTML = h;
      bindPanel();
    }

    function bindPanel() {
      panel.querySelectorAll('[data-tf]').forEach(function(input) {
        input.addEventListener('input', function() {
          if (!selNode) return;
          var prop = this.getAttribute('data-tf');
          var cur = parseTransform(selNode.getAttribute('transform') || '');
          cur[prop] = parseFloat(this.value) || 0;
          if (prop === 'scale' && cur.scale <= 0) cur.scale = 1;
          applyTransform(selNode, cur);
          updateHighlight();
        });
      });
      var resetBtn = panel.querySelector('[data-tf-reset]');
      if (resetBtn) resetBtn.addEventListener('click', function() {
        if (!selNode) return;
        selNode.removeAttribute('transform');
        renderPanel();
      });
      panel.querySelectorAll('[data-attr]').forEach(function(input) {
        input.addEventListener('input', function() {
          if (!selNode) return;
          var a = this.getAttribute('data-attr');
          if (a === 'textContent') selNode.textContent = this.value;
          else if (a === 'fill-none') selNode.setAttribute('fill', this.checked ? 'none' : '#26B5DC');
          else if (a === 'fill' || a === 'stroke') selNode.setAttribute(a, this.value);
          else if (a === 'stroke-width' || a === 'opacity' || a === 'font-size' ||
                   a === 'x' || a === 'y' || a === 'width' || a === 'height' ||
                   a === 'cx' || a === 'cy' || a === 'r' || a === 'rx' || a === 'ry' ||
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
            selNode.parentNode.insertBefore(clone, selNode.nextSibling);
            selNode = clone;
            renderPanel();
          }
          else if (a === 'fwd') { var nn = selNode.nextElementSibling; if (nn) selNode.parentNode.insertBefore(nn, selNode); }
          else if (a === 'back') { var pp = selNode.previousElementSibling; if (pp) selNode.parentNode.insertBefore(selNode, pp); }
          updateHighlight();
          renderElemList();
        });
      });
    }

    document.getElementById('pf66-close').onclick = function() { modal.remove(); };
    document.getElementById('pf66-toggle-code').onclick = function() {
      var isHidden = codeWrap.style.display === 'none';
      codeWrap.style.display = isHidden ? 'block' : 'none';
      if (isHidden && svgEl) codeTa.value = serializeSvg(svgEl);
    };
    document.getElementById('pf66-apply-code').onclick = function() {
      var code = codeTa.value.trim();
      if (!code || code.indexOf('<svg') < 0) { info.textContent = '⚠️ كود فارغ'; return; }
      setSvg(code);
      info.textContent = '✅ طُبّق';
    };

    tplSel.onchange = function() {
      var v = this.value; if (!v) return;
      if (v.indexOf('b:') === 0) {
        var k = v.substring(2); if (SVG_TEMPLATES[k]) { setSvg(SVG_TEMPLATES[k].svg); info.textContent = '✅ ' + SVG_TEMPLATES[k].name; }
      } else if (v.indexOf('c:') === 0) {
        var n = v.substring(2); var c = getCustomTemplates(); if (c[n]) { setSvg(c[n]); info.textContent = '✅ ' + n; }
      }
    };

    document.getElementById('pf66-load').onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصراً'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد صورة'; return; }
      var s = decodeSvg(el.src);
      if (!s) { info.textContent = '⚠️ ليس SVG'; return; }
      setSvg(s);
      info.textContent = '✅ محمّل';
    };

    document.getElementById('pf66-import-img').onclick = function() {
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
          img.style.pointerEvents = 'all';
          svgEl.appendChild(img);
          selNode = img;
          renderPanel();
          info.textContent = '✅ أُضيفت الصورة';
        };
        rd.readAsDataURL(f);
      };
      inp.click();
    };

    document.getElementById('pf66-import-svg').onclick = function() {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.svg,image/svg+xml';
      inp.onchange = function(ev) {
        var f = ev.target.files && ev.target.files[0]; if (!f) return;
        var rd = new FileReader();
        rd.onload = function() {
          setSvg(String(rd.result || ''));
          info.textContent = '✅ ملف SVG محمّل';
        };
        rd.readAsText(f, 'utf-8');
      };
      inp.click();
    };

    document.getElementById('pf66-savetpl').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ ارفع SVG'; return; }
      var n = prompt('اسم القالب:'); if (!n) return;
      saveCustomTemplate(n, serializeSvg(svgEl));
      fillTplSel();
      info.textContent = '✅ حُفظ: ' + n;
    };

    document.getElementById('pf66-apply').onclick = function() {
      if (!svgEl) { info.textContent = '⚠️ لا SVG'; return; }
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصراً'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد صورة'; return; }
      snap();
      el.src = encodeSvg(serializeSvg(svgEl));
      refreshAll();
      info.textContent = '✅ طُبّق';
      modal.remove();
      toast('تم تطبيق SVG');
    };

    document.getElementById('pf66-insert').onclick = function() {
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
      toast('أُضيف SVG');
    };

    document.getElementById('pf66-all').onclick = function() {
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
      toast('SVG في كل المشاهد');
      modal.remove();
    };

    try {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (els.length && els[0].type === 'image') {
        var s = decodeSvg(els[0].src);
        if (s) { setSvg(s); info.textContent = '✅ محمّل من المحدد'; }
      }
    } catch(e){}

    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { modal.remove(); document.removeEventListener('keydown', esc); }
    });
  }

  /* ==================================================================
     5) Intercept old SVG button (replace editor)
     ================================================================== */
  function fixSvgButton() {
    var btn = document.querySelector('button[title="محرر SVG"]');
    if (!btn) return;
    btn.title = 'محرر SVG v6.6';
    btn.onclick = function(e) {
      e.stopImmediatePropagation();
      e.preventDefault();
      openSvgEditorV3();
    };
  }
  fixSvgButton();
  setInterval(fixSvgButton, 500);

  /* ==================================================================
     6) Mini panel additions
     ================================================================== */
  (function() {
    var mpanel = document.getElementById('pf65-mini-panel');
    if (!mpanel) return;
    var extra = document.createElement('div');
    extra.innerHTML =
      '<div style="margin:8px 0 4px;padding-top:8px;border-top:1px solid #d7e6ef;font-size:11px;color:#6b8296">🔍 اكتشاف / ضبط</div>' +
      '<button type="button" id="pf66-detect-alpha" style="width:100%;padding:7px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px;margin-bottom:4px">🔍 اكتشاف حدود الصورة الشفافة</button>' +
      '<label style="display:block;font-size:10px;color:#6b8296;margin:4px 0">انكماش FX (0-40%)<input type="number" id="pf66-fx-inset" min="0" max="0.4" step="0.05" value="0" style="width:100%;padding:4px;border:1px solid #d7e6ef;border-radius:6px;font-family:inherit;font-size:11px;margin-top:2px"></label>' +
      '<button type="button" id="pf66-fx-inset-apply" style="width:100%;padding:6px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px">تطبيق الانكماش</button>' +
      '<button type="button" id="pf66-fx-inset-clear" style="width:100%;padding:6px;background:#fff;border:1px solid #d7e6ef;border-radius:7px;cursor:pointer;font-family:inherit;font-size:10px;color:#c04545;margin-top:2px">إزالة الانكماش</button>' +
      '<div style="margin:8px 0 4px;padding-top:8px;border-top:1px solid #d7e6ef;font-size:11px;color:#6b8296">🎯 FX جديد (v6.6)</div>' +
      '<select id="pf66-fx-new-sel" style="width:100%;padding:6px;border:1px solid #d7e6ef;border-radius:7px;font-family:inherit;font-size:11px;margin-bottom:4px">' +
        '<option value="">— اختر —</option>' +
        '<option value="pulseRings">⭕ حلقات نابضة</option>' +
        '<option value="glitter">✨ بريق متلألئ</option>' +
        '<option value="neonFlicker">💡 نيون وامض</option>' +
        '<option value="beamSweep">🔦 شعاع ماسح</option>' +
        '<option value="bubbleFloat">🫧 فقاعات صاعدة</option>' +
      '</select>' +
      '<button type="button" id="pf66-fx-new-apply" style="width:100%;padding:7px;background:#087fbd;color:#fff;border:0;border-radius:7px;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700">تطبيق</button>';

    /* Append after last child of mpanel */
    mpanel.appendChild(extra);

    document.getElementById('pf66-detect-alpha').onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { toast('حدد صورة'); return; }
      var count = 0;
      els.forEach(function(el) {
        if (el.type === 'image' && el.src) { detectAlpha(el); count++; }
      });
      toast(count ? 'جاري الاكتشاف...' : 'لا صور محددة');
    };

    document.getElementById('pf66-fx-inset-apply').onclick = function() {
      var v = parseFloat(document.getElementById('pf66-fx-inset').value) || 0;
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { toast('حدد عنصراً'); return; }
      snap();
      els.forEach(function(e) { e.overlayFxInset = v; });
      refreshAll();
      toast('انكماش: ' + (v*100) + '%');
    };

    document.getElementById('pf66-fx-inset-clear').onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { toast('حدد عنصراً'); return; }
      snap();
      els.forEach(function(e) { delete e.overlayFxInset; });
      refreshAll();
      toast('أُزيل');
    };

    document.getElementById('pf66-fx-new-apply').onclick = function() {
      var v = document.getElementById('pf66-fx-new-sel').value;
      if (!v) { toast('اختر FX'); return; }
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { toast('حدد عنصراً'); return; }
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
  })();

  log('✅ v6.6 ready — 5 FX added, alpha detection active, SVG editor v3');
})();
