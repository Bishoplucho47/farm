/* extra-calendar.js - ribbon calendar, month summary grid, tiled weekly & monthly logs */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, FE = root.FarmEngine, E = App.esc, A = U.actions;

  const CSS = [
    '.cc{position:relative}',
    '.cc.off{opacity:.35}',
    '.cc.done::after{content:"";position:absolute;top:0;right:0;width:0;height:0;border-top:8px solid #19b261;border-left:8px solid transparent}',
    '.cc.todo::before{content:"";position:absolute;top:0;left:0;width:0;height:0;border-top:8px solid #e5372d;border-right:8px solid transparent}',
    '.cc.today::before{display:none!important}',
    '.cal.mini .cc.done::after{border-top-width:5px;border-left-width:5px}',
    '.cal.mini .cc.todo::before{border-top-width:5px;border-right-width:5px}',
    '.calx .cc{text-align:center}',
    '.calx .cc b{width:100%;font-size:.72rem}',
    '.calx .cc i{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--mut)}',
    '.calx a.cc{text-decoration:none;color:var(--tx)}',
    '.cal.mini a.cc{text-decoration:none;color:var(--tx)}',
    '.cal.mini .cc .dot{position:absolute;bottom:1px;right:1px;width:3px;height:3px;border-radius:50%;background:#f0a500}',
    '.calgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}',
    '.ctile{position:relative;overflow:hidden;display:block;width:100%;text-align:left;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:12px 11px 8px;font:inherit;color:var(--tx);cursor:pointer;min-height:54px}',
    '.ctile b{display:block;font-size:.82rem;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ctile small{display:block;font-size:.64rem;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ctile.on{border-color:var(--g2);box-shadow:0 0 0 2px rgba(46,139,87,.22)}',
    '.ctile.done::after{content:"";position:absolute;top:0;right:0;border-top:10px solid #19b261;border-left:10px solid transparent}',
    '.ctile.todo::before{content:"";position:absolute;top:0;left:0;border-top:10px solid #e5372d;border-right:10px solid transparent}',
    '.revx .grid.g2,.revx .grid.g3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
    '.revx .grid .field{margin:0}',
    '.revx .grid input,.revx .grid select{min-height:42px;padding:8px 9px;font-size:.92rem}'
  ].join('');
  const stEl = document.createElement('style'); stEl.textContent = CSS; document.head.appendChild(stEl);

  function salesMap() {
    const S = App.S, cats = FE.categories(S.fin);
    const names = cats.crop.filter(Boolean).concat([cats.other]);
    const map = {};
    (S.cashbook || []).forEach(e => {
      if (e.deleted || !e.date) return;
      if (names.indexOf(e.category) < 0) return;
      map[e.date] = (map[e.date] || 0) + FE.entryAmt(e);
    });
    return map;
  }
  const money = x => (x < 0 ? '-' : '') + (App.S.fin.currency || '') + App.fmt(Math.abs(x), 0);
  const cellMoney = x => (App.S.fin.currency || '') + (x >= 1000 ? (x / 1000).toFixed(1) + 'k' : App.fmt(x, 0));

  function calBig(C, ym) {
    const S = App.S, Y = +ym.slice(0, 4), M = +ym.slice(5, 7);
    const first = ym + '-01', dim = FE.daysInMonth(first), fw = FE.dow(first);
    const smap = salesMap();
    let cells = '', n = fw - 1;
    for (let i = 1; i < fw; i++) cells += '<div class="cc empty"></div>';
    for (let d = 1; d <= dim; d++, n++) {
      const iso = ym + '-' + String(d).padStart(2, '0'), rec = S.days[iso], o = C.ops.map[iso];
      const fut = iso > C.today, closed = !!(rec && rec.initials);
      let cls = 'cc';
      if (fut) cls += ' fut';
      else if (closed) cls += ' done';
      else if (o && iso < C.today) cls += ' todo';
      else if (!o) cls += ' off';
      if (iso === C.today) cls += ' today';
      let lines = '';
      if (!fut) {
        const sale = smap[iso] || 0, harv = rec && rec.harvest ? +rec.harvest : 0;
        let l1 = '', l2 = '';
        if (sale > 0) l1 = cellMoney(sale);
        if (harv > 0) { if (l1) l2 = App.fmt(harv, 1) + ' kg'; else l1 = App.fmt(harv, 1) + ' kg'; }
        if (!l1 && o && o.rain !== null && o.rain >= 1) l1 = App.fmt(o.rain, 0) + ' mm';
        if (l1) lines += '<i>' + E(l1) + '</i>';
        if (l2) lines += '<i>' + E(l2) + '</i>';
      }
      const inner = '<b>' + d + '</b>' + lines;
      cells += (o && !fut) ? '<a class="' + cls + '" href="#/day/' + iso + '">' + inner + '</a>' : '<div class="' + cls + '">' + inner + '</div>';
    }
    while (n % 7) { cells += '<div class="cc empty"></div>'; n++; }
    const head = '<div class="calhead"><button class="btn sec sm" data-act="calMove" data-arg="-1">\u2039</button><b>' + FE.MON[M - 1] + ' ' + Y + '</b><button class="btn sec sm" data-act="calMove" data-arg="1">\u203A</button></div>';
    return '<div class="calwrap calx">' + head + '<div class="cal">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => '<div class="ch">' + x + '</div>').join('') + cells + '</div></div>';
  }

  function monthSummary(C, ym) {
    const S = App.S;
    const from = ym + '-01', dim = FE.daysInMonth(from), to0 = ym + '-' + String(dim).padStart(2, '0');
    const to = to0 < C.today ? to0 : C.today;
    const list = (to >= from) ? C.ops.list.filter(d => d.date >= from && d.date <= to) : [];
    const ag = FE.aggregate(list);
    const smap = salesMap(); let sales = 0;
    Object.keys(smap).forEach(k => { if (k >= from && k <= to) sales += smap[k]; });
    const stat = (l, v) => '<div class="stat"><small>' + E(l) + '</small><b>' + E(String(v)) + '</b></div>';
    return '<div class="card"><div class="row" style="margin-bottom:4px"><h3 class="sp" style="margin:0">Month summary</h3><button class="btn sec sm" data-act="exportDays">Export CSV</button></div>'
      + '<div class="statrow">'
      + stat('Days closed', ag.closed + ' / ' + ag.days)
      + stat('Rain', App.fmt(ag.rain, 0) + ' mm')
      + stat('Pump', App.fmt(ag.pumpHours, 1) + ' h')
      + stat('Water', App.fmt(ag.water, 0) + ' m\u00b3')
      + stat('Electricity', App.fmt(ag.kwh, 1) + ' kWh')
      + stat('Energy cost', App.fmt(ag.cost, 0) + ' ' + S.ops.currency)
      + stat('Harvest', App.fmt(ag.harvest, 1) + ' kg')
      + stat('Sales', money(sales))
      + '</div><p class="mut" style="margin:6px 0 0;font-size:.72rem">Counts only days closed with initials; sales come from the cashbook for this month.</p></div>';
  }

  U.views.log = function (C) {
    const ym = App.calYM || C.today.slice(0, 7);
    return '<div class="card"><div class="row" style="margin-bottom:4px"><h3 class="sp" style="margin:0">Calendar</h3><button class="btn sec sm" data-act="calToday">Today</button></div>'
      + calBig(C, ym)
      + '<p class="mut" style="margin:6px 0 0;font-size:.72rem">Red ribbon: past day not filled. Green ribbon: day closed. Tap a day to open or fix it.</p></div>'
      + monthSummary(C, ym);
  };

  function parseDetails(html) {
    const tpl = document.createElement('template'); tpl.innerHTML = html || '';
    const details = Array.prototype.slice.call(tpl.content.querySelectorAll('details'));
    if (!details.length) return null;
    return details.map(function (detail) {
      const body = detail.cloneNode(true);
      const summary = body.querySelector('summary');
      const title = summary ? summary.textContent.trim() : '';
      if (summary) body.removeChild(summary);
      const input = body.querySelector('[data-path]');
      let key = '';
      if (input) {
        const match = /^(?:weekly|monthly)\.([0-9-]+)\./.exec(input.getAttribute('data-path') || '');
        if (match) key = match[1];
      }
      return { key: key, title: title, content: body.innerHTML };
    });
  }

  const weekly0 = U.review_weekly;
  if (typeof weekly0 === 'function') U.review_weekly = function (C) {
    const html = weekly0.call(this, C);
    const items = parseDetails(html);
    if (!items) return html;
    const S = App.S;
    items.forEach(function (item) {
      const ws = item.key;
      if (!ws) { item.cls = ''; item.label = item.title; item.sub = ''; return; }
      const we = FE.addDays(ws, 6), to = we < C.today ? we : C.today;
      const closed = C.ops.list.filter(d => d.date >= ws && d.date <= to && d.closed).length;
      const rec = S.weekly[ws] || {};
      const filled = !!rec.review || closed >= 7;
      item.cls = filled ? ' done' : (we < C.today ? ' todo' : '');
      item.label = App.dateLabel(ws).slice(4) + ' \u2013 ' + App.dateLabel(we).slice(4);
      item.sub = closed + '/7 days closed' + (rec.review ? ' \u00b7 signed' : '');
    });
    const selected = App.selWk && items.some(x => x.key === App.selWk) ? App.selWk : items[0].key;
    const show = App.wkAll ? items : items.slice(0, 8);
    let output = '<div class="calgrid">' + show.map(function (item) {
      return '<button class="ctile' + item.cls + (item.key === selected ? ' on' : '') + '" data-act="pickWeek" data-arg="' + E(item.key) + '"><b>' + E(item.label) + '</b><small>' + E(item.sub) + '</small></button>';
    }).join('') + '</div>';
    output += '<p class="mut" style="font-size:.68rem;margin:-2px 0 8px">Red ribbon: past week not filled. Green ribbon: filled or signed. Tap to open.</p>';
    if (items.length > 8) output += '<div class="row" style="margin-bottom:8px"><button class="btn sec sm" data-act="wkMore">' + (App.wkAll ? 'Show recent weeks' : 'Show earlier weeks (' + (items.length - 8) + ')') + '</button></div>';
    const current = items.find(x => x.key === selected) || items[0];
    output += '<div class="card revx"><h3>' + E(current.title || current.label) + '</h3>' + current.content + '</div>';
    return output;
  };

  const monthly0 = U.review_monthly;
  if (typeof monthly0 === 'function') U.review_monthly = function (C) {
    const html = monthly0.call(this, C);
    const items = parseDetails(html);
    if (!items) return html;
    const S = App.S;
    items.forEach(function (item) {
      const month = item.key;
      if (!month) { item.cls = ''; item.label = item.title; item.sub = ''; return; }
      const dim = FE.daysInMonth(month + '-01'), monthEnd = month + '-' + String(dim).padStart(2, '0');
      const rec = S.monthly[month] || {};
      let filled = !!rec.signoff || (rec.spend !== null && rec.spend !== undefined && rec.spend !== '') || !!rec.plan;
      if (!filled && rec.checks) for (const key in rec.checks) if (rec.checks[key]) { filled = true; break; }
      item.cls = filled ? ' done' : (monthEnd < C.today ? ' todo' : '');
      item.label = FE.MON[+month.slice(5) - 1] + ' ' + month.slice(0, 4);
      const closed = C.ops.list.filter(d => d.date >= month + '-01' && d.date <= (monthEnd < C.today ? monthEnd : C.today) && d.closed).length;
      item.sub = closed + ' days closed' + (rec.signoff ? ' \u00b7 signed' : '');
    });
    const selected = App.selMk && items.some(x => x.key === App.selMk) ? App.selMk : items[0].key;
    let output = '<div class="calgrid">' + items.map(function (item) {
      return '<button class="ctile' + item.cls + (item.key === selected ? ' on' : '') + '" data-act="pickMonth" data-arg="' + E(item.key) + '"><b>' + E(item.label) + '</b><small>' + E(item.sub) + '</small></button>';
    }).join('') + '</div>';
    output += '<p class="mut" style="font-size:.68rem;margin:-2px 0 8px">Red ribbon: past month not filled. Green ribbon: filled or signed. Tap to open.</p>';
    const current = items.find(x => x.key === selected) || items[0];
    output += '<div class="card revx"><h3>' + E(current.title || current.label) + '</h3>' + current.content + '</div>';
    return output;
  };

  A.pickWeek = function (ws) { App.selWk = ws; U.render(); };
  A.pickMonth = function (mk) { App.selMk = mk; U.render(); };
  A.wkMore = function () { App.wkAll = !App.wkAll; U.render(); };

  function upgradeMiniCal() {
    const C = App.C; if (!C || !App.S) return;
    const tile = document.querySelector('.tiles a.tile.tile-cal'); if (!tile) return;
    const div = document.createElement('div');
    div.className = tile.className;
    div.innerHTML = tile.innerHTML;
    tile.parentNode.replaceChild(div, tile);
    const ym = C.today.slice(0, 7), smap = salesMap();
    const head = div.querySelector('.calwrap.mini .calhead b');
    if (head) head.innerHTML = '<a href="#/log" style="color:inherit;text-decoration:none">' + head.innerHTML + '</a>';
    Array.prototype.forEach.call(div.querySelectorAll('.cal.mini .cc'), function (cell) {
      if (cell.classList.contains('empty')) return;
      const bold = cell.querySelector('b'); if (!bold) return;
      const day = +bold.textContent; if (!day) return;
      const iso = ym + '-' + String(day).padStart(2, '0');
      const operation = C.ops.map[iso];
      const harvest = App.S.days[iso] && App.S.days[iso].harvest;
      if ((smap[iso] || 0) > 0 || harvest) {
        const dot = document.createElement('span');
        dot.className = 'dot';
        cell.appendChild(dot);
      }
      if (operation && iso <= C.today) {
        const link = document.createElement('a');
        link.className = cell.className;
        link.href = '#/day/' + iso;
        link.innerHTML = cell.innerHTML;
        cell.parentNode.replaceChild(link, cell);
      }
    });
  }

  const render0 = U.render;
  U.render = function () {
    const result = render0.apply(this, arguments);
    try { upgradeMiniCal(); } catch (e) {}
    return result;
  };
})(window);
