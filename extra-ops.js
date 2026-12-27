/* extra-ops.js - operator money privacy/session corrections + remove tiles from Today */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, FE = root.FarmEngine, E = App.esc, A = U.actions;
  const OPKEY = 'farm.op.cb';
  const opIds = () => { try { return JSON.parse(sessionStorage.getItem(OPKEY) || '[]'); } catch (e) { return []; } };
  const opSet = ids => sessionStorage.setItem(OPKEY, JSON.stringify(ids));

  // 1) Today: no tile dashboard (compact hero + form only)
  U.views.today = function (C) { return U.heroToday(C) + U.dayForm(C, C.today); };

  // 2) Track operator cashbook entries entered/edited in this session
  const cbsave0 = A.cbsave;
  A.cbsave = function (id) {
    const before = {}; App.S.cashbook.forEach(e => { before[e.id] = 1; });
    cbsave0(id);
    if (App.role === 'operator' && !document.querySelector('.modal')) {
      let ids = opIds();
      if (id) { if (ids.indexOf(id) < 0) ids.push(id); }
      else { const ne = App.S.cashbook.find(e => !before[e.id]); if (ne) ids.push(ne.id); }
      opSet(ids); U.render();
    }
  };
  const cbdel0 = A.cbdel;
  A.cbdel = function (id) {
    const e = App.S.cashbook.find(x => x.id === id);
    cbdel0(id);
    if (App.role === 'operator' && e && e.deleted) { opSet(opIds().filter(x => x !== id)); U.render(); }
  };

  // 3) Operator Money: only entries they input this session, editable/deletable
  const money0 = U.views.money;
  U.views.money = function (C, sub) {
    if (App.role === 'manager') return money0(C, sub);
    const S = App.S, cats = FE.categories(S.fin);
    const entries = opIds().map(id => S.cashbook.find(e => e.id === id && !e.deleted)).filter(Boolean).reverse();
    let h = '<div class="card"><h2>Record money</h2><div class="grid g2">'
      + '<button class="btn big" data-act="addEntry" data-arg="Field costs">- Expense</button>'
      + '<button class="btn big sec" data-act="addEntry" data-arg="' + E(cats.crop.filter(Boolean)[0] || 'Other income') + '">+ Sale</button>'
      + '</div><p class="mut">Only what you enter now is shown here. Tap Edit to correct a mistake.</p></div>'
      + '<div class="card"><h3>Your entries (this session)</h3>';
    if (!entries.length) h += '<p class="mut">Nothing recorded yet in this session.</p>';
    else h += entries.map(e => {
      const dir = cats.inList.includes(e.category) ? 1 : -1, amt = FE.entryAmt(e);
      const bits = [e.date ? App.dateLabel(e.date) : 'no date', e.category];
      if (e.qty !== 1 && e.qty !== null && e.qty !== undefined) bits.push('qty ' + e.qty);
      if (e.unit !== null && e.unit !== undefined) bits.push(App.fmt(e.unit));
      return '<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)">'
        + '<div class="sp" style="min-width:0"><b>' + E(e.desc || e.category) + '</b><br><small class="mut">' + E(bits.join(' · ')) + '</small></div>'
        + '<b class="' + (dir < 0 ? 'neg' : '') + '">' + (dir < 0 ? '-' : '+') + App.fmt(amt) + '</b>'
        + '<button class="btn sec sm" data-act="editEntry" data-arg="' + e.id + '">Edit</button>'
        + '<button class="btn sec sm" data-act="cbdel" data-arg="' + e.id + '">Del</button>'
        + '</div>';
    }).join('');
    return h + '</div>';
  };
})(window);
