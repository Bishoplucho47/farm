/* app-ui.js - shell, router, shared components and the operator screens */
(function (root) {
  'use strict';
  const App = root.App, FD = root.FarmData, FE = root.FarmEngine, E = App.esc;
  const U = App.ui = { actions: {}, views: {} };
  let C = null;                               // everything computed for the current render

  // ------------------------------------------------------------------ small components
  U.lamp = st => '<span class="tl" title="' + E(st || '') + '"><i class="r' + (st === 'RED' ? ' on' : '') + '"></i><i class="a' + (st === 'AMBER' ? ' on' : '') + '"></i><i class="g' + (st === 'GREEN' ? ' on' : '') + '"></i></span>';
  U.chip = (st, text) => '<span class="chip ' + E(st) + '">' + E(text || st) + '</span>';
  U.battery = (score, label) => {
    const p = score === null || score === undefined ? 0 : Math.round(score * 100), cls = score === null ? 'r' : score >= 0.7 ? 'g' : score >= 0.4 ? 'a' : 'r';
    return '<span class="battery" title="Business health"><span class="shell"><div class="fill ' + cls + '" style="width:' + p + '%"></div></span><span class="nub"></span></span><div style="font-size:.78rem;font-weight:700;margin-top:2px">' + (score === null ? 'NO DATA' : p + '% ' + E(label)) + '</div>';
  };
  U.kpi = (lab, val, note, o) => { o = o || {}; return '<div class="kpi' + (o.fc ? ' fc' : '') + (o.neg ? ' neg' : '') + '"><div class="lab"><span>' + E(lab) + '</span>' + (o.st ? U.lamp(o.st) : '') + '</div><div class="val">' + val + '</div><div class="note">' + E(note || '') + '</div></div>'; };
  U.f = function (label, path, o) {
    o = o || {}; const S = App.S, v = App.getPath(S, path); let type = o.type || 'text', val = (v === null || v === undefined) ? '' : v;
    if (type === 'pct' && val !== '') val = +(val * 100).toFixed(4);
    const attrs = ' data-path="' + E(path) + '" data-type="' + type + '"' + (o.ro ? ' readonly' : '') + (o.after ? ' data-after="' + o.after + '"' : '');
    let inp;
    if (o.options) inp = '<select' + attrs + '>' + (o.blank !== undefined ? '<option value="">' + E(o.blank) + '</option>' : '') + o.options.map(x => { const ov = typeof x === 'object' ? x.v : x, ol = typeof x === 'object' ? x.l : x; return '<option value="' + E(ov) + '"' + (String(ov) === String(val) ? ' selected' : '') + '>' + E(ol) + '</option>'; }).join('') + '</select>';
    else if (type === 'bool') inp = '<select' + attrs + '><option value="true"' + (v ? ' selected' : '') + '>Yes</option><option value="false"' + (!v ? ' selected' : '') + '>No</option></select>';
    else if (type === 'area') inp = '<textarea' + attrs + ' placeholder="' + E(o.ph || '') + '">' + E(val) + '</textarea>';
    else { const it = (type === 'num' || type === 'pct') ? 'number' : type === 'date' ? 'date' : type === 'month' ? 'month' : 'text'; inp = '<input type="' + it + '"' + ((type === 'num' || type === 'pct') ? ' step="any" inputmode="decimal"' : '') + attrs + ' value="' + E(val) + '" placeholder="' + E(o.ph || '') + '">'; }
    return '<div class="field"><label>' + E(label) + '</label>' + inp + (o.hint ? '<small class="mut">' + E(o.hint) + '</small>' : '') + '</div>';
  };
  U.seg = (path, opts, cur) => '<div class="seg">' + opts.map(o => '<button type="button" class="' + (o.cls || '') + (cur === o.v ? ' on' : '') + '" data-act="setv" data-path="' + E(path) + '" data-v="' + E(o.v) + '">' + E(o.l) + '</button>').join('') + '</div>';
  U.tabs = (base, items, cur) => '<div class="tabs">' + items.map(i => '<a href="#/' + base + '/' + i[0] + '" class="' + (i[0] === cur ? 'on' : '') + '">' + E(i[1]) + '</a>').join('') + '</div>';
  U.modal = html => { document.getElementById('modal').innerHTML = html ? '<div class="modal" data-act="closeModalBg"><div class="sheet">' + html + '</div></div>' : ''; };

  // small masked password box (replaces the Android system prompt, which showed typed text on a wide white bar)
  U.askSecret = function (title, cb) {
    U.modal('<form class="pinbox" autocomplete="off"><label for="pin_in">' + E(title) + '</label>'
      + '<input id="pin_in" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">'
      + '<div class="pinerr" id="pin_err" style="color:#b3261e;font-size:13px;min-height:16px"></div><div class="row"><button type="submit" id="pin_ok" class="btn sp">OK</button><button type="button" class="btn sec" id="pin_x">Cancel</button></div></form>');
    const m = document.querySelector('#modal .modal'), f = document.querySelector('#modal .pinbox'), i = document.getElementById('pin_in');
    if (!m || !f) return;
    m.classList.add('pin');
    let busy = false;
    const submit = ev => {
      if (ev) ev.preventDefault();
      if (busy) return; busy = true; setTimeout(() => { busy = false; }, 400);
      let r;
      try { r = cb(i.value); } catch (e) { r = 'Something went wrong'; }
      if (typeof r === 'string') { document.getElementById('pin_err').textContent = r; i.value = ''; i.focus(); App.toast(r); } else U.modal('');
    };
    f.addEventListener('submit', submit);
    document.getElementById('pin_ok').addEventListener('click', submit);
    document.getElementById('pin_x').addEventListener('click', () => U.modal(''));
    setTimeout(() => i.focus(), 50);
  };

  // ------------------------------------------------------------------ SVG charts (no libraries, work offline)
  U.chart = function (labels, series, o) {
    o = o || {}; const W = 640, H = o.h || 220, L = 46, R = 8, T = 10, B = 28, n = labels.length; if (!n) return '';
    const vals = [].concat.apply([], series.map(s => s.vals.filter(v => v !== null && v !== undefined && !isNaN(v))));
    let mx = Math.max.apply(null, vals.concat([0])), mn = Math.min.apply(null, vals.concat([0])); if (mx === mn) mx = mn + 1;
    const pw = W - L - R, ph = H - T - B, y = v => T + ph - (v - mn) / (mx - mn) * ph, x0 = i => L + (i + 0.5) * pw / n;
    let g = '', i;
    for (i = 0; i <= 4; i++) { const v = mn + (mx - mn) * i / 4, yy = y(v); g += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy + '" y2="' + yy + '"/><text x="' + (L - 4) + '" y="' + (yy + 3) + '" text-anchor="end">' + (Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : v.toFixed(Math.abs(v) < 10 ? 1 : 0)) + '</text>'; }
    const step = n > 16 ? Math.ceil(n / 12) : 1;
    labels.forEach((l, j) => { if (j % step === 0) g += '<text x="' + x0(j) + '" y="' + (H - 8) + '" text-anchor="middle">' + E(l) + '</text>'; });
    if (o.type === 'line') {
      series.forEach(s => { let d = '', started = false; s.vals.forEach((v, j) => { if (v === null || v === undefined || isNaN(v)) { started = false; return; } d += (started ? 'L' : 'M') + x0(j).toFixed(1) + ' ' + y(v).toFixed(1); started = true; }); g += '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2.5"/>'; });
    } else {
      const k = series.length, bw = Math.max(3, Math.min(26, pw / n / (k + 0.6)));
      series.forEach((s, si) => s.vals.forEach((v, j) => { if (v === null || v === undefined || isNaN(v)) return; const xx = x0(j) - bw * k / 2 + si * bw, y1 = y(Math.max(v, 0)), y2 = y(Math.min(v, 0)); g += '<rect x="' + xx.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + (bw - 1).toFixed(1) + '" height="' + Math.max(1, y2 - y1).toFixed(1) + '" rx="2" fill="' + s.color + '"/>'; }));
    }
    g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(0) + '" y2="' + y(0) + '" stroke="var(--mut)" stroke-width="1"/>';
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img">' + g + '</svg><div class="legend">' + series.map(s => '<span><i style="background:' + s.color + '"></i>' + E(s.name) + '</span>').join('') + '</div>';
  };

  // ------------------------------------------------------------------ weather helpers
  const EMO = c => c === null || c === undefined ? '' : c === 0 ? '\u2600\ufe0f' : c <= 2 ? '\u26c5' : c <= 48 ? '\u2601\ufe0f' : c <= 67 ? '\ud83c\udf27\ufe0f' : c <= 77 ? '\u2601\ufe0f' : c <= 86 ? '\ud83c\udf26\ufe0f' : '\u26c8\ufe0f';
  U.EMO = EMO;
  U.weatherStrip = function (C) {
    const L = App.live; if (!L || !L.daily) return '<p class="mut">Live weather is not available yet.' + (L && L.err ? ' (' + E(L.err) + ')' : '') + '</p>';
    const days = Object.keys(L.daily).filter(d => d >= C.today).sort().slice(0, 8);
    return '<div class="days">' + days.map(d => { const w = L.daily[d]; return '<div class="dcell' + (d === C.today ? ' td' : '') + '"><b>' + E(d === C.today ? 'Today' : App.dateLabel(d)) + '</b><div class="em">' + EMO(w.code) + '</div>' + Math.round(w.tMax) + '\u00b0 / ' + Math.round(w.tMin) + '\u00b0<br><small>' + (w.pop !== null && w.pop !== undefined ? w.pop + '% rain' : (w.rain !== null ? Math.round(w.rain) + ' mm' : '')) + '</small></div>'; }).join('') + '</div>';
  };

  // ------------------------------------------------------------------ cashbook modal (used by operators and managers)
  // day / month / year dropdowns: reliable on every Android WebView, any past or future date
  U.dateSelects = function (value) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '') || /^(\d{4})-(\d{2})-(\d{2})$/.exec(App.today()), y0 = +m[1], now = +App.today().slice(0, 4);
    const opt = (v, t, sel) => '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + t + '</option>';
    const mons = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    let ds = '', ms = '', ys = '';
    for (let i = 1; i <= 31; i++) ds += opt(i, i, i === +m[3]);
    mons.forEach((n, i) => { ms += opt(i + 1, n, i + 1 === +m[2]); });
    for (let y = Math.min(y0, now - 10); y <= Math.max(y0, now + 2); y++) ys += opt(y, y, y === y0);
    return '<div style="display:grid;grid-template-columns:1fr 1.3fr 1.2fr;gap:8px"><select id="cb_d" data-act="cbdate" aria-label="Day">' + ds + '</select><select id="cb_m" data-act="cbdate" aria-label="Month">' + ms + '</select><select id="cb_y" data-act="cbdate" aria-label="Year">' + ys + '</select></div>'
      + '<input type="hidden" id="cb_date" value="' + E(m[0]) + '">';
  };
  U.actions.cbdate = function () {
    const v = i => +document.getElementById(i).value, y = v('cb_y'), mo = v('cb_m'), last = new Date(y, mo, 0).getDate(), d = Math.min(v('cb_d'), last);
    document.getElementById('cb_d').value = d;
    document.getElementById('cb_date').value = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };
  U.cashModal = function (id) {
    const S = App.S, cats = FE.categories(S.fin), e = id ? S.cashbook.find(x => x.id === id) : null;
    const opts = ['<optgroup label="Money in">'].concat(cats.inList.map(c => '<option>' + E(c) + '</option>'), ['</optgroup><optgroup label="Money out">'], cats.outList.map(c => '<option>' + E(c) + '</option>'), ['</optgroup>']).join('');
    const d = e || { date: App.today(), desc: '', category: '', shareholder: '', qty: 1, unit: '' };
    const preset = U.presetCat || ''; U.presetCat = '';
    U.modal('<h2>' + (e ? 'Edit entry' : 'New entry') + '</h2>'
      + '<div class="field"><label>Date</label>' + U.dateSelects(d.date) + '</div>'
      + '<div class="field"><label>Category</label><select id="cb_cat" data-act="cbcat"><option value="">Pick one...</option>' + opts + '</select></div>'
      + '<div class="field"><label>What was it?</label><input id="cb_desc" value="' + E(d.desc) + '" placeholder="e.g. Pesticide, 20 kg sold to buyer"></div>'
      + '<div class="grid g2"><div class="field"><label>Quantity (blank = 1)</label><input id="cb_qty" type="number" step="any" inputmode="decimal" value="' + E(d.qty === null ? '' : d.qty) + '"></div>'
      + '<div class="field"><label>Cost / price per unit (' + E(S.fin.currency) + ')</label><input id="cb_unit" type="number" step="any" inputmode="decimal" value="' + E(d.unit === null ? '' : d.unit) + '"></div></div>'
      + '<div class="field" id="cb_shwrap" style="display:none"><label>Shareholder</label><select id="cb_sh"><option value="">Pick...</option>' + S.fin.shareholders.filter(s => s.name).map(s => '<option' + (s.name === d.shareholder ? ' selected' : '') + '>' + E(s.name) + '</option>').join('') + '</select></div>'
      + '<p id="cb_amt" class="mut"></p><div class="row"><button class="btn sp" data-act="cbsave" data-id="' + E(id || '') + '">Save</button>' + (e ? '<button class="btn warn" data-act="cbdel" data-id="' + E(id) + '">Delete</button>' : '') + '<button class="btn sec" data-act="closeModal">Cancel</button></div>');
    const sel = document.getElementById('cb_cat'); sel.value = d.category || preset; U.actions.cbcat(null, sel);
    ['cb_qty', 'cb_unit'].forEach(i => document.getElementById(i).addEventListener('input', () => U.actions.cbcat(null, document.getElementById('cb_cat'))));
  };
  U.actions.cbcat = function (arg, el) {
    const cat = el.value, wrap = document.getElementById('cb_shwrap'); if (wrap) wrap.style.display = (cat === 'Capital injection' || cat === 'Shareholder payout') ? '' : 'none';
    const q = document.getElementById('cb_qty').value, u = document.getElementById('cb_unit').value, amt = (q === '' ? 1 : +q) * (+u || 0);
    const dir = FE.categories(App.S.fin).inList.includes(cat) ? 'Money in' : FE.categories(App.S.fin).outList.includes(cat) ? 'Money out' : '';
    document.getElementById('cb_amt').textContent = u === '' ? '' : 'Amount: ' + App.fmt(amt) + (dir ? ' (' + dir + ')' : '');
  };
  U.actions.cbsave = function (id) {
    const S = App.S, g = i => document.getElementById(i).value, cat = g('cb_cat');
    if (!cat) { App.toast('Pick a category'); return; } if (g('cb_unit') === '') { App.toast('Enter the cost or price per unit'); return; }
    if ((cat === 'Capital injection' || cat === 'Shareholder payout') && !g('cb_sh')) { App.toast('Pick the shareholder'); return; }
    const rec = { date: g('cb_date'), desc: g('cb_desc'), category: cat, shareholder: (cat === 'Capital injection' || cat === 'Shareholder payout') ? g('cb_sh') : '', qty: g('cb_qty') === '' ? 1 : +g('cb_qty'), unit: +g('cb_unit') };
    if (id) Object.assign(S.cashbook.find(e => e.id === id), rec, { u: Date.now() }); else S.cashbook.push(Object.assign({ id: FD.uid(), u: Date.now() }, rec));
    App.save(); U.modal(''); App.toast('Saved'); U.render();
  };
  U.actions.cbdel = function (id) { const e = App.S.cashbook.find(x => x.id === id); if (e && confirm('Delete this entry?')) { e.deleted = true; e.u = Date.now(); App.save(); U.modal(''); U.render(); } };
  U.actions.closeModal = () => U.modal('');
  U.actions.drawer = (a, el) => { App.drawer = el.value; U.render(); };
  U.actions.closeModalBg = (a, el, ev) => { if (ev.target === el) U.modal(''); };
  U.actions.addEntry = arg => { U.presetCat = arg || ''; U.cashModal(null); };
  U.actions.editEntry = id => U.cashModal(id);

  // ------------------------------------------------------------------ the day form (Today and past days)
  U.dayForm = function (C, date) {
    const S = App.S, o = C.ops.map[date]; if (!o) return '<div class="card">That day is outside the season window.</div>'; const rec = S.days[date] || {}, P = 'days.' + date + '.', isToday = date === C.today, sug = o.suggested;
    const live = App.live && App.live.daily && App.live.daily[date], autoW = live ? FE.weatherFromCode(live.code) : '';
    const cls = /^HEAT/.test(o.says) ? 'heat' : /^HEAVY/.test(o.says) ? 'heavy' : /^DISEASE/.test(o.says) ? 'disease' : /^PLAN/.test(o.says) ? 'plan' : '';
    const wopts = S.ops.weatherMap.map(w => w.name);
    const t = S.ops.pumps[0];
    let h = '';
    h += '<div class="card"><div class="row"><h2 class="sp">' + (isToday ? 'Today' : E(App.dateLabel(date))) + ' &middot; ' + E(o.phase) + '</h2>' + U.chip(o.check === 'Done' ? 'GREEN' : 'AMBER', o.check || '') + '</div>';
    if (o.says) h += '<div class="say ' + cls + '">' + E(o.says) + '</div>';
    h += '<div class="grid g4"><div><small class="mut">Suggested pump hours</small><div class="kpi" style="padding:6px 10px"><div class="val">' + (sug === null ? '-' : App.fmt(sug, 1)) + '</div></div></div>'
      + '<div><small class="mut">Water (m&sup3;)</small><div class="kpi" style="padding:6px 10px"><div class="val">' + (sug === null ? '-' : App.fmt(sug * S.ops.pumps[0].flow, 0)) + '</div></div></div>'
      + '<div><small class="mut">Electricity (kWh)</small><div class="kpi" style="padding:6px 10px"><div class="val">' + (sug === null ? '-' : App.fmt(sug * (t.type === 'Electric' ? t.kw : 0), 1)) + '</div></div></div>'
      + '<div><small class="mut">Rain / max temp (' + E(o.rainSrc || 'none') + ')</small><div class="kpi" style="padding:6px 10px"><div class="val">' + (o.rain === null ? '-' : App.fmt(o.rain, 1) + ' mm') + ' &middot; ' + Math.round(o.tMax) + '&deg;</div></div></div></div></div>';
    h += '<div class="card"><h3>Fill this in (about a minute)</h3>'
      + U.f('Weather' + (autoW ? ' (auto: ' + autoW + ')' : ''), P + 'weather', { options: wopts, blank: autoW ? 'Use auto: ' + autoW : 'Pick the weather' })
      + '<div class="field"><label>Irrigation done as suggested' + (sug !== null ? ' (' + App.fmt(sug, 1) + ' pump hours)' : '') + '?</label>' + U.seg(P + 'irrigated', [{ v: 'Yes', l: 'Yes' }, { v: 'No', l: 'No', cls: 'no' }], rec.irrigated || '') + '</div>'
      + '<div class="grid g2">' + U.f('Pump hours (only if different)', P + 'pumpHours', { type: 'num', ph: 'e.g. 2' }) + U.f('Harvest today (kg)', P + 'harvest', { type: 'num' }) + '</div>'
      + U.f('Notes / problems', P + 'notes', { type: 'area', ph: 'Anything unusual? Pests, leaks, damage...' })
      + '<details><summary>More details (optional)</summary>'
      + '<div class="grid g2">' + U.f('Rain gauge (mm) - if you have one', P + 'rain', { type: 'num' }) + U.f('Workers (usual: ' + S.ops.labour.workers + ')', P + 'workers', { type: 'num' })
      + U.f('Pests / disease seen', P + 'scouting', { options: ['None', 'Low', 'Medium', 'High'], blank: 'Not checked' }) + U.f('Block', P + 'block', { options: S.ops.blocks.map(b => b.name).filter(Boolean), blank: 'All' })
      + U.f('Max temp measured (C)', P + 'tMax', { type: 'num' }) + U.f('Min temp measured (C)', P + 'tMin', { type: 'num' }) + U.f('Humidity (%)', P + 'humidity', { type: 'num' }) + U.f('Pump 2 hours', P + 'pump2', { type: 'num' })
      + U.f('Fertiliser / fertigation', P + 'fert') + U.f('Spray (product, dose)', P + 'spray') + U.f('Field work done', P + 'work') + U.f('Hours per worker (usual: ' + S.ops.labour.hours + ')', P + 'hoursPerWorker', { type: 'num' }) + '</div></details>'
      + '<div class="field"><label>Your initials (closes the day)</label><div class="row"><input data-path="' + P + 'initials" data-type="text" value="' + E(rec.initials || '') + '" maxlength="6" style="max-width:130px"><button class="btn sp" data-act="closeDay" data-date="' + date + '">' + (rec.initials ? 'Day closed \u2713' : 'Close the day') + '</button></div></div></div>';
    // today's tasks
    const tasks = FD.TASKS.filter(x => x[1] === 'Daily');
    h += '<div class="card"><h3>Daily checklist</h3>' + tasks.map(t => { const k = t[0] + '@' + date; return '<label class="row" style="padding:6px 0"><input type="checkbox" style="width:24px;min-height:24px" data-act="tick" data-k="' + k + '"' + (S.tasksDone[k] ? ' checked' : '') + '><span class="sp">' + E(t[2]) + '</span></label>'; }).join('') + '</div>';
    return h;
  };
  U.actions.closeDay = function (date) {
    const S = App.S; S.days[date] = S.days[date] || {}; const r = S.days[date];
    const inp = document.querySelector('input[data-path="days.' + date + '.initials"]'); const v = (inp && inp.value || r.initials || '').trim();
    if (!v) { App.toast('Type your initials first'); return; } r.initials = v; r.u = Date.now(); App.save(); App.toast('Day closed. Thank you!'); U.render();
  };
  U.actions.tick = function (k, el) { const S = App.S; if (el.checked) S.tasksDone[k] = true; else delete S.tasksDone[k]; App.save(); };

  // ------------------------------------------------------------------ operator views
  U.views.today = function (C) { return U.heroToday(C) + U.dayForm(C, C.today); };
  U.heroToday = function (C) {
    const S = App.S, L = App.live, cur = L && L.current, td = L && L.daily && L.daily[C.today], o = C.ops.map[C.today] || { phase: FE.normalFor(S.ops, C.today).phase };
    let h = '<div class="hero"><div class="batt">' + (App.role === 'manager' ? U.battery(C.al.score, C.al.label) : '') + '</div>';
    if (cur && cur.temp !== undefined) h += '<div class="big">' + Math.round(cur.temp) + '&deg;C ' + EMO(cur.code) + '</div><div class="sub">' + E(FE.weatherFromCode(cur.code)) + (cur.rh !== undefined ? ' &middot; humidity ' + Math.round(cur.rh) + '%' : '') + ' &middot; ' + E(S.settings.location) + '</div>';
    else h += '<div class="big">' + E(S.settings.location || '') + '</div><div class="sub">' + (L && L.err ? 'Weather offline' : 'Loading weather...') + '</div>';
    if (td) h += '<div class="sub" style="margin-top:6px">Today: high ' + Math.round(td.tMax) + '&deg;, low ' + Math.round(td.tMin) + '&deg;, rain ' + (td.rain !== null ? App.fmt(td.rain, 1) + ' mm' : '-') + (td.pop !== null && td.pop !== undefined ? ' (' + td.pop + '% chance)' : '') + ' &middot; crop water use ' + (td.et0 !== null ? App.fmt(td.et0 * S.ops.kc, 1) + ' mm' : '-') + '</div>';
    h += '<div class="sub" style="margin-top:4px">' + E(o.phase) + ' &middot; ' + E(FE.normalFor(S.ops, C.today).focus) + '</div></div>';
    return h + '<div class="card"><h3>Next 8 days</h3>' + U.weatherStrip(C) + '<small class="mut">Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>. Updates every 30 minutes while you are online.</small></div>';
  };
  U.views.day = function (C, date) { return '<p><a href="#/log">&larr; All days</a></p>' + U.dayForm(C, date); };
  U.views.log = function (C) {
    const list = C.ops.list.filter(d => d.date <= C.today).reverse().slice(0, 60);
    const ag = FE.aggregate(C.ops.list.filter(d => d.date <= C.today));
    let h = '<div class="grid g4">' + U.kpi('Days closed', ag.closed + ' / ' + ag.days, 'this season') + U.kpi('Water used', App.fmt(ag.water, 0) + ' m\u00b3', App.fmt(ag.applied, 0) + ' mm applied') + U.kpi('Electricity', App.fmt(ag.kwh, 1) + ' kWh', App.fmt(ag.cost, 0) + ' ' + App.S.ops.currency) + U.kpi('Harvest', App.fmt(ag.harvest, 1) + ' kg', 'closed days only') + '</div>';
    h += '<div class="card"><div class="row"><h2 class="sp">Daily log</h2><button class="btn sec sm" data-act="exportDays">Export CSV</button></div><div class="scroll"><table class="t"><tr><th>Day</th><th>Status</th><th>Rain</th><th>Pump h</th><th>Water m\u00b3</th><th>kWh</th><th>Harvest kg</th></tr>'
      + list.map(d => '<tr style="cursor:pointer" data-act="goday" data-d="' + d.date + '"><td>' + E(App.dateLabel(d.date)) + '</td><td>' + U.chip(d.check === 'Done' ? 'GREEN' : 'AMBER', d.check === 'Done' ? 'Done' : 'To do') + '</td><td>' + (d.rain === null ? '-' : App.fmt(d.rain, 1)) + '</td><td>' + (d.water === null ? '-' : App.fmt(d.h1 + d.h2, 1)) + '</td><td>' + (d.water === null ? '-' : App.fmt(d.water, 0)) + '</td><td>' + (d.kwh === null ? '-' : App.fmt(d.kwh, 1)) + '</td><td>' + (d.harvest ? App.fmt(d.harvest, 1) : '-') + '</td></tr>').join('') + '</table></div><small class="mut">Tap a day to open or fix it. Totals count only days closed with initials.</small></div>';
    return h;
  };
  U.actions.goday = d => { location.hash = '#/day/' + d; };
  U.actions.exportDays = () => App.exportDaysCsv();
  U.views.money = function (C, sub) {
    if (App.role === 'manager' && U.views.moneyManager) return U.views.moneyManager(C, sub);
    const lines = App.S.cashbook.filter(e => !e.deleted).sort((a, b) => (b.date || '9999').localeCompare(a.date || '9999')).slice(0, 25);
    return '<div class="card"><h2>Record money</h2><div class="grid g2"><button class="btn big" data-act="addEntry" data-arg="Field costs">- Expense</button><button class="btn big sec" data-act="addEntry" data-arg="' + E(FE.categories(App.S.fin).crop.filter(Boolean)[0] || 'Other income') + '">+ Sale</button></div></div>'
      + '<div class="card"><h3>Recent entries</h3>' + (lines.length ? lines.map(e => { const dir = FE.categories(App.S.fin).inList.includes(e.category) ? 1 : -1; return '<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line);cursor:pointer" data-act="editEntry" data-arg="' + e.id + '"><div class="sp"><b>' + E(e.desc || e.category) + '</b><br><small class="mut">' + E(e.date ? App.dateLabel(e.date) : 'NO DATE - tap to fix') + ' &middot; ' + E(e.category) + '</small></div><b class="' + (dir < 0 ? 'neg' : '') + '">' + (dir < 0 ? '-' : '+') + App.fmt(FE.entryAmt(e)) + '</b></div>'; }).join('') : '<p class="mut">Nothing recorded yet.</p>') + '</div>';
  };
  U.views.tasks = function (C) {
    const S = App.S, ph = FD.PLAYBOOK.find(p => p.phase === FE.normalFor(S.ops, C.today).phase) || FD.PLAYBOOK[0];
    const ws = FE.weekStart(C.today), mk = C.today.slice(0, 7);
    const list = (freq, key) => FD.TASKS.filter(t => t[1] === freq).map(t => { const k = t[0] + '@' + key; return '<label class="row" style="padding:6px 0"><input type="checkbox" style="width:24px;min-height:24px" data-act="tick" data-k="' + k + '"' + (S.tasksDone[k] ? ' checked' : '') + '><span class="sp">' + E(t[2]) + ' <small class="mut">(' + E(t[3]) + ')</small></span></label>'; }).join('');
    return '<div class="card"><h2>' + E(ph.phase) + '</h2><p class="mut">' + E(ph.line) + '</p><h3>Daily focus</h3><p>' + E(ph.daily) + '</p><h3>This week</h3><p>' + E(ph.weekly) + '</p><h3>This month</h3><p>' + E(ph.monthly) + '</p><h3>Watch out for</h3><p>' + E(ph.watch) + '</p></div>'
      + '<div class="card"><h2>Today</h2>' + list('Daily', C.today) + '</div><div class="card"><h2>This week</h2>' + list('Weekly', ws) + '</div><div class="card"><h2>This month</h2>' + list('Monthly', mk) + '</div>';
  };

  // ------------------------------------------------------------------ shell, router and events
  const NAV = { operator: [['today', '\u2600\ufe0f', 'Today'], ['log', '\ud83d\udcd2', 'Log'], ['money', '\ud83d\udcb0', 'Money'], ['tasks', '\u2705', 'Tasks'], ['app', '\ud83c\udfa8', 'App settings']],
                manager: [['dash', '\ud83d\udcca', 'Dashboard'], ['today', '\u2600\ufe0f', 'Today'], ['log', '\ud83d\udcd2', 'Log'], ['money', '\ud83d\udcb0', 'Money'], ['review', '\ud83d\udccb', 'Review'], ['settings', '\u2699\ufe0f', 'Farm settings'], ['app', '\ud83c\udfa8', 'App settings']] };
  let filePicking = false;
  function route() { const p = (location.hash || '').replace(/^#\/?/, '').split('/'); return { name: p[0] || '', sub: p[1] || '', arg: p[2] || '' }; }
  U.render = function () {
    const app = document.getElementById('app'); if (!App.S || filePicking) return;
    const y = window.scrollY, r = route(); C = App.calc(); App.C = C;
    const role = App.role, nav = NAV[role]; let name = r.name;
    if (!name || !nav.some(n => n[0] === name) && name !== 'day' && name !== 'log' && name !== 'health') name = nav[0][0];
    let body = '';
    try {
      if (name === 'day') body = U.views.day(C, r.sub || C.today);
      else if (U.views[name]) body = U.views[name](C, r.sub, r.arg);
    } catch (e) { body = '<div class="banner err">Something went wrong showing this page: ' + E(e.message) + '. Your data is safe. Try another page or reload.</div>'; console.error(e); }
    const sync = App.syncState, g = App.S.settings.gist;
    const issues = C.al.nodata ? 0 : 0;
    const prevOpen = {}; Array.prototype.forEach.call(document.querySelectorAll ? document.querySelectorAll('details') : [], d => { const s = d.querySelector('summary'); if (s) prevOpen[s.textContent] = d.open; });
    const live = !!(App.live && App.live.ok), dot = g.token && (sync.status === 'error' || sync.status === 'busy') ? sync.status : (live ? 'ok' : '');
    const dotTip = (live ? 'Live weather on' : 'Offline mode') + (g.token ? ' - ' + (sync.msg || 'Sync ready') : '');
    app.innerHTML = '<header class="top"><span class="syncdot ' + dot + '" role="img" title="' + E(dotTip) + '" aria-label="' + E(dotTip) + '"></span>'
      + '<button class="rolebtn" data-act="switchRole" aria-label="Switch role">' + (role === 'manager' ? 'Manager' : 'Operator') + ' \u21c5</button></header>'
      + '<nav class="bar">' + nav.map(n => '<a href="#/' + n[0] + '" class="' + (n[0] === name ? 'on' : '') + '"><span class="ic">' + n[1] + '</span>' + n[2] + '</a>').join('') + '</nav>'
      + '<main>' + (C.today < App.S.ops.seasonStart ? '<div class="banner">The season starts on ' + E(App.dateLabel(App.S.ops.seasonStart)) + '. Set the start date in Settings if this is wrong.</div>' : '') + body + '</main><div id="modal"></div>';
    Array.prototype.forEach.call(document.querySelectorAll ? document.querySelectorAll('details') : [], d => { const s = d.querySelector('summary'); if (s && s.textContent in prevOpen) d.open = prevOpen[s.textContent]; });
    window.scrollTo(0, y);
  };
  // after typing in a form, redraw only once the person has stopped editing (so the next field keeps focus)
  let soonTimer = null;
  U.renderSoon = function () {
    clearTimeout(soonTimer);
    soonTimer = setTimeout(function again() { const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) { soonTimer = setTimeout(again, 700); return; } U.render(); }, 450);
  };
  U.welcome = function () {
    if (navigator.userAgent.indexOf('FarmManagerAndroid/') >= 0 && !App.androidBackupReady) {
      document.getElementById('app').innerHTML = '<div class="welcome"><div class="card"><h1>Farm Manager</h1>'
        + (App.androidBackupUnavailable ? '<p>Could not check for an Android backup. Restart the app, or continue without automatic backup.</p><button class="btn sec big" data-act="androidBackupSkip">Continue without backup</button>'
          : '<p>Checking for an Android backup...</p>') + '</div></div>';
      return;
    }
    document.getElementById('app').innerHTML = '<div class="welcome"><div class="card"><h1>\ud83c\udf36\ufe0f Farm Manager</h1><p>Daily, weekly and monthly farm operations, water and power, cashbook, plan and shareholders, tuned to Bagamoyo\'s climate.</p>'
      + (FD.hasSeed() ? '<button class="btn big" data-act="startUser">Use my farm data (from my spreadsheet)</button><p></p>' : '') + '<label class="btn big" style="cursor:pointer">Load my farm data file (my-farm-data.json)<input type="file" accept=".json,application/json" style="display:none" data-act="restoreFile"></label><p></p><button class="btn big sec" data-act="startBlank">Start with a blank farm</button><p></p>'
      
      + (App.androidBackupData ? '<p><button class="btn sec big" data-act="androidRestore">Restore Android backup</button></p>' : '')
      + '<p class="mut" style="margin-top:14px">Everything is stored on this phone. Back up and sync from Settings.</p></div></div>';
  };
  document.addEventListener('click', function (ev) {
    if (ev.target && ev.target.matches && ev.target.matches('input[type="file"]')) filePicking = true;
  }, true);
  document.addEventListener('cancel', function (ev) {
    if (ev.target && ev.target.type === 'file') filePicking = false;
  }, true);
  window.addEventListener('focus', function () {
    if (filePicking) setTimeout(function () { filePicking = false; }, 2000);
  });
  document.addEventListener('click', function (ev) {
    const el = ev.target.closest('[data-act]'); if (!el) return; const act = el.dataset.act, a = U.actions[act];
    if (/^(SELECT|INPUT|TEXTAREA|OPTION)$/.test(el.tagName)) return;
    if (a) { if (el.tagName !== 'LABEL') ev.preventDefault(); a(el.dataset.arg || el.dataset.id || el.dataset.d || el.dataset.date || el.dataset.k, el, ev); }
  });
  document.addEventListener('change', function (ev) {
    const el = ev.target;
    if (el.type === 'file') filePicking = false;
    if (el.dataset && el.dataset.act && (el.type === 'checkbox' || el.tagName === 'SELECT' || el.type === 'file') && U.actions[el.dataset.act]) return U.actions[el.dataset.act](el.dataset.arg || el.dataset.k, el);
    if (!el.dataset || !el.dataset.path) return;
    const t = el.dataset.type; let v = el.value;
    if (t === 'num') v = v === '' ? null : +v; else if (t === 'pct') v = v === '' ? null : +v / 100; else if (t === 'bool') v = v === 'true';
    const S = App.S, p = el.dataset.path; App.setPath(S, p, v);
    const k = p.split('.');
    if (k[0] === 'days' || k[0] === 'weekly' || k[0] === 'monthly') S[k[0]][k[1]].u = Date.now(); else if (S[k[0]] && typeof S[k[0]] === 'object' && !Array.isArray(S[k[0]])) S[k[0]]._u = Date.now();
    App.save(); U.renderSoon();
  });
  U.actions.setv = function (v, el) { const p = el.dataset.path, S = App.S; App.setPath(S, p, el.dataset.v); const k = p.split('.'); if (k[0] === 'days') { S.days[k[1]].u = Date.now(); } App.save(); U.render(); };
  U.actions.startUser = () => { App.start('user'); boot(); };
  U.actions.startBlank = () => { App.start('blank'); boot(); };
  U.actions.androidBackupSkip = () => {
    if (!confirm('Continue without checking for an Android backup? Automatic backup will be disabled for this session.')) return;
    App.androidBackupDisabled = true; App.androidBackupReady = true; U.welcome();
  };
  U.actions.restoreFile = function (a, el) { const f = el.files[0]; if (!f) return; f.text().then(t => { try { App.importJson(t); boot(); } catch (e) { App.toast(e.message); } }); };
  U.actions.switchRole = function () {
    const S = App.S, to = App.role === 'manager' ? 'operator' : 'manager';
    const go = () => { App.setRole(to); location.hash = '#/' + NAV[to][0][0]; U.render(); };
    if (to === 'manager' && S.settings.pinHash) { U.askSecret('Manager password', p => { if (App.hash(p) !== S.settings.pinHash) return 'Wrong password'; go(); }); return; }
    go();
  };
  window.addEventListener('hashchange', () => U.render());
  App.on(() => { if (!document.querySelector('.modal') && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) U.render(); });

  function boot() {
    if (!App.S) { U.welcome(); return; }
    U.render(); App.fetchWeather(); App.fetchFx(); if (App.fetchPrices) App.fetchPrices();
    clearInterval(U._iv); U._iv = setInterval(() => { App.fetchWeather(); App.fetchFx(); if (App.fetchPrices) App.fetchPrices(); }, 5 * 60 * 1000);
    if (!U._visibilityHandler) {
      U._visibilityHandler = () => { if (!document.hidden && App.S) { App.fetchWeather(); App.fetchFx(); if (App.fetchPrices) App.fetchPrices(); U.render(); } };
      document.addEventListener('visibilitychange', U._visibilityHandler);
    }
    if (App.S.settings.gist.auto && App.S.settings.gist.token) App.syncNow();
  }
  U.boot = boot;
  window.addEventListener('DOMContentLoaded', function () {
    App.init(); boot();
    if (navigator.userAgent.indexOf('FarmManagerAndroid/') >= 0) setTimeout(function () {
      if (!App.androidBackupReady) {
        App.androidBackupUnavailable = true;
        if (!App.S) U.welcome(); else App.toast('Android backup is unavailable');
      }
    }, 10000);
  });
})(window);
