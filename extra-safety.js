/* extra-safety.js - snapshots/undo before destructive actions, reset guard, lockout, safer backup */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, A = U.actions, FD = root.FarmData, FE = root.FarmEngine, E = App.esc;
  const SNAP = 'farm.snapshots', MAX_SNAP = 5;
  const FAIL = 'farm.fail', UNTIL = 'farm.lockuntil';

  function snapList() {
    try {
      const list = JSON.parse(localStorage.getItem(SNAP) || '[]');
      return Array.isArray(list) ? list.filter(x => x && Number.isFinite(+x.t) && typeof x.data === 'string') : [];
    } catch (e) { return []; }
  }
  function snapSave(list) {
    try { localStorage.setItem(SNAP, JSON.stringify(list)); return true; }
    catch (e) { App.toast('Could not save snapshot: browser storage is unavailable or full'); return false; }
  }
  function snapshot(label) {
    if (!App.S) return null;
    let data;
    try { data = JSON.stringify(App.S); }
    catch (e) { App.toast('Could not create snapshot'); return null; }
    const list = snapList(), item = { t: Date.now(), label: label, data: data };
    list.push(item);
    while (list.length > MAX_SNAP) list.shift();
    return snapSave(list) ? item.t : null;
  }
  function dropSnap(t) {
    if (t === null || t === undefined) return;
    const list = snapList(), idx = list.map(x => String(x.t)).lastIndexOf(String(t));
    if (idx >= 0) { list.splice(idx, 1); snapSave(list); }
  }
  function fmtTime(t) {
    const d = new Date(t), p = n => String(n).padStart(2, '0');
    return p(d.getDate()) + ' ' + FE.MON[d.getMonth()] + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  A.snapNow = function () {
    if (App.role !== 'manager') { App.toast('Manager only'); return; }
    if (snapshot('Manual snapshot') !== null) App.toast('Snapshot saved');
    U.render();
  };
  A.snapRestore = function (t) {
    if (App.role !== 'manager') { App.toast('Manager only'); return; }
    const list = snapList(), idx = list.findIndex(x => String(x.t) === String(t));
    if (idx < 0) { App.toast('Snapshot not found'); return; }
    const item = list[idx];
    if (!confirm('Restore data from ' + fmtTime(item.t) + ' (' + E(item.label) + ')?\nYour current data is snapshotted first.')) return;
    let restored;
    try { restored = JSON.parse(item.data); }
    catch (e) { App.toast('Could not restore: snapshot data is invalid'); return; }
    if (!restored || !restored.settings || !restored.fin || !restored.ops) { App.toast('Could not restore: snapshot data is incomplete'); return; }
    if (snapshot('Before restoring snapshot') === null) return;
    if (typeof App.normalizeState === 'function') {
      try { restored = App.normalizeState(restored); }
      catch (e) { App.toast('Could not restore: snapshot data is incomplete'); return; }
    }
    const currentSettings = App.S && App.S.settings;
    if (currentSettings) {
      restored.settings.pinHash = currentSettings.pinHash;
      restored.settings.lockOn = currentSettings.lockOn;
      if (currentSettings.gist) restored.settings.gist = JSON.parse(JSON.stringify(currentSettings.gist));
    }
    App.S = restored;
    App.live = null;
    try { localStorage.removeItem('farm.live.v1'); } catch (e) {}
    App.save(); App.toast('Restored'); U.render();
  };

  function guard(name, label) {
    const action = A[name];
    if (typeof action !== 'function' || action.__snapshotGuard) return;
    const wrapped = function () {
      const before = App.S ? JSON.stringify(App.S) : '';
      const t = App.S ? snapshot(label) : null;
      if (App.S && t === null) return;
      let result;
      try { result = action.apply(this, arguments); }
      catch (e) {
        if (App.S && JSON.stringify(App.S) === before) dropSnap(t);
        throw e;
      }
      if (App.S && JSON.stringify(App.S) === before) dropSnap(t);
      return result;
    };
    wrapped.__snapshotGuard = true;
    A[name] = wrapped;
  }
  guard('resetDays', 'Before resetting logs');
  guard('resetCashbook', 'Before resetting cashbook');
  guard('resetFinance', 'Before resetting farm plan');
  guard('resetOps', 'Before resetting operations');
  guard('resetBlank', 'Before resetting to blank');
  guard('resetUser', 'Before resetting to spreadsheet');
  guard('cropDel', 'Before removing crop');

  A.resetAllData = function () {
    if (App.role !== 'manager') { App.toast('Manager only'); return; }
    const S = App.S, name = (S.settings.farmName || 'farm').trim();
    const typed = prompt('This deletes ALL farm data (logs, cashbook, crops, plan).\nType the farm name to confirm:\n' + name);
    if (typed === null) return;
    if (typed.trim() !== name) { App.toast('Cancelled - name did not match'); return; }
    if (snapshot('Before full reset') === null) return;
    const settings = S.settings || {};
    const keep = {
      pinHash: settings.pinHash || '', lockOn: settings.lockOn,
      wall: settings.wall || '', wallLive: settings.wallLive || '',
      bgLocal: settings.bgLocal, bgImg: settings.bgImg || '', bgFx: settings.bgFx,
      tiles: settings.tiles,
      gist: settings.gist ? JSON.parse(JSON.stringify(settings.gist)) : { id: '', token: '', auto: false }
    };
    const blank = FD.makeState('blank');
    Object.assign(blank.settings, keep);
    App.S = blank;
    App.save();
    try { localStorage.removeItem('farm.live.v1'); } catch (e) { App.toast('Farm data reset, but cached live data could not be cleared'); }
    App.live = null;
    App.toast('All farm data reset - snapshot saved'); U.render();
  };

  const importJson0 = App.importJson;
  if (typeof importJson0 === 'function' && !importJson0.__snapshotGuard) {
    const wrapped = function () {
      const before = App.S ? JSON.stringify(App.S) : '';
      const t = App.S ? snapshot('Before restoring backup file') : null;
      if (App.S && t === null) return;
      try { importJson0.apply(this, arguments); }
      catch (e) {
        if (App.S && JSON.stringify(App.S) === before) dropSnap(t);
        throw e;
      }
      if (App.S && JSON.stringify(App.S) === before) dropSnap(t);
    };
    wrapped.__snapshotGuard = true;
    App.importJson = wrapped;
  }

  function readFail() {
    try {
      const value = JSON.parse(localStorage.getItem(FAIL) || '{"n":0,"l":0}');
      return value && typeof value.n === 'number' && typeof value.l === 'number' ? value : { n: 0, l: 0 };
    } catch (e) { return { n: 0, l: 0 }; }
  }
  function blocked() {
    try {
      const until = +localStorage.getItem(UNTIL) || 0;
      return Date.now() < until ? until - Date.now() : 0;
    } catch (e) { return 0; }
  }
  function failOnce() {
    const failures = readFail();
    failures.n++;
    if (failures.n >= 5) {
      failures.l = Math.min(6, (failures.l || 0) + 1);
      failures.n = 0;
      localStorage.setItem(UNTIL, String(Date.now() + 30000 * Math.pow(2, failures.l - 1)));
    }
    localStorage.setItem(FAIL, JSON.stringify(failures));
    return failures;
  }
  function clearFail() {
    localStorage.removeItem(FAIL);
    localStorage.removeItem(UNTIL);
  }
  const lockError = message => {
    const el = document.getElementById('lk_err');
    if (el) el.textContent = message;
  };
  const expectManager = () => localStorage.getItem('farm.lockm') || (App.S && App.S.settings && App.S.settings.pinHash) || '';
  const expectOperator = () => localStorage.getItem('farm.locko') || '';

  const lockGo0 = A.lockGo;
  if (typeof lockGo0 === 'function' && !lockGo0.__lockoutGuard) {
    const wrapped = function () {
      const remaining = blocked();
      if (remaining) { lockError('Too many tries. Wait ' + Math.ceil(remaining / 1000) + 's.'); return; }
      const selected = document.querySelector('.lockroles button.on');
      const role = selected ? (selected.dataset.arg || 'manager') : 'manager';
      const expected = role === 'manager' ? expectManager() : expectOperator();
      const value = (document.getElementById('lk_p') || {}).value || '';
      if (expected && App.hash(value) !== expected) {
        try {
          const failures = failOnce();
          lockError(failures.n ? 'Wrong password. ' + (5 - failures.n) + ' tries before a pause.' : 'Too many tries. Paused for a moment.');
        } catch (e) { lockError('Could not record failed attempt; browser storage is unavailable.'); }
        return;
      }
      if (expected) {
        try { clearFail(); } catch (e) { lockError('Could not clear login lockout; browser storage is unavailable.'); return; }
      }
      lockGo0.apply(this, arguments);
    };
    wrapped.__lockoutGuard = true;
    A.lockGo = wrapped;
  }
  const switchRole0 = A.switchRole;
  if (typeof switchRole0 === 'function' && !switchRole0.__lockoutGuard) {
    const wrapped = function () {
      if (App.role === 'manager') return switchRole0.apply(this, arguments);
      const expected = expectManager();
      if (!expected) return switchRole0.apply(this, arguments);
      const remaining = blocked();
      if (remaining) { App.toast('Too many tries. Wait ' + Math.ceil(remaining / 1000) + 's.'); return; }
      U.askSecret('Manager password', value => {
        const wait = blocked();
        if (wait) return 'Too many tries. Wait ' + Math.ceil(wait / 1000) + 's.';
        if (App.hash(value) !== expected) {
          try {
            const failures = failOnce();
            return failures.n ? 'Wrong password' : 'Too many tries - paused';
          } catch (e) { return 'Could not record failed attempt; browser storage is unavailable'; }
        }
        try { clearFail(); }
        catch (e) { return 'Could not clear login lockout; browser storage is unavailable'; }
        App.setRole('manager'); location.hash = '#/dash'; U.render();
      });
    };
    wrapped.__lockoutGuard = true;
    A.switchRole = wrapped;
  }

  function minWrap(name, message) {
    const action = A[name];
    if (typeof action !== 'function' || action.__passwordLengthGuard) return;
    const wrapped = function () {
      const value = message.apply(null, arguments);
      if (value) {
        if (document.getElementById('lk_err')) lockError(value);
        else App.toast(value);
        return;
      }
      return action.apply(this, arguments);
    };
    wrapped.__passwordLengthGuard = true;
    A[name] = wrapped;
  }
  minWrap('lockSetup', function () {
    const manager = (document.getElementById('lk_m') || {}).value || '';
    const operator = (document.getElementById('lk_o') || {}).value || '';
    if (manager.trim().length < 6 || operator.trim().length < 6) return 'Use at least 6 characters for each password.';
  });
  minWrap('lockSetRole', function () {
    if (((document.getElementById('lk_p') || {}).value || '').length < 6) return 'Use at least 6 characters.';
  });
  minWrap('pwSet', function (role) {
    const id = role === 'manager' ? 'pw_m' : 'pw_o';
    if (((document.getElementById(id) || {}).value || '').trim().length < 6) return 'Use at least 6 characters.';
  });
  A.setPin = function () {
    U.askSecret('New manager password (at least 6 characters)', password => {
      if (!password) return 'Enter a password';
      if (password.trim().length < 6) return 'Use at least 6 characters';
      const hash = App.hash(password);
      App.S.settings.pinHash = hash;
      localStorage.setItem('farm.lockm', hash);
      App.touchSection('settings'); App.save(); App.toast('Manager password set'); U.render();
    });
  };

  const exportJson0 = App.exportJson;
  if (typeof exportJson0 === 'function' && !exportJson0.__safeBackup) {
    const wrapped = function () {
      if (!App.S) return;
      const pinHash = App.S.settings.pinHash;
      try { App.S.settings.pinHash = ''; exportJson0.apply(this, arguments); }
      finally { App.S.settings.pinHash = pinHash; }
    };
    wrapped.__safeBackup = true;
    App.exportJson = wrapped;
  }

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    const away = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    if (away > 10 * 60 * 1000) {
      sessionStorage.removeItem('farm.unlocked');
      if (App.isLocked && App.isLocked()) U.render();
    }
  });

  function snapshotHTML() {
    const list = snapList().slice().reverse();
    let html = '<h3 style="margin-top:14px">Undo &amp; snapshots</h3>'
      + '<p class="mut">A snapshot is saved automatically before every reset, crop removal and backup restore. You can restore any of the last ' + MAX_SNAP + '.</p>';
    if (!list.length) html += '<p class="mut">No snapshots yet.</p>';
    else html += list.map(item => '<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="sp"><b>' + E(item.label) + '</b><br><small class="mut">' + E(fmtTime(item.t)) + '</small></div><button class="btn sec sm" data-act="snapRestore" data-arg="' + item.t + '">Restore</button></div>').join('');
    return html + '<div class="row" style="margin-top:8px"><button class="btn sec sm" data-act="snapNow">Save snapshot now</button></div>';
  }
  const render0 = U.render;
  U.render = function () {
    const result = render0.apply(this, arguments);
    const cards = document.querySelectorAll('details.card');
    for (let i = 0; i < cards.length; i++) {
      const summary = cards[i].querySelector('summary');
      if (summary && /reset data/i.test(summary.textContent || '') && !cards[i].querySelector('.snapbox')) {
        const box = document.createElement('div');
        box.className = 'snapbox';
        box.innerHTML = snapshotHTML();
        cards[i].appendChild(box);
        break;
      }
    }
    return result;
  };
})(window);
