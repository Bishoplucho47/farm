/* app-core.js - storage, live data (weather, exchange rates), sync and shared helpers */
(function (root) {
  'use strict';
  const FD = root.FarmData, FE = root.FarmEngine;
  const KEY = 'farm.site.v1', LIVE_KEY = 'farm.live.v1', ROLE_KEY = 'farm.role';
  const App = { S: null, live: null, role: 'operator', syncState: { status: 'off', at: 0, msg: '' }, listeners: [] };

  // ------------------------------------------------------------------ helpers
  App.esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  App.fmt = (x, d) => (x === null || x === undefined || x === '' || isNaN(x)) ? '-' : Number(x).toLocaleString('en-GB', { minimumFractionDigits: d === undefined ? 2 : d, maximumFractionDigits: d === undefined ? 2 : d });
  App.money = x => (x === null || x === undefined || isNaN(x)) ? '-' : (x < 0 ? '-' : '') + App.S.fin.currency + App.fmt(Math.abs(x));
  App.pct = (x, d) => (x === null || x === undefined || isNaN(x)) ? '-' : (x * 100).toFixed(d === undefined ? 0 : d) + '%';
  App.dateLabel = iso => { if (!iso) return ''; const d = FE.parseISO(iso); return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + FE.MON[d.getUTCMonth()]; };
  App.today = () => FE.todayISO();
  App.hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return String(h); };
  App.getPath = (o, p) => p.split('.').reduce((a, k) => (a === undefined || a === null) ? undefined : a[k], o);
  App.setPath = (o, p, v) => { const k = p.split('.'); const last = k.pop(); const t = k.reduce((a, x) => { if (a[x] === undefined || a[x] === null) a[x] = {}; return a[x]; }, o); t[last] = v; };
  App.on = fn => App.listeners.push(fn);
  App.emit = () => App.listeners.forEach(f => f());

  // ------------------------------------------------------------------ storage
  function load() { try { const r = localStorage.getItem(KEY); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  let saveTimer = null;
  App.save = function (quiet) {
    App.S._u = Date.now();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(App.S)); } catch (e) { App.toast('Could not save: storage full'); } App.queueSync(); }, 150);
  };
  App.touch = obj => { obj.u = Date.now(); return obj; };
  App.touchSection = name => { App.S[name]._u = Date.now(); };
  App.init = function () {
    App.S = load();
    App.role = localStorage.getItem(ROLE_KEY) || 'operator';
    try { App.live = JSON.parse(localStorage.getItem(LIVE_KEY) || 'null'); } catch (e) { App.live = null; }
    return !!App.S;
  };
  App.start = function (kind) { App.S = FD.makeState(kind); App.S._u = Date.now(); App.live = null; try { localStorage.removeItem(LIVE_KEY); } catch (e) {} localStorage.setItem(KEY, JSON.stringify(App.S)); };
  App.setRole = r => { App.role = r; localStorage.setItem(ROLE_KEY, r); };
  App.toast = function (msg) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.className = 'toast show'; clearTimeout(App._tt); App._tt = setTimeout(() => { t.className = 'toast'; }, 2600); };

  const VARIABLE_ARRAYS = new Set(['fin.crops', 'fin.seasonal', 'fin.profile', 'fin.shareholders', 'fin.market.rows', 'ops.blocks']);
  function deepMerge(base, patch, path) {
    if (patch === null || patch === undefined) return patch;
    if (Array.isArray(patch)) {
      if (!Array.isArray(base) || base.length === 0) return JSON.parse(JSON.stringify(patch));
      return patch.map((item, index) => {
        if (base[index] && typeof base[index] === 'object' && item && typeof item === 'object') return deepMerge(base[index], item, path + '.' + index);
        return item;
      }).concat(VARIABLE_ARRAYS.has(path) ? [] : base.slice(patch.length).map(item => JSON.parse(JSON.stringify(item))));
    }
    if (typeof patch !== 'object') return patch;
    const out = Array.isArray(base) ? [] : Object.assign({}, base || {});
    Object.keys(patch).forEach(k => {
      if (base && typeof base[k] === 'object' && base[k] !== null && typeof patch[k] === 'object' && patch[k] !== null) out[k] = deepMerge(base[k], patch[k], path ? path + '.' + k : k);
      else out[k] = patch[k];
    });
    return out;
  }
  App.normalizeState = function (state) {
    if (!state || typeof state !== 'object') throw new Error('This file is not a farm backup');
    const blank = FD.makeState('blank');
    const merged = deepMerge(blank, state, '');
    merged.settings = Object.assign({}, blank.settings, merged.settings || {});
    merged.settings.gist = Object.assign({}, blank.settings.gist, merged.settings.gist || {});
    merged.live = Object.assign({}, blank.live, merged.live || {});
    merged.live.obs = Object.assign({}, blank.live.obs, (merged.live.obs || {}));
    if (!Array.isArray(merged.cashbook)) merged.cashbook = [];
    if (!merged.days || typeof merged.days !== 'object') merged.days = {};
    if (!merged.weekly || typeof merged.weekly !== 'object') merged.weekly = {};
    if (!merged.monthly || typeof merged.monthly !== 'object') merged.monthly = {};
    if (!merged.tasksDone || typeof merged.tasksDone !== 'object') merged.tasksDone = {};
    merged._u = Date.now();
    return merged;
  };

  // ------------------------------------------------------------------ live weather (Open-Meteo: free, no key) and exchange rates
  App.liveDaily = function () { return Object.assign({}, App.S.live.obs || {}, (App.live && App.live.daily) || {}); };
  App.fetchWeather = async function (force) {
    const S = App.S; if (!S.ops.useLive) return;
    if (!force && App.live && Date.now() - App.live.t < 4 * 60 * 1000) return;
    const base = 'https://api.open-meteo.com/v1/forecast?latitude=' + S.settings.lat + '&longitude=' + S.settings.lon;
    const tail = '&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,et0_fao_evapotranspiration,weather_code&past_days=14&forecast_days=8&timezone=Africa%2FDar_es_Salaam';
    try {
      let r = await fetch(base + '&current=temperature_2m,relative_humidity_2m,weather_code,precipitation,wind_speed_10m' + tail);
      if (!r.ok) r = await fetch(base + '&current_weather=true' + tail);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(), d = j.daily || {}, daily = {};
      (d.time || []).forEach((t, i) => { daily[t] = { tMax: d.temperature_2m_max[i], tMin: d.temperature_2m_min[i], rain: d.precipitation_sum[i], pop: d.precipitation_probability_max ? d.precipitation_probability_max[i] : null, et0: d.et0_fao_evapotranspiration ? d.et0_fao_evapotranspiration[i] : null, code: d.weather_code ? d.weather_code[i] : null }; });
      const c = j.current || {}, cw = j.current_weather || {};
      App.live = { t: Date.now(), ok: true, current: { temp: c.temperature_2m !== undefined ? c.temperature_2m : cw.temperature, rh: c.relative_humidity_2m, code: c.weather_code !== undefined ? c.weather_code : cw.weathercode, rain: c.precipitation, wind: c.wind_speed_10m !== undefined ? c.wind_speed_10m : cw.windspeed }, daily };
      const today = App.today(), obs = S.live.obs = S.live.obs || {};
      Object.keys(daily).forEach(k => { if (k < today) obs[k] = { tMax: daily[k].tMax, tMin: daily[k].tMin, rain: daily[k].rain, et0: daily[k].et0 }; });
      const keys = Object.keys(obs).sort(); while (keys.length > 120) delete obs[keys.shift()];
      localStorage.setItem(LIVE_KEY, JSON.stringify(App.live)); App.save(true); App.emit();
    } catch (e) {
      App.live = Object.assign({}, App.live || {}, { ok: false, err: String(e.message || e), triedAt: Date.now() });
      App.emit();
    }
  };
  App.fetchFx = async function (force) {
    const fin = App.S.fin; if (!force && fin.market.auto === false) return;
    if (!force && fin.market.fxAt && Date.now() - fin.market.fxAt < 10 * 60 * 1000) return;
    try {
      const r = await fetch('https://open.er-api.com/v6/latest/GBP'); if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json(); if (!j.rates) throw new Error('no rates');
      ['TZS', 'KES', 'UGX', 'RWF', 'USD'].forEach(c => { if (j.rates[c]) fin.market.fx[c] = Math.round(j.rates[c] * 100) / 100; });
      fin.market.fxAt = Date.now(); delete fin.market.fxErr; App.touchSection('fin'); App.save(true); App.emit();
    } catch (e) { fin.market.fxErr = String(e.message || e); App.emit(); }
  };

  // ------------------------------------------------------------------ GitHub Gist sync (optional, shares data between phones)
  const GFILE = 'farm-data.json';
  function stripped() { const c = JSON.parse(JSON.stringify(App.S)); c.settings.gist = { id: '', token: '', auto: false }; c.settings.pinHash = ''; c.live = { obs: c.live.obs || {} }; return c; }
  async function gh(path, opt) {
    const g = App.S.settings.gist; if (!g.token) throw new Error('Add your GitHub token in Settings');
    const r = await fetch('https://api.github.com' + path, Object.assign({ headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' } }, opt || {}));
    if (!r.ok) throw new Error('GitHub says ' + r.status + (r.status === 401 ? ' (token not accepted)' : r.status === 404 ? ' (gist not found)' : ''));
    return r.json();
  }
  App.gistCreate = async function () {
    const j = await gh('/gists', { method: 'POST', body: JSON.stringify({ description: 'Farm data (private)', public: false, files: { [GFILE]: { content: JSON.stringify(stripped()) } } }) });
    App.S.settings.gist.id = j.id; App.touchSection('settings'); App.save(true); return j.id;
  };
  App.syncNow = async function () {
    const g = App.S.settings.gist; if (!g.token) { App.toast('Add your GitHub token in Settings first'); return; }
    App.syncState = { status: 'busy', at: Date.now(), msg: 'Syncing...' }; App.emit();
    try {
      if (!g.id) await App.gistCreate();
      const j = await gh('/gists/' + App.S.settings.gist.id); const f = j.files && j.files[GFILE];
      let remote = null; if (f) { const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content; remote = JSON.parse(txt); }
      const keep = { gist: JSON.parse(JSON.stringify(App.S.settings.gist)), pin: App.S.settings.pinHash };
      if (remote) { const m = FE.mergeStates(App.S, remote); m.settings.gist = keep.gist; m.settings.pinHash = keep.pin; App.S = m; }
      localStorage.setItem(KEY, JSON.stringify(App.S));
      await gh('/gists/' + App.S.settings.gist.id, { method: 'PATCH', body: JSON.stringify({ files: { [GFILE]: { content: JSON.stringify(stripped()) } } }) });
      App.syncState = { status: 'ok', at: Date.now(), msg: 'Synced' };
    } catch (e) { App.syncState = { status: 'error', at: Date.now(), msg: String(e.message || e) }; }
    App.emit();
  };
  let syncTimer = null;
  App.queueSync = function () { const g = App.S && App.S.settings.gist; if (!g || !g.auto || !g.token) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => App.syncNow(), 8000); };

  // ------------------------------------------------------------------ backup and export
  App.download = function (name, text, type) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  App.exportJson = () => { const c = JSON.parse(JSON.stringify(App.S)); c.settings.gist.token = ''; App.download('farm-backup-' + App.today() + '.json', JSON.stringify(c, null, 1)); };
  App.importJson = function (text) {
    const j = JSON.parse(text); if (!j.fin || !j.ops) throw new Error('This file is not a farm backup');
    const keep = App.S && App.S.settings ? App.S.settings.gist : null;
    const incomingGist = j.settings && j.settings.gist ? j.settings.gist : null;
    App.S = App.normalizeState(j);
    if (keep && (!incomingGist || !incomingGist.token)) App.S.settings.gist = JSON.parse(JSON.stringify(keep));
    App.live = null;
    try { localStorage.removeItem(LIVE_KEY); } catch (e) {}
    localStorage.setItem(KEY, JSON.stringify(App.S));
  };
  const csv = rows => rows.map(r => r.map(v => {
    v = v === null || v === undefined ? '' : String(v);
    const numeric = /^-?(?:\d+|\d*\.\d+)(?:[eE][+-]?\d+)?$/.test(v);
    if (!numeric && /^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
  }).join(',')).join('\n');
  App.exportCashbookCsv = function () {
    const rows = [['Date', 'Description', 'Category', 'Shareholder', 'Quantity', 'Cost per quantity', 'Amount']];
    App.S.cashbook.filter(e => !e.deleted).forEach(e => rows.push([e.date, e.desc, e.category, e.shareholder, e.qty, e.unit, FE.entryAmt(e)]));
    App.download('cashbook-' + App.today() + '.csv', csv(rows), 'text/csv');
  };
  App.exportDaysCsv = function () {
    const S = App.S, from = S.ops.seasonStart, to = App.today(); if (from > to) { App.toast('The season has not started'); return; }
    const ser = FE.opsSeries(S, from, to, to, App.liveDaily()).list;
    const rows = [['Date', 'Weather', 'Rain (mm)', 'Rain source', 'Max temp', 'Suggested pump hours', 'Pump hours used', 'Water (m3)', 'kWh', 'Diesel (L)', 'Energy cost', 'Harvest (kg)', 'Workers', 'Labour hours', 'Scouting', 'Notes', 'Initials']];
    ser.forEach(r => rows.push([r.date, r.rec.weather || '', r.rain === null ? '' : r.rain, r.rainSrc, r.tMax, r.suggested, r.h1, r.water, r.kwh, r.fuel, r.cost, r.harvest, r.workers, r.labourH, r.pest, r.rec.notes || '', r.rec.initials || '']));
    App.download('daily-log-' + App.today() + '.csv', csv(rows), 'text/csv');
  };

  // ------------------------------------------------------------------ one place to compute everything for a render
  App.calc = function () {
    const S = App.S, today = App.today();
    const plan = FE.calcPlan(S.fin), al = FE.calcAlerts(S, plan, today), pv = FE.planVsActual(S, plan, al), desc = FE.describe(S, plan, al), shv = FE.shareholderView(S, plan, al);
    const live = App.liveDaily();
    let from = S.ops.seasonStart, to = FE.addDays(today, 1);
    if (today < from) from = today;
    if (FE.diffDays(to, from) > 269) from = FE.addDays(to, -269);
    const ops = FE.opsSeries(S, from, to, today, live);
    return { S, today, plan, al, pv, desc, shv, ops, live };
  };
  root.App = App;
})(window);
