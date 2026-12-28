/* extra-review.js - tiled Review landing (like Settings) */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;

  const SECTIONS = [
    { k: 'weekly', n: 'Weekly', d: 'Checks, meters, comments', c: 'blue', i: '\uD83D\uDCCB' },
    { k: 'monthly', n: 'Monthly', d: 'Routine, totals, calendar', c: 'purple', i: '\u2705' },
    { k: 'water', n: 'Water & power', d: 'Water, kWh, energy cost', c: 'teal', i: '\uD83D\uDCA7' },
    { k: 'climate', n: 'Climate', d: 'Forecast, normals, playbook', c: 'green', i: '\u2601\uFE0F' },
    { k: 'log', n: 'Daily log', d: 'Every day, tap to fix', c: 'orange', i: '\uD83D\uDCD2' }
  ];
  const byK = {}; SECTIONS.forEach(function (s) { byK[s.k] = s; });

  function section(C, k) {
    if (k === 'log') return U.views.log(C);
    const fn = U['review_' + k];
    return typeof fn === 'function' ? fn(C) : '';
  }
  function back(title) {
    return '<div class="row" style="margin:2px 0 10px"><a class="btn sec sm" href="#/review">\u2039 Review</a><h2 class="sp" style="margin:0;font-size:1.02rem">' + E(title) + '</h2></div>';
  }

  if (!U.views.review) return;

  U.views.review = function (C, sub) {
    if (!sub) {
      const tiles = SECTIONS.map(function (s) {
        return '<a class="tile c-' + s.c + ' s-wide" href="#/review/' + s.k + '" style="flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:10px 12px">'
          + '<span style="font-size:1.55rem;line-height:1">' + s.i + '</span>'
          + '<span style="min-width:0;text-align:left"><b style="display:block;font-size:.92rem;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(s.n) + '</b>'
          + '<small style="display:block;opacity:.82;font-size:.66rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + E(s.d) + '</small></span></a>';
      }).join('');
      return '<div class="row" style="margin:2px 0 8px"><h2 class="sp" style="margin:0">Review</h2><a class="btn sec sm" href="#/review/all">Show all</a></div>'
        + '<p class="mut" style="margin:0 0 8px">Tap a tile to open a section.</p>'
        + '<div class="tiles">' + tiles + '</div>';
    }
    if (sub === 'all') {
      return back('All reviews') + SECTIONS.map(function (s) {
        return '<h2 style="margin:14px 0 6px;font-size:1.02rem">' + E(s.n) + '</h2>' + section(C, s.k);
      }).join('');
    }
    const meta = byK[sub];
    if (!meta) return back('Review') + '<div class="card">That review section is not available.</div>';
    return back(meta.n) + section(C, sub);
  };
})(window);
