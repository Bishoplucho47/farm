/* extra-polish.js v2 - smooth motion, glass surfaces, chilli-farm backdrop, frost pulses, photo upload */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;
  const BGKEY = 'farm.bg.v1';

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
#fxbg{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;transform:translateZ(0)}
#fxbg .fxsky{position:absolute;inset:-2%;background-size:cover;background-position:center 62%}
#fxbg .fxfrost{position:absolute;inset:0;opacity:.5;will-change:opacity;background:radial-gradient(60% 40% at 12% 8%,rgba(255,255,255,.20),transparent 60%),radial-gradient(50% 35% at 88% 14%,rgba(205,240,255,.15),transparent 60%),radial-gradient(75% 55% at 50% 104%,rgba(160,225,255,.13),transparent 65%),linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,0) 40%,rgba(0,0,0,.26))}
#fxbg .fxfrost::before{content:"";position:absolute;inset:0;opacity:.32;background-image:radial-gradient(circle at 20% 30%,rgba(255,255,255,.85) 0 1px,transparent 1.6px),radial-gradient(circle at 70% 65%,rgba(255,255,255,.6) 0 .9px,transparent 1.4px);background-size:150px 150px,200px 200px;background-position:0 0,50px 70px}
#fxbg .fxglow{position:absolute;inset:0;opacity:0;transition:opacity .32s ease;background:linear-gradient(180deg,rgba(215,245,255,.16),transparent 55%)}
body.fx-pulse #fxbg .fxfrost{animation:frostPulse 1s ease-out}
body.fx-pulse #fxbg .fxglow{opacity:1;transition:opacity .1s ease}
body.fx-soft #fxbg .fxfrost{animation:frostSoft .6s ease-out}
body.fx-soft #fxbg .fxglow{opacity:.45;transition:opacity .15s ease}
@keyframes frostPulse{0%{opacity:.5}18%{opacity:.95}60%{opacity:.78}100%{opacity:.5}}
@keyframes frostSoft{0%{opacity:.5}45%{opacity:.78}100%{opacity:.5}}
body.no-fx #fxbg .fxfrost,body.no-fx #fxbg .fxglow{animation:none!important}
:root{--card:rgba(255,255,255,.90)}
@media (prefers-color-scheme:dark){:root{--card:rgba(23,35,28,.88)}}
button,.btn,.tile,a,nav.bar a,.tabs a,.cc,.seg button{touch-action:manipulation}
button,.btn,.tile,nav.bar a,.tabs a,.chip,.seg button{user-select:none;-webkit-user-select:none}
:focus-visible{outline:2px solid var(--g2);outline-offset:2px}
.btn,.tile,.tabs a,nav.bar a{transition:transform .16s ease,opacity .16s ease}
.btn:active,.tile:active,.tabs a:active,nav.bar a:active{transform:scale(.97)}
.tile{border-radius:10px;box-shadow:0 4px 14px -8px rgba(0,0,0,.45);will-change:transform}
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

  let layer, sky, frost, glow, localBg = null, localBgRead = false;
  function ensureLayer() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'fxbg';
    sky = document.createElement('div'); sky.className = 'fxsky';
    frost = document.createElement('div'); frost.className = 'fxfrost';
    glow = document.createElement('div'); glow.className = 'fxglow';
    layer.appendChild(sky); layer.appendChild(frost); layer.appendChild(glow); document.body.appendChild(layer);
  }
  function chosenBg() {
    const s = (App.S && App.S.settings) || {};
    if (s.bgLocal) { if (!localBgRead) { localBg = localStorage.getItem(BGKEY); localBgRead = true; } if (localBg) return { id: 'L' + localBg.length, url: localBg }; }
    const u = (s.bgImg || '').trim(); if (u) return { id: 'U' + u, url: u };
    return { id: 'D', url: DEF_URI };
  }
  function applyBg() {
    ensureLayer();
    const s = (App.S && App.S.settings) || {}, b = chosenBg();
    if (sky._u !== b.id) { sky.style.backgroundImage = 'url("' + String(b.url).replace(/["\\]/g, '') + '")'; sky._u = b.id; }
    document.body.classList.toggle('no-fx', s.bgFx === false);
  }

  let pT = null, pL = 0;
  function pulse(kind) {
    if (document.body.classList.contains('no-fx')) return;
    const now = Date.now(); if (now - pL < 200) return; pL = now;
    const b = document.body, cls = kind === 'soft' ? 'fx-soft' : 'fx-pulse';
    b.classList.remove('fx-pulse', 'fx-soft'); void b.offsetWidth; b.classList.add(cls);
    clearTimeout(pT); pT = setTimeout(function () { b.classList.remove(cls); }, kind === 'soft' ? 700 : 1100);
  }
  function wrapHard(obj, name) { const f = obj[name]; if (typeof f !== 'function' || f.__pw) return; const w = function () { pulse('hard'); return f.apply(this, arguments); }; w.__pw = 1; obj[name] = w; }
  wrapHard(App, 'fetchWeather'); wrapHard(App, 'fetchFx'); wrapHard(App, 'syncNow');
  let savePulseT = null;
  (function () { const f = App.save; if (typeof f !== 'function' || f.__pw) return; const w = function () { const r = f.apply(this, arguments); clearTimeout(savePulseT); savePulseT = setTimeout(function () { pulse('soft'); }, 550); return r; }; w.__pw = 1; App.save = w; })();
  let rt = null;
  window.addEventListener('hashchange', function () {
    pulse('hard'); const b = document.body; b.classList.remove('route-anim'); void b.offsetWidth; b.classList.add('route-anim');
    clearTimeout(rt); rt = setTimeout(function () { b.classList.remove('route-anim'); }, 320);
  });
  document.addEventListener('change', function (ev) { if (ev.target && ev.target.closest && ev.target.closest('#app')) pulse('soft'); }, true);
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
    if (!/^image\//.test(f.type)) { App.toast('Pick an image file'); return; }
    App.toast('Preparing photo...');
    compressImage(f, function (err, url) {
      if (err) { App.toast(err.message); return; }
      try { localStorage.setItem(BGKEY, url); } catch (e) { App.toast('Not enough phone storage for that photo'); return; }
      App.S.settings.bgLocal = true; App.touchSection('settings'); localBg = url; localBgRead = true; App.save(); App.toast('Background updated'); U.render();
    });
  };
  U.actions.bgClear = function () {
    try { localStorage.removeItem(BGKEY); } catch (e) {}
    App.S.settings.bgLocal = false; App.touchSection('settings'); localBg = null; localBgRead = true; App.save(); App.toast('Photo removed'); U.render();
  };

  function bgSection() {
    const S = App.S.settings, hasLocal = !!S.bgLocal && !!localStorage.getItem(BGKEY);
    return '<details class="card"><summary>App appearance (background &amp; frost)</summary>'
      + '<div class="field"><label>Background photo</label><div class="row">'
      + '<label class="btn sec sm" style="cursor:pointer">Upload photo<input type="file" accept="image/*" style="display:none" data-act="bgUpload"></label>'
      + (hasLocal ? '<button class="btn warn sm" data-act="bgClear">Remove photo</button>' : '')
      + '</div><small class="mut">' + (hasLocal ? 'Using the photo uploaded on this phone.' : 'No uploaded photo. The URL below or the built-in chilli farm scene is used.') + '</small></div>'
      + U.f('Background image URL (blank = built-in scene)', 'settings.bgImg', { ph: 'https://example.com/chilli-farm.jpg' })
      + U.f('Frost effects when data updates', 'settings.bgFx', { type: 'bool' })
      + '<p class="mut">Uploaded photos are resized and stored on this phone only (not in backups or sync). Frost pulses when weather, rates or sync update, when data is saved, and when a page opens.</p></details>';
  }
  const set0 = U.views.settings;
  if (set0) U.views.settings = function (C) { return bgSection() + set0(C); };

  const render0 = U.render;
  U.render = function () {
    if (App.S && App.S.settings && App.S.settings.bgFx === undefined) App.S.settings.bgFx = true;
    applyBg(); render0();
  };
  window.addEventListener('DOMContentLoaded', function () { setTimeout(function () { applyBg(); pulse('hard'); }, 60); });
})(window);
