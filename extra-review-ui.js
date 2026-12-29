/* extra-review-ui.js - tidy tiled layouts for review sub-pages (weekly, monthly, log, water, climate) */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc;

  const CSS = ''
    + '.revx .statrow{margin:6px 0}'
    + '.revx .stat .chip{font-size:.56rem;padding:0 6px;margin-top:2px;display:inline-block}'
    + '.revx .ckgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}'
    + '.revx .ck{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:7px 9px;font-size:.8rem;min-height:42px;cursor:pointer;line-height:1.2}'
    + '.revx .ck input{width:20px;height:20px;min-height:0;flex:none;margin:0;padding:0;accent-color:var(--g)}'
    + '.revx .ck.on{background:#d7f3e2;border-color:#8fd0ad}'
    + '.revx details .grid{gap:8px}'
    + '.revx details .grid.g2,.revx details .grid.g3{grid-template-columns:repeat(2,minmax(0,1fr))}'
    + '.revx details .grid .field{margin:0}'
    + '.revx details .grid .field:last-child:nth-child(odd){grid-column:1/-1}'
    + '.revx details .grid input,.revx details .grid select{min-height:42px;padding:8px 9px;font-size:.92rem}'
    + '.revx .daytiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}'
    + '.revx .dayt{display:block;background:var(--bg);border:1px solid var(--line);border-radius:10px;padding:6px 8px;text-decoration:none;color:var(--tx);min-width:0}'
    + '.revx .dayt .dh{display:flex;align-items:center;gap:6px;margin-bottom:3px;min-width:0}'
    + '.revx .dayt .dh b{font-size:.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.revx .dayt .dh .chip{font-size:.56rem;padding:1px 6px;margin-left:auto;flex:none}'
    + '.revx .dayt .dg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px 6px}'
    + '.revx .dayt .dg span{display:flex;justify-content:space-between;gap:4px;font-size:.6rem;color:var(--mut);white-space:nowrap;overflow:hidden}'
    + '.revx .dayt .dg b{color:var(--tx);font-size:.66rem}'
    + '.revx .mgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:6px 0}'
    + '.revx .mgrid .stat.on{border-color:var(--g2);background:#e3f1e8}'
    + '.revx .unitnote{font-size:.68rem;color:var(--mut);margin:2px 0 0}';
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  document.addEventListener('change', function (ev) {
    const target = ev.target;
    if (target && target.type === 'checkbox' && target.closest) {
      const check = target.closest('.ck');
      if (check) check.classList.toggle('on', target.checked);
    }
  }, true);

  function wrap(obj, name, transform) {
    const original = obj[name];
    if (typeof original !== 'function') return;
    obj[name] = function () {
      const html = original.apply(this, arguments);
      if (typeof html !== 'string' || !html) return html;
      const template = document.createElement('template');
      template.innerHTML = '<div class="revx">' + html + '</div>';
      const rootEl = template.content.firstChild;
      transform(rootEl);
      return rootEl.outerHTML;
    };
  }

  function toStats(rootEl) {
    Array.prototype.forEach.call(rootEl.querySelectorAll('.grid.g4'), function (grid) {
      let count = 0;
      Array.prototype.forEach.call(grid.children, function (child) {
        if (child.querySelector && child.querySelector('small') && child.querySelector('b')) {
          child.className = 'stat';
          Array.prototype.forEach.call(child.querySelectorAll('br'), function (br) { br.parentNode.removeChild(br); });
          count++;
        }
      });
      if (count) grid.className = 'statrow';
    });
  }

  function toChecks(rootEl) {
    Array.prototype.forEach.call(rootEl.querySelectorAll('details'), function (details) {
      const labels = [];
      Array.prototype.forEach.call(details.querySelectorAll('label'), function (label) {
        const input = label.querySelector('input[type=checkbox]');
        if (input && label.className.indexOf('row') >= 0) labels.push([label, input]);
      });
      if (!labels.length) return;
      const box = document.createElement('div');
      box.className = 'ckgrid';
      labels[0][0].parentNode.insertBefore(box, labels[0][0]);
      labels.forEach(function (pair) {
        const label = pair[0], input = pair[1];
        label.className = 'ck' + (input.checked ? ' on' : '');
        label.removeAttribute('style');
        input.removeAttribute('style');
        box.appendChild(label);
      });
    });
  }

  function replaceTable(table, node, noteText) {
    const scroll = (table.closest && table.closest('.scroll')) || table;
    const parent = scroll.parentNode;
    if (!parent) return;
    parent.insertBefore(node, scroll);
    if (noteText) {
      const note = document.createElement('p');
      note.className = 'unitnote';
      note.textContent = noteText;
      parent.insertBefore(note, scroll);
    }
    parent.removeChild(scroll);
  }

  function logTidy(rootEl) {
    const table = rootEl.querySelector('table.t');
    if (!table) return;
    const tiles = [];
    Array.prototype.forEach.call(table.querySelectorAll('tr'), function (row) {
      const date = row.getAttribute('data-d');
      if (!date) return;
      const cells = row.querySelectorAll('td');
      if (cells.length < 7) return;
      const value = function (index) {
        const text = cells[index].textContent.trim();
        return text === '-' ? '' : text;
      };
      const items = [['Rain', value(2)], ['Pump', value(3)], ['Water', value(4)], ['kWh', value(5)], ['Harvest', value(6)]];
      let grid = '';
      items.forEach(function (item) {
        if (item[1]) grid += '<span>' + item[0] + '<b>' + E(item[1]) + '</b></span>';
      });
      tiles.push('<a class="dayt" href="#/day/' + E(date) + '"><div class="dh"><b>' + E(cells[0].textContent.trim()) + '</b>' + cells[1].innerHTML + '</div>'
        + (grid ? '<div class="dg">' + grid + '</div>' : '') + '</a>');
    });
    const box = document.createElement('div');
    box.className = 'daytiles';
    box.innerHTML = tiles.join('');
    replaceTable(table, box, 'Rain mm · pump h · water m³ · kWh · harvest kg. Tap a day to open it.');
  }

  function waterTidy(rootEl) {
    const table = rootEl.querySelector('table.t');
    if (!table) return;
    const tiles = [];
    Array.prototype.forEach.call(table.querySelectorAll('tr'), function (row) {
      const cells = row.querySelectorAll('td');
      if (cells.length < 7) return;
      const value = function (index) {
        const text = cells[index].textContent.trim();
        return text === '-' ? '' : text;
      };
      const items = [['Water', value(1)], ['Meter', value(2)], ['kWh', value(3)], ['Meter', value(4)], ['Cost', value(5)], ['L/kg', value(6)]];
      let grid = '';
      items.forEach(function (item) {
        if (item[1]) grid += '<span>' + item[0] + '<b>' + E(item[1]) + '</b></span>';
      });
      tiles.push('<div class="dayt"><div class="dh"><b>' + E(cells[0].textContent.trim()) + '</b></div>' + (grid ? '<div class="dg">' + grid + '</div>' : '') + '</div>');
    });
    const box = document.createElement('div');
    box.className = 'daytiles';
    box.innerHTML = tiles.join('');
    replaceTable(table, box, 'Water m³ · meter m³ · electricity kWh · meter kWh · cost · litres per kg.');
  }

  function climateTidy(rootEl) {
    const table = rootEl.querySelector('table.t');
    if (!table) return;
    const tiles = [];
    Array.prototype.forEach.call(table.querySelectorAll('tr'), function (row) {
      const cells = row.querySelectorAll('td');
      if (cells.length < 7) return;
      const value = function (index) { return cells[index].textContent.trim(); };
      const current = row.className && row.className.indexOf('tot') >= 0;
      tiles.push('<div class="stat' + (current ? ' on' : '') + '" title="' + E(value(6)) + '"><small>' + E(value(0)) + ' · ' + E(value(6)) + '</small><b>' + E(value(1)) + '° / ' + E(value(2)) + '°</b><small>' + E(value(3)) + ' mm · ' + E(value(4)) + ' · ET0 ' + E(value(5)) + '</small></div>');
    });
    const box = document.createElement('div');
    box.className = 'mgrid';
    box.innerHTML = tiles.join('');
    replaceTable(table, box, '');
  }

  wrap(U, 'review_weekly', function (rootEl) { toStats(rootEl); toChecks(rootEl); });
  wrap(U, 'review_monthly', function (rootEl) { toStats(rootEl); toChecks(rootEl); });
  wrap(U, 'review_water', waterTidy);
  wrap(U, 'review_climate', climateTidy);
  wrap(U.views, 'log', logTidy);
})(window);
