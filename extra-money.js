/* extra-money.js - tiled Money landing (manager), like Settings & Review */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;

  const SECTIONS = [
    { k: 'cashbook', n: 'Cashbook', d: 'Entries, add, edit, CSV', c: 'blue', i: '\uD83D\uDCB7' },
    { k: 'plan', n: 'Plan', d: '12-month forecast', c: 'orange', i: '\uD83D\uDCD2' },
    { k: 'pva', n: 'Plan vs actual', d: 'Progress against the plan', c: 'green', i: '\uD83D\uDCCA' },
    { k: 'shares', n: 'Shareholders', d: 'Payouts and reinvestment', c: 'purple', i: '\uD83D\uDCB0' },
    { k: 'market', n: 'Market', d: 'Prices, FX, seasonal index', c: 'teal', i: '\uD83C\uDF31' }
  ];
  const byK = {}; SECTIONS.forEach(function (s) { byK[s.k] = s; });

  function section(C, k) {
    const fn = U['money_' + k];
    return typeof fn === 'function' ? fn(C) : '';
  }
  function back(title) {
    return '<div class="row" style="margin:2px 0 10px"><a class="btn sec sm" href="#/money">\u2039 Money</a><h2 class="sp" style="margin:0;font-size:1.02rem">' + E(title) + '</h2></div>';
  }

  if (!U.views.moneyManager) return;

  U.views.moneyManager = function (C, sub) {
    if (!sub) {
      const tiles = SECTIONS.map(function (s) {
        return '<a class="tile c-' + s.c + ' s-wide" href="#/money/' + s.k + '" style="flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:10px 12px">'
          + '<span style="font-size:1.55rem;line-height:1">' + s.i + '</span>'
          + '<span style="min-width:0;text-align:left"><b style="display:block;font-size:.92rem;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(s.n) + '</b>'
          + '<small style="display:block;opacity:.82;font-size:.66rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(s.d) + '</small></span></a>';
      }).join('');
      return '<div class="row" style="margin:2px 0 8px"><h2 class="sp" style="margin:0">Money</h2><a class="btn sec sm" href="#/money/all">Show all</a></div>'
        + '<p class="mut" style="margin:0 0 8px">Tap a tile to open a section.</p>'
        + '<div class="tiles">' + tiles + '</div>';
    }
    if (sub === 'all') {
      return back('All money') + SECTIONS.map(function (s) {
        return '<h2 style="margin:14px 0 6px;font-size:1.02rem">' + E(s.n) + '</h2>' + section(C, s.k);
      }).join('');
    }
    const meta = byK[sub];
    if (!meta) return back('Money') + '<div class="card">That money section is not available.</div>';
    return back(meta.n) + section(C, sub);
  };
})(window);
