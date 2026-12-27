/* extra-settings.js - tiled settings (sections as tiles) */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;
  const META = [
    { k: 'appearance', m: /app appearance/i, n: 'Appearance', c: 'purple', i: '\uD83C\uDFA8' },
    { k: 'crops_add', m: /add or remove/i, n: 'Add / remove crops', c: 'green', i: '\uD83C\uDF31' },
    { k: 'reset', m: /reset data/i, n: 'Reset data', c: 'orange', i: '\u267B\uFE0F' },
    { k: 'lock', m: /lock screen/i, n: 'Lock & wallpaper', c: 'purple', i: '\uD83D\uDD12' },
    { k: 'farm', m: /farm and season/i, n: 'Farm & season', c: 'green', i: '\uD83D\uDE9C' },
    { k: 'money', m: /money basics/i, n: 'Money rules', c: 'blue', i: '\uD83D\uDCB7' },
    { k: 'crops', m: /crops \(up to 5/i, n: 'Crop details', c: 'green', i: '\uD83C\uDF3F' },
    { k: 'costs', m: /farm costs/i, n: 'Start-up & costs', c: 'orange', i: '\uD83E\uDDFE' },
    { k: 'pumps', m: /pumps, water/i, n: 'Pumps & power', c: 'teal', i: '\u26A1' },
    { k: 'labour', m: /labour and alert/i, n: 'Labour & alerts', c: 'purple', i: '\uD83D\uDC77' },
    { k: 'climate', m: /weather quick-pick/i, n: 'Climate normals', c: 'teal', i: '\u2601\uFE0F' },
    { k: 'backup', m: /back up, share/i, n: 'Backup & share', c: 'gray', i: '\u2601\uFE0F' }
  ];
  const COLORS = ['green', 'blue', 'teal', 'orange', 'purple', 'gray'];
  const s0 = U.views.settings;
  if (!s0) return;
  U.views.settings = function (C, sub) {
    const html = s0(C) || '';
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const secs = Array.prototype.slice.call(tpl.content.querySelectorAll('details.card'));
    const used = {};
    secs.forEach(function (d, idx) {
      const sumEl = d.querySelector('summary');
      const title = (sumEl ? sumEl.textContent : '').replace(/\s+/g, ' ').trim();
      let meta = null;
      for (let i = 0; i < META.length; i++) { if (!used[META[i].k] && META[i].m.test(title)) { meta = META[i]; break; } }
      if (!meta) meta = { k: 's' + idx, m: null, n: (title.split(/[,(:\u2014-]/)[0] || ('Section ' + (idx + 1))).trim().slice(0, 24), c: COLORS[idx % COLORS.length], i: '\u2699\uFE0F' };
      used[meta.k] = true;
      d.setAttribute('data-k', meta.k); d._meta = meta; d._title = title;
    });
    function restNodes() {
      let extra = '';
      Array.prototype.forEach.call(tpl.content.childNodes, function (n) {
        if (n.nodeType === 1 && n.tagName === 'DETAILS') return;
        if (n.nodeType === 1) extra += n.outerHTML;
        else if (n.nodeType === 3 && n.textContent.trim()) extra += '<p class="mut">' + E(n.textContent.trim()) + '</p>';
      });
      return extra;
    }
    if (!sub) {
      const tiles = secs.map(function (d) {
        const m = d._meta;
        return '<a class="tile c-' + m.c + ' s-wide" href="#/settings/' + m.k + '" style="flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:10px 12px">'
          + '<span style="font-size:1.55rem;line-height:1">' + m.i + '</span>'
          + '<span style="min-width:0;text-align:left"><b style="display:block;font-size:.92rem;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(m.n) + '</b>'
          + '<small style="display:block;opacity:.82;font-size:.66rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(d._title.slice(0, 46)) + '</small></span></a>';
      }).join('');
      return '<div class="row" style="margin:2px 0 8px"><h2 class="sp" style="margin:0">Settings</h2><a class="btn sec sm" href="#/settings/all">Show all</a></div>'
        + '<p class="mut" style="margin:0 0 8px">Tap a tile to open that section.</p>'
        + '<div class="tiles">' + tiles + '</div>' + restNodes();
    }
    if (sub === 'all') {
      let body = '';
      Array.prototype.forEach.call(tpl.content.childNodes, function (n) {
        if (n.nodeType === 1) body += n.outerHTML;
        else if (n.nodeType === 3 && n.textContent.trim()) body += '<p class="mut">' + E(n.textContent.trim()) + '</p>';
      });
      return '<div class="row" style="margin:2px 0 10px"><a class="btn sec sm" href="#/settings">\u2039 Settings</a><h2 class="sp" style="margin:0">All settings</h2></div>' + body;
    }
    const d = secs.filter(function (x) { return x.getAttribute('data-k') === sub; })[0];
    if (!d) return '<div class="row" style="margin:2px 0 10px"><a class="btn sec sm" href="#/settings">\u2039 Settings</a></div><div class="card">That settings section is not available.</div>';
    d.setAttribute('open', '');
    return '<div class="row" style="margin:2px 0 10px"><a class="btn sec sm" href="#/settings">\u2039 Settings</a><h2 class="sp" style="margin:0;font-size:1.02rem">' + E(d._meta.n) + '</h2></div>' + d.outerHTML;
  };
})(window);
