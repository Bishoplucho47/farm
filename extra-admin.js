/* extra-admin.js - add/remove crops + manager data resets */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, FD = root.FarmData, E = App.esc, A = U.actions;
  const flat = () => Array(12).fill(1), zero = () => Array(12).fill(0);

  function ensure(f) {
    f.crops = f.crops || [];
    f.seasonal = f.seasonal || [];
    f.profile = f.profile || [];
    if (!f.market) f.market = { fx: {}, rows: [] };
    if (!Array.isArray(f.market.rows)) f.market.rows = [];
    while (f.seasonal.length < f.crops.length) f.seasonal.push(flat());
    while (f.profile.length < f.crops.length) f.profile.push(zero());
    if (f.seasonal.length > f.crops.length) f.seasonal.length = f.crops.length;
    if (f.profile.length > f.crops.length) f.profile.length = f.crops.length;
  }

  function adminSection() {
    if (App.role !== 'manager') return '';
    const f = App.S.fin;
    let h = '<details class="card" open><summary>Crops \u2014 add or remove</summary><div class="row">';
    h += (f.crops || []).map((c, i) => '<span class="chip">' + E(c.name || ('Crop ' + (i + 1)))
      + ' <button class="btn sec sm" style="min-height:26px;padding:0 6px" data-act="cropDel" data-arg="' + i + '">\u2715</button></span>').join(' ');
    h += '</div><div class="row" style="margin-top:8px"><button class="btn sm" data-act="cropAdd">+ Add crop</button></div>';
    h += '<p class="mut">Adding a crop creates its plan, seasonal price and harvest profile rows. Removing a crop removes its plan and market rows; past sales become Other income. Edit crop details in the Crops section below.</p></details>';
    h += '<details class="card"><summary>Reset data (manager)</summary>'
      + '<p class="mut">Choose what to clear. This cannot be undone; download a backup first.</p><div class="row">'
      + '<button class="btn warn sm" data-act="resetDays">Reset daily / weekly / monthly logs</button>'
      + '<button class="btn warn sm" data-act="resetCashbook">Reset cashbook</button>'
      + '<button class="btn warn sm" data-act="resetFinance">Reset farm plan &amp; crops</button>'
      + '<button class="btn warn sm" data-act="resetOps">Reset operations settings</button>'
      + '<button class="btn warn sm" data-act="resetAllData">Reset ALL farm data</button>'
      + '</div></details>';
    return h;
  }

  A.cropAdd = function () {
    if (App.role !== 'manager') { App.toast('Manager only'); return; }
    const S = App.S, f = S.fin; ensure(f);
    const name = (prompt('New crop name') || '').trim(); if (!name) return;
    if (f.crops.some(c => (c.name || '').toLowerCase() === name.toLowerCase())) { App.toast('That crop already exists'); return; }
    f.crops.push(FD.blankCrop(name)); f.seasonal.push(flat()); f.profile.push(zero());
    App.touchSection('fin'); App.save(); App.toast('Crop added'); U.render();
  };

  A.cropDel = function (i) {
    if (App.role !== 'manager') { App.toast('Manager only'); return; }
    i = +i; const S = App.S, f = S.fin; ensure(f); const c = f.crops[i]; if (!c) return;
    const nm = (c.name || '').trim();
    if (!confirm('Remove crop "' + (nm || ('Crop ' + (i + 1))) + '"? Past sales will be kept as Other income.')) return;
    f.crops.splice(i, 1); f.seasonal.splice(i, 1); f.profile.splice(i, 1);
    (f.market.rows || []).forEach(r => { if (r.crop === i) r.crop = -1; else if (r.crop > i) r.crop--; });
    f.market.rows = (f.market.rows || []).filter(r => r.crop >= 0);
    if (nm) (S.cashbook || []).forEach(e => { if (e.category === 'Sales - ' + nm) e.category = 'Other income'; });
    App.touchSection('fin'); App.save(); App.toast('Crop removed'); U.render();
  };

  const mgr = () => { if (App.role !== 'manager') { App.toast('Manager only'); return false; } return true; };

  A.resetDays = function () { if (!mgr() || !confirm('Clear all daily, weekly and monthly logs and checklists?')) return; const S = App.S; S.days = {}; S.weekly = {}; S.monthly = {}; S.tasksDone = {}; App.save(); App.toast('Logs cleared'); U.render(); };
  A.resetCashbook = function () { if (!mgr() || !confirm('Delete all cashbook entries?')) return; App.S.cashbook = []; App.save(); App.toast('Cashbook cleared'); U.render(); };
  A.resetFinance = function () { if (!mgr() || !confirm('Reset crops, plan, market prices, start-up and shareholders?')) return; const S = App.S, cur = S.fin.currency; const b = FD.makeState('blank'); S.fin = b.fin; if (cur) S.fin.currency = cur; App.touchSection('fin'); App.save(); App.toast('Farm plan reset'); U.render(); };
  A.resetOps = function () { if (!mgr() || !confirm('Reset pumps, blocks, norms, thresholds and operations settings?')) return; App.S.ops = FD.makeState('blank').ops; App.touchSection('ops'); App.save(); App.toast('Operations reset'); U.render(); };
  A.resetAllData = function () {
    if (!mgr() || !confirm('Reset ALL farm data? Lock passwords, wallpaper and sync settings are kept.')) return;
    const st = App.S.settings || {};
    const keep = { pinHash: st.pinHash || '', lockOn: st.lockOn, wall: st.wall || '', wallLive: st.wallLive || '', gist: st.gist ? JSON.parse(JSON.stringify(st.gist)) : { id: '', token: '', auto: false } };
    const b = FD.makeState('blank'); b.settings.pinHash = keep.pinHash; b.settings.lockOn = keep.lockOn; b.settings.wall = keep.wall; b.settings.wallLive = keep.wallLive; b.settings.gist = keep.gist;
    App.S = b; App.save(); try { localStorage.removeItem('farm.live.v1'); } catch (e) {} App.live = null; App.toast('All farm data reset'); U.render();
  };

  const set0 = U.views.settings;
  if (set0) U.views.settings = function (C) { return adminSection() + set0(C); };

  const render0 = U.render;
  U.render = function () { if (App.S && App.S.fin) ensure(App.S.fin); render0(); };
})(window);
