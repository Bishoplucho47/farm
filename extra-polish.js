/* extra-polish.js - glass surfaces, background photo and app settings */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;
  const BGKEY = 'farm.bg.v1', APPEARANCE_KEY = 'farm.appearance.v1';

  let rows = '', dots = '';
  for (let i = -8; i <= 8; i += 2) {
    const tx = 600 + i * 38, bx = 600 + i * 215;
    rows += '<path d="M' + (tx - 7) + ' 720L' + (tx + 7) + ' 720L' + (bx + 12) + ' 1600L' + (bx - 12) + ' 1600Z" fill="#03100a" opacity=".18"/>';
    rows += '<path d="M' + (tx + 7) + ' 720L' + (tx + 20) + ' 720L' + (bx + 30) + ' 1600L' + (bx + 12) + ' 1600Z" fill="#9df0bd" opacity=".05"/>';
  }
  for (let i = 0; i < 46; i++) {
    const t = i / 46, y = (880 + t * 700).toFixed(0), sp = 40 + t * 560;
    const x = (600 + Math.sin(i * 2.7) * sp).toFixed(0), r = (1.6 + t * 3.6).toFixed(1);
    dots += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + (r * 1.7).toFixed(1) + '" ry="' + r + '" fill="#e8432f" opacity="' + (0.25 + t * 0.4).toFixed(2) + '"/>';
  }
  const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1600" preserveAspectRatio="xMidYMid slice">'
    + '<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06170f"/><stop offset=".38" stop-color="#0f4028"/><stop offset=".68" stop-color="#1c6a43"/><stop offset="1" stop-color="#05130c"/></linearGradient>'
    + '<radialGradient id="sun" cx=".72" cy=".2" r=".4"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs>'
    + '<rect width="1200" height="1600" fill="url(#s)"/><rect width="1200" height="1600" fill="url(#sun)"/>'
    + '<path d="M0 610C170 560 330 585 500 560 680 533 830 556 990 540 1110 528 1165 542 1200 538L1200 900 0 900Z" fill="#0b3320" opacity=".85"/>'
    + '<path d="M0 730C190 700 360 722 540 704 730 685 900 706 1080 690 1140 685 1178 690 1200 688L1200 1600 0 1600Z" fill="#15543a"/>'
    + rows + dots + '</svg>';
  const DEF_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG);

  const CSS = `
html{background:var(--bg);scroll-behavior:auto}
body{background:transparent;-webkit-tap-highlight-color:transparent;padding-bottom:96px}
#fxbg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;transform:translateZ(0)}
#app{position:relative;z-index:1}
#fxbg .fxsky{position:absolute;inset:-2%;background-size:cover;background-position:center 62%}
:root{--card:rgba(255,255,255,.90)}
@media (prefers-color-scheme:dark){:root{--card:rgba(23,35,28,.88)}}
button,.btn,.tile,a,nav.bar a,.tabs a,.cc,.seg button{touch-action:manipulation}
button,.btn,.tile,nav.bar a,.tabs a,.chip,.seg button{user-select:none;-webkit-user-select:none}
:focus-visible{outline:2px solid var(--g2);outline-offset:2px}
.btn,.tile,.tabs a,nav.bar a{transition:transform .16s ease,opacity .16s ease}
.btn:active,.tile:active,.tabs a:active,nav.bar a:active{transform:scale(.97)}
.tile{border-radius:10px;box-shadow:0 4px 14px -8px rgba(0,0,0,.45)}
.card{border:1px solid var(--line);box-shadow:0 1px 2px rgba(8,22,15,.05),0 14px 28px -22px rgba(8,22,15,.5)}
input,select,textarea{transition:box-shadow .15s ease,border-color .15s ease}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--g2);box-shadow:0 0 0 3px rgba(46,139,87,.22)}
header.top{background:rgba(31,95,58,.88);backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);transform:translateZ(0)}
nav.bar{left:8px;right:8px;bottom:calc(6px + env(safe-area-inset-bottom));border-radius:18px;border:1px solid var(--line);background:rgba(255,255,255,.92);backdrop-filter:blur(12px) saturate(1.2);-webkit-backdrop-filter:blur(12px) saturate(1.2);box-shadow:0 10px 26px -14px rgba(0,0,0,.55);padding:4px;transform:translateZ(0)}
@media (prefers-color-scheme:dark){nav.bar{background:rgba(23,35,28,.9)}}
@media(min-width:760px){body{padding-bottom:24px}nav.bar{position:sticky;left:auto;right:auto;bottom:auto;top:56px;margin:0;border-radius:0;border:0;border-bottom:1px solid var(--line);box-shadow:none;padding:6px 14px}}
.modal .sheet{background:var(--card);backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2);animation:sheetUp .28s ease-out}
@keyframes sheetUp{from{opacity:.6;transform:translateY(18px)}to{opacity:1;transform:none}}
.lock{background:transparent}
.lockbox{background:rgba(18,40,28,.62);backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2)}
body.route-anim main{animation:fadeUp .26s ease-out both;will-change:transform,opacity}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(hover:hover){.btn:hover{transform:translateY(-1px)}.tile:hover{transform:translateY(-2px) scale(1.01)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
  const sEl = document.createElement('style'); sEl.textContent = CSS; document.head.appendChild(sEl);

  let layer, sky, localBg = null, localBgRead = false, localBgVersion = 0, appearance = null;
  function validOpacity(value) {
    return Number.isInteger(value) && value >= 0 && value <= 100;
  }
  function preferences() {
    if (appearance) return appearance;
    const old = (App.S && App.S.settings) || {};
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(APPEARANCE_KEY) || 'null'); }
    catch (e) { App.toast('Could not read app appearance settings'); }
    appearance = {
      theme: saved && ['glass', 'oled', 'white'].includes(saved.theme) ? saved.theme : 'glass',
      bgLocal: saved && typeof saved.bgLocal === 'boolean' ? saved.bgLocal : !!old.bgLocal,
      bgImg: saved && typeof saved.bgImg === 'string' ? saved.bgImg : (old.bgImg || ''),
      bgFx: saved && typeof saved.bgFx === 'boolean' ? saved.bgFx : old.bgFx !== false,
      glassOpacity: saved && validOpacity(saved.glassOpacity) ? saved.glassOpacity : 80,
      glassText: saved && ['auto', 'dark', 'white'].includes(saved.glassText) ? saved.glassText : 'auto'
    };
    return appearance;
  }
  function savePreferences(changes) {
    const next = Object.assign({}, preferences(), changes);
    try { localStorage.setItem(APPEARANCE_KEY, JSON.stringify(next)); }
    catch (e) { App.toast('Could not save app appearance settings'); return false; }
    appearance = next;
    return true;
  }
  function ensureLayer() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'fxbg';
    sky = document.createElement('div'); sky.className = 'fxsky';
    layer.appendChild(sky); document.body.appendChild(layer);
  }
  function chosenBg() {
    const s = preferences();
    if (s.bgLocal) { if (!localBgRead) { localBg = localStorage.getItem(BGKEY); localBgRead = true; } if (localBg) return { id: 'L' + localBgVersion, url: localBg }; }
    const u = (s.bgImg || '').trim(); if (u) return { id: 'U' + u, url: u };
    return { id: 'D', url: DEF_URI };
  }
  // data-tone: "dark" = dark panels with white text, "light" = light panels with dark text
  const photoTones = { D: 'dark' };
  function applyTone(b) {
    const choice = preferences().glassText;
    const tone = choice === 'white' ? 'dark' : choice === 'dark' ? 'light' : photoTones[b.id];
    document.documentElement.setAttribute('data-tone', tone || 'light');
    if (!tone) sampleTone(b);
  }
  function sampleTone(b) {
    photoTones[b.id] = 'light';
    const img = new Image();
    img.onload = function () {
      try {
        const c = document.createElement('canvas'); c.width = 16; c.height = 16;
        const x = c.getContext('2d'); x.drawImage(img, 0, 0, 16, 16);
        const d = x.getImageData(0, 0, 16, 16).data;
        const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += .2126 * lin(d[i]) + .7152 * lin(d[i + 1]) + .0722 * lin(d[i + 2]);
        // 0.18 is where black and white text have equal contrast
        photoTones[b.id] = sum / (d.length / 4) > .18 ? 'light' : 'dark';
      } catch (e) { return; } // unreadable (e.g. cross-origin): keep dark text on light panels
      if (chosenBg().id === b.id) applyTone(b);
    };
    if (!/^data:/.test(b.url)) img.crossOrigin = 'anonymous';
    img.src = b.url;
  }
  function applyBg() {
    ensureLayer();
    const s = preferences(), b = chosenBg();
    if (sky._u !== b.id) { sky.style.backgroundImage = 'url("' + String(b.url).replace(/["\\]/g, '') + '")'; sky._u = b.id; }
    document.body.classList.toggle('no-fx', s.bgFx === false);
    document.documentElement.setAttribute('data-theme', s.theme);
    document.documentElement.style.setProperty('--glass-opacity', String(s.glassOpacity / 100));
    applyTone(b);
  }

  let rt = null;
  window.addEventListener('hashchange', function () {
    const b = document.body; b.classList.remove('route-anim'); void b.offsetWidth; b.classList.add('route-anim');
    clearTimeout(rt); rt = setTimeout(function () { b.classList.remove('route-anim'); }, 320);
  });
  document.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('[data-act],a,nav.bar a') && navigator.vibrate && matchMedia('(pointer:coarse)').matches) { try { navigator.vibrate(5); } catch (e) {} }
  }, true);

  function compressImage(file, cb) {
    if (file.size > 25e6) { cb(new Error('Photo is too big. Pick a smaller one.')); return; }
    const fr = new FileReader();
    fr.onload = function () {
      const img = new Image();
      img.onload = function () {
        const max = 1280; let w = img.naturalWidth, h = img.naturalHeight;
        if (w > max || h > max) { const k = Math.min(max / w, max / h); w = Math.round(w * k); h = Math.round(h * k); }
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#0f2a1c'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        let q = 0.78, out = c.toDataURL('image/jpeg', q);
        while (out.length > 1800000 && q > 0.42) { q -= 0.08; out = c.toDataURL('image/jpeg', q); }
        if (out.length > 2200000) { cb(new Error('Photo too large after resizing')); return; }
        cb(null, out);
      };
      img.onerror = function () { cb(new Error('Could not read that image')); };
      img.src = fr.result;
    };
    fr.onerror = function () { cb(new Error('Could not read file')); };
    fr.readAsDataURL(file);
  }
  U.actions.bgUpload = function (arg, el) {
    const f = el && el.files && el.files[0]; if (!f) return;
    if (f.type && !/^image\//.test(f.type)) { App.toast('Pick an image file'); return; }
    App.toast('Preparing photo...');
    compressImage(f, function (err, url) {
      if (err) { App.toast(err.message); return; }
      try { localStorage.setItem(BGKEY, url); } catch (e) { App.toast('Not enough phone storage for that photo'); return; }
      if (!savePreferences({ bgLocal: true })) return;
      localBg = url; localBgRead = true; localBgVersion++; App.toast('Background updated'); U.render();
    });
  };
  U.actions.bgClear = function () {
    let previous;
    try { previous = localStorage.getItem(BGKEY); localStorage.removeItem(BGKEY); }
    catch (e) { App.toast('Could not remove the photo from phone storage'); return; }
    if (!savePreferences({ bgLocal: false })) {
      try { if (previous) localStorage.setItem(BGKEY, previous); }
      catch (e) { App.toast('Could not restore the previous photo'); }
      return;
    }
    localBg = null; localBgRead = true; localBgVersion++; App.toast('Photo removed'); U.render();
  };
  U.actions.appearanceTheme = function (theme) {
    if (!['glass', 'oled', 'white'].includes(theme)) return;
    if (savePreferences({ theme: theme })) U.render();
  };
  U.actions.appearanceText = function (choice) {
    if (!['auto', 'dark', 'white'].includes(choice)) return;
    if (savePreferences({ glassText: choice })) U.render();
  };
  U.actions.appearanceUrl = function () {
    const value = prompt('Background image URL (blank = built-in scene)', preferences().bgImg);
    if (value === null) return;
    const url = value.trim();
    if (url && !/^https:\/\//i.test(url)) { App.toast('Use an HTTPS image URL'); return; }
    if (savePreferences({ bgImg: url, bgLocal: false })) U.render();
  };
  U.actions.appearanceFx = function () {
    if (savePreferences({ bgFx: !preferences().bgFx })) U.render();
  };
  function showOpacity(value, input) {
    document.documentElement.style.setProperty('--glass-opacity', String(value / 100));
    input.value = String(value);
    input.setAttribute('aria-valuetext', value + '%');
    const output = document.getElementById('glass-opacity-value');
    if (output) output.textContent = value + '%';
  }
  document.addEventListener('input', function (ev) {
    const input = ev.target;
    if (!input || input.id !== 'glass-opacity') return;
    const value = Number(input.value);
    if (validOpacity(value)) showOpacity(value, input);
  });
  document.addEventListener('change', function (ev) {
    const input = ev.target;
    if (!input || input.id !== 'glass-opacity') return;
    const value = Number(input.value);
    if (!validOpacity(value) || !savePreferences({ glassOpacity: value })) showOpacity(preferences().glassOpacity, input);
  });
  U.actions.appBackup = function () { App.exportJson(); };
  U.views.app = function () {
    const p = preferences();
    const button = (key, label) => '<button class="btn ' + (p.theme === key ? '' : 'sec') + ' sm" data-act="appearanceTheme" data-arg="' + key + '" aria-pressed="' + (p.theme === key) + '">' + label + '</button>';
    const android = navigator.userAgent.indexOf('FarmManagerAndroid/') >= 0;
    return '<h2>App settings</h2><div class="card"><h3>Theme</h3><div class="row">'
      + button('glass', 'Glassy') + button('oled', 'OLED black') + button('white', 'White')
      + '</div><p class="mut">App settings apply only to this phone. Your photo is visible with the glassy theme.</p></div>'
      + '<div class="card"><h3>Background photo</h3><div class="row"><label class="btn sec sm">Upload photo<input type="file" accept="image/*" style="display:none" data-act="bgUpload"></label>'
      + (p.bgLocal ? '<button class="btn warn sm" data-act="bgClear">Remove photo</button>' : '')
      + '<button class="btn sec sm" data-act="appearanceUrl">Set image URL</button></div>'
      + '<p class="mut">' + (p.bgLocal ? 'Using a photo stored on this phone.' : p.bgImg ? 'Using the saved image URL.' : 'Using the built-in background.') + ' Photos stay on this phone and are not included in farm backups.</p>'
      + '<div class="field"><label for="glass-opacity">Glassy panel opacity: <output id="glass-opacity-value" for="glass-opacity">' + p.glassOpacity + '%</output></label>'
      + '<input id="glass-opacity" type="range" min="0" max="100" step="1" value="' + p.glassOpacity + '" aria-valuetext="' + p.glassOpacity + '%">'
      + '<small>0% is transparent; 100% is opaque. Low opacity can make text harder to read.</small></div>'
      + '<div class="field"><label>Glassy text colour and surface</label><div class="row">'
      + [['auto', 'Auto'], ['dark', 'Dark text / light glass'], ['white', 'White text / dark glass']].map(o => '<button class="btn ' + (p.glassText === o[0] ? '' : 'sec') + ' sm" data-act="appearanceText" data-arg="' + o[0] + '" aria-pressed="' + (p.glassText === o[0]) + '">' + o[1] + '</button>').join('')
      + '</div><small>Auto picks the tone from your photo; choose a light or dark glass surface manually if you prefer.</small></div>'
      + '<button class="btn sec sm" data-act="appearanceFx">Frost effects: ' + (p.bgFx ? 'On' : 'Off') + '</button></div>'
      + '<div class="card"><h3>Backup</h3>'
      + (android ? '<p>Android can back up farm data to the Google account configured for device backup. Uploads are scheduled by Android, usually while charging, idle and on Wi-Fi; they are not immediate or guaranteed. Enable Google backup in Android settings.</p>'
        + '<p class="mut">' + E(App.androidBackupStatus || 'Preparing a local backup copy...') + '</p>'
        + '<p class="mut">A backup saved on this phone does not prove that Google has uploaded it. Restore is available when Android restores app data on a replacement phone using the same account.</p>'
        : '<p>Android device backup is available in the Android app.</p>')
      + '<button class="btn sec sm" data-act="appBackup">Save backup file</button>'
      + '<p class="mut">To save a manual backup to Google Drive, choose Drive in the Android file picker. Keep regular backups; uninstalling the app deletes local data.</p></div>';
  };

  const render0 = U.render;
  U.render = function () {
    applyBg(); render0();
  };
  window.addEventListener('DOMContentLoaded', function () { setTimeout(applyBg, 60); });
})(window);
