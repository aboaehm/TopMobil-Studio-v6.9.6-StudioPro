(function pfv41Runtime() {
  'use strict';
  if (window.__PRIMOFIV41_READY__) return;
  window.__PRIMOFIV41_READY__ = true;

  function boot() {
    var staleIds = ['pfv3Drawer', 'pfv3Toggle', 'pfv3Box', 'pfv4Toggle', 'pfv4Panel'];
    staleIds.forEach(function (id) {
      var node = document.getElementById(id);
      if (node && node.parentNode) node.parentNode.removeChild(node);
    });

    function safeEsc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }
    function notify(msg) {
      if (typeof window.toast === 'function') window.toast(msg);
    }

    var toggleBtn = document.createElement('button');
    toggleBtn.id = 'pfv4Toggle';
    toggleBtn.type = 'button';
    toggleBtn.textContent = 'مختبر v4.1';
    document.body.appendChild(toggleBtn);

    var panel = document.createElement('div');
    panel.id = 'pfv4Panel';
    panel.innerHTML =
      '<div id="pfv4Hdr">' +
        '<b style="font-size:12px">مختبر التطوير v4.1</b>' +
        '<div style="display:flex;gap:4px">' +
          '<button type="button" id="pfv4Min" title="تصغير">—</button>' +
          '<button type="button" id="pfv4Close" title="إغلاق">✕</button>' +
        '</div>' +
      '</div>' +
      '<div class="pfv4-tabs">' +
        '<button type="button" class="active" data-p="cutout">إزالة كائن وخلفية</button>' +
        '<button type="button" data-p="svgcode">شرح كود ومخططات SVG</button>' +
        '<button type="button" data-p="vidclone">استنساخ مقطع بدقة</button>' +
      '</div>' +

      '<div class="pfv4-pane active" id="pfv4-cutout">' +
        '<div class="pfv4-row">' +
          '<label class="mini" style="border:1px solid #087fbd;border-radius:7px;padding:5px 9px;background:#eaf6fc;color:#092b55;font-weight:700;cursor:pointer">اختيار صورة<input id="pfv4ImgFile" type="file" accept="image/*" hidden></label>' +
          '<button type="button" class="mini" id="pfv4LoadSel">جلب المحددة باللوحة</button>' +
          '<button type="button" class="mini" id="pfv4UndoCut">تراجع</button>' +
        '</div>' +
        '<div class="pfv4-tools">' +
          '<button type="button" class="mini active" data-tool="wand">عصا حذف كائن</button>' +
          '<button type="button" class="mini" data-tool="erase">فرشاة مسح</button>' +
          '<button type="button" class="mini" data-tool="restore">استعادة</button>' +
        '</div>' +
        '<div class="grid2">' +
          '<label class="field"><span>حساسية العصا <b id="pfv4TolV" class="val">46</b></span><input id="pfv4Tol" type="range" min="8" max="150" value="46"></label>' +
          '<label class="field"><span>حجم الفرشاة <b id="pfv4BrV" class="val">18</b></span><input id="pfv4Br" type="range" min="4" max="60" value="18"></label>' +
        '</div>' +
        '<canvas id="pfv4CutCv" class="pfv4-cv" width="420" height="240"></canvas>' +
        '<div class="muted">انقر على الخلفية أو أي كائن لحذفه، أو مرّر الفرشاة للتنظيف اليدوي.</div>' +
        '<div class="pfv4-row">' +
          '<button type="button" class="mini" id="pfv4AutoBorder">حذف الحدود تلقائياً</button>' +
          '<button type="button" class="mini" id="pfv4RefineEdge">تصفية نهائية للحواف</button>' +
          '<button type="button" class="mini primary" id="pfv4ApplyCut">إدراج في اللوحة</button>' +
        '</div>' +
      '</div>' +

      '<div class="pfv4-pane" id="pfv4-svgcode">' +
        '<label class="field">نوع الرسم المتجهي المتحرك<select id="pfv4SvgKind">' +
          '<option value="terminal">نافذة طرفية (Terminal) لكتابة كود سطراً بسطر</option>' +
          '<option value="dataflow">مخطط تدفق البيانات وتخزينها (SVG متحرك)</option>' +
        '</select></label>' +
        '<div id="pfv4TermOpts">' +
          '<label class="field">عنوان النافذة<input id="pfv4TermTitle" type="text" value="main.py — Python 3"></label>' +
          '<label class="field">الكود البرمجي<textarea id="pfv4TermCode" class="pfv4-code">def send_packet(data, server):\n    encrypted = encrypt(data)\n    db.save(encrypted)\n    return server.push(encrypted)</textarea></label>' +
        '</div>' +
        '<div id="pfv4FlowOpts" class="hidden">' +
          '<label class="field">مراحل انتقال البيانات (افصل بـ -&gt;)<input id="pfv4FlowNodes" type="text" value="التطبيق -> خادم API -> التشفير -> قاعدة البيانات"></label>' +
          '<label class="field">وصف العملية<input id="pfv4FlowSub" type="text" value="نقل وتخزين فوري مشفّر للبيانات"></label>' +
        '</div>' +
        '<div class="grid2">' +
          '<label class="field">مدة الحركة (ث)<input id="pfv4SvgDur" type="number" min="1" max="120" value="6"></label>' +
          '<label class="field">الألوان<select id="pfv4SvgTheme"><option value="dark">داكن تقني (#092B55 / #26B5DC)</option><option value="light">فاتح نظيف (#FFFFFF / #087FBD)</option></select></label>' +
        '</div>' +
        '<button type="button" class="mini primary" style="width:100%" id="pfv4InsertSvg">توليد وإضافة SVG المتحرك إلى اللوحة</button>' +
      '</div>' +

      '<div class="pfv4-pane" id="pfv4-vidclone">' +
        '<div class="pfv4-row">' +
          '<label class="mini" style="border:1px solid #087fbd;border-radius:7px;padding:5px 9px;background:#eaf6fc;color:#092b55;font-weight:700;cursor:pointer">اختيار فيديو للتحليل<input id="pfv4VidFile" type="file" accept="video/*" hidden></label>' +
          '<label class="chk"><input id="pfv4UseFrames" type="checkbox" checked> تضمين لقطة المشهد الفعلية</label>' +
        '</div>' +
        '<div id="pfv4VidOut" class="muted">ارفع الفيديو لتفكيك مشاهده الفعلية وألوانه ونصوصه.</div>' +
      '</div>';

    document.body.appendChild(panel);

    function closeV4() { panel.classList.remove('open', 'minimized'); }
    function openV4() { panel.classList.remove('minimized'); panel.classList.add('open'); }
    toggleBtn.onclick = function () {
      if (panel.classList.contains('open')) closeV4();
      else openV4();
    };
    document.getElementById('pfv4Close').onclick = closeV4;
    document.getElementById('pfv4Min').onclick = function () {
      panel.classList.toggle('minimized');
      this.textContent = panel.classList.contains('minimized') ? '▢' : '—';
    };
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && panel.classList.contains('open')) closeV4();
    });

    panel.querySelectorAll('.pfv4-tabs button').forEach(function (btn) {
      btn.onclick = function () {
        panel.querySelectorAll('.pfv4-tabs button').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        panel.querySelectorAll('.pfv4-pane').forEach(function (p) {
          p.classList.toggle('active', p.id === 'pfv4-' + btn.dataset.p);
        });
      };
    });

    /* Tab 1: Wand object removal + brush + final edge refinement */
    var cutCv = document.getElementById('pfv4CutCv');
    var cutCtx = cutCv.getContext('2d');
    var origImgData = null;
    var cutUndoStack = [];
    var activeTool = 'wand';
    var isPainting = false;

    function pushCutUndo() {
      if (!cutCv.width || !cutCv.height) return;
      cutUndoStack.push(cutCtx.getImageData(0, 0, cutCv.width, cutCv.height));
      if (cutUndoStack.length > 12) cutUndoStack.shift();
    }

    function loadImageToCutCanvas(imgObj) {
      var maxSide = 720;
      var iw = imgObj.naturalWidth || 420;
      var ih = imgObj.naturalHeight || 240;
      var sc = Math.min(1, maxSide / Math.max(iw, ih));
      cutCv.width = Math.max(32, Math.round(iw * sc));
      cutCv.height = Math.max(32, Math.round(ih * sc));
      cutCtx.clearRect(0, 0, cutCv.width, cutCv.height);
      cutCtx.drawImage(imgObj, 0, 0, cutCv.width, cutCv.height);
      origImgData = cutCtx.getImageData(0, 0, cutCv.width, cutCv.height);
      cutUndoStack = [];
    }

    function colorDist(r1, g1, b1, r2, g2, b2) {
      var rm = (r1 + r2) * 0.5;
      var dr = r1 - r2;
      var dg = g1 - g2;
      var db = b1 - b2;
      return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db);
    }

    function wandRemoveAt(sx, sy, tol) {
      var w = cutCv.width;
      var h = cutCv.height;
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;
      pushCutUndo();
      var imgD = cutCtx.getImageData(0, 0, w, h);
      var d = imgD.data;
      var sIdx = (sy * w + sx) * 4;
      if (d[sIdx + 3] === 0) return;
      var sr = d[sIdx], sg = d[sIdx + 1], sb = d[sIdx + 2];
      var seen = new Uint8Array(w * h);
      var stack = [sy * w + sx];
      while (stack.length) {
        var pos = stack.pop();
        if (seen[pos]) continue;
        seen[pos] = 1;
        var p4 = pos * 4;
        if (d[p4 + 3] === 0) continue;
        var dist = colorDist(d[p4], d[p4 + 1], d[p4 + 2], sr, sg, sb);
        if (dist <= tol) {
          d[p4 + 3] = 0;
          var x = pos % w;
          if (x > 0) stack.push(pos - 1);
          if (x + 1 < w) stack.push(pos + 1);
          if (pos >= w) stack.push(pos - w);
          if (pos + w < w * h) stack.push(pos + w);
        } else if (dist <= tol + 18) {
          d[p4 + 3] = Math.min(d[p4 + 3], Math.round(255 * ((dist - tol) / 18)));
        }
      }
      cutCtx.putImageData(imgD, 0, 0);
    }

    function applyBrushAt(cx, cy, radius, mode) {
      if (!origImgData) return;
      var w = cutCv.width, h = cutCv.height;
      var imgD = cutCtx.getImageData(0, 0, w, h);
      var d = imgD.data;
      var src = origImgData.data;
      var r2 = radius * radius;
      var x0 = Math.max(0, Math.floor(cx - radius)), x1 = Math.min(w - 1, Math.ceil(cx + radius));
      var y0 = Math.max(0, Math.floor(cy - radius)), y1 = Math.min(h - 1, Math.ceil(cy + radius));
      for (var y = y0; y <= y1; y++) {
        for (var x = x0; x <= x1; x++) {
          var dx = x - cx, dy = y - cy;
          if (dx * dx + dy * dy > r2) continue;
          var p4 = (y * w + x) * 4;
          if (mode === 'erase') {
            d[p4 + 3] = 0;
          } else {
            d[p4] = src[p4];
            d[p4 + 1] = src[p4 + 1];
            d[p4 + 2] = src[p4 + 2];
            d[p4 + 3] = src[p4 + 3];
          }
        }
      }
      cutCtx.putImageData(imgD, 0, 0);
    }

    function refineCutoutEdges() {
      var w = cutCv.width, h = cutCv.height;
      pushCutUndo();
      var imgD = cutCtx.getImageData(0, 0, w, h);
      var d = imgD.data;
      var alpha = new Uint8Array(w * h);
      for (var i = 0; i < w * h; i++) alpha[i] = d[i * 4 + 3];
      for (var y = 1; y < h - 1; y++) {
        for (var x = 1; x < w - 1; x++) {
          var idx = y * w + x;
          var sum =
            alpha[idx - w - 1] + alpha[idx - w] + alpha[idx - w + 1] +
            alpha[idx - 1] + alpha[idx] * 2 + alpha[idx + 1] +
            alpha[idx + w - 1] + alpha[idx + w] + alpha[idx + w + 1];
          var avg = sum / 10;
          if (avg < 45) d[idx * 4 + 3] = 0;
          else if (alpha[idx] > 0 && avg < 210) d[idx * 4 + 3] = Math.round(avg);
        }
      }
      cutCtx.putImageData(imgD, 0, 0);
      notify('تمت تصفية الحواف وإزالة الشوائب');
    }

    function canvasCoords(ev) {
      var rect = cutCv.getBoundingClientRect();
      return {
        x: Math.round((ev.clientX - rect.left) * (cutCv.width / Math.max(1, rect.width))),
        y: Math.round((ev.clientY - rect.top) * (cutCv.height / Math.max(1, rect.height)))
      };
    }

    cutCv.addEventListener('pointerdown', function (ev) {
      if (!origImgData) return;
      var pt = canvasCoords(ev);
      var tol = +document.getElementById('pfv4Tol').value || 46;
      var br = +document.getElementById('pfv4Br').value || 18;
      if (activeTool === 'wand') {
        wandRemoveAt(pt.x, pt.y, tol);
      } else {
        pushCutUndo();
        isPainting = true;
        applyBrushAt(pt.x, pt.y, br, activeTool);
      }
    });
    cutCv.addEventListener('pointermove', function (ev) {
      if (!isPainting || activeTool === 'wand') return;
      var pt = canvasCoords(ev);
      var br = +document.getElementById('pfv4Br').value || 18;
      applyBrushAt(pt.x, pt.y, br, activeTool);
    });
    window.addEventListener('pointerup', function () { isPainting = false; });

    panel.querySelectorAll('[data-tool]').forEach(function (b) {
      b.onclick = function () {
        panel.querySelectorAll('[data-tool]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        activeTool = b.dataset.tool;
      };
    });
    document.getElementById('pfv4Tol').oninput = function () { document.getElementById('pfv4TolV').textContent = this.value; };
    document.getElementById('pfv4Br').oninput = function () { document.getElementById('pfv4BrV').textContent = this.value; };
    document.getElementById('pfv4UndoCut').onclick = function () {
      if (cutUndoStack.length) cutCtx.putImageData(cutUndoStack.pop(), 0, 0);
    };
    document.getElementById('pfv4AutoBorder').onclick = function () {
      if (!origImgData) return;
      var tol = +document.getElementById('pfv4Tol').value || 46;
      wandRemoveAt(0, 0, tol);
      wandRemoveAt(cutCv.width - 1, 0, tol);
      wandRemoveAt(0, cutCv.height - 1, tol);
      wandRemoveAt(cutCv.width - 1, cutCv.height - 1, tol);
      refineCutoutEdges();
    };
    document.getElementById('pfv4RefineEdge').onclick = refineCutoutEdges;

    document.getElementById('pfv4ImgFile').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        var im = new Image();
        im.onload = function () { loadImageToCutCanvas(im); };
        im.src = String(rd.result);
      };
      rd.readAsDataURL(f);
    });
    document.getElementById('pfv4LoadSel').onclick = function () {
      var sel = typeof window.primaryEl === 'function' ? window.primaryEl() : null;
      if (!sel || sel.type !== 'image' || !sel.src) {
        notify('حدد طبقة صورة على اللوحة أولاً');
        return;
      }
      var im = new Image();
      im.onload = function () { loadImageToCutCanvas(im); };
      im.src = sel.src;
    };
    document.getElementById('pfv4ApplyCut').onclick = function () {
      if (!origImgData) { notify('اختر صورة أولاً'); return; }
      var dataUrl = cutCv.toDataURL('image/png');
      var sel = typeof window.primaryEl === 'function' ? window.primaryEl() : null;
      if (typeof History !== 'undefined' && History.snap) History.snap(true);
      if (sel && sel.type === 'image') {
        sel.src = dataUrl;
      } else if (typeof defaultEl === 'function' && typeof State !== 'undefined') {
        var e = defaultEl('image');
        e.src = dataUrl;
        e.name = 'صورة مفرّغة';
        e.w = Math.min(340, State.project.width - 80);
        e.h = Math.round(e.w * (cutCv.height / Math.max(1, cutCv.width)));
        e.x = Math.round((State.project.width - e.w) / 2);
        e.y = Math.round((State.project.height - e.h) / 2);
        e.start = Math.round((State.time || 0) * 100) / 100;
        e.duration = Math.max(1, Math.round((State.project.duration - e.start) * 100) / 100);
        State.project.elements.push(e);
        State.sel = [e.id];
      }
      if (typeof State !== 'undefined') State.live = false;
      if (typeof Render !== 'undefined' && Render.all) Render.all();
      notify('تم إدراج الصورة في اللوحة');
    };

    /* Tab 2: Animated SVG builders (no fragile regex escaping) */
    var svgKindSel = document.getElementById('pfv4SvgKind');
    svgKindSel.onchange = function () {
      var isTerm = this.value === 'terminal';
      document.getElementById('pfv4TermOpts').classList.toggle('hidden', !isTerm);
      document.getElementById('pfv4FlowOpts').classList.toggle('hidden', isTerm);
    };

    var pyKeywords = new RegExp('\\b(def|return|import|from|for|if|else|class|async|await|print)\\b', 'g');

    function buildTerminalSVG(title, code, dur, dark) {
      var W = 480, H = 310;
      var bg = dark ? '#092B55' : '#FFFFFF';
      var bar = dark ? '#061D3B' : '#DFF3FC';
      var border = dark ? '#26B5DC' : '#087FBD';
      var txtCol = dark ? '#FFFFFF' : '#092B55';
      var lines = String(code || '').split(/\r?\n/).slice(0, 10);
      var step = Math.max(0.25, (dur * 0.72) / Math.max(1, lines.length));
      var linesSvg = lines.map(function (ln, idx) {
        var y = 92 + idx * 24;
        var begin = (idx * step).toFixed(2) + 's';
        var highlighted = safeEsc(ln).replace(pyKeywords, '<tspan fill="#26B5DC" font-weight="bold">$1</tspan>');
        return '<text x="26" y="' + y + '" font-family="Courier New, monospace" font-size="14" fill="' + txtCol + '" opacity="0">' +
          highlighted +
          '<animate attributeName="opacity" from="0" to="1" begin="' + begin + '" dur="0.22s" fill="freeze"/>' +
        '</text>';
      }).join('');
      var lastY = 92 + Math.max(0, lines.length - 1) * 24;
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
        '<rect x="4" y="4" width="' + (W - 8) + '" height="' + (H - 8) + '" rx="18" fill="' + bg + '" stroke="' + border + '" stroke-width="2.5"/>' +
        '<path d="M4 22 Q4 4 22 4 L' + (W - 22) + ' 4 Q' + (W - 4) + ' 4 ' + (W - 4) + ' 22 L' + (W - 4) + ' 46 L4 46 Z" fill="' + bar + '"/>' +
        '<circle cx="26" cy="25" r="5" fill="#26B5DC"/><circle cx="44" cy="25" r="5" fill="#087FBD"/><circle cx="62" cy="25" r="5" fill="#DFF3FC"/>' +
        '<text x="' + (W / 2) + '" y="29" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="13" font-weight="bold" fill="' + txtCol + '">' + safeEsc(title) + '</text>' +
        linesSvg +
        '<rect x="26" y="' + (lastY + 10) + '" width="10" height="16" fill="#26B5DC">' +
          '<animate attributeName="opacity" values="1;0;1" dur="0.9s" repeatCount="indefinite"/>' +
        '</rect>' +
      '</svg>';
    }

    function buildDataFlowSVG(nodesStr, subtitle, dur, dark) {
      var W = 500, H = 300;
      var nodes = String(nodesStr || '').split('->').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 5);
      if (nodes.length < 2) nodes = ['المصدر', 'المعالجة', 'التخزين'];
      var bg = dark ? '#092B55' : '#FFFFFF';
      var cardBg = dark ? '#0D3B73' : '#DFF3FC';
      var txtCol = dark ? '#FFFFFF' : '#092B55';
      var padX = 34, usableW = W - padX * 2;
      var boxW = Math.min(104, Math.floor((usableW - (nodes.length - 1) * 28) / nodes.length));
      var gap = (usableW - boxW * nodes.length) / Math.max(1, nodes.length - 1);
      var cy = 132;
      var itemsSvg = '';
      nodes.forEach(function (label, idx) {
        var x = padX + idx * (boxW + gap);
        var begin = (idx * 0.35).toFixed(2) + 's';
        itemsSvg +=
          '<g opacity="0">' +
            '<rect x="' + x + '" y="' + (cy - 34) + '" width="' + boxW + '" height="68" rx="14" fill="' + cardBg + '" stroke="#26B5DC" stroke-width="2"/>' +
            '<text x="' + (x + boxW / 2) + '" y="' + (cy + 5) + '" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="13" font-weight="bold" fill="' + txtCol + '">' + safeEsc(label) + '</text>' +
            '<animate attributeName="opacity" from="0" to="1" begin="' + begin + '" dur="0.3s" fill="freeze"/>' +
          '</g>';
        if (idx < nodes.length - 1) {
          var x1 = x + boxW + 4;
          var x2 = x + boxW + gap - 4;
          itemsSvg +=
            '<line x1="' + x1 + '" y1="' + cy + '" x2="' + x2 + '" y2="' + cy + '" stroke="#087FBD" stroke-width="2.5" stroke-dasharray="5 4"/>' +
            '<circle cx="' + x1 + '" cy="' + cy + '" r="5" fill="#26B5DC">' +
              '<animate attributeName="cx" from="' + x1 + '" to="' + x2 + '" dur="1.4s" begin="' + begin + '" repeatCount="indefinite"/>' +
            '</circle>';
        }
      });
      return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' +
        '<rect x="4" y="4" width="' + (W - 8) + '" height="' + (H - 8) + '" rx="20" fill="' + bg + '" stroke="#087FBD" stroke-width="2"/>' +
        itemsSvg +
        '<text x="' + (W / 2) + '" y="242" text-anchor="middle" font-family="Tahoma, Arial, sans-serif" font-size="15" font-weight="bold" fill="' + txtCol + '">' + safeEsc(subtitle || '') + '</text>' +
      '</svg>';
    }

    document.getElementById('pfv4InsertSvg').onclick = function () {
      var kind = document.getElementById('pfv4SvgKind').value;
      var dur = Math.max(1, +document.getElementById('pfv4SvgDur').value || 6);
      var dark = document.getElementById('pfv4SvgTheme').value === 'dark';
      var svg = kind === 'terminal'
        ? buildTerminalSVG(document.getElementById('pfv4TermTitle').value, document.getElementById('pfv4TermCode').value, dur, dark)
        : buildDataFlowSVG(document.getElementById('pfv4FlowNodes').value, document.getElementById('pfv4FlowSub').value, dur, dark);
      var src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
      if (typeof History !== 'undefined' && History.snap) History.snap(true);
      if (typeof defaultEl === 'function' && typeof State !== 'undefined') {
        var e = defaultEl('image');
        e.src = src;
        e.name = kind === 'terminal' ? 'طرفية كود متحركة SVG' : 'مخطط تدفق بيانات SVG';
        e.w = Math.round(State.project.width * 0.88);
        e.h = Math.round(e.w * 0.62);
        e.x = Math.round((State.project.width - e.w) / 2);
        e.y = Math.round((State.project.height - e.h) / 2);
        e.start = Math.round((State.time || 0) * 100) / 100;
        e.duration = dur;
        if (e.start + e.duration > State.project.duration) State.project.duration = Math.round((e.start + e.duration) * 100) / 100;
        State.project.elements.push(e);
        State.sel = [e.id];
        State.live = false;
      }
      if (typeof Render !== 'undefined' && Render.all) Render.all();
      notify('تمت إضافة SVG المتحرك إلى اللوحة');
    };

    /* Tab 3: Precision Scene Reconstructor */
    function analyzeVideo(file) {
      var outBox = document.getElementById('pfv4VidOut');
      var includeFrames = document.getElementById('pfv4UseFrames').checked;
      outBox.innerHTML = '<div>جارٍ تفكيك مشاهد <b>' + safeEsc(file.name) + '</b>...</div>';
      var url = URL.createObjectURL(file);
      var v = document.createElement('video');
      v.src = url;
      v.muted = true;
      v.playsInline = true;
      v.preload = 'auto';
      v.onerror = function () {
        URL.revokeObjectURL(url);
        outBox.innerHTML = '<div style="color:#9b2c2c">تعذّر قراءة الفيديو في المتصفح.</div>';
      };
      v.onloadedmetadata = async function () {
        try {
          var dur = Math.max(1, Math.min(180, v.duration || 5));
          var step = dur <= 18 ? 0.35 : (dur <= 45 ? 0.75 : 1.2);
          var sw = 128, sh = 72;
          var smallCv = document.createElement('canvas');
          smallCv.width = sw;
          smallCv.height = sh;
          var sCtx = smallCv.getContext('2d');
          var hdCv = document.createElement('canvas');
          hdCv.width = Math.min(720, v.videoWidth || 540);
          hdCv.height = Math.min(1280, v.videoHeight || 960);
          var hCtx = hdCv.getContext('2d');
          var frames = [];
          for (var t = 0; t < dur; t += step) {
            await new Promise(function (res) {
              var done = false;
              var fin = function () { if (!done) { done = true; res(); } };
              v.addEventListener('seeked', fin, { once: true });
              setTimeout(fin, 340);
              try { v.currentTime = t; } catch (e) { fin(); }
            });
            sCtx.drawImage(v, 0, 0, sw, sh);
            hCtx.drawImage(v, 0, 0, hdCv.width, hdCv.height);
            frames.push({
              t: Math.round(t * 100) / 100,
              small: new Uint8ClampedArray(sCtx.getImageData(0, 0, sw, sh).data),
              hdUrl: hdCv.toDataURL('image/jpeg', 0.84)
            });
          }
          if (!frames.length) throw new Error('لا توجد إطارات');
          var cutIndices = [0];
          for (var i = 1; i < frames.length; i++) {
            var a = frames[i - 1].small, b = frames[i].small, diff = 0;
            for (var p = 0; p < a.length; p += 16) {
              diff += Math.abs(a[p] - b[p]) + Math.abs(a[p + 1] - b[p + 1]) + Math.abs(a[p + 2] - b[p + 2]);
            }
            if ((diff / (a.length / 16)) > 54 && frames[i].t - frames[cutIndices[cutIndices.length - 1]].t >= 0.9) {
              cutIndices.push(i);
            }
          }
          var extracted = [];
          for (var c = 0; c < cutIndices.length; c++) {
            var i0 = cutIndices[c];
            var i1 = c + 1 < cutIndices.length ? cutIndices[c + 1] : frames.length;
            var mid = Math.min(frames.length - 1, Math.floor((i0 + i1) / 2));
            var st = frames[i0].t;
            var en = c + 1 < cutIndices.length ? frames[i1].t : Math.round(dur * 100) / 100;
            var d = frames[mid].small;
            var cIdx = (Math.floor(sh / 2) * sw + Math.floor(sw / 2)) * 4;
            var hex = '#' + [d[cIdx], d[cIdx + 1], d[cIdx + 2]].map(function (n) {
              var h = n.toString(16);
              return h.length === 1 ? '0' + h : h;
            }).join('');
            extracted.push({
              num: c + 1,
              start: st,
              end: en,
              duration: Math.max(0.35, Math.round((en - st) * 100) / 100),
              frameUrl: frames[mid].hdUrl,
              color: hex,
              text: ''
            });
          }
          outBox.innerHTML =
            '<div><b>تم استخراج ' + extracted.length + ' مشاهد مطابقة للإطارات الفعلية:</b></div>' +
            extracted.map(function (sc, k) {
              return '<div class="pfv4-scene">' +
                '<div class="pfv4-row">' +
                  '<img src="' + sc.frameUrl + '" style="width:76px;height:44px;object-fit:cover;border-radius:6px;border:1px solid #cbd5e1">' +
                  '<div style="flex:1;font-size:11px"><b>مشهد ' + sc.num + '</b> (' + sc.start + 's → ' + sc.end + 's)<br>لون المشهد: <input type="color" class="pfv4-sc-col" data-k="' + k + '" value="' + sc.color + '" style="width:36px;height:20px;vertical-align:middle"></div>' +
                '</div>' +
                '<input type="text" class="pfv4-inp pfv4-sc-txt" data-k="' + k + '" placeholder="اكتب نص المشهد (اختياري)">' +
              '</div>';
            }).join('') +
            '<button type="button" class="mini primary" style="width:100%" id="pfv4CommitScenes">نسخ المشاهد إلى اللوحة والخط الزمني</button>';

          document.getElementById('pfv4CommitScenes').onclick = function () {
            outBox.querySelectorAll('.pfv4-sc-col').forEach(function (inp) { extracted[+inp.dataset.k].color = inp.value; });
            outBox.querySelectorAll('.pfv4-sc-txt').forEach(function (inp) { extracted[+inp.dataset.k].text = inp.value.trim(); });
            if (typeof History !== 'undefined' && History.snap) History.snap(true);
            if (typeof State !== 'undefined' && typeof defaultEl === 'function') {
              State.project.duration = Math.round(dur * 100) / 100;
              extracted.forEach(function (sc) {
                if (includeFrames) {
                  var imgEl = defaultEl('image');
                  imgEl.name = 'لقطة مشهد ' + sc.num;
                  imgEl.src = sc.frameUrl;
                  imgEl.fit = 'cover';
                  imgEl.x = 0; imgEl.y = 0;
                  imgEl.w = State.project.width; imgEl.h = State.project.height;
                  imgEl.start = sc.start;
                  imgEl.duration = sc.duration;
                  imgEl.motion = { in: { type: 'fade', duration: 0.25, easing: 'easeOut' }, out: { type: 'fade', duration: 0.2, easing: 'easeIn' } };
                  State.project.elements.push(imgEl);
                } else {
                  var bgEl = defaultEl('shape');
                  bgEl.name = 'خلفية مشهد ' + sc.num;
                  bgEl.shape = 'rect';
                  bgEl.color = sc.color;
                  bgEl.x = 0; bgEl.y = 0;
                  bgEl.w = State.project.width; bgEl.h = State.project.height;
                  bgEl.start = sc.start;
                  bgEl.duration = sc.duration;
                  State.project.elements.push(bgEl);
                }
                if (sc.text) {
                  var txEl = defaultEl('text');
                  txEl.name = 'نص مشهد ' + sc.num;
                  txEl.text = sc.text;
                  txEl.x = 40;
                  txEl.y = Math.round(State.project.height * 0.44);
                  txEl.w = State.project.width - 80;
                  txEl.h = 96;
                  txEl.fontSize = 36;
                  txEl.color = '#FFFFFF';
                  txEl.shadow = { on: true, color: '#00000088', blur: 12, x: 0, y: 4 };
                  txEl.start = sc.start;
                  txEl.duration = sc.duration;
                  txEl.motion = { in: { type: 'rise', duration: 0.45, easing: 'backOut' }, out: { type: 'fade', duration: 0.25, easing: 'easeIn' } };
                  State.project.elements.push(txEl);
                }
              });
              State.time = 0;
              State.live = true;
            }
            closeV4();
            if (typeof Render !== 'undefined' && Render.all) Render.all();
            notify('تم استنساخ ' + extracted.length + ' مشاهد على الخط الزمني');
          };
          URL.revokeObjectURL(url);
        } catch (err) {
          URL.revokeObjectURL(url);
          outBox.innerHTML = '<div style="color:#9b2c2c">خطأ: ' + safeEsc(err.message) + '</div>';
        }
      };
    }

    document.getElementById('pfv4VidFile').addEventListener('change', function (ev) {
      var f = ev.target.files && ev.target.files[0];
      ev.target.value = '';
      if (f) analyzeVideo(f);
    });
  }

  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot);
})();