'use strict';

(() => {
  const DB_NAME = 'topmobil-studio-library';
  const DB_VERSION = 1;
  const STORE_NAME = 'packages';
  const INDEX_URL = 'library/index.json';
  const MAX_PACKAGE_BYTES = 150 * 1024 * 1024;
  const MAX_FILE_BYTES = 50 * 1024 * 1024;
  const MAX_PACKAGE_FILES = 400;
  const SAFE_ID = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
  const IMAGE_EXTENSIONS = /\.(png|jpe?g|webp|gif|svg|avif)$/i;

  let databasePromise;
  let builtinPackages = [];
  let storedPackages = [];
  let openKey = '';

  function status(message, isError) {
    const node = document.getElementById('libraryStatus');
    if (!node) return;
    node.textContent = message;
    node.classList.toggle('danger', !!isError);
  }

  function safePath(path) {
    if (typeof path !== 'string' || !path || path.includes('\\') || path.startsWith('/')) return false;
    return path.split('/').every(part =>
      !!part && part !== '.' && part !== '..' &&
      !['__proto__', 'prototype', 'constructor'].includes(part.toLowerCase()) &&
      !part.includes(':')
    );
  }

  function openDatabase() {
    if (databasePromise) return databasePromise;
    if (!window.indexedDB) return Promise.reject(new Error('هذا المتصفح لا يدعم التخزين المحلي للمكتبة.'));
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('تعذر فتح قاعدة بيانات المكتبة.'));
      request.onblocked = () => reject(new Error('أغلق نسخة أخرى من الاستوديو ثم أعد المحاولة.'));
    });
    return databasePromise;
  }

  async function getAllStored() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => reject(request.error || new Error('تعذر قراءة الحزم المحلية.'));
    });
  }

  async function getStored(id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('تعذر قراءة الحزمة المحلية.'));
    });
  }

  async function putStored(record) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('تعذر حفظ الحزمة. قد تكون مساحة المتصفح غير كافية.'));
      tx.onabort = () => reject(tx.error || new Error('أُلغي حفظ الحزمة.'));
    });
  }

  async function deleteStored(id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('تعذر حذف الحزمة.'));
      tx.onabort = () => reject(tx.error || new Error('أُلغي حذف الحزمة.'));
    });
  }

  function validateManifest(manifest, files) {
    if (!manifest || manifest.schemaVersion !== 1 || !SAFE_ID.test(String(manifest.id || ''))) {
      throw new Error('ملف manifest.json غير صالح أو غير مدعوم.');
    }
    if (typeof manifest.name !== 'string' || !manifest.name.trim()) throw new Error('اسم الحزمة مطلوب.');
    if (typeof manifest.license !== 'string' || !manifest.license.trim()) throw new Error('أضف نوع الترخيص إلى manifest.json.');
    if (!Array.isArray(manifest.templates) || !Array.isArray(manifest.resources)) {
      throw new Error('يجب أن يحتوي manifest.json على templates و resources.');
    }
    if (manifest.templates.length > 200 || manifest.resources.length > 200) throw new Error('الحزمة تحتوي عناصر أكثر من الحد المسموح.');
    const ids = new Set();
    for (const item of [...manifest.templates, ...manifest.resources]) {
      if (!item || !SAFE_ID.test(String(item.id || '')) || ids.has(item.id)) throw new Error('معرّفات القوالب والموارد يجب أن تكون صالحة وفريدة.');
      ids.add(item.id);
      if (typeof item.name !== 'string' || !item.name.trim() || !safePath(item.path)) throw new Error('اسم أو مسار مورد في الحزمة غير صالح.');
      if (!files.has(item.path)) throw new Error('الملف المشار إليه غير موجود: ' + item.path);
      if (manifest.resources.includes(item) && item.type !== 'image') throw new Error('نوع المورد غير مدعوم: ' + item.type);
      if (item.path.toLowerCase().endsWith('.js') || item.path.toLowerCase().endsWith('.mjs')) {
        throw new Error('الحزم لا تقبل JavaScript أو تنفذه.');
      }
    }
    for (const template of manifest.templates) {
      if (template.path.toLowerCase().endsWith('.js')) throw new Error('ملفات القوالب يجب أن تكون JSON.');
    }
    return manifest;
  }

  function relativeFolderFiles(inputFiles) {
    const files = new Map();
    for (const file of inputFiles) {
      const rawPath = file.webkitRelativePath || file.name;
      const pieces = rawPath.split('/');
      const relativePath = pieces.length > 1 ? pieces.slice(1).join('/') : pieces[0];
      if (!safePath(relativePath)) continue;
      files.set(relativePath, file);
    }
    return files;
  }

  async function installFiles(inputFiles) {
    const selected = Array.from(inputFiles || []);
    if (!selected.length) throw new Error('لم يتم اختيار ملفات.');
    if (selected.length > MAX_PACKAGE_FILES) throw new Error('الحزمة أكبر من الحد المسموح لعدد الملفات.');
    const bytes = selected.reduce((sum, file) => sum + file.size, 0);
    if (bytes > MAX_PACKAGE_BYTES) throw new Error('حجم الحزمة يتجاوز 150 ميغابايت.');

    const files = relativeFolderFiles(selected);
    const manifestFile = files.get('manifest.json');
    if (!manifestFile) throw new Error('ضع manifest.json في جذر مجلد الحزمة.');
    if (manifestFile.size > 512 * 1024) throw new Error('ملف manifest.json كبير أكثر من اللازم.');
    let manifest;
    try {
      manifest = JSON.parse(await manifestFile.text());
    } catch (error) {
      throw new Error('تعذر قراءة manifest.json: ' + error.message);
    }
    validateManifest(manifest, files);
    const requiredPaths = ['manifest.json', ...manifest.templates.map(x => x.path), ...manifest.resources.map(x => x.path)];
    const packageFiles = {};
    for (const path of new Set(requiredPaths)) {
      const file = files.get(path);
      if (file.size > MAX_FILE_BYTES) throw new Error('حجم الملف يتجاوز 50 ميغابايت: ' + path);
      packageFiles[path] = file.slice(0, file.size, file.type || 'application/octet-stream');
    }
    const existing = await getStored(manifest.id);
    if (existing && !confirm('توجد حزمة بهذا المعرّف. استبدال نسختها المحلية؟')) return false;
    await putStored({
      id: manifest.id,
      manifest,
      files: packageFiles,
      installedAt: Date.now()
    });
    await refresh();
    return true;
  }

  async function loadBuiltinIndex() {
    const response = await fetch(INDEX_URL);
    if (!response.ok) throw new Error('تعذر تحميل فهرس المكتبة (' + response.status + ').');
    const index = await response.json();
    if (!index || index.schemaVersion !== 1 || !Array.isArray(index.packages)) {
      throw new Error('فهرس المكتبة غير صالح.');
    }
    builtinPackages = index.packages.filter(item =>
      item && SAFE_ID.test(String(item.id || '')) &&
      typeof item.name === 'string' &&
      typeof item.manifest === 'string' &&
      safePath(item.manifest)
    );
  }

  async function refresh() {
    const errors = [];
    try {
      await loadBuiltinIndex();
    } catch (error) {
      builtinPackages = [];
      errors.push(error.message);
    }
    try {
      storedPackages = await getAllStored();
    } catch (error) {
      storedPackages = [];
      errors.push(error.message);
    }
    render();
    status(errors.length ? errors.join(' ') : 'المكتبة جاهزة. تُحمّل الملفات عند استخدامها.', errors.length > 0);
  }

  function makeButton(label, callback, className) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (className) button.className = className;
    button.addEventListener('click', callback);
    return button;
  }

  function render() {
    const container = document.getElementById('libraryList');
    if (!container) return;
    container.replaceChildren();
    const installedIds = new Set(storedPackages.map(pack => pack.id));
    const entries = [
      ...builtinPackages.filter(pack => !installedIds.has(pack.id)).map(pack => ({ ...pack, source: 'builtin' })),
      ...storedPackages.map(pack => ({ id: pack.id, name: pack.manifest.name, description: pack.manifest.description || '', source: 'installed' }))
    ];
    if (!entries.length) {
      const empty = document.createElement('div');
      empty.className = 'muted';
      empty.textContent = 'لا توجد حزم. اختر مجلداً يحتوي manifest.json لاستيراد مكتبة موارد.';
      container.appendChild(empty);
      return;
    }
    for (const pack of entries) {
      const card = document.createElement('section');
      card.className = 'library-pack';
      const title = document.createElement('h4');
      title.textContent = pack.name;
      const description = document.createElement('small');
      description.textContent = (pack.description || '') + (pack.source === 'installed' ? ' • محفوظة على هذا الجهاز' : ' • حزمة محلية');
      const actions = document.createElement('div');
      actions.className = 'library-actions';
      actions.append(
        makeButton(openKey === pack.source + ':' + pack.id ? 'إخفاء' : 'عرض المحتوى', () => {
          if (openKey === pack.source + ':' + pack.id) {
            openKey = '';
            render();
          } else {
            openPack(pack).catch(error => status(error.message, true));
          }
        })
      );
      if (pack.source === 'installed') {
        actions.append(makeButton('حذف الحزمة', async () => {
          if (!confirm('حذف الحزمة من مكتبة هذا المتصفح؟ لن تُحذف العناصر التي أُضيفت إلى المشاريع.')) return;
          try {
            await deleteStored(pack.id);
            if (openKey === 'installed:' + pack.id) openKey = '';
            await refresh();
          } catch (error) {
            status(error.message, true);
          }
        }, 'danger'));
      }
      card.append(title, description, actions);
      if (openKey === pack.source + ':' + pack.id) {
        const detail = document.createElement('div');
        detail.className = 'muted';
        detail.textContent = 'جارٍ تحميل وصف الحزمة…';
        card.appendChild(detail);
        renderDetails(pack, detail).catch(error => {
          detail.textContent = error.message;
          detail.classList.add('danger');
        });
      }
      container.appendChild(card);
    }
  }

  async function readPack(pack) {
    if (pack.source === 'installed') {
      const record = await getStored(pack.id);
      if (!record) throw new Error('لم يتم العثور على الحزمة المحلية.');
      return { manifest: validateManifest(record.manifest, new Map(Object.keys(record.files).map(path => [path, record.files[path]]))), record };
    }
    const indexEntry = builtinPackages.find(item => item.id === pack.id);
    if (!indexEntry) throw new Error('لم يتم العثور على الحزمة.');
    const manifestURL = new URL(indexEntry.manifest, new URL(INDEX_URL, window.location.href));
    if (manifestURL.origin !== window.location.origin || !manifestURL.pathname.startsWith('/library/packs/')) {
      throw new Error('مسار الحزمة غير مسموح.');
    }
    const response = await fetch(manifestURL);
    if (!response.ok) throw new Error('تعذر تحميل وصف الحزمة.');
    const manifest = await response.json();
    if (manifest.id !== pack.id) throw new Error('معرّف الحزمة لا يطابق الفهرس.');
    const fileMap = new Map();
    for (const item of [...manifest.templates, ...manifest.resources]) fileMap.set(item.path, { size: 0 });
    validateManifest(manifest, fileMap);
    return { manifest, manifestURL, record: null };
  }

  async function readPackageFile(packData, path, asBlob) {
    if (!safePath(path)) throw new Error('مسار مورد غير مسموح.');
    if (packData.record) {
      const file = packData.record.files[path];
      if (!file) throw new Error('الملف غير موجود في الحزمة: ' + path);
      if (asBlob) return file;
      return file.text();
    }
    const url = new URL(path, packData.manifestURL);
    const folderPath = packData.manifestURL.pathname.slice(0, packData.manifestURL.pathname.lastIndexOf('/') + 1);
    if (url.origin !== window.location.origin || !url.pathname.startsWith(folderPath)) {
      throw new Error('مسار ملف الحزمة يتجاوز مجلدها.');
    }
    const response = await fetch(url);
    if (!response.ok) throw new Error('تعذر تحميل ملف الحزمة: ' + path);
    return asBlob ? response.blob() : response.text();
  }

  function dataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(reader.error || new Error('تعذر قراءة الصورة.'));
      reader.readAsDataURL(blob);
    });
  }

  async function renderDetails(pack, container) {
    const packData = await readPack(pack);
    container.replaceChildren();
    const { manifest } = packData;
    if (!manifest.templates.length && !manifest.resources.length) {
      container.textContent = 'هذه الحزمة لا تحتوي قوالب أو صوراً.';
      status('الحزمة جاهزة: ' + manifest.name);
      return;
    }
    for (const template of manifest.templates) {
      const row = document.createElement('div');
      row.className = 'library-entry';
      const info = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = template.name;
      const note = document.createElement('small');
      note.textContent = template.description || 'عناصر قابلة للتحرير';
      info.append(name, note);
      row.append(info, makeButton('إضافة إلى المشروع', () => {
        applyTemplate(packData, template).catch(error => status(error.message, true));
      }, 'primary'));
      container.appendChild(row);
    }
    status('الحزمة جاهزة: ' + manifest.name);
    for (const resource of manifest.resources) {
      const row = document.createElement('div');
      row.className = 'library-entry';
      const info = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = resource.name;
      const note = document.createElement('small');
      note.textContent = 'صورة • ' + (resource.license || manifest.license);
      info.append(name, note);
      row.append(info, makeButton('إضافة إلى أصول المشروع', () => {
        addResource(packData, resource).catch(error => status(error.message, true));
      }));
      container.appendChild(row);
    }
  }

  async function applyTemplate(packData, template) {
    const raw = await readPackageFile(packData, template.path, false);
    const data = JSON.parse(raw);
    const source = Array.isArray(data.elements) ? data : data.project;
    if (!source || !Array.isArray(source.elements) || source.elements.length > 300) {
      throw new Error('ملف القالب يجب أن يحتوي مصفوفة elements صالحة (حتى 300 عنصر).');
    }
    const resources = new Map(packData.manifest.resources.map(item => [item.id, item]));
    const resolved = [];
    for (const rawElement of source.elements) {
      const element = { ...rawElement };
      if (element.assetRef) {
        const resource = resources.get(element.assetRef);
        if (!resource || resource.type !== 'image') throw new Error('مرجع الصورة غير موجود: ' + element.assetRef);
        element.src = await dataUrl(await readPackageFile(packData, resource.path, true));
        element.imgName = element.imgName || resource.name;
        delete element.assetRef;
      }
      resolved.push(element);
    }
    const sourceWidth = Math.max(1, Number(source.width) || 540);
    const sourceHeight = Math.max(1, Number(source.height) || 960);
    const scaleX = State.project.width / sourceWidth;
    const scaleY = State.project.height / sourceHeight;
    const duration = Math.max(State.project.duration, Math.min(300, Number(source.duration) || State.project.duration));
    const converted = [];
    const previousDuration = State.project.duration;
    State.project.duration = duration;
    try {
      for (const rawElement of resolved) {
        const element = { ...rawElement };
        element.x = Number(element.x || 0) * scaleX;
        element.y = Number(element.y || 0) * scaleY;
        element.w = Number(element.w || 100) * scaleX;
        element.h = Number(element.h || 100) * scaleY;
        const normalized = normalizeImportedEl(element);
        if (normalized) converted.push(normalized);
      }
    } finally {
      State.project.duration = previousDuration;
    }
    if (!converted.length) throw new Error('لم يتضمن القالب عناصر يدعمها المحرر.');

    History.snap(true);
    State.project.duration = duration;
    if (data.bg && typeof data.bg === 'object') State.project.bg = { ...State.project.bg, ...data.bg };
    State.project.elements.push(...converted);
    State.sel = converted.map(element => element.id);
    State.bgSelected = false;
    State.keySel = null;
    State.time = 0;
    State.live = false;
    Render.all();
    toast('أُضيف القالب كـ ' + converted.length + ' عنصر قابل للتحرير');
  }

  async function addResource(packData, resource) {
    const blob = await readPackageFile(packData, resource.path, true);
    if (blob.size > MAX_FILE_BYTES) throw new Error('حجم الصورة يتجاوز 50 ميغابايت.');
    let imageBlob = blob;
    if (/\.svg$/i.test(resource.path) || blob.type === 'image/svg+xml') {
      const cleanSvg = sanitizeSVG(await blob.text()).svg;
      imageBlob = new Blob([cleanSvg], { type: 'image/svg+xml' });
    }
    const src = await dataUrl(imageBlob);
    if (!/^data:image\//i.test(src)) throw new Error('المورد ليس صورة مدعومة.');
    State.project.assets = State.project.assets || [];
    if (!State.project.assets.some(asset => asset.name === resource.name && asset.src === src)) {
      History.snap(true);
      State.project.assets.push({
        id: uid(),
        name: resource.name,
        type: 'image',
        src,
        text: '',
        protected: false
      });
    }
    Assets.render();
    Autosave.schedule();
    toast('أُضيفت الصورة إلى أصول المشروع');
  }

  async function openPack(pack) {
    openKey = pack.source + ':' + pack.id;
    render();
    status('جارٍ تحميل وصف الحزمة…');
  }

  async function init() {
    const importButton = document.getElementById('libraryImportButton');
    const refreshButton = document.getElementById('libraryRefreshButton');
    const input = document.getElementById('libraryFolderInput');
    if (importButton && input) {
      importButton.addEventListener('click', () => input.click());
      input.addEventListener('change', async event => {
        const files = Array.from(event.target.files || []);
        input.value = '';
        if (!files.length) return;
        status('جارٍ فحص الحزمة…');
        try {
          const installed = await installFiles(files);
          status(installed ? 'تم حفظ الحزمة في مكتبة هذا المتصفح.' : 'لم تُستبدل الحزمة.');
        } catch (error) {
          status(error.message, true);
        }
      });
    }
    if (refreshButton) refreshButton.addEventListener('click', () => refresh());
    await refresh();
  }

  const manager = { init, refresh, installFiles, render };
  window.LibraryManager = manager;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => init(), { once: true });
  } else {
    init();
  }
})();
