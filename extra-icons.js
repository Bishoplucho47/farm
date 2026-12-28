/* extra-icons.js - minimal line icons replacing emoji across the app */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui;
  function svg(inner) { return '<span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true">' + inner + '</svg></span>'; }

  const I = {
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'),
    cloud: svg('<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z"/>'),
    cloudsun: svg('<circle cx="8" cy="7" r="3"/><path d="M8 1.6V3M2.6 7H4M4.2 3.2l1 1M11.8 3.2l-1 1"/><path d="M20 17.2A4.5 4.5 0 0 0 17.5 9h-1.79A7 7 0 1 0 7 18.4"/>'),
    rain: svg('<path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M8 19v2M12 19v2M16 19v2"/>'),
    showers: svg('<circle cx="7" cy="5" r="2.2"/><path d="M7 1v1.4M3.2 5h1.4M4.4 2.4l1 1"/><path d="M4 14.9A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.24"/><path d="M8 19v2M12 19v2M16 19v2"/>'),
    storm: svg('<path d="M6 16.33A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.97"/><path d="M13 12l-3 5h4l-3 5"/>'),
    chart: svg('<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>'),
    clipboard: svg('<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>'),
    money: svg('<circle cx="9" cy="12" r="6"/><path d="M14.5 6.6a6 6 0 0 1 0 10.8"/>'),
    banknote: svg('<rect width="20" height="12" x="2" y="6" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/>'),
    book: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18"/><path d="M12 8h4M12 12h4"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>'),
    gear: svg('<path d="M10.3 3h3.4l.5 2.2 1.7 1 2-.9 1.7 3-1.6 1.4v2l1.6 1.4-1.7 3-2-.9-1.7 1-.5 2.2h-3.4l-.5-2.2-1.7-1-2 .9-1.7-3 1.6-1.4v-2L4.6 8.3l1.7-3 2 .9 1.7-1z"/><circle cx="12" cy="12" r="2.6"/>'),
    leaf: svg('<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>'),
    palette: svg('<circle cx="13.5" cy="6.5" r=".5"/><circle cx="17.5" cy="10.5" r=".5"/><circle cx="8.5" cy="7.5" r=".5"/><circle cx="6.5" cy="12.5" r=".5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.83-.44-1.12-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>'),
    sprout: svg('<path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>'),
    reset: svg('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
    lock: svg('<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
    calendar: svg('<path d="M8 2v4M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
    pin: svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'),
    receipt: svg('<path d="M6 3h12v18l-2-1.5L14 21l-2-1.5L10 21l-2-1.5L6 21z"/><path d="M9 8h6M9 12h6"/>'),
    zap: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
    user: svg('<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'),
    briefcase: svg('<rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>'),
    droplet: svg('<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>'),
    timer: svg('<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" y1="14" x2="15" y2="11"/><circle cx="12" cy="14" r="8"/>'),
    basket: svg('<path d="M5 9h14l-1.5 10h-11z"/><path d="M9 9l1.5-4M15 9l-1.5-4"/>'),
    warn: svg('<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>')
  };

  const MAP = {};
  const put = function (icon, chars) { chars.forEach(function (c) { MAP[c] = icon; }); };
  put(I.leaf, ['\uD83C\uDF36\uFE0F', '\uD83C\uDF36', '\uD83C\uDF3F']);
  put(I.sun, ['\u2600\uFE0F', '\u2600']);
  put(I.cloudsun, ['\u26C5\uFE0F', '\u26C5']);
  put(I.cloud, ['\u2601\uFE0F', '\u2601']);
  put(I.rain, ['\uD83C\uDF27\uFE0F', '\uD83C\uDF27']);
  put(I.showers, ['\uD83C\uDF26\uFE0F', '\uD83C\uDF26']);
  put(I.storm, ['\u26C8\uFE0F', '\u26C8']);
  put(I.chart, ['\uD83D\uDCCA']);
  put(I.clipboard, ['\uD83D\uDCCB']);
  put(I.money, ['\uD83D\uDCB0']);
  put(I.book, ['\uD83D\uDCD2']);
  put(I.check, ['\u2705']);
  put(I.gear, ['\u2699\uFE0F', '\u2699']);
  put(I.palette, ['\uD83C\uDFA8']);
  put(I.sprout, ['\uD83C\uDF31']);
  put(I.reset, ['\u267B\uFE0F', '\u267B']);
  put(I.lock, ['\uD83D\uDD12']);
  put(I.pin, ['\uD83D\uDE9C']);
  put(I.banknote, ['\uD83D\uDCB7']);
  put(I.receipt, ['\uD83E\uDDFE']);
  put(I.zap, ['\u26A1']);
  put(I.user, ['\uD83D\uDC77']);
  put(I.briefcase, ['\uD83D\uDC54']);
  put(I.droplet, ['\uD83D\uDCA7']);
  put(I.timer, ['\u23F1\uFE0F', '\u23F1']);
  put(I.basket, ['\uD83E\uDDFA']);
  put(I.warn, ['\u26A0\uFE0F', '\u26A0']);

  const keys = Object.keys(MAP).sort(function (a, b) { return b.length - a.length; });
  const esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  const src = keys.map(esc).join('|');
  const RE = new RegExp(src, 'gu'), RE_T = new RegExp(src, 'u');

  const CSS = '.ico{display:inline-flex;align-items:center;justify-content:center;width:1em;height:1em;vertical-align:-0.14em;flex:none;line-height:1}'
    + '.ico svg{width:100%;height:100%;display:block;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}'
    + 'nav.bar a .ic .ico{width:1.05em;height:1.05em}'
    + '.tile .tv .ico{width:1em;height:1em}'
    + '.tile .tv .ico svg{stroke-width:1.55}'
    + '.cc i .ico{width:1.05em;height:1.05em}'
    + '.lockroles .ico{width:1.3em;height:1.3em}'
    + '.lockbox h1 .ico,.welcome h1 .ico{width:1.25em;height:1.25em}'
    + '.say .ico,.banner .ico{width:1.05em;height:1.05em}';
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  function apply(el) {
    if (!el) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    const nodes = []; let n;
    while ((n = walker.nextNode())) {
      const p = n.parentNode; if (!p) continue;
      const tag = p.nodeName;
      if (tag === 'OPTION' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA' || tag === 'TITLE') continue;
      if (RE_T.test(n.nodeValue)) nodes.push(n);
    }
    nodes.forEach(function (node) {
      const s = node.nodeValue; let last = 0, m; const frag = document.createDocumentFragment();
      RE.lastIndex = 0;
      while ((m = RE.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        const tpl = document.createElement('template');
        tpl.innerHTML = MAP[m[0]] || '';
        if (tpl.content.firstChild) frag.appendChild(tpl.content);
        else frag.appendChild(document.createTextNode(m[0]));
        last = m.index + m[0].length;
      }
      if (!frag.childNodes.length) return;
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      node.parentNode.replaceChild(frag, node);
    });
  }

  const render0 = U.render;
  U.render = function () { const r = render0.apply(this, arguments); apply(document.getElementById('app')); return r; };
  if (typeof U.welcome === 'function') {
    const welcome0 = U.welcome;
    U.welcome = function () { const r = welcome0.apply(this, arguments); apply(document.getElementById('app')); return r; };
  }
  const modal0 = U.modal;
  if (typeof modal0 === 'function') U.modal = function () { const r = modal0.apply(this, arguments); apply(document.getElementById('modal')); return r; };
  const lock0 = U.lockScreen;
  if (typeof lock0 === 'function') U.lockScreen = function () { const r = lock0.apply(this, arguments); apply(document.getElementById('app')); return r; };
  function start() {
    const app = document.getElementById('app');
    apply(app);
    if (app && typeof MutationObserver === 'function') {
      if (window.__extraIconsObserver) window.__extraIconsObserver.disconnect();
      const observer = new MutationObserver(function (records) {
        for (let i = 0; i < records.length; i++) {
          const target = records[i].target;
          if (target && target.nodeType === 1) apply(target);
        }
      });
      observer.observe(app, { childList: true, characterData: true, subtree: true });
      window.__extraIconsObserver = observer;
    }
  }
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
