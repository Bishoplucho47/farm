(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc, FE = root.FarmEngine, FD = root.FarmData, A = U.actions;
  const SKEY = 'farm.unlocked', MK = 'farm.lockm', OK = 'farm.locko';
  const mHash = () => localStorage.getItem(MK) || (App.S && App.S.settings && App.S.settings.pinHash) || '';
  const oHash = () => localStorage.getItem(OK) || '';
  const unlocked = () => sessionStorage.getItem(SKEY) || '';
  const lockOn = () => !!(App.S && App.S.settings && App.S.settings.lockOn !== false);
  App.isLocked = () => lockOn() && !unlocked();

  // ---------- styles ----------
  const CSS = '.wallwrap{position:fixed;inset:0;z-index:0;overflow:hidden}'
    + '.wall{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background-size:cover;background-position:center}'
    + 'iframe.wall{border:0;pointer-events:none}'
    + '.wallshade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,20,14,.25),rgba(8,20,14,.8))}'
    + '.lock{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:16px;background:#143224;overflow:auto}'
    + '.lockbox{position:relative;z-index:1;width:100%;max-width:380px;background:rgba(18,40,28,.8);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:18px;color:#fff}'
    + '.lockbox h1{font-size:1.2rem;margin:0 0 2px}.lockbox .lm{color:#cfe6d8;font-size:.85rem;margin:0 0 12px}'
    + '.lockbox .field>label{color:#cfe6d8}.lockbox input{background:rgba(255,255,255,.94);color:#111}'
    + '.lockroles{display:flex;gap:8px;margin:0 0 12px}'
    + '.lockroles button{flex:1;min-height:48px;border-radius:12px;border:2px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font:700 .9rem system-ui;cursor:pointer}'
    + '.lockroles button.on{background:#fff;color:#143224;border-color:#fff}'
    + '.lerr{color:#ffb4ae;font-weight:600;min-height:1.2em;margin:6px 0 0}'
    + '.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:84px;gap:6px;max-width:560px;margin:0 auto 8px;grid-auto-flow:dense}'
    + '.tile{position:relative;display:flex;flex-direction:column;justify-content:flex-end;padding:6px;border-radius:2px;color:#fff;text-decoration:none;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.2)}'
    + '.tile .tv{font-size:1rem;font-weight:800;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tile .ts{font-size:.62rem;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tile .tlab{position:absolute;top:5px;left:6px;right:6px;font-size:.58rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tile.s-wide{grid-column:span 2}.tile.s-big{grid-column:span 2;grid-row:span 2}'
    + '.tile.s-wide .tv{font-size:1.55rem}.tile.s-big .tv{font-size:1.85rem}'
    + '.tile .neg{color:#ffd9d6}'
    + '.c-green{background:#1f7a4d}.c-blue{background:#2e75b6}.c-teal{background:#1b7f79}.c-orange{background:#c55a11}.c-purple{background:#6a4c93}.c-gray{background:#5d6f64}'
    + '.tile .tedit{position:absolute;top:3px;right:3px;display:flex;gap:2px}'
    + '.tile .tedit button{border:0;background:rgba(0,0,0,.5);color:#fff;border-radius:6px;font-size:.68rem;line-height:1;padding:4px 5px;cursor:pointer}'
    + '.tile.tile-cal{justify-content:center;padding:4px}.tile .calwrap{width:100%;margin:0}'
    + '.calwrap{max-width:560px;margin:0 auto}.calhead{display:flex;align-items:center;justify-content:space-between;margin:2px 0 6px}.calhead b{font-size:.8rem}'
    + '.cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}'
    + '.ch{font-size:.62rem;text-align:center;color:var(--mut);font-weight:700;padding:2px 0}'
    + '.cc{background:var(--card);border:1px solid var(--line);border-radius:7px;min-height:48px;min-width:0;padding:3px 4px;font:inherit;color:var(--tx);text-align:left;display:flex;flex-direction:column;gap:1px;overflow:hidden}'
    + 'button.cc{cursor:pointer}.cc.empty{border:0;background:transparent;min-height:0}'
    + '.cc b{font-size:.78rem;line-height:1.1}.cc i{font-style:normal;font-size:.6rem;line-height:1}'
    + '.cc.done{background:#d7f3e2;border-color:#8fd0ad}.cc.todo{background:#fff0c2;border-color:#e6cf85}'
    + '.cc.fut{opacity:.45}.cc.today{outline:2px solid var(--g);outline-offset:-2px;font-weight:800}'
    + '.cal.mini{gap:2px}.cal.mini .cc{min-height:16px;aspect-ratio:1/1;padding:0;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:.55rem}'
    + '.cal.mini .cc b{font-size:.55rem;line-height:1}.cal.mini .cc i{display:none}'
    + '.cal.mini .ch{font-size:.45rem;padding:0}.cal.mini .calhead{justify-content:center;margin:0 0 3px}.cal.mini .calhead b{font-size:.62rem}'
    + '.key{display:inline-block;width:10px;height:10px;border-radius:3px;vertical-align:middle;margin-right:3px}'
    + '.key.done{background:#8fd0ad}.key.todo{background:#e6cf85}.key.fut{background:#ccd}'
    + '.fgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start}'
    + '.fgrid .full{grid-column:1/-1}.fgrid .field{margin:0}'
    + '.fgrid input,.fgrid select,.fgrid textarea{min-height:40px;padding:8px 9px;font-size:.92rem}'
    + '.fgrid textarea{min-height:54px}.fgrid .seg button{min-height:40px;font-size:.9rem;padding:0 6px}'
    + '.statrow{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}'
    + '.stat{background:var(--bg);border:1px solid var(--line);border-radius:9px;padding:5px 7px;min-width:0}'
    + '.stat small{display:block;font-size:.58rem;color:var(--mut);text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.stat b{display:block;font-size:.92rem;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  // ---------- lock screen ----------
  let picked = null;
  const safe = u => E(String(u).replace(/["\\\n\r]/g, c => encodeURIComponent(c)));
  const bg = u => 'background-image:url(&quot;' + safe(u) + '&quot;)';
  function wallHTML() {
    const s = App.S.settings, w = s.wall || '', lv = s.wallLive || ''; let h = '';
    if (w) h += '<div class="wall" style="' + bg(w) + '"></div>';
    if (lv) {
      if (/\.(mp4|webm|ogv?)(\?|#|$)/i.test(lv)) h += '<video class="wall" src="' + E(lv) + '" autoplay muted loop playsinline></video>';
      else if (/\.(gif|jpe?g|png|webp|svg|bmp)(\?|#|$)/i.test(lv)) h += '<div class="wall" style="' + bg(lv) + '"></div>';
      else h += '<iframe class="wall" src="' + E(lv) + '" title="Live wallpaper" tabindex="-1"></iframe>';
    }
    return h ? '<div class="wallwrap">' + h + '<div class="wallshade"></div></div>' : '';
  }
  U.lockScreen = function (force) {
    const app = document.getElementById('app');
    if (!force && app.querySelector('.lock')) return;
    const S = App.S, mh = mHash(), oh = oHash(), any = !!(mh || oh);
    let h = '<div class="lock">' + wallHTML() + '<div class="lockbox">'
      + '<h1>\uD83C\uDF36\uFE0F ' + E(S.settings.farmName || 'Farm Manager') + '</h1><p class="lm">' + E(S.settings.location || '') + '</p>';
    if (!any) {
      h += '<p class="lm">First time: set one password for the manager and one for the operator.</p>'
        + '<div class="field"><label>Manager password</label><input id="lk_m" type="password" autocomplete="new-password"></div>'
        + '<div class="field"><label>Operator password</label><input id="lk_o" type="password" autocomplete="new-password"></div>'
        + '<button class="btn big" data-act="lockSetup">Save and enter</button><p id="lk_err" class="lerr"></p>';
    } else {
      if (!picked) picked = mh ? 'manager' : 'operator';
      h += '<div class="lockroles"><button class="' + (picked === 'manager' ? 'on' : '') + '" data-act="lockRole" data-arg="manager">\uD83D\uDC54 Manager</button>'
        + '<button class="' + (picked === 'operator' ? 'on' : '') + '" data-act="lockRole" data-arg="operator">\uD83D\uDC77 Operator</button></div>';
      const has = picked === 'manager' ? mh : oh;
      if (has) h += '<div class="field"><label>' + (picked === 'manager' ? 'Manager' : 'Operator') + ' password</label><input id="lk_p" type="password" autocomplete="current-password"></div><button class="btn big" data-act="lockGo">Unlock</button><p id="lk_err" class="lerr"></p>';
      else h += '<p class="lm">No ' + picked + ' password yet. Set one now.</p><div class="field"><label>New password</label><input id="lk_p" type="password" autocomplete="new-password"></div><div class="field"><label>Repeat password</label><input id="lk_p2" type="password" autocomplete="new-password"></div><button class="btn big" data-act="lockSetRole">Save and unlock</button><p id="lk_err" class="lerr"></p>';
    }
    app.innerHTML = h + '</div></div>';
  };
  const lerr = msg => { const e = document.getElementById('lk_err'); if (e) e.textContent = msg; };
  function enter(role) {
    sessionStorage.setItem(SKEY, role); App.setRole(role); picked = null;
    location.hash = '#/' + (role === 'manager' ? 'dash' : 'today'); U.render();
  }
  A.lockRole = r => { picked = r; U.lockScreen(true); };
  A.lockSetup = function () {
    const m = (document.getElementById('lk_m').value || '').trim(), o = (document.getElementById('lk_o').value || '').trim();
    if (m.length < 4 || o.length < 4) return lerr('Use at least 4 characters for each password.');
    App.S.settings.pinHash = App.hash(m); localStorage.setItem(MK, App.hash(m)); localStorage.setItem(OK, App.hash(o));
    App.touchSection('settings'); App.save(); enter('manager');
  };
  A.lockGo = function () {
    const v = document.getElementById('lk_p').value || '';
    if (App.hash(v) !== (picked === 'manager' ? mHash() : oHash())) return lerr('Wrong password. Try again.');
    enter(picked);
  };
  A.lockSetRole = function () {
    const v = document.getElementById('lk_p').value || '', v2 = document.getElementById('lk_p2').value || '';
    if (v.length < 4) return lerr('Use at least 4 characters.');
    if (v !== v2) return lerr('The two passwords do not match.');
    if (picked === 'manager') { App.S.settings.pinHash = App.hash(v); localStorage.setItem(MK, App.hash(v)); App.touchSection('settings'); App.save(); }
    else localStorage.setItem(OK, App.hash(v));
    enter(picked);
  };
  A.lockNow = function () { sessionStorage.removeItem(SKEY); picked = null; U.render(); };
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || !document.querySelector('.lock')) return;
    const mh = mHash(), oh = oHash();
    ev.preventDefault();
    if (!mh && !oh) A.lockSetup(); else if (picked === 'manager' ? mh : oh) A.lockGo(); else A.lockSetRole();
  });

  // ---------- calendar grid ----------
  function calHTML(C, ym, nav, mini) {
    const S = App.S, Y = +ym.slice(0, 4), M = +ym.slice(5, 7);
    const first = ym + '-01', dim = FE.daysInMonth(first), fw = FE.dow(first);
    let cells = '', n = fw - 1;
    for (let i = 1; i < fw; i++) cells += '<div class="cc empty"></div>';
    for (let d = 1; d <= dim; d++, n++) {
      const iso = ym + '-' + String(d).padStart(2, '0'), rec = S.days[iso], o = C.ops.map[iso];
      const fut = iso > C.today, closed = !!(rec && rec.initials);
      const cls = 'cc' + (fut ? ' fut' : closed ? ' done' : o ? ' todo' : '') + (iso === C.today ? ' today' : '');
      let bits = '';
      if (!mini) {
        if (o && o.rain !== null && o.rain >= 1) bits += '<i>\uD83D\uDCA7' + Math.round(o.rain) + '</i>';
        if (closed && o && (o.h1 + o.h2) > 0) bits += '<i>\u23F1</i>';
        if (rec && rec.harvest) bits += '<i>\uD83E\uDDFA</i>';
      }
      const inner = '<b>' + d + '</b>' + bits;
      cells += (mini || fut || !o) ? '<div class="' + cls + '">' + inner + '</div>' : '<button class="' + cls + '" data-act="goday" data-d="' + iso + '">' + inner + '</button>';
    }
    while (n % 7) { cells += '<div class="cc empty"></div>'; n++; }
    const head = '<div class="calhead">' + (nav ? '<button class="btn sec sm" data-act="calMove" data-arg="-1">\u2039</button>' : '') + '<b>' + FE.MON[M - 1] + ' ' + Y + '</b>' + (nav ? '<button class="btn sec sm" data-act="calMove" data-arg="1">\u203A</button>' : '') + '</div>';
    return '<div class="calwrap' + (mini ? ' mini' : '') + '">' + head + '<div class="cal' + (mini ? ' mini' : '') + '">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => '<div class="ch">' + x + '</div>').join('') + cells + '</div></div>';
  }
  A.calMove = function (dir) {
    const C = App.C || App.calc(), cur = App.calYM || C.today.slice(0, 7);
    let y = +cur.slice(0, 4), m = +cur.slice(5, 7) + (+dir);
    if (m < 1) { m = 12; y--; } if (m > 12) { m = 1; y++; }
    const ym = y + '-' + String(m).padStart(2, '0');
    if (ym >= App.S.ops.seasonStart.slice(0, 7) && ym <= C.today.slice(0, 7)) App.calYM = ym;
    U.render();
  };
  A.calToday = function () { App.calYM = App.today().slice(0, 7); U.render(); };
  function calCard(C) {
    const ym = App.calYM || C.today.slice(0, 7);
    return '<div class="card"><div class="row"><h2 class="sp">Calendar</h2><button class="btn sec sm" data-act="calToday">Today</button></div>'
      + calHTML(C, ym, true, false)
      + '<p class="mut" style="margin:6px 0 0"><span class="key done"></span>closed &nbsp;<span class="key todo"></span>to do &nbsp;<span class="key fut"></span>future</p></div>';
  }
  const log0 = U.views.log;
  U.views.log = function (C) { return calCard(C) + log0(C); };
  const rm0 = U.review_monthly;
  if (rm0) U.review_monthly = function (C) { return calCard(C) + rm0(C); };

  // ---------- compact Today (hero + day form) ----------
  U.heroToday = function (C) {
    const S = App.S, L = App.live, cur = L && L.current, td = L && L.daily && L.daily[C.today];
    const o = C.ops.map[C.today] || { phase: FE.normalFor(S.ops, C.today).phase };
    const nrm = FE.normalFor(S.ops, C.today);
    let h = '<div class="card" style="padding:10px 12px;margin-bottom:10px">';
    h += '<div class="row" style="gap:8px;align-items:flex-start;flex-wrap:nowrap">';
    h += '<div class="sp" style="min-width:0"><div style="font-size:1.5rem;font-weight:800;line-height:1.05;white-space:nowrap">' + (cur && cur.temp !== undefined ? Math.round(cur.temp) + '\u00b0C ' + U.EMO(cur.code) : E(S.settings.farmName)) + '</div>';
    h += '<small class="mut">' + (cur && cur.temp !== undefined ? E(FE.weatherFromCode(cur.code)) + (cur.rh !== undefined ? ' \u00b7 ' + Math.round(cur.rh) + '% RH' : '') + ' \u00b7 ' : '') + E(S.settings.location) + '</small></div>';
    if (td) h += '<div style="text-align:right;white-space:nowrap"><small class="mut">Today</small><br><b>' + Math.round(td.tMax) + '\u00b0/' + Math.round(td.tMin) + '\u00b0</b><br><small class="mut">' + (td.rain !== null ? App.fmt(td.rain, 1) + ' mm' : 'no rain') + '</small></div>';
    h += '</div>';
    h += '<div class="mut" style="font-size:.76rem;margin-top:4px">' + E(o.phase) + ' \u00b7 ' + E(nrm.focus) + '</div>';
    h += '<details style="margin:4px 0 0"><summary style="padding:4px 0;font-size:.82rem">Next 8 days forecast</summary>' + U.weatherStrip(C) + '<small class="mut">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Updates every 30 minutes while online.</small></details>';
    return h + '</div>';
  };
  U.dayForm = function (C, date) {
    const S = App.S, o = C.ops.map[date]; if (!o) return '<div class="card">That day is outside the season window.</div>';
    const rec = S.days[date] || {}, P = 'days.' + date + '.', isToday = date === C.today, sug = o.suggested;
    const live = App.live && App.live.daily && App.live.daily[date], autoW = live ? FE.weatherFromCode(live.code) : '';
    const cls = /^HEAT/.test(o.says) ? 'heat' : /^HEAVY/.test(o.says) ? 'heavy' : /^DISEASE/.test(o.says) ? 'disease' : /^PLAN/.test(o.says) ? 'plan' : '';
    const wopts = S.ops.weatherMap.map(w => w.name);
    const t = S.ops.pumps[0] || { flow: 0, kw: 0, type: 'Electric' };
    const stat = (lab, val) => '<div class="stat"><small>' + E(lab) + '</small><b>' + val + '</b></div>';
    let h = '<div class="card" style="padding:12px">';
    h += '<div class="row" style="margin-bottom:6px"><h2 class="sp" style="margin:0;font-size:1.05rem">' + (isToday ? 'Today' : E(App.dateLabel(date))) + ' \u00b7 ' + E(o.phase) + '</h2>'
      + (o.check ? '<span title="' + E(o.check) + '">' + U.chip(o.check === 'Done' ? 'GREEN' : 'AMBER', o.check === 'Done' ? 'Done' : 'To do') + '</span>' : '') + '</div>';
    if (o.says) h += '<div class="say ' + cls + '" style="margin:6px 0">' + E(o.says) + '</div>';
    h += '<div class="statrow" style="margin-bottom:8px">'
      + stat('Pump h', sug === null ? '-' : App.fmt(sug, 1))
      + stat('Water m\u00b3', sug === null ? '-' : App.fmt(sug * t.flow, 0))
      + stat('kWh', sug === null ? '-' : App.fmt(sug * (t.type === 'Electric' ? t.kw : 0), 1))
      + stat('Rain mm', o.rain === null ? '-' : App.fmt(o.rain, 1))
      + '</div>';
    h += '<div class="fgrid">';
    h += '<div class="full">' + U.f('Weather' + (autoW ? ' (auto: ' + autoW + ')' : ''), P + 'weather', { options: wopts, blank: autoW ? 'Use auto: ' + autoW : 'Pick the weather' }) + '</div>';
    h += '<div class="field full"><label>Irrigation done as suggested' + (sug !== null ? ' (' + App.fmt(sug, 1) + ' h)' : '') + '?</label>' + U.seg(P + 'irrigated', [{ v: 'Yes', l: 'Yes' }, { v: 'No', l: 'No', cls: 'no' }], rec.irrigated || '') + '</div>';
    h += U.f('Pump hours (if different)', P + 'pumpHours', { type: 'num', ph: 'e.g. 2' });
    h += U.f('Harvest today (kg)', P + 'harvest', { type: 'num' });
    h += '<div class="full">' + U.f('Notes / problems', P + 'notes', { type: 'area', ph: 'Anything unusual? Pests, leaks, damage...' }) + '</div>';
    h += '</div>';
    h += '<details style="margin:6px 0"><summary style="padding:4px 0">More details (optional)</summary><div class="fgrid">'
      + U.f('Rain gauge (mm)', P + 'rain', { type: 'num' })
      + U.f('Workers (usual ' + S.ops.labour.workers + ')', P + 'workers', { type: 'num' })
      + U.f('Pests / disease', P + 'scouting', { options: ['None', 'Low', 'Medium', 'High'], blank: 'Not checked' })
      + U.f('Block', P + 'block', { options: S.ops.blocks.map(b => b.name).filter(Boolean), blank: 'All' })
      + U.f('Max temp (C)', P + 'tMax', { type: 'num' })
      + U.f('Min temp (C)', P + 'tMin', { type: 'num' })
      + U.f('Humidity (%)', P + 'humidity', { type: 'num' })
      + U.f('Pump 2 hours', P + 'pump2', { type: 'num' })
      + U.f('Fertiliser / fertigation', P + 'fert')
      + U.f('Spray (product, dose)', P + 'spray')
      + U.f('Field work done', P + 'work')
      + U.f('Hours per worker (usual ' + S.ops.labour.hours + ')', P + 'hoursPerWorker', { type: 'num' })
      + '</div></details>';
    h += '<div class="row" style="margin-top:6px;gap:8px"><input data-path="' + P + 'initials" data-type="text" value="' + E(rec.initials || '') + '" maxlength="6" placeholder="Initials" style="max-width:120px;min-height:40px"><button class="btn sp" data-act="closeDay" data-date="' + date + '" style="min-height:40px">' + (rec.initials ? 'Day closed \u2713' : 'Close the day') + '</button></div>';
    h += '</div>';
    const tasks = FD.TASKS.filter(x => x[1] === 'Daily');
    const done = tasks.filter(x => S.tasksDone[x[0] + '@' + date]).length;
    h += '<details class="card" style="padding:10px 12px"><summary>Daily checklist (' + done + '/' + tasks.length + ')</summary>'
      + tasks.map(x => { const k = x[0] + '@' + date; return '<label class="row" style="padding:4px 0"><input type="checkbox" style="width:22px;min-height:22px" data-act="tick" data-k="' + k + '"' + (S.tasksDone[k] ? ' checked' : '') + '><span class="sp">' + E(x[2]) + '</span></label>'; }).join('') + '</details>';
    return h;
  };

  // ---------- tiles ----------
  const TILES = [
    { id: 'weather', name: 'Weather', size: 'wide', color: 'teal', href: '#/review/climate' },
    { id: 'pump', name: 'Pump hours', size: 'small', color: 'blue', href: '#/today' },
    { id: 'cash', name: 'Cash', size: 'small', color: 'green', href: '#/money/cashbook' },
    { id: 'net', name: 'Net result', size: 'small', color: 'orange', href: '#/money/pva' },
    { id: 'sales', name: 'Sales', size: 'small', color: 'blue', href: '#/money/cashbook' },
    { id: 'harvest', name: 'Harvest', size: 'small', color: 'green', href: '#/log' },
    { id: 'rain', name: 'Rain', size: 'small', color: 'teal', href: '#/review/water' },
    { id: 'health', name: 'Health', size: 'wide', color: 'green', href: '#/money/pva' },
    { id: 'calendar', name: 'Calendar', size: 'big', color: 'purple', href: '#/log' },
    { id: 'log', name: 'Daily log', size: 'small', color: 'purple', href: '#/log' },
    { id: 'cashbook', name: 'Cashbook', size: 'small', color: 'blue', href: '#/money/cashbook' },
    { id: 'plan', name: 'Plan', size: 'small', color: 'orange', href: '#/money/plan' },
    { id: 'shares', name: 'Shareholders', size: 'small', color: 'green', href: '#/money/shares' },
    { id: 'review', name: 'Review', size: 'small', color: 'teal', href: '#/review/weekly' },
    { id: 'tasks', name: 'Tasks', size: 'small', color: 'green', href: '#/tasks' },
    { id: 'settings', name: 'Settings', size: 'small', color: 'gray', href: '#/settings' }
  ];
  const DEF = ['weather', 'health', 'cash', 'net', 'sales', 'pump', 'harvest', 'rain', 'calendar', 'log', 'cashbook', 'plan', 'review', 'settings'];
  const MGR = { plan: 1, shares: 1, review: 1, settings: 1 };
  let editTiles = false;
  function tileCfg() {
    const s = App.S.settings;
    let cfg = Array.isArray(s.tiles)
      ? s.tiles.filter(t => TILES.some(c => c.id === t.id)).map(t => ({ id: t.id, size: (t.size === 'wide' || t.size === 'big') ? t.size : 'small', hide: !!t.hide }))
      : DEF.map(id => { const c = TILES.find(x => x.id === id); return { id, size: c.size, hide: false }; });
    const have = {}; cfg.forEach(t => { have[t.id] = 1; });
    TILES.forEach(c => { if (!have[c.id]) cfg.push({ id: c.id, size: c.size, hide: true }); });
    return cfg;
  }
  function saveCfg(cfg) { App.S.settings.tiles = cfg; App.touchSection('settings'); App.save(); U.render(); }
  A.tilesEdit = function () { editTiles = !editTiles; U.render(); };
  A.tileReset = function () { if (confirm('Reset tiles to the default layout?')) { delete App.S.settings.tiles; App.touchSection('settings'); App.save(); U.render(); } };
  A.tileMove = function (arg) {
    const p = String(arg).split('|'), cfg = tileCfg(), i = cfg.findIndex(t => t.id === p[0]); if (i < 0) return;
    const dir = +p[1]; let j = i + dir;
    while (j >= 0 && j < cfg.length && cfg[j].hide) j += dir;
    if (j < 0 || j >= cfg.length) return;
    const t = cfg[i]; cfg[i] = cfg[j]; cfg[j] = t; saveCfg(cfg);
  };
  A.tileSize = function (id) { const cfg = tileCfg(), t = cfg.find(x => x.id === id); if (!t) return; t.size = t.size === 'small' ? 'wide' : t.size === 'wide' ? 'big' : 'small'; saveCfg(cfg); };
  A.tileHide = function (id) { const cfg = tileCfg(), t = cfg.find(x => x.id === id); if (!t) return; t.hide = true; saveCfg(cfg); };
  A.tileShow = function (id) { const cfg = tileCfg(), t = cfg.find(x => x.id === id); if (!t) return; t.hide = false; saveCfg(cfg); };
  const m0 = x => (x < 0 ? '-' : '') + App.S.fin.currency + App.fmt(Math.abs(x), 0);
  function tileInner(C, ag, id) {
    const td = C.al.toDate, plan = C.plan, al = C.al, t = C.ops.map[C.today];
    switch (id) {
      case 'weather': { const c = App.live && App.live.current; return '<div class="tv">' + (c && c.temp !== undefined ? Math.round(c.temp) + '\u00b0' + U.EMO(c.code) : (t ? Math.round(t.tMax) + '\u00b0' : '-')) + '</div><div class="ts">' + E(t ? t.phase : '') + '</div>'; }
      case 'pump': return '<div class="tv">' + (t && t.suggested !== null ? App.fmt(t.suggested, 1) + ' h' : '-') + '</div><div class="ts">pump today</div>';
      case 'cash': return '<div class="tv' + (td.cash < 0 ? ' neg' : '') + '">' + m0(td.cash) + '</div>';
      case 'net': return '<div class="tv' + (td.net < 0 ? ' neg' : '') + '">' + m0(td.net) + '</div>';
      case 'sales': return '<div class="tv">' + m0(td.inc) + '</div>';
      case 'harvest': return '<div class="tv">' + App.fmt(ag.harvest, 1) + ' kg</div>';
      case 'rain': return '<div class="tv">' + App.fmt(ag.rain, 0) + ' mm</div>';
      case 'health': return '<div class="tv">' + (al.score === null ? '-' : Math.round(al.score * 100) + '%') + '</div><div class="ts">' + E((al.label || '') + ' \u00b7 ' + (al.overall || '')) + '</div>';
      case 'calendar': return calHTML(C, C.today.slice(0, 7), false, true);
      case 'log': return '<div class="tv">' + ag.closed + '/' + ag.days + '</div><div class="ts">days closed</div>';
      case 'cashbook': return '<div class="tv">' + App.S.cashbook.filter(e => !e.deleted).length + '</div><div class="ts">entries</div>';
      case 'plan': return '<div class="tv' + (plan.totals.net < 0 ? ' neg' : '') + '">' + m0(plan.totals.net) + '</div><div class="ts">12-month plan</div>';
      case 'shares': return '<div class="tv">' + App.S.fin.shareholders.filter(s => s.name).length + '</div><div class="ts">shareholders</div>';
      case 'tasks': { const ts = FD.TASKS.filter(a => a[1] === 'Daily'), done = ts.filter(a => App.S.tasksDone[a[0] + '@' + C.today]).length; return '<div class="tv">' + done + '/' + ts.length + '</div><div class="ts">tasks today</div>'; }
      case 'review': return '<div class="tv">\uD83D\uDCCB</div>';
      case 'settings': return '<div class="tv">\u2699\uFE0F</div>';
    }
    return '';
  }
  function tileHTML(C, ag, t, edit, mgr) {
    const cat = TILES.find(c => c.id === t.id); if (!cat) return '';
    const cls = 'tile c-' + cat.color + ' s-' + (t.size || cat.size) + (t.id === 'calendar' ? ' tile-cal' : '');
    const inner = tileInner(C, ag, t.id);
    const lab = t.id === 'calendar' ? '' : '<div class="tlab">' + E(cat.name) + '</div>';
    if (edit) return '<div class="' + cls + '">' + inner + lab + '<div class="tedit"><button data-act="tileMove" data-arg="' + t.id + '|-1">\u25C0</button><button data-act="tileSize" data-arg="' + t.id + '">\u2921</button><button data-act="tileMove" data-arg="' + t.id + '|1">\u25B6</button><button data-act="tileHide" data-arg="' + t.id + '">\u2715</button></div></div>';
    let href = cat.href; if (!mgr && href.indexOf('#/review') === 0) href = '#/today';
    return '<a class="' + cls + '" href="' + href + '">' + inner + lab + '</a>';
  }
  function tileBoard(C) {
    const cfg = tileCfg(), ag = FE.aggregate(C.ops.list.filter(d => d.date <= C.today)), mgr = App.role === 'manager';
    const vis = cfg.filter(t => !t.hide && (mgr || !MGR[t.id])), hid = cfg.filter(t => t.hide && (mgr || !MGR[t.id]));
    let h = '<div class="row" style="margin:2px 0 8px"><h2 class="sp">' + (editTiles ? 'Edit tiles' : (mgr ? 'Dashboard' : 'Home')) + '</h2>'
      + (editTiles ? '<button class="btn sec sm" data-act="tileReset">Reset</button>' : '')
      + '<button class="btn ' + (editTiles ? '' : 'sec') + ' sm" data-act="tilesEdit">' + (editTiles ? 'Done' : '\u270E Tiles') + '</button></div>'
      + '<div class="tiles">' + vis.map(t => tileHTML(C, ag, t, editTiles, mgr)).join('') + '</div>';
    if (editTiles) h += '<p class="mut">\u25C0 \u25B6 move \u00b7 \u2921 size \u00b7 \u2715 hide \u00b7 Done auto-packs gaps</p>'
      + (hid.length ? '<div class="card"><h3>Hidden tiles</h3><div class="row">' + hid.map(t => { const c = TILES.find(y => y.id === t.id) || { name: t.id }; return '<button class="btn sec sm" data-act="tileShow" data-arg="' + t.id + '">+ ' + E(c.name) + '</button>'; }).join('') + '</div></div>' : '');
    return h;
  }
  const today0 = U.views.today;
  U.views.today = function (C) { return tileBoard(C) + today0(C); };
  const dash0 = U.views.dash;
  if (dash0) U.views.dash = function (C) { return tileBoard(C) + '<details class="card"><summary>Full dashboard details</summary>' + dash0(C) + '</details>'; };

  // ---------- settings section ----------
  function lockSection() {
    const S = App.S.settings, mh = mHash(), oh = oHash();
    return '<details class="card"><summary>Lock screen, passwords and wallpaper</summary>'
      + U.f('Ask for a password when the app opens', 'settings.lockOn', { type: 'bool' })
      + '<div class="grid g2">'
      + '<div class="field"><label>Manager password ' + (mh ? '(set)' : '(not set)') + '</label><div class="row"><input id="pw_m" type="password" placeholder="New manager password" autocomplete="new-password"><button class="btn sm" data-act="pwSet" data-arg="manager">Save</button></div></div>'
      + '<div class="field"><label>Operator password ' + (oh ? '(set)' : '(not set)') + '</label><div class="row"><input id="pw_o" type="password" placeholder="New operator password" autocomplete="new-password"><button class="btn sm" data-act="pwSet" data-arg="operator">Save</button></div></div></div>'
      + U.f('Lock screen wallpaper (image URL)', 'settings.wall', { ph: 'https://example.com/farm.jpg' })
      + U.f('Live wallpaper (mp4/webm video, gif, or page URL)', 'settings.wallLive', { ph: 'https://example.com/rain.mp4' })
      + (S.lockOn !== false ? '<div class="row"><button class="btn sec sm" data-act="lockNow">Lock now</button></div>' : '')
      + '<p class="mut">Passwords stay on this phone. Closing the tab or app locks it again. Some web pages refuse to be used as a live wallpaper; mp4/gif files always work.</p></details>';
  }
  A.pwSet = function (role) {
    const v = (document.getElementById(role === 'manager' ? 'pw_m' : 'pw_o').value || '').trim();
    if (v.length < 4) { App.toast('Use at least 4 characters'); return; }
    const h = App.hash(v);
    if (role === 'manager') { App.S.settings.pinHash = h; localStorage.setItem(MK, h); App.touchSection('settings'); App.save(); }
    else localStorage.setItem(OK, h);
    App.toast('Password saved'); U.render();
  };
  const set0 = U.views.settings;
  if (set0) U.views.settings = function (C) { return lockSection() + set0(C); };

  // ---------- wrap render ----------
  const render0 = U.render;
  U.render = function () {
    if (App.S && App.S.settings) {
      if (App.S.settings.lockOn === undefined) App.S.settings.lockOn = true;
      const mh = localStorage.getItem(MK);
      if (mh && !App.S.settings.pinHash) App.S.settings.pinHash = mh;
    }
    if (App.isLocked()) { U.lockScreen(); return; }
    render0();
  };
})(window);