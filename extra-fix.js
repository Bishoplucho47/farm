/* extra-fix.js - stable navigation, readable calendars and live prices */
(function (root) {
  'use strict';
  const App = root.App, U = App.ui, E = App.esc, A = U.actions;
  const style = document.createElement('style');
  style.textContent = `
header.top{position:static!important;background:transparent!important;color:var(--tx)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;transform:none!important;justify-content:space-between!important;padding:calc(8px + var(--satop,env(safe-area-inset-top))) calc(14px + var(--saright,env(safe-area-inset-right))) 2px calc(14px + var(--saleft,env(safe-area-inset-left)))!important}
header.top .syncdot{margin:0!important;width:9px!important;height:9px!important;box-shadow:0 0 0 3px rgba(128,128,128,.14)}
header.top .syncdot.ok{box-shadow:0 0 0 3px rgba(25,178,97,.18)}
header.top .rolebtn{background:var(--card)!important;color:var(--mut)!important;border:1px solid var(--line)!important;padding:5px 11px!important;font-size:.74rem!important;box-shadow:none!important}
nav.bar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;border-radius:0!important;border:0!important;border-top:1px solid var(--line)!important;background:var(--card)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:0 -2px 10px rgba(0,0,0,.12)!important;padding:4px 4px calc(4px + var(--sabottom,env(safe-area-inset-bottom)))!important;z-index:35!important;transform:none!important;display:flex!important;justify-content:space-around!important}
nav.bar a{transition:none!important;transform:none!important;min-height:50px!important;justify-content:center!important}
nav.bar a:active{transform:none!important}
body{padding-bottom:calc(92px + var(--sabottom,env(safe-area-inset-bottom)))!important}
main{padding-bottom:20px!important}
body.route-anim main{animation:none!important}
@media(min-width:760px){body{padding-bottom:24px!important}header.top{position:static!important}nav.bar{position:sticky!important;left:auto!important;right:auto!important;bottom:auto!important;top:0!important;border:0!important;border-bottom:1px solid var(--line)!important;box-shadow:none!important;border-radius:0!important;justify-content:flex-start!important;gap:4px!important;padding:6px 14px!important}}
@media print{header.top,nav.bar{display:none!important}}
.calx .cc{min-height:58px!important;padding:4px 3px 3px!important;overflow:hidden!important}
.calx .cc b{display:block!important;flex:0 0 auto!important;font-size:.76rem!important;line-height:1.05!important;font-weight:800!important;color:var(--tx)!important}
.calx .cc i{display:block!important;font-size:.56rem!important;line-height:1.05!important;color:var(--mut)!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cal.mini .cc{min-height:18px!important;height:18px!important;aspect-ratio:auto!important;padding:0!important;display:flex!important;align-items:center!important;justify-content:center!important;font-size:.58rem!important;color:var(--tx)!important;overflow:visible!important}
.cal.mini .cc b{display:block!important;font-size:.58rem!important;font-weight:700!important;line-height:1!important;color:var(--tx)!important}
.cal.mini .cc.done::after{border-top-width:5px!important;border-left-width:5px!important}
.cal.mini .cc.todo::before{border-top-width:5px!important;border-right-width:5px!important}
.tile.tile-cal{justify-content:center!important;padding:4px!important}
.tile.tile-cal .calwrap{width:100%!important}`;
  document.head.appendChild(style);

  function deduplicate(name, delay) {
    const original = App[name];
    let pending = null, lastState = null, lastAttempt = 0;
    App[name] = function (force) {
      if (!App.S) return Promise.resolve();
      if (name === 'fetchWeather' && !App.S.ops.useLive) return Promise.resolve();
      if (name === 'fetchFx' && !force && App.S.fin.market.auto === false) return Promise.resolve();
      if (pending && lastState === App.S) return pending;
      if (!force && lastState === App.S && Date.now() - lastAttempt < delay) return Promise.resolve();
      lastState = App.S;
      lastAttempt = Date.now();
      const request = Promise.resolve(original.call(this, force));
      pending = request;
      request.then(() => { if (pending === request) pending = null; }, () => { if (pending === request) pending = null; });
      return request;
    };
  }
  deduplicate('fetchWeather', 4 * 60 * 1000);
  deduplicate('fetchFx', 10 * 60 * 1000);

  let pendingPrice = null, priceState = null, priceUrl = '', priceAttempt = 0;
  App.fetchPrices = function (force) {
    const S = App.S;
    const url = S && S.settings && (S.settings.priceUrl || '').trim();
    if (!url) return Promise.resolve({ status: 'disabled' });
    if (pendingPrice && priceState === S && priceUrl === url) return pendingPrice;
    if (!force && priceState === S && priceUrl === url && Date.now() - priceAttempt < 5 * 60 * 1000) return Promise.resolve({ status: 'cached' });
    priceState = S; priceUrl = url; priceAttempt = Date.now();
    const request = (async function () {
      try {
        const parsed = new URL(url);
        if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password) throw new Error('Use an HTTP(S) URL without credentials');
        const response = await fetch(parsed.href, { cache: 'no-store', credentials: 'omit' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const json = await response.json();
        const rows = Array.isArray(json) ? json : json && (json.rows || json.prices);
        if (!Array.isArray(rows)) throw new Error('Expected an array of prices');
        if (App.S !== S || S.settings.priceUrl !== url) return { status: 'stale' };
        const fin = S.fin;
        const valid = rows.map(function (row) {
          if (!row || typeof row !== 'object') return null;
          const crop = Number.isInteger(row.crop) ? row.crop : typeof row.cropName === 'string'
            ? fin.crops.findIndex(c => (c.name || '').trim().toLowerCase() === row.cropName.trim().toLowerCase()) : -1;
          const price = (typeof row.price === 'number' || (typeof row.price === 'string' && row.price.trim())) ? Number(row.price) : NaN;
          const cur = row.cur || row.currency || 'TZS';
          if (crop < 0 || crop >= fin.crops.length || !Number.isFinite(price) || price < 0 || typeof cur !== 'string' || !Object.prototype.hasOwnProperty.call(fin.market.fx, cur)) return null;
          if (row.source !== undefined && typeof row.source !== 'string') return null;
          return { crop: crop, price: price, cur: cur, source: row.source || 'Live feed', asOf: typeof row.asOf === 'string' ? row.asOf : '', note: typeof row.note === 'string' ? row.note : '' };
        }).filter(Boolean);
        if (!valid.length) throw new Error('No valid prices matched your crops and currencies');
        valid.forEach(function (item) {
          let row = fin.market.rows.find(r => r.liveFeed && r.crop === item.crop && r.cur === item.cur && r.source === item.source);
          if (!row) {
            row = { id: root.FarmData.uid(), crop: item.crop, cur: item.cur, source: item.source, liveFeed: true };
            fin.market.rows.push(row);
          }
          row.price = item.price;
          row.asOf = item.asOf || new Date().toISOString().slice(0, 10);
          row.note = item.note || 'live feed';
        });
        S.settings.priceAt = Date.now(); delete S.settings.priceErr;
        App.touchSection('settings'); App.touchSection('fin'); App.save(true); App.emit();
        return { status: 'updated', count: valid.length };
      } catch (error) {
        if (App.S !== S || S.settings.priceUrl !== url) return { status: 'stale' };
        S.settings.priceErr = String(error.message || error);
        App.touchSection('settings'); App.save(true); App.emit();
        return { status: 'error' };
      }
    })();
    pendingPrice = request;
    request.finally(() => { if (pendingPrice === request) pendingPrice = null; });
    return request;
  };

  const market = U.money_market;
  if (typeof market === 'function') U.money_market = function (C) {
    const settings = App.S.settings;
    const status = settings.priceUrl
      ? 'Feed: ' + E(settings.priceUrl) + (settings.priceAt ? ' (updated ' + E(new Date(settings.priceAt).toLocaleString('en-GB')) + ')' : '') + (settings.priceErr ? ' - error: ' + E(settings.priceErr) : '')
      : 'No price feed set - using your buyer quotes / estimates below.';
    return '<div class="card"><div class="row"><div class="sp"><b>Live prices</b><br><small class="mut">' + status + '</small></div>'
      + '<button class="btn sec sm" data-act="setPriceUrl">Set feed URL</button><button class="btn sec sm" data-act="refreshPrices">Refresh</button></div>'
      + '<p class="mut">Weather and exchange rates refresh automatically when enabled. A configured price feed refreshes every 5 minutes and adds separate rows without replacing manual quotes. The feed must allow cross-origin requests and return a JSON array or {rows:[...]} with items like {cropName:"Chilli (habanero)", price:3550, cur:"TZS", source:"..."}.</p></div>'
      + market.call(this, C);
  };
  A.setPriceUrl = function () {
    const value = prompt('Price feed URL (JSON array or {rows:[...]}). Blank = off', App.S.settings.priceUrl || '');
    if (value === null) return;
    const url = value.trim();
    if (url) {
      try {
        const parsed = new URL(url);
        if (!/^https?:$/.test(parsed.protocol) || parsed.username || parsed.password) throw new Error('Invalid URL');
      } catch (error) { App.toast('Enter an HTTP(S) URL without credentials'); return; }
    }
    App.S.settings.priceUrl = url;
    delete App.S.settings.priceAt; delete App.S.settings.priceErr;
    priceAttempt = 0;
    App.touchSection('settings'); App.save(); App.toast('Saved'); U.render();
  };
  A.refreshPrices = async function () {
    const result = await App.fetchPrices(true);
    if (result.status === 'updated') App.toast('Prices refreshed');
    else if (result.status === 'disabled') App.toast('Set a price feed URL first');
    else if (result.status === 'error') App.toast('Could not refresh prices');
    else if (result.status === 'stale') App.toast('Price feed changed; refresh again');
    U.render();
  };
  function refresh() {
    if (!App.S) return;
    App.fetchWeather(); App.fetchFx(); App.fetchPrices();
  }
  root.addEventListener('focus', refresh);
  root.addEventListener('online', refresh);
  root.addEventListener('hashchange', refresh);
})(window);
