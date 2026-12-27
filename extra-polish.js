/* extra-polish.js - smooth motion, glass surfaces, chilli-farm backdrop + frost pulses */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui;

  // ---------- built-in chilli farm scene (no network needed) ----------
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

  // ---------- styles ----------
  const CSS = `
html{background:var(--bg);scroll-behavior:smooth}
body{background:transparent;-webkit-tap-highlight-color:transparent;padding-bottom:94px}
#fxbg{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
#fxbg .fxsky{position:absolute;inset:-3%;background-size:cover;background-position:center 62%;filter:saturate(1.05) blur(.4px);transition:filter .7s cubic-bezier(.2,.8,.2,1)}
#fxbg .fxfrost{position:absolute;inset:0;opacity:.55;mix-blend-mode:screen;transition:opacity .5s ease;background:radial-gradient(58% 38% at 14% 10%,rgba(255,255,255,.22),transparent 62%),radial-gradient(50% 34% at 86% 16%,rgba(210,240,255,.16),transparent 62%),radial-gradient(72% 52% at 50% 102%,rgba(170,230,255,.12),transparent 66%),linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,0) 42%,rgba(0,0,0,.22))}
#fxbg .fxfrost::before{content:"";position:absolute;inset:0;opacity:.5;background-image:radial-gradient(circle at 25% 35%,rgba(255,255,255,.9) 0 1.1px,transparent 1.7px),radial-gradient(circle at 70% 60%,rgba(255,255,255,.65) 0 .9px,transparent 1.4px),radial-gradient(circle at 45% 82%,rgba(255,255,255,.55) 0 .8px,transparent 1.3px);background-size:130px 130px,170px 170px,210px 210px;animation:crystalDrift 28s linear infinite}
@keyframes crystalDrift{to{background-position:130px 130px,-170px 170px,210px -210px}}
@keyframes frostPulse{0%{opacity:.55}20%{opacity:.95}55%{opacity:.8}100%{opacity:.55}}
@keyframes frostSoft{0%{opacity:.55}50%{opacity:.75}100%{opacity:.55}}
body.fx-pulse #fxbg .fxfrost{animation:frostPulse 1.15s cubic-bezier(.2,.8,.2,1)}
body.fx-pulse #fxbg .fxsky{filter:blur(2.6px) saturate(1.14) brightness(1.06)}
body.fx-soft #fxbg .fxfrost{animation:frostSoft .7s ease}
body.no-fx #fxbg *{animation:none!important}
:root{--card:rgba(255,255,255,.90)}
@media (prefers-color-scheme:dark){:root{--card:rgba(23,35,28,.88)}}
.card,.kpi,.dcell,.tabs a,nav.bar a,.chip,.btn,.tile,.cc,input,select,textarea,.say,.banner{transition:transform .22s cubic-bezier(.2,.8,.2,1),box-shadow .25s cubic-bezier(.2,.8,.2,1),background-color .22s ease,border-color .22s ease,color .22s ease,opacity .22s ease}
.card{border:1px solid var(--line);box-shadow:0 1px 2px rgba(8,22,15,.05),0 14px 28px -22px rgba(8,22,15,.5)}
.tile{border-radius:10px;box-shadow:0 4px 14px -8px rgba(0,0,0,.45)}
.tile:active,.btn:active,.tabs a:active,nav.bar a:active,.chip:active{transform:scale(.97)}
header.top{background:rgba(31,95,58,.82);backdrop-filter:saturate(1.3) blur(14px);-webkit-backdrop-filter:saturate(1.3) blur(14px)}
nav.bar{left:8px;right:8px;bottom:calc(6px + env(safe-area-inset-bottom));border-radius:18px;border:1px solid var(--line);background:var(--card);backdrop-filter:saturate(1.3) blur(16px);-webkit-backdrop-filter:saturate(1.3) blur(16px);box-shadow:0 10px 26px -14px rgba(0,0,0,.55);padding:4px}
@media(min-width:760px){body{padding-bottom:24px}nav.bar{position:sticky;left:auto;right:auto;bottom:auto;top:56px;margin:0;border-radius:0;border:0;border-bottom:1px solid var(--line);box-shadow:none;padding:6px 14px}}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--g2);box-shadow:0 0 0 3px rgba(46,139,87,.22)}
body.route-anim main>*{animation:rise .4s cubic-bezier(.2,.8,.2,1) both}
@keyframes rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.modal .sheet{background:var(--card);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);animation:sheetUp .3s cubic-bezier(.2,.8,.2,1)}
@keyframes sheetUp{from{opacity:.7;transform:translateY(16px)}to{opacity:1;transform:none}}
.lock{background:transparent}
.lockbox{background:rgba(18,40,28,.6);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2)}
@media(hover:hover){.btn:hover{transform:translateY(-1px);box-shadow:0 8px 20px -10px rgba(0,0,0,.4)}.tile:hover{transform:translateY(-2px) scale(1.01)}.card:hover{box-shadow:0 2px 3px rgba(8,22,15,.05),0 18px 34px -22px rgba(8,22,15,.55)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
`;
  const sEl = document.createElement('style'); sEl.textContent = CSS; document.head.appendChild(sEl);

  // ---------- background layer ----------
  let layer, sky, frost;
  function ensureLayer() {
    if (layer) return;
    layer = document.createElement('div'); layer.id = 'fxbg';
    sky = document.createElement('div'); sky.className = 'fxsky';
    frost = document.createElement('div'); frost.className = 'fxfrost';
    layer.appendChild(sky); layer.appendChild(frost); document.body.appendChild(layer);
  }
  function applyBg() {
    ensureLayer();
    const s = (App.S && App.S.settings) || null;
    let url = DEF_URI, fx = true;
    if (s) { if (s.bgFx === undefined) s.bgFx = true; if (s.bgFx === false) fx = false; const u = (s.bgImg || '').trim(); if (u) url = u; }
    const css = 'url("' + String(url).replace(/["\\]/g, '') + '")';
    if (sky._u !== css) { sky.style.backgroundImage = css; sky._u = css; }
    document.body.classList.toggle('no-fx', !fx);
  }

  // ---------- frost pulses ----------
  let pT = null, pL = 0;
  function pulse(kind) {
    if (document.body.classList.contains('no-fx')) return;
    const now = Date.now(); if (now - pL < 220) return; pL = now;
    const b = document.body, cls = kind === 'soft' ? 'fx-soft' : 'fx-pulse';
    b.classList.remove('fx-pulse', 'fx-soft'); void b.offsetWidth; b.classList.add(cls);
    clearTimeout(pT); pT = setTimeout(function () { b.classList.remove(cls); }, kind === 'soft' ? 800 : 1300);
  }
  function wrap(obj, name, kind) {
    const f = obj[name]; if (typeof f !== 'function' || f.__pw) return;
    const w = function () { pulse(kind); return f.apply(this, arguments); };
    w.__pw = 1; obj[name] = w;
  }
  wrap(App, 'save', 'soft');
  wrap(App, 'fetchWeather', 'hard');
  wrap(App, 'fetchFx', 'soft');
  wrap(App, 'syncNow', 'hard');
  let rt = null;
  window.addEventListener('hashchange', function () {
    pulse('hard');
    const b = document.body; b.classList.remove('route-anim'); void b.offsetWidth; b.classList.add('route-anim');
    clearTimeout(rt); rt = setTimeout(function () { b.classList.remove('route-anim'); }, 460);
  });
  document.addEventListener('input', function () { pulse('soft'); }, true);
  document.addEventListener('click', function (ev) {
    if (ev.target.closest('[data-act],a,nav.bar a') && navigator.vibrate && matchMedia('(pointer:coarse)').matches) { try { navigator.vibrate(6); } catch (e) {} }
  }, true);

  // ---------- settings: appearance ----------
  function bgSection() {
    return '<details class="card"><summary>App appearance (background &amp; frost)</summary>'
      + U.f('Background image URL (blank = built-in chilli farm scene)', 'settings.bgImg', { ph: 'https://example.com/chilli-farm.jpg' })
      + U.f('Frost effects when data updates', 'settings.bgFx', { type: 'bool' })
      + '<p class="mut">The background sits behind every screen (and the lock screen). Frost pulses when weather/rates/sync update, when a save happens, on typing, and when a page opens.</p></details>';
  }
  const set0 = U.views.settings;
  if (set0) U.views.settings = function (C) { return bgSection() + set0(C); };

  // ---------- wrap render ----------
  const render0 = U.render;
  U.render = function () { applyBg(); render0(); };

  window.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () { applyBg(); pulse('hard'); }, 60);
  });
})(window);
