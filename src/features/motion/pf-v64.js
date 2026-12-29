
(function primofiMotionV64() {
  if (window.__PRIMOFI_V64__ === true) return;
  if (window.__PRIMOFI_V63__ !== true) {
    if (!window.__PRIMOFI_V64_RETRY__) {
      window.__PRIMOFI_V64_RETRY__ = true;
      setTimeout(function() { window.__PRIMOFI_V64_RETRY__ = false; primofiMotionV64(); }, 500);
    }
    return;
  }
  window.__PRIMOFI_V64__ = true;

  function log() { var a = Array.prototype.slice.call(arguments); a.unshift('[PF64]'); console.log.apply(console, a); }
  function toast(m) { if (typeof window.toast === 'function') { try { window.toast(m); return; } catch(e){} } log(m); }
  function snap() { if (typeof History !== 'undefined' && History.snap) { try { History.snap(true); } catch(e){} } }
  function currentElements() {
    var p = State.project; if (!p) return [];
    if (p.scenes && p.scenes.length) { var sc = getActiveScene(); if (sc) return sc.elements || []; return p.scenes[0].elements || []; }
    return p.elements || [];
  }
  function getActiveScene() {
    var p = State.project; if (!p || !p.scenes || !p.scenes.length) return null;
    if (p.activeScene) { var f = p.scenes.filter(function(s) { return s.id === p.activeScene; })[0]; if (f) return f; }
    return p.scenes[0];
  }
  function refreshAll() { try { if (typeof Render !== 'undefined' && Render.all) Render.all(); } catch(e){} }

  /* ========== 1) إخفاء شريط v6.3 ========== */
  var oldBar = document.getElementById('pf63-scene-bar');
  if (oldBar) oldBar.style.display = 'none';

  /* ========== 2) شريط مشاهد جديد ========== */
  var barState = {};
  try { barState = JSON.parse(localStorage.getItem('pf64_bar') || '{}'); } catch(e){}
  if (!barState.position) barState.position = { left: 14, bottom: 14 };
  if (barState.collapsed === undefined) barState.collapsed = false;
  var barCache = { hash: '' };
  var dragging = false;

  function saveBarState() { try { localStorage.setItem('pf64_bar', JSON.stringify(barState)); } catch(e){} }

  function buildBar() {
    if (document.getElementById('pf64-scene-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'pf64-scene-bar';
    bar.style.cssText = 'position:fixed;z-index:9999;display:flex;gap:6px;align-items:center;background:#fff;border:1px solid #9fd0e4;border-radius:10px;padding:6px 8px;box-shadow:0 6px 20px #092b5522;font-family:Tahoma,Arial,sans-serif;font-size:11px;direction:rtl;max-width:calc(100vw - 28px);user-select:none;flex-wrap:wrap';
    bar.style.left = barState.position.left + 'px';
    bar.style.bottom = barState.position.bottom + 'px';
    document.body.appendChild(bar);
    renderBar();

    bar.addEventListener('pointerdown', function(ev) {
      var t = ev.target;
      if (t.tagName === 'BUTTON') return;
      if (t.className && t.className.indexOf && t.className.indexOf('pf64-grip') >= 0) {
        dragging = true;
        var rect = bar.getBoundingClientRect();
        var offX = ev.clientX - rect.left;
        var offY = ev.clientY - rect.top;
        bar.style.bottom = 'auto';
        function move(e2) {
          var x = Math.max(0, Math.min(window.innerWidth - bar.offsetWidth, e2.clientX - offX));
          var y = Math.max(0, Math.min(window.innerHeight - bar.offsetHeight, e2.clientY - offY));
          bar.style.left = x + 'px';
          bar.style.top = y + 'px';
        }
        function up() {
          dragging = false;
          document.removeEventListener('pointermove', move);
          var r = bar.getBoundingClientRect();
          barState.position = { left: r.left, bottom: window.innerHeight - r.bottom };
          saveBarState();
        }
        document.addEventListener('pointermove', move);
        document.addEventListener('pointerup', up, { once: true });
      }
    });
  }

  function renderBar() {
    var bar = document.getElementById('pf64-scene-bar');
    if (!bar) return;
    bar.innerHTML = '';
    var p = State.project;
    if (!p || !p.scenes) return;

    var grip = document.createElement('span');
    grip.className = 'pf64-grip';
    grip.textContent = '⋮⋮';
    grip.title = 'اسحب للتحريك';
    grip.style.cssText = 'cursor:move;color:#9bb3c4;font-size:14px;padding:0 6px';
    bar.appendChild(grip);

    var col = document.createElement('button');
    col.type = 'button';
    col.textContent = barState.collapsed ? '▸' : '▾';
    col.title = barState.collapsed ? 'توسيع' : 'طي';
    col.style.cssText = 'padding:3px 8px;border:1px solid #d7e6ef;border-radius:6px;background:#f7fbfe;cursor:pointer;font-family:inherit;font-size:11px;color:#102c49';
    col.onclick = function() { barState.collapsed = !barState.collapsed; saveBarState(); renderBar(); };
    bar.appendChild(col);

    var lbl = document.createElement('span');
    lbl.textContent = '🎬 ' + p.scenes.length + (barState.collapsed ? ' مشهد' : '');
    lbl.style.cssText = 'padding:0 4px;font-weight:700;color:#092b55';
    bar.appendChild(lbl);

    if (barState.collapsed) return;

    p.scenes.forEach(function(sc, i) {
      var wrap = document.createElement('div');
      wrap.style.cssText = 'display:flex;align-items:center;gap:2px';

      var b = document.createElement('button');
      b.type = 'button';
      var active = p.activeScene === sc.id;
      b.textContent = (i + 1) + '. ' + (sc.name || ('مشهد ' + (i + 1)));
      b.style.cssText = 'padding:5px 10px;border:1px solid ' + (active ? '#087fbd' : '#d7e6ef') + ';border-radius:7px;background:' + (active ? '#087fbd' : '#f7fbfe') + ';color:' + (active ? '#fff' : '#102c49') + ';cursor:pointer;font-family:inherit;font-size:11px;white-space:nowrap';
      b.onclick = function() { switchScene(sc.id); };
      b.oncontextmenu = function(ev) { ev.preventDefault(); sceneMenu(ev.clientX, ev.clientY, sc); };
      wrap.appendChild(b);

      if (i > 0) {
        var up = document.createElement('button');
        up.type = 'button'; up.textContent = '▲'; up.title = 'نقل لأعلى';
        up.style.cssText = 'padding:2px 4px;border:1px solid #d7e6ef;border-radius:4px;background:#fff;cursor:pointer;font-size:9px;color:#6b8296';
        up.onclick = function(ev) { ev.stopPropagation(); reorderScene(sc.id, -1); };
        wrap.appendChild(up);
      }
      if (i < p.scenes.length - 1) {
        var dn = document.createElement('button');
        dn.type = 'button'; dn.textContent = '▼'; dn.title = 'نقل لأسفل';
        dn.style.cssText = 'padding:2px 4px;border:1px solid #d7e6ef;border-radius:4px;background:#fff;cursor:pointer;font-size:9px;color:#6b8296';
        dn.onclick = function(ev) { ev.stopPropagation(); reorderScene(sc.id, 1); };
        wrap.appendChild(dn);
      }
      bar.appendChild(wrap);
    });

    var add = document.createElement('button');
    add.type = 'button'; add.textContent = '+ مشهد';
    add.style.cssText = 'padding:5px 10px;border:1px dashed #087fbd;border-radius:7px;background:#f0f9fd;color:#087fbd;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700';
    add.onclick = addScene;
    bar.appendChild(add);

    var play = document.createElement('button');
    play.type = 'button'; play.textContent = '▶'; play.title = 'معاينة الكل';
    play.style.cssText = 'padding:5px 10px;border:1px solid #26b5dc;border-radius:7px;background:#092b55;color:#fff;cursor:pointer;font-family:inherit;font-size:11px;font-weight:700';
    play.onclick = function() { State.live = true; State.time = 0; if (typeof Playback !== 'undefined' && Playback.play) Playback.play(); };
    bar.appendChild(play);

    var sp = document.createElement('button');
    sp.type = 'button'; sp.textContent = '🔀'; sp.title = 'توزيع العناصر المتزاحمة';
    sp.style.cssText = 'padding:5px 8px;border:1px solid #d7e6ef;border-radius:7px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px';
    sp.onclick = spreadElements;
    bar.appendChild(sp);

    var svg = document.createElement('button');
    svg.type = 'button'; svg.textContent = '🎨'; svg.title = 'محرر SVG';
    svg.style.cssText = 'padding:5px 8px;border:1px solid #d7e6ef;border-radius:7px;background:#fff;cursor:pointer;font-family:inherit;font-size:11px';
    svg.onclick = openSvgEditor;
    bar.appendChild(svg);
  }

  function switchScene(id) {
    var p = State.project; if (!p.scenes) return;
    var sc = p.scenes.filter(function(s) { return s.id === id; })[0];
    if (!sc) return;
    p.activeScene = id; p.elements = sc.elements || []; p.duration = +sc.duration || 5;
    State.sel = []; State.bgSelected = false; State.keySel = null; State.live = false; State.time = 0;
    refreshAll();
    try { if (typeof Timeline !== 'undefined' && Timeline.render) Timeline.render(); } catch(e){}
    try { if (typeof Layers !== 'undefined' && Layers.render) Layers.render(); } catch(e){}
    try { if (typeof Inspector !== 'undefined' && Inspector.render) Inspector.render(); } catch(e){}
    renderBar();
    toast('المشهد: ' + (sc.name || id));
  }

  function reorderScene(id, dir) {
    var p = State.project; if (!p.scenes || p.scenes.length < 2) return;
    var idx = p.scenes.findIndex(function(s) { return s.id === id; });
    if (idx < 0) return;
    var ni = idx + dir;
    if (ni < 0 || ni >= p.scenes.length) return;
    snap();
    var tmp = p.scenes[idx]; p.scenes[idx] = p.scenes[ni]; p.scenes[ni] = tmp;
    renderBar();
    toast('تم نقل المشهد');
  }

  function addScene() {
    var p = State.project; if (!p.scenes) p.scenes = [];
    var n = prompt('اسم المشهد:', 'مشهد ' + (p.scenes.length + 1));
    if (!n) return;
    snap();
    var sc = {
      id: 'sc_' + Date.now(), name: n, duration: 10,
      bg: JSON.parse(JSON.stringify(p.bg || { type: 'gradient', c1: '#ffffff', c2: '#eaf6fc' })),
      elements: []
    };
    p.scenes.push(sc);
    switchScene(sc.id);
  }

  function sceneMenu(x, y, sc) {
    var old = document.getElementById('pf64-sc-ctx'); if (old) old.remove();
    var menu = document.createElement('div');
    menu.id = 'pf64-sc-ctx';
    menu.style.cssText = 'position:fixed;z-index:2147483600;background:#fff;border:1px solid #9fd0e4;border-radius:10px;box-shadow:0 14px 36px #092b5533;padding:6px;font-family:Tahoma,Arial,sans-serif;font-size:12px;min-width:180px;direction:rtl';
    menu.style.left = Math.min(x, window.innerWidth - 200) + 'px';
    menu.style.top = Math.min(y, window.innerHeight - 340) + 'px';
    var p = State.project;
    var idx = p.scenes.indexOf(sc);
    var items = [
      { l: '✎ إعادة تسمية', f: function() {
        var n = prompt('الاسم الجديد:', sc.name); if (!n) return;
        snap(); sc.name = n; renderBar();
      }},
      { l: '⏱ المدة', f: function() {
        var d = prompt('المدة (ثانية):', sc.duration); if (!d) return;
        snap(); sc.duration = Math.max(0.5, +d || 5);
        if (p.activeScene === sc.id) p.duration = sc.duration;
        renderBar();
      }},
      { l: '⧉ تكرار', f: function() {
        snap();
        var c = JSON.parse(JSON.stringify(sc));
        c.id = 'sc_' + Date.now(); c.name = sc.name + ' (نسخة)';
        p.scenes.splice(idx + 1, 0, c);
        renderBar();
        toast('تم التكرار');
      }},
      { l: '▲ نقل لأعلى', f: function() { reorderScene(sc.id, -1); }, hide: idx === 0 },
      { l: '▼ نقل لأسفل', f: function() { reorderScene(sc.id, 1); }, hide: idx === p.scenes.length - 1 },
      { l: '🗑 حذف', f: function() {
        if (p.scenes.length <= 1) { toast('لا يمكن حذف المشهد الأخير'); return; }
        if (!confirm('حذف "' + sc.name + '"؟')) return;
        snap();
        p.scenes = p.scenes.filter(function(s) { return s.id !== sc.id; });
        if (p.activeScene === sc.id) switchScene(p.scenes[0].id);
        renderBar();
        toast('تم الحذف');
      }}
    ];
    items.forEach(function(it) {
      if (it.hide) return;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = it.l;
      b.style.cssText = 'display:block;width:100%;text-align:right;background:#fff;border:0;padding:7px 10px;border-radius:6px;cursor:pointer;font-family:inherit;font-size:12px;color:#102c49';
      b.onmouseenter = function() { b.style.background = '#f0f9fd'; };
      b.onmouseleave = function() { b.style.background = '#fff'; };
      b.onclick = function() { it.f(); menu.remove(); };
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

  /* ========== 3) توزيع العناصر ========== */
  function spreadElements() {
    var p = State.project;
    var els = currentElements().filter(function(e) { return e.visible !== false && !e.locked; });
    if (els.length < 2) { toast('لا يوجد ما يستحق التوزيع'); return; }
    snap();
    var margin = 12;
    var maxIter = 80;
    var moved = false;
    for (var it = 0; it < maxIter; it++) {
      var any = false;
      for (var i = 0; i < els.length; i++) {
        for (var j = i + 1; j < els.length; j++) {
          var a = els[i], b = els[j];
          if (a.x + a.w + margin < b.x || b.x + b.w + margin < a.x ||
              a.y + a.h + margin < b.y || b.y + b.h + margin < a.y) continue;
          any = true; moved = true;
          var ax = a.x + a.w / 2, bx = b.x + b.w / 2;
          var ay = a.y + a.h / 2, by = b.y + b.h / 2;
          var dx = bx - ax, dy = by - ay;
          var ox = (a.w + b.w) / 2 + margin - Math.abs(dx);
          var oy = (a.h + b.h) / 2 + margin - Math.abs(dy);
          if (ox < oy) {
            var px = ox / 2 * (dx >= 0 ? 1 : -1);
            a.x -= px; b.x += px;
          } else {
            var py = oy / 2 * (dy >= 0 ? 1 : -1);
            a.y -= py; b.y += py;
          }
          a.x = Math.max(0, Math.min(p.width - a.w, a.x));
          a.y = Math.max(0, Math.min(p.height - a.h, a.y));
          b.x = Math.max(0, Math.min(p.width - b.w, b.x));
          b.y = Math.max(0, Math.min(p.height - b.h, b.y));
        }
      }
      if (!any) break;
    }
    refreshAll();
    toast(moved ? 'تم توزيع العناصر' : 'لا يوجد تزاحم');
  }

  /* ========== 4) محرر SVG ========== */
  function utf8B64(str) {
    var bytes = new TextEncoder().encode(str);
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function decodeSvg(src) {
    if (!src || typeof src !== 'string') return '';
    if (src.indexOf('data:image/svg+xml;base64,') === 0) {
      try { return atob(src.substring('data:image/svg+xml;base64,'.length)); } catch(e) { return ''; }
    }
    if (src.indexOf('data:image/svg+xml;utf8,') === 0) {
      try { return decodeURIComponent(src.substring('data:image/svg+xml;utf8,'.length)); } catch(e) { return ''; }
    }
    if (src.indexOf('data:image/svg+xml,') === 0) {
      try { return decodeURIComponent(src.substring('data:image/svg+xml,'.length)); } catch(e) { return ''; }
    }
    return '';
  }
  function encodeSvg(svg) { return 'data:image/svg+xml;base64,' + utf8B64(svg); }

  var SVG_TEMPLATES = {
    modem: {
      name: 'مودم محمول',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 440"><defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F4F6F9"/><stop offset="100%" stop-color="#D8DEE8"/></linearGradient></defs><rect x="78" y="30" width="204" height="310" rx="36" fill="url(#b)" stroke="#94A3B8" stroke-width="4"/><rect x="98" y="58" width="164" height="200" rx="18" fill="#0B1220"/><text x="180" y="118" fill="#53D3F2" font-family="Arial" font-size="18" font-weight="bold" text-anchor="middle">4G LTE CAT6</text><text x="180" y="162" fill="#FFFFFF" font-family="Arial" font-size="34" font-weight="bold" text-anchor="middle">16:52</text><text x="180" y="204" fill="#2ECC71" font-family="Arial" font-size="14" font-weight="bold" text-anchor="middle">10,000mAh</text><circle cx="145" cy="295" r="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/><circle cx="215" cy="295" r="16" fill="#FFFFFF" stroke="#94A3B8" stroke-width="3"/></svg>'
    },
    tower: {
      name: 'برج شبكة',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><polygon points="80,280 220,280 180,270 120,270" fill="#4A5568"/><polygon points="120,270 180,270 165,80 135,80" fill="#2D3748" stroke="#1A202C" stroke-width="2"/><line x1="150" y1="80" x2="150" y2="30" stroke="#1A202C" stroke-width="4"/><circle cx="150" cy="30" r="8" fill="#E67E22"/><path d="M180 40 Q210 70 180 100" fill="none" stroke="#26B5DC" stroke-width="3" opacity="0.9"/><path d="M195 30 Q235 70 195 110" fill="none" stroke="#26B5DC" stroke-width="2.5" opacity="0.6"/><path d="M120 40 Q90 70 120 100" fill="none" stroke="#26B5DC" stroke-width="3" opacity="0.9"/><path d="M105 30 Q65 70 105 110" fill="none" stroke="#26B5DC" stroke-width="2.5" opacity="0.6"/></svg>'
    },
    car: {
      name: 'سيارة',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect x="40" y="80" width="240" height="55" rx="14" fill="#2C3E50"/><rect x="90" y="50" width="140" height="42" rx="10" fill="#34495E"/><rect x="100" y="56" width="55" height="30" rx="4" fill="#53D3F2"/><rect x="165" y="56" width="55" height="30" rx="4" fill="#53D3F2"/><circle cx="105" cy="135" r="26" fill="#1A252F" stroke="#0A1420" stroke-width="4"/><circle cx="215" cy="135" r="26" fill="#1A252F" stroke="#0A1420" stroke-width="4"/><circle cx="105" cy="135" r="10" fill="#64748B"/><circle cx="215" cy="135" r="10" fill="#64748B"/></svg>'
    },
    house: {
      name: 'منزل',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 260"><polygon points="30,140 180,30 330,140" fill="#C0392B"/><rect x="60" y="140" width="240" height="110" fill="#ECF0F1" stroke="#7F8C8D" stroke-width="3"/><rect x="155" y="170" width="50" height="80" fill="#8B4513"/><rect x="85" y="160" width="50" height="50" fill="#53D3F2" stroke="#092B55" stroke-width="3"/><rect x="225" y="160" width="50" height="50" fill="#53D3F2" stroke="#092B55" stroke-width="3"/><line x1="110" y1="160" x2="110" y2="210" stroke="#092B55" stroke-width="2"/><line x1="85" y1="185" x2="135" y2="185" stroke="#092B55" stroke-width="2"/><line x1="250" y1="160" x2="250" y2="210" stroke="#092B55" stroke-width="2"/><line x1="225" y1="185" x2="275" y2="185" stroke="#092B55" stroke-width="2"/></svg>'
    },
    arrow: {
      name: 'سهم',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80"><path d="M10 40 L150 40 L150 15 L190 40 L150 65 L150 40" fill="#26B5DC" stroke="#092B55" stroke-width="3" stroke-linejoin="round"/></svg>'
    },
    badge: {
      name: 'شارة نصية',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 80"><rect x="5" y="5" width="290" height="70" rx="35" fill="#0068A5" stroke="#092B55" stroke-width="3"/><text x="150" y="48" fill="#FFFFFF" font-family="Tahoma" font-size="28" font-weight="bold" text-anchor="middle">النص هنا</text></svg>'
    },
    speedometer: {
      name: 'عداد سرعة',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240"><path d="M 60 200 A 140 140 0 0 1 340 200" fill="none" stroke="#D7E6EF" stroke-width="14" stroke-linecap="round"/><path d="M 60 200 A 140 140 0 0 1 200 60" fill="none" stroke="#26B5DC" stroke-width="14" stroke-linecap="round"/><line x1="200" y1="200" x2="260" y2="90" stroke="#E67E22" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="200" r="18" fill="#092B55"/><text x="200" y="180" font-family="Arial" font-size="42" font-weight="bold" fill="#092B55" text-anchor="middle">100</text><text x="200" y="215" font-family="Arial" font-size="14" fill="#6B8296" text-anchor="middle">Mbps</text><text x="60" y="225" font-family="Arial" font-size="14" fill="#6B8296">0</text><text x="325" y="225" font-family="Arial" font-size="14" fill="#6B8296">150</text></svg>'
    },
    wifi: {
      name: 'واي فاي',
      svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><path d="M 20 80 Q 100 0 180 80" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 50 110 Q 100 50 150 110" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><path d="M 80 140 Q 100 100 120 140" fill="none" stroke="#26B5DC" stroke-width="12" stroke-linecap="round"/><circle cx="100" cy="170" r="12" fill="#26B5DC"/></svg>'
    }
  };

  var SVG_TPL_KEY = 'pf64_svg_tpls';
  function getCustomTemplates() { try { return JSON.parse(localStorage.getItem(SVG_TPL_KEY) || '{}'); } catch(e) { return {}; } }
  function saveCustomTemplate(name, svg) {
    var c = getCustomTemplates(); c[name] = svg;
    try { localStorage.setItem(SVG_TPL_KEY, JSON.stringify(c)); } catch(e){}
  }

  function openSvgEditor() {
    var old = document.getElementById('pf64-svg-modal'); if (old) old.remove();
    var modal = document.createElement('div');
    modal.id = 'pf64-svg-modal';
    modal.style.cssText = 'position:fixed;inset:0;background:#04182c99;display:flex;align-items:center;justify-content:center;z-index:2147483600;padding:14px;direction:rtl';
    modal.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:720px;width:100%;max-height:94vh;overflow:auto;padding:16px;box-shadow:0 20px 60px #0004;font-family:Tahoma,Arial,sans-serif;font-size:12px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">' +
        '<h2 style="margin:0;font-size:16px;color:#092b55">🎨 محرر SVG</h2>' +
        '<button type="button" id="pf64-svg-close" style="padding:6px 12px;border:1px solid #d7e6ef;border-radius:8px;background:#fff;cursor:pointer;font-family:inherit;font-size:14px;color:#c04545">✕</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">' +
        '<select id="pf64-svg-tpl" style="flex:1;min-width:150px;padding:7px;border:1px solid #d7e6ef;border-radius:8px;font-family:inherit;font-size:12px"></select>' +
        '<button type="button" id="pf64-svg-load" style="padding:7px 12px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:8px;cursor:pointer;font-family:inherit;font-size:11px">📥 من المحدد</button>' +
        '<button type="button" id="pf64-svg-save-tpl" style="padding:7px 12px;background:#f7fbfe;border:1px solid #d7e6ef;border-radius:8px;cursor:pointer;font-family:inherit;font-size:11px">💾 حفظ كقالب</button>' +
      '</div>' +
      '<textarea id="pf64-svg-code" rows="10" placeholder="الصق كود SVG هنا..." style="width:100%;box-sizing:border-box;border:1px solid #d7e6ef;border-radius:8px;padding:8px;font-family:Courier New,monospace;font-size:11px;direction:ltr;text-align:left;background:#0b1f3a;color:#e6f6ff"></textarea>' +
      '<div style="margin-top:10px;font-weight:700;color:#092b55">معاينة:</div>' +
      '<div id="pf64-svg-prev" style="margin-top:6px;border:1px solid #d7e6ef;border-radius:9px;padding:10px;background:repeating-conic-gradient(#dfe7ef 0% 25%, #fff 0% 50%) 50%/14px 14px;min-height:120px;display:flex;align-items:center;justify-content:center;overflow:hidden"></div>' +
      '<div style="display:flex;gap:6px;margin-top:12px;flex-wrap:wrap">' +
        '<button type="button" id="pf64-svg-apply" style="flex:1;min-width:140px;padding:10px;background:#087fbd;color:#fff;border:0;border-radius:9px;cursor:pointer;font-family:inherit;font-weight:700">تطبيق على المحدد</button>' +
        '<button type="button" id="pf64-svg-insert" style="flex:1;min-width:140px;padding:10px;background:#092b55;color:#fff;border:0;border-radius:9px;cursor:pointer;font-family:inherit;font-weight:700">إضافة كعنصر جديد</button>' +
      '</div>' +
      '<div id="pf64-svg-info" style="margin-top:8px;font-size:11px;color:#6b8296"></div>' +
    '</div>';
    document.body.appendChild(modal);

    var ta = document.getElementById('pf64-svg-code');
    var prev = document.getElementById('pf64-svg-prev');
    var tplSel = document.getElementById('pf64-svg-tpl');
    var info = document.getElementById('pf64-svg-info');

    function fillTplSel() {
      tplSel.innerHTML = '';
      var o0 = document.createElement('option'); o0.value = ''; o0.textContent = '— اختر قالب —'; tplSel.appendChild(o0);
      Object.keys(SVG_TEMPLATES).forEach(function(k) {
        var o = document.createElement('option'); o.value = 'b:' + k; o.textContent = '📦 ' + SVG_TEMPLATES[k].name; tplSel.appendChild(o);
      });
      var c = getCustomTemplates();
      Object.keys(c).forEach(function(n) {
        var o = document.createElement('option'); o.value = 'c:' + n; o.textContent = '💾 ' + n; tplSel.appendChild(o);
      });
    }
    fillTplSel();

    var pTimer = null;
    function updatePrev() {
      var code = ta.value.trim();
      prev.innerHTML = '';
      if (!code) { prev.innerHTML = '<span style="color:#94a3b8;font-size:11px">— لا محتوى —</span>'; return; }
      if (code.indexOf('<svg') === -1) { prev.innerHTML = '<span style="color:#c04545;font-size:11px">⚠️ لا يحتوي على &lt;svg&gt;</span>'; return; }
      try {
        var img = document.createElement('img');
        img.style.cssText = 'max-width:100%;max-height:220px;object-fit:contain';
        img.src = encodeSvg(code);
        prev.appendChild(img);
      } catch(e) { prev.innerHTML = '<span style="color:#c04545;font-size:11px">خطأ</span>'; }
    }
    ta.addEventListener('input', function() { clearTimeout(pTimer); pTimer = setTimeout(updatePrev, 300); });
    updatePrev();

    tplSel.onchange = function() {
      var v = tplSel.value; if (!v) return;
      if (v.indexOf('b:') === 0) { var k = v.substring(2); if (SVG_TEMPLATES[k]) ta.value = SVG_TEMPLATES[k].svg; }
      else if (v.indexOf('c:') === 0) { var n = v.substring(2); var c = getCustomTemplates(); if (c[n]) ta.value = c[n]; }
      updatePrev();
    };

    document.getElementById('pf64-svg-close').onclick = function() { modal.remove(); };
    document.getElementById('pf64-svg-load').onclick = function() {
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصرًا أولاً'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد عنصر صورة'; return; }
      var s = decodeSvg(el.src);
      if (!s) { info.textContent = '⚠️ العنصر ليس SVG'; return; }
      ta.value = s; updatePrev();
      info.textContent = '✅ تم التحميل';
    };
    document.getElementById('pf64-svg-save-tpl').onclick = function() {
      var c = ta.value.trim();
      if (!c || c.indexOf('<svg') === -1) { info.textContent = '⚠️ كود فارغ أو غير صالح'; return; }
      var n = prompt('اسم القالب:'); if (!n) return;
      saveCustomTemplate(n, c); fillTplSel();
      info.textContent = '✅ تم الحفظ: ' + n;
    };
    document.getElementById('pf64-svg-apply').onclick = function() {
      var c = ta.value.trim();
      if (!c || c.indexOf('<svg') === -1) { info.textContent = '⚠️ كود فارغ أو غير صالح'; return; }
      var els = State.sel.map(function(id) { return currentElements().filter(function(e) { return e.id === id; })[0]; }).filter(Boolean);
      if (!els.length) { info.textContent = '⚠️ حدد عنصرًا'; return; }
      var el = els[0];
      if (el.type !== 'image') { info.textContent = '⚠️ حدد عنصر صورة'; return; }
      snap();
      el.src = encodeSvg(c);
      refreshAll();
      info.textContent = '✅ تم التطبيق';
      modal.remove();
      toast('تم تطبيق SVG');
    };
    document.getElementById('pf64-svg-insert').onclick = function() {
      var c = ta.value.trim();
      if (!c || c.indexOf('<svg') === -1) { info.textContent = '⚠️ كود فارغ أو غير صالح'; return; }
      snap();
      var p = State.project;
      var el = (typeof defaultEl === 'function') ? defaultEl('image') : {
        id: 'e' + Date.now(), type: 'image', name: '', x: 0, y: 0, w: 100, h: 100,
        rotation: 0, opacity: 1, visible: true, locked: false,
        start: 0, duration: 5, kf: [], fit: 'contain', zoom: 1, offX: 0, offY: 0, imgRadius: 0
      };
      el.type = 'image';
      el.src = encodeSvg(c);
      el.name = 'SVG ' + (currentElements().length + 1);
      el.w = Math.min(p.width * 0.6, 360);
      el.h = Math.min(p.height * 0.6, 360);
      el.x = Math.round((p.width - el.w) / 2);
      el.y = Math.round((p.height - el.h) / 2);
      el.fit = 'contain'; el.zoom = 1; el.offX = 0; el.offY = 0; el.imgRadius = 0;
      el.start = 0; el.duration = p.duration || 5;
      el.motion = { in: { type: 'fade', duration: 0.5, easing: 'easeOut' }, out: { type: 'none', duration: 0.4, easing: 'easeIn' } };
      el.kf = [];
      currentElements().push(el);
      State.sel = [el.id];
      State.live = false;
      refreshAll();
      modal.remove();
      toast('تمت إضافة SVG');
    };
  }

  /* ========== 5) Sync bar مع تغييرات v6.3 ========== */
  function computeBarHash() {
    var p = State.project; if (!p || !p.scenes) return '';
    return p.scenes.map(function(s) { return s.id + ':' + s.name + ':' + s.duration; }).join('|') + '||' + p.activeScene;
  }
  setInterval(function() {
    if (dragging) return;
    var h = computeBarHash();
    if (barCache.hash !== h) {
      barCache.hash = h;
      renderBar();
    }
  }, 600);

  /* ========== Boot ========== */
  buildBar();
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      var m = document.getElementById('pf64-svg-modal');
      if (m) m.remove();
    }
  });

  log('✅ v6.4 ready');
})();
