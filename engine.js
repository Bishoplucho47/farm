/* engine.js - all the calculations. No DOM: it runs in the browser and in Node tests. */
(function (root) {
  'use strict';
  const FD = root.FarmData || {};
  // ------------------------------------------------------------------ helpers
  const pad = n => String(n).padStart(2, '0');
  const num = v => (v === null || v === undefined || v === '' || isNaN(+v)) ? 0 : +v;
  const has = v => !(v === null || v === undefined || v === '');
  const round6 = x => Math.round(x * 1e6) / 1e6;
  const sum = a => a.reduce((s, x) => s + x, 0);
  function toISO(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function parseISO(s) { const p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function addDays(s, n) { const d = parseISO(s); d.setUTCDate(d.getUTCDate() + n); return toISO(d); }
  function diffDays(a, b) { return Math.round((parseISO(a) - parseISO(b)) / 86400000); }
  function monthOf(s) { return parseISO(s).getUTCMonth() + 1; }
  function daysInMonth(s) { const d = parseISO(s); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); }
  function dow(s) { const d = parseISO(s).getUTCDay(); return d === 0 ? 7 : d; }           // Mon=1 .. Sun=7
  function todayISO() { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function monthIndex(startMonth, iso) {                                                    // plan month number (1 = start month)
    const sp = startMonth.split('-').map(Number); const d = parseISO(iso);
    return (d.getUTCFullYear() - sp[0]) * 12 + (d.getUTCMonth() + 1) - sp[1] + 1;
  }
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // ------------------------------------------------------------------ market prices
  function marketStats(fin) {
    const fx = fin.market.fx;
    return fin.crops.map((c, k) => {
      const v = fin.market.rows.filter(r => r.crop === k && has(r.price) && fx[r.cur]).map(r => num(r.price) / fx[r.cur]);
      const avg = v.length ? sum(v) / v.length : 0, low = v.length ? Math.min.apply(null, v) : 0, high = v.length ? Math.max.apply(null, v) : 0;
      const base = fin.priceCase === 'Low' ? low : fin.priceCase === 'High' ? high : avg;
      return { avg, low, high, base, n: v.length };
    });
  }
  function basePrice(fin, k) { const c = fin.crops[k]; return has(c.price) ? +c.price : marketStats(fin)[k].base; }

  // ------------------------------------------------------------------ the 12-month plan
  function shareFractions(fin) {
    const sh = fin.shareholders.filter(s => s.name);
    const tot = sum(sh.map(s => num(s.share)));
    const eff = sum(sh.map(s => num(s.share) * (has(s.reinvest) ? num(s.reinvest) : num(s.share))));
    return { tot, eff };
  }
  function calcPlan(fin) {
    const sp = fin.startMonth.split('-').map(Number), sm = sp[1], sy = sp[0];
    const infl = num(fin.inflation), pm = num(fin.priceMult);
    const totAcres = sum(fin.crops.map(c => num(c.acres)));
    const startupTotal = sum(fin.startup.map(x => num(x.qty) * num(x.unit))) * (1 + num(fin.farm.contingency));
    const crops = fin.crops.map((c, k) => {
      const f = c.basis === 'Week' ? 12 / 52 : 1;
      const lagm = num(c.lag) * f, durm = num(c.duration) * f, t = num(c.transplant);
      const spos = t ? t - 1 + lagm : 0, epos = t ? spos + durm : 0;
      const first = t ? Math.floor(round6(spos)) + 1 : 0, last = t ? Math.ceil(round6(epos)) : 0;
      const netKg = num(c.acres) * num(c.yieldPer) * (1 - num(c.loss)) * num(fin.yieldMult) * (c.basis === 'Season' ? 1 : num(c.duration));
      return { name: c.name, basis: c.basis || 'Season', lagm, durm, t, spos, epos, nurs: t ? t - 1 : 0, first, last, netKg, base: basePrice(fin, k), fits: !t || last <= 12 };
    });
    const sf = shareFractions(fin);
    const months = []; let cum = 0, hwm = 0, injCum = 0, payCum = 0, prevDist = 0;
    for (let m = 1; m <= 12; m++) {
      const idx0 = sm - 1 + m - 1, cal = (idx0 % 12) + 1, year = sy + Math.floor(idx0 / 12);
      const row = { m, cal, year, label: MON[cal - 1] + ' ' + String(year).slice(2), status: [], kg: [], price: [], rev: [], costs: { su: m === 1 ? startupTotal : 0, pl: 0, fi: 0, ha: 0 } };
      let revTot = 0;
      crops.forEach((cp, k) => {
        const c = fin.crops[k];
        let st = '';
        if (cp.t) {
          if (m === cp.nurs) st = 'Nursery'; else if (m < cp.t) st = ''; else if (m === cp.t) st = 'Plant';
          else if (m < cp.first) st = 'Grow'; else if (m <= cp.last) st = 'Harvest';
        }
        let kg = 0;
        if (st === 'Harvest') {
          if (cp.basis === 'Season') {
            const dur = Math.round(cp.durm), p = fin.profile[k] || [], rng = sum(p.slice(0, dur).map(num));
            kg = cp.netKg * (rng === 0 ? 1 / dur : num(p[m - cp.first]) / rng);
          } else kg = cp.durm === 0 ? 0 : cp.netKg * Math.max(0, Math.min(m, cp.epos) - Math.max(m - 1, cp.spos)) / cp.durm;
        }
        const price = num((fin.seasonal[k] || [])[cal - 1]) * cp.base * Math.pow(1 + infl, (m - 1) / 12) * pm;
        const rev = kg * price; revTot += rev;
        const inField = st === 'Plant' || st === 'Grow' || st === 'Harvest';
        if (st === 'Plant') row.costs.pl += num(c.acres) * (num(c.seed) + num(c.prep) + num(c.fert));
        if (inField) row.costs.fi += num(c.acres) * (num(c.labour) + num(c.irrig) + num(c.pest));
        row.costs.ha += kg * (num(c.pick) + num(c.pack) + num(c.transport));
        row.status.push(st); row.kg.push(kg); row.price.push(price); row.rev.push(rev);
      });
      row.costs.lease = num(fin.farm.lease) * totAcres / 12; row.costs.sup = num(fin.farm.supervisor); row.costs.adm = num(fin.farm.admin);
      row.costs.tot = row.costs.su + row.costs.pl + row.costs.fi + row.costs.ha + row.costs.lease + row.costs.sup + row.costs.adm;
      row.revTot = revTot; row.net = revTot - row.costs.tot; cum += row.net; row.cum = cum;
      const prevH = hwm; hwm = Math.max(hwm, cum); row.hwm = hwm;
      row.dist = fin.recover ? hwm - prevH : Math.max(0, row.net);
      row.payout = (m >= 2 && fin.payout) ? prevDist * sf.tot : 0;
      row.inject = (m >= 2 && fin.payout && fin.reinvest) ? prevDist * sf.eff : 0;
      prevDist = row.dist; injCum += row.inject; payCum += row.payout;
      row.bal = num(fin.capital) + cum + injCum - payCum;
      months.push(row);
    }
    const tot = k => sum(months.map(x => x[k]));
    const totals = { rev: tot('revTot'), cost: sum(months.map(x => x.costs.tot)), net: tot('net'), payout: tot('payout'), inject: tot('inject'), dist: tot('dist') };
    const payM = months.find(x => x.cum >= 0 && totals.rev > 0);
    const lowest = Math.min.apply(null, months.map(x => x.bal));
    return { months, crops, totals, startupTotal, totAcres, payback: payM ? payM.m : null, lowestCash: lowest, fundingGap: Math.max(0, -lowest),
      capitalLeft: num(fin.capital) - startupTotal, revByCrop: crops.map((_, k) => sum(months.map(x => x.rev[k]))), kgByCrop: crops.map((_, k) => sum(months.map(x => x.kg[k]))),
      empty: totals.rev === 0 && totals.cost === 0 };
  }

  // ------------------------------------------------------------------ cashbook and alerts
  function categories(fin) {
    const crop = fin.crops.map(c => c.name ? 'Sales - ' + c.name : '');
    const COST = FD.COST_CATS;
    return { crop, other: 'Other income', inj: 'Capital injection', pay: 'Shareholder payout', costs: COST,
      inList: crop.filter(Boolean).concat(['Other income', 'Capital injection']), outList: ['Shareholder payout'].concat(COST) };
  }
  const entryAmt = e => ((e.qty === '' || e.qty === null || e.qty === undefined) ? 1 : +e.qty) * num(e.unit);

  function calcAlerts(state, plan, today) {
    const fin = state.fin, cats = categories(fin), cap = num(fin.capital), tr = fin.traffic;
    const LB = num(tr.lb) > 0 ? num(tr.lb) : 30, AMB = num(tr.amber) > 0 ? num(tr.amber) : 0.1, RED = num(tr.red) > 0 ? num(tr.red) : 0.25, LOW = num(tr.low), BUF = num(tr.buffer);
    const E = state.cashbook.filter(e => !e.deleted).map(e => {
      const dir = cats.inList.includes(e.category) ? 1 : cats.outList.includes(e.category) ? -1 : 0;
      return { date: e.date || '', cat: e.category, signed: dir * entryAmt(e), dir };
    }).filter(e => e.dir !== 0);
    const dated = E.filter(e => e.date), und = E.filter(e => !e.date);
    const asAt = dated.length ? (tr.asAt || today) : '';
    const undNet = sum(und.map(e => e.signed));
    const bal = x => cap + undNet + sum(dated.filter(e => e.date <= x).map(e => e.signed));
    const catCum = (x, cat, sgn) => sgn * sum(E.filter(e => e.cat === cat && (!e.date || e.date <= x)).map(e => e.signed));
    const net = x => (bal(x) - cap) - catCum(x, cats.inj, 1) + catCum(x, cats.pay, -1);
    const flow = (list, s, e, sgn) => sgn * sum(dated.filter(x => x.date > s && x.date <= e && list.includes(x.cat)).map(x => x.signed));
    const salesCats = cats.crop.filter(Boolean), opexCats = cats.costs.slice(1);
    const res = { asAt, LB, AMB, RED, LOW, BUF, undNet, cats, nodata: !asAt };
    const upto = asAt || '0000-00-00';
    const td = cat => sum(E.filter(e => e.cat === cat && (!e.date || e.date <= upto)).map(e => e.signed));
    res.toDate = { crop: cats.crop.map(c => c ? td(c) : 0), other: td(cats.other), cost: cats.costs.map(c => -td(c)), inj: td(cats.inj), pay: -td(cats.pay) };
    res.toDate.inc = sum(res.toDate.crop) + res.toDate.other; res.toDate.spend = sum(res.toDate.cost); res.toDate.net = res.toDate.inc - res.toDate.spend;
    res.toDate.cash = cap + res.toDate.inc + res.toDate.inj - res.toDate.spend - res.toDate.pay;
    if (!asAt) { res.statuses = { cash: 'NO DATA', net: 'NO DATA', sales: 'NO DATA', opex: 'NO DATA', low: 'NO DATA' }; res.score = null; res.label = 'NO DATA'; res.overall = 'NO DATA'; res.watch = []; res.planIdx = 0; }
    else {
      const T = [asAt, addDays(asAt, -LB), addDays(asAt, -2 * LB), addDays(asAt, -3 * LB)];
      const first = dated.map(e => e.date).sort()[0];
      const hist = diffDays(asAt, first) >= LB;
      const pct = (a, b) => (b === 0 || b === null || b === undefined) ? null : (a - b) / Math.abs(b);
      const win = {
        cash: [bal(T[0]), bal(T[1]), bal(T[2])], net: [net(T[0]), net(T[1]), net(T[2])],
        sales: [0, 1, 2].map(i => flow(salesCats, T[i + 1], T[i], 1)), opex: [0, 1, 2].map(i => flow(opexCats, T[i + 1], T[i], -1))
      };
      const rows = {}; Object.keys(win).forEach(k => { rows[k] = { now: win[k][0], prev: win[k][1], prev2: win[k][2], ch: pct(win[k][0], win[k][1]), ch2: pct(win[k][1], win[k][2]) }; });
      const lowS = (r, floor) => {
        if (r.now < floor) return (hist && r.ch !== null && r.ch > 0) ? 'AMBER' : 'RED';
        if (!hist || r.ch === null) return 'GREEN';
        return (-r.ch >= RED) ? 'RED' : (-r.ch >= AMB) ? 'AMBER' : 'GREEN';
      };
      const planIdx = monthIndex(fin.startMonth, asAt), seasonOver = !!(plan && !plan.empty && plan.months[Math.min(12, Math.max(1, planIdx)) - 1].revTot === 0);
      const salesS = r => (r.now === 0 && r.prev === 0) ? 'NO DATA' : seasonOver ? 'GREEN' : r.prev === 0 ? 'GREEN' : (-r.ch >= RED) ? 'RED' : (-r.ch >= AMB) ? 'AMBER' : 'GREEN';
      const costS = r => (r.now === 0 && r.prev === 0) ? 'NO DATA' : r.prev === 0 ? 'GREEN' : (r.ch >= RED) ? 'RED' : (r.ch >= AMB) ? 'AMBER' : 'GREEN';
      const st = { cash: lowS(rows.cash, LOW), net: lowS(rows.net, 0), sales: salesS(rows.sales), opex: costS(rows.opex) };
      const inWin = dated.filter(e => e.date > T[1] && e.date <= T[0]);
      const lowest = inWin.length ? Math.min.apply(null, inWin.map(e => bal(e.date))) : rows.cash.now;
      st.low = lowest < LOW ? 'RED' : lowest < BUF ? 'AMBER' : 'GREEN';
      res.T = T; res.hist = hist; res.rows = rows; res.statuses = st; res.lowest = lowest; res.planIdx = planIdx;
      res.watch = opexCats.map(cat => {
        const r = { name: cat, now: flow([cat], T[1], T[0], -1), prev: flow([cat], T[2], T[1], -1), prev2: flow([cat], T[3], T[2], -1) };
        r.ch = pct(r.now, r.prev); r.ch2 = pct(r.prev, r.prev2); r.status = costS(r);
        r.trend = (r.prev === 0 && r.now > 0) ? 'New spend' : (r.ch !== null && r.ch2 !== null && r.ch > 0 && r.ch2 > 0) ? 'Growing 2 windows in a row' : (r.ch !== null && r.ch > 0) ? 'Rising' : r.ch === null ? '' : 'Steady / falling';
        r.key = r.ch === null ? ((r.prev === 0 && r.now > 0) ? 0.0001 : -9) : r.ch;
        return r;
      }).filter(r => r.key > -1).sort((a, b) => b.key - a.key);
      const W = { cash: 3, net: 2, sales: 2, opex: 2, low: 2 };
      let sw = 0, sp = 0; Object.keys(W).forEach(k => { const s = st[k]; if (s === 'NO DATA') return; sw += W[k]; sp += W[k] * (s === 'GREEN' ? 1 : s === 'AMBER' ? 0.5 : 0); });
      res.score = sw ? sp / sw : null;
      res.label = res.score === null ? 'NO DATA' : res.score >= 0.7 ? 'GOOD' : res.score >= 0.4 ? 'WATCH' : 'CRITICAL';
      const vals = Object.values(st);
      res.overall = vals.includes('RED') ? 'RED' : vals.includes('AMBER') ? 'AMBER' : vals.includes('GREEN') ? 'GREEN' : 'NO DATA';
    }
    const nd = !plan || plan.empty;
    res.forecast = {
      profit: nd ? 'NO DATA' : plan.totals.net < 0 ? 'RED' : 'GREEN',
      fund: nd ? 'NO DATA' : plan.fundingGap > 0 ? 'RED' : plan.lowestCash < BUF ? 'AMBER' : 'GREEN',
      cap: nd ? 'NO DATA' : plan.capitalLeft < 0 ? 'RED' : 'GREEN',
      pay: nd ? 'NO DATA' : plan.payback ? 'GREEN' : 'RED'
    };
    return res;
  }

  function planVsActual(state, plan, al) {
    const fin = state.fin, idx = al.nodata ? 0 : al.planIdx;
    const upTo = f => sum(plan.months.filter(m => m.m <= idx).map(f));
    const planTD = { inc: upTo(m => m.revTot), spend: upTo(m => m.costs.tot) }; planTD.net = planTD.inc - planTD.spend;
    planTD.cash = idx >= 1 ? plan.months[Math.min(12, idx) - 1].bal : num(fin.capital);
    const cats = al.cats;
    const p12 = [sum(plan.months.map(m => m.costs.su)), sum(plan.months.map(m => m.costs.pl)), sum(plan.months.map(m => m.costs.fi)), sum(plan.months.map(m => m.costs.ha)), sum(plan.months.map(m => m.costs.lease + m.costs.sup + m.costs.adm)), 0];
    const ptd = [upTo(m => m.costs.su), upTo(m => m.costs.pl), upTo(m => m.costs.fi), upTo(m => m.costs.ha), upTo(m => m.costs.lease + m.costs.sup + m.costs.adm), 0];
    const rows = [];
    fin.crops.forEach((c, k) => { if (c.name) rows.push({ name: 'Sales - ' + c.name, plan12: plan.revByCrop[k], planTD: upTo(m => m.rev[k]), actual: al.toDate.crop[k], kind: 'in' }); });
    rows.push({ name: 'Other income', plan12: 0, planTD: 0, actual: al.toDate.other, kind: 'in' });
    cats.costs.forEach((c, i) => rows.push({ name: c, plan12: p12[i], planTD: ptd[i], actual: al.toDate.cost[i], kind: 'out' }));
    const mon = plan.months.map(m => ({ label: m.label, inc: 0, spend: 0, plan: m, bal: null }));
    const eq = {};
    state.cashbook.filter(e => !e.deleted && e.date).forEach(e => {
      const k = monthIndex(fin.startMonth, e.date); if (k < 1 || k > 12) return;
      const dir = cats.inList.includes(e.category) ? 1 : cats.outList.includes(e.category) ? -1 : 0; if (!dir) return;
      eq[k] = (eq[k] || 0) + dir * entryAmt(e);
      if (e.category === cats.inj || e.category === cats.pay) return;
      if (dir > 0) mon[k - 1].inc += entryAmt(e); else mon[k - 1].spend += entryAmt(e);
    });
    let c = num(fin.capital) + al.undNet;
    mon.forEach((x, i) => { c += eq[i + 1] || 0; x.bal = (idx >= i + 1) ? c : null; });
    return { rows, planTD, actualTD: { inc: al.toDate.inc, spend: al.toDate.spend, net: al.toDate.net, cash: al.toDate.cash }, monthly: mon, idx };
  }

  function shareholderView(state, plan, al) {
    const fin = state.fin, cats = al.cats;
    const sh = fin.shareholders.filter(s => s.name);
    const ents = state.cashbook.filter(e => !e.deleted);
    const per = (name, cat, sgn) => sgn * sum(ents.filter(e => e.shareholder === name && e.category === cat).map(e => (cats.inList.includes(cat) ? 1 : -1) * entryAmt(e)));
    return sh.map(s => ({
      id: s.id, name: s.name, share: num(s.share), eff: has(s.reinvest) ? num(s.reinvest) : num(s.share), started: s.started, initial: num(s.initial),
      shareActual: num(s.share) * al.toDate.net, sharePlan: num(s.share) * plan.totals.net,
      injected: per(s.name, cats.inj, 1), paid: per(s.name, cats.pay, -1)
    }));
  }

  function describe(state, plan, al) {
    const fmt = x => (x === null || x === undefined || isNaN(x)) ? '-' : Number(x).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const pc = x => x === null ? '' : (x >= 0 ? '+' : '') + Math.round(x * 100) + '%';
    if (al.nodata) return { overall: 'No dated Cashbook entries yet. Add some to switch the health monitor on.', sales: 'No Cashbook entries yet.', expenses: 'No Cashbook entries yet.', watch: 'No Cashbook entries yet.', msgs: {}, topMsg: '', counts: { RED: 0, AMBER: 0, GREEN: 0 } };
    const r = al.rows, st = al.statuses, LB = al.LB;
    const msgs = {
      cash: st.cash === 'RED' ? 'Cash is ' + (r.cash.now < al.LOW ? 'below the warning level and not recovering' : 'falling fast') + '. Pause non-essential spending and secure funds.' :
        st.cash === 'AMBER' ? 'Cash is ' + (r.cash.now < al.LOW ? 'still low but recovering' : 'falling') + ' (' + pc(r.cash.ch) + ' vs last month). Watch spending.' : 'Cash is healthy.',
      net: st.net === 'RED' ? 'Costs are ahead of income and not improving. Check spending and sales.' : st.net === 'AMBER' ? 'Result is below zero but improving, or slipping: keep watching.' : 'Actual results are positive and steady.',
      sales: st.sales === 'RED' ? 'Sales are down ' + Math.round(-r.sales.ch * 100) + '% on last month. Check picking, quality and buyers.' : st.sales === 'AMBER' ? 'Sales are slipping (' + pc(r.sales.ch) + '). Chase buyers.' : st.sales === 'NO DATA' ? 'No sales recorded yet.' : 'Sales are steady or growing.',
      opex: st.opex === 'RED' ? 'Running costs are up ' + Math.round(r.opex.ch * 100) + '% on last month. See the cost watchlist.' : st.opex === 'AMBER' ? 'Running costs are rising (' + pc(r.opex.ch) + '). See the cost watchlist.' : 'Running costs are under control.',
      low: st.low === 'RED' ? 'Cash dipped to ' + fmt(al.lowest) + ' in the last ' + LB + ' days, below the warning level.' : st.low === 'AMBER' ? 'Cash came within the buffer (' + fmt(al.lowest) + ').' : 'Cash stayed above the buffer.'
    };
    const order = ['cash', 'net', 'sales', 'opex', 'low'], names = { cash: 'Cash balance', net: 'Actual net result', sales: 'Sales', opex: 'Operating expenses', low: 'Lowest cash balance' };
    const pick = s => order.find(k => st[k] === s);
    const top = al.overall === 'RED' ? pick('RED') : al.overall === 'AMBER' ? pick('AMBER') : null;
    const counts = { RED: order.filter(k => st[k] === 'RED').length, AMBER: order.filter(k => st[k] === 'AMBER').length, GREEN: order.filter(k => st[k] === 'GREEN').length };
    const topMsg = top ? names[top] + ': ' + msgs[top] : 'All clear: no figures need attention.';
    const pv = planVsActual(state, plan, al), sp = pv.planTD.inc;
    const watch = al.watch.filter(w => w.status !== 'GREEN' && w.ch !== null).slice(0, 3).map(w => '\u25b2 ' + w.name + ' ' + pc(w.ch)).join('   ');
    return {
      overall: 'Health ' + Math.round(al.score * 100) + '% (' + al.label + ')   |   ' + counts.RED + ' red, ' + counts.AMBER + ' amber, ' + counts.GREEN + ' green   |   ' + topMsg,
      sales: 'Sales, last ' + LB + ' days: ' + fmt(r.sales.now) + (r.sales.ch === null ? ', no earlier sales to compare' : ', ' + pc(r.sales.ch) + ' vs the previous ' + LB + ' days') + (sp ? '   |   Actual income to date is ' + Math.round(al.toDate.inc / sp * 100) + '% of plan to date' : ''),
      expenses: 'Running costs, last ' + LB + ' days: ' + fmt(r.opex.now) + (r.opex.ch === null ? ', no earlier costs to compare' : ', ' + pc(r.opex.ch) + ' vs the previous ' + LB + ' days'),
      watch: watch ? 'Needs a look:  ' + watch : 'No cost line is rising by more than ' + Math.round(al.AMB * 100) + '%: all clear.', msgs, top, counts, topMsg
    };
  }

  // ------------------------------------------------------------------ operations (the farm log)
  function opsArea(ops) { return sum(ops.blocks.map(b => num(b.acres))) * 4046.86; }
  function normalFor(ops, iso) { return ops.normals[monthOf(iso) - 1]; }
  function weatherFromCode(c) {
    if (c === null || c === undefined) return '';
    if (c === 0) return 'Sunny'; if (c <= 2) return 'Partly cloudy'; if (c <= 48) return 'Cloudy';
    if (c <= 61) return 'Light showers'; if (c <= 67) return 'Rain'; if (c <= 77) return 'Cloudy';
    if (c <= 81) return 'Rain'; if (c === 82) return 'Heavy rain'; if (c <= 86) return 'Rain'; return 'Storm';
  }
  function opsSeries(state, from, to, today, liveDaily) {
    const ops = state.ops, th = ops.th, area = opsArea(ops), P = ops.pumps, out = [], map = {};
    const tariffAll = num(ops.tariff) * (1 + num(ops.vat) / 100);
    const wmap = {}; ops.weatherMap.forEach(w => { wmap[w.name] = num(w.mm); });
    let prevRain = null, dsr = null; const rainHist = [];
    for (let d = addDays(from, -1); d <= to; d = addDays(d, 1)) {
      const rec = state.days[d] || {}, lv = (ops.useLive && liveDaily && liveDaily[d]) || null, nrm = normalFor(ops, d);
      let rain = null, rainSrc = '';
      if (has(rec.rain)) { rain = +rec.rain; rainSrc = 'gauge'; }
      else if (lv && has(lv.rain)) { rain = +lv.rain; rainSrc = 'model'; }
      else if (rec.weather && wmap[rec.weather] !== undefined) { rain = wmap[rec.weather]; rainSrc = 'estimate'; }
      let tMax, tSrc;
      if (has(rec.tMax)) { tMax = +rec.tMax; tSrc = 'measured'; } else if (lv && has(lv.tMax)) { tMax = +lv.tMax; tSrc = 'model'; } else { tMax = nrm.high; tSrc = 'normal'; }
      const et0 = (lv && has(lv.et0)) ? +lv.et0 : nrm.et0, et0Src = (lv && has(lv.et0)) ? 'model' : 'normal';
      const effToday = rain === null ? 0 : Math.max(0, rain - num(ops.ignore)) * num(ops.effRain) / 100;
      const effPrev = prevRain === null ? 0 : Math.max(0, prevRain - num(ops.ignore)) * num(ops.effRain) / 100 * 0.5;
      const flow1 = num(P[0].flow), flow2 = num(P[1].flow);
      const need = Math.max(0, et0 * num(ops.kc) - effToday - effPrev);
      const suggested = (area > 0 && flow1 > 0 && num(ops.eff) > 0) ? Math.round(need * area / 1000 / (num(ops.eff) / 100) / flow1 * 2) / 2 : null;
      const answered = has(rec.irrigated) || has(rec.pumpHours) || has(rec.pump2);
      const h1 = has(rec.pumpHours) ? +rec.pumpHours : (rec.irrigated === 'Yes' ? num(suggested) : 0), h2 = num(rec.pump2);
      const water = answered ? h1 * flow1 + h2 * flow2 : null;
      const kwh = answered ? h1 * num(P[0].kw) * (P[0].type === 'Electric' ? 1 : 0) + h2 * num(P[1].kw) * (P[1].type === 'Electric' ? 1 : 0) : null;
      const fuel = answered ? h1 * num(P[0].fuel) * (P[0].type === 'Diesel' ? 1 : 0) + h2 * num(P[1].fuel) * (P[1].type === 'Diesel' ? 1 : 0) : null;
      const cost = answered ? kwh * tariffAll + fuel * num(ops.diesel) : null;
      const applied = (answered && area > 0) ? water * 1000 / area : null;
      rainHist.push(rain); if (rainHist.length > 7) rainHist.shift();
      const wet7 = rain === null ? null : rainHist.filter(x => x !== null && x >= 1).length;
      dsr = rain === null ? null : (rain >= 1 ? 0 : (dsr === null ? 1 : dsr + 1));
      const past = d <= today, closed = !!rec.initials;
      const workers = past ? (has(rec.workers) ? +rec.workers : ((dow(d) === 7 && ops.labour.sundayRest) ? 0 : num(ops.labour.workers))) : null;
      const labourH = workers === null ? null : workers * (has(rec.hoursPerWorker) ? +rec.hoursPerWorker : num(ops.labour.hours));
      const weatherKnown = !!rec.weather || rain !== null;
      const check = !past ? '' : (weatherKnown && answered && closed) ? 'Done' : 'To do: ' + [!weatherKnown ? 'weather' : '', !answered ? 'irrigation' : '', !closed ? 'initials' : ''].filter(Boolean).join(', ');
      let says = '';
      if (!rec.weather && rain === null) {
        says = d <= addDays(today, 1) && suggested !== null ? (suggested > 0 ? 'PLAN: irrigate about ' + suggested.toFixed(1) + ' pump hours unless it rains' : 'PLAN: no irrigation needed unless it stays dry') : '';
      } else if (tMax >= num(th.heat)) says = 'HEAT STRESS: irrigate early, mulch, check for flower drop';
      else if (rain !== null && rain >= num(th.heavy)) says = 'HEAVY RAIN: hold spraying and fertiliser, clear drains';
      else if (has(rec.humidity) && +rec.humidity >= num(th.humid) && (wet7 || 0) >= num(th.wetDays)) says = 'DISEASE WATCH: scout leaves, spray only when dry';
      else says = num(suggested) > 0 ? 'IRRIGATE about ' + suggested.toFixed(1) + ' pump hours' : 'No irrigation needed today';
      const o = { date: d, rec, rain, rainSrc, tMax, tSrc, et0, et0Src, suggested, h1, h2, water, kwh, fuel, cost, applied, wet7, dsr, workers, labourH, check, says, closed, phase: nrm.phase,
        normalRain: nrm.rain / daysInMonth(d), harvest: has(rec.harvest) ? +rec.harvest : 0, pest: rec.scouting || '' };
      prevRain = rain; map[d] = o; if (d >= from) out.push(o);
    }
    return { list: out, map };
  }
  function aggregate(list) {
    const c = list.filter(x => x.closed), s = f => sum(c.map(f));
    const out = { closed: c.length, days: list.length, rain: s(x => num(x.rain)), normalRain: s(x => x.normalRain), tMax: c.length ? sum(c.map(x => x.tMax)) / c.length : null,
      heatDays: c.filter(x => x.tMax >= 35).length, irrDays: c.filter(x => (x.h1 + x.h2) > 0).length, pumpHours: s(x => x.h1 + x.h2), water: s(x => num(x.water)), applied: s(x => num(x.applied)),
      kwh: s(x => num(x.kwh)), fuel: s(x => num(x.fuel)), cost: s(x => num(x.cost)), harvest: s(x => x.harvest), labour: s(x => num(x.labourH)),
      pestDays: c.filter(x => x.pest === 'Medium' || x.pest === 'High').length };
    out.rainRatio = out.normalRain > 0 ? out.rain / out.normalRain : null;
    out.litresPerKg = out.harvest > 0 ? out.water * 1000 / out.harvest : null;
    out.costPerM3 = out.water > 0 ? out.cost / out.water : null;
    return out;
  }
  function weekStart(iso) { return addDays(iso, 1 - dow(iso)); }

  // ------------------------------------------------------------------ sync: merge two copies of the data, newest record wins
  function mergeStates(a, b) {
    if (!a) return b; if (!b) return a;
    const newer = (x, y) => ((y && (y._u || 0) > ((x && x._u) || 0)) ? y : x);
    const clone = x => JSON.parse(JSON.stringify(x));
    const r = clone(a);
    r.fin = clone(newer(a.fin, b.fin)); r.ops = clone(a.ops); r.settings = clone(a.settings);
    if ((b._u || 0) > (a._u || 0)) { r.ops = clone(b.ops); r.settings = clone(b.settings); }
    const mergeKeyed = (x, y) => { const o = Object.assign({}, x); Object.keys(y || {}).forEach(k => { if (!o[k] || (y[k].u || 0) > (o[k].u || 0)) o[k] = y[k]; }); return o; };
    r.days = mergeKeyed(a.days, b.days); r.weekly = mergeKeyed(a.weekly, b.weekly); r.monthly = mergeKeyed(a.monthly, b.monthly); r.tasksDone = Object.assign({}, a.tasksDone, b.tasksDone);
    const m = {}; (a.cashbook || []).concat(b.cashbook || []).forEach(e => { if (!m[e.id] || (e.u || 0) > (m[e.id].u || 0)) m[e.id] = e; });
    r.cashbook = Object.values(m).sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));
    r.live = Object.assign({}, a.live, b.live); r.live.obs = Object.assign({}, (a.live || {}).obs, (b.live || {}).obs);
    r._u = Math.max(a._u || 0, b._u || 0); r.v = 1;
    return r;
  }

  root.FarmEngine = { num, has, sum, toISO, parseISO, addDays, diffDays, monthOf, daysInMonth, dow, todayISO, monthIndex, MON, marketStats, basePrice, calcPlan, categories, entryAmt,
    calcAlerts, planVsActual, shareholderView, describe, opsArea, normalFor, weatherFromCode, opsSeries, aggregate, weekStart, shareFractions, mergeStates };
})(typeof window !== 'undefined' ? window : globalThis);
