const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const events = {};
  const context = {
    console, URL, setTimeout, clearTimeout, setInterval, clearInterval,
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    document: {
      head: { appendChild() {} },
      createElement() { return {}; },
      getElementById() { return null; }
    },
    addEventListener(name, fn) { events[name] = fn; }
  };
  context.window = context;
  vm.createContext(context);
  for (const file of ['data.js', 'engine.js', 'app-core.js']) {
    vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
  }
  const App = context.App;
  App.S = context.FarmData.makeState('blank');
  App.S.fin.crops[0].name = 'Chilli';
  App.ui = { actions: {}, render() {}, money_market() { return 'existing market'; } };
  App.save = () => {};
  App.emit = () => {};
  const messages = [];
  App.toast = msg => messages.push(msg);
  vm.runInContext(fs.readFileSync('extra-fix.js', 'utf8'), context, { filename: 'extra-fix.js' });
  return { context, App, events, messages };
}

test('FX respects auto preference, supports manual refresh and clears prior errors', async () => {
  const { context, App } = setup();
  let calls = 0;
  context.fetch = async () => { calls++; return { ok: true, json: async () => ({ rates: { TZS: 3200 } }) }; };
  App.S.fin.market.auto = false;
  App.S.fin.market.fxErr = 'old error';
  await App.fetchFx();
  assert.equal(calls, 0);
  await App.fetchFx(true);
  assert.equal(calls, 1);
  assert.equal(App.S.fin.market.auto, false);
  assert.equal(App.S.fin.market.fx.TZS, 3200);
  assert.equal(App.S.fin.market.fxErr, undefined);
});

test('weather and FX refreshes respect disabled settings and report FX errors', async () => {
  const { context, App, events } = setup();
  let calls = 0;
  context.fetch = async () => { calls++; throw new Error('offline'); };
  App.S.ops.useLive = false;
  App.S.fin.market.auto = false;
  events.focus();
  assert.equal(calls, 0);
  App.S.fin.market.auto = true;
  await App.fetchFx();
  assert.equal(calls, 1);
  assert.equal(App.S.fin.market.fxErr, 'offline');
  await App.fetchFx();
  assert.equal(calls, 1);
  await App.fetchFx(true);
  assert.equal(calls, 2);
});

test('price feed updates only feed rows, rejects invalid data, and reports failures', async () => {
  const { context, App, messages } = setup();
  const market = App.S.fin.market;
  const manual = { id: 'manual', crop: 0, cur: 'TZS', source: 'Buyer', price: 99 };
  market.rows.push(manual);
  App.S.settings.priceUrl = 'https://example.test/prices';
  let data = [{ cropName: 'chilli', price: 3550, cur: 'TZS', source: 'Buyer' }];
  context.fetch = async () => ({ ok: true, json: async () => data });
  await App.ui.actions.refreshPrices();
  assert.equal(messages.pop(), 'Prices refreshed');
  assert.equal(manual.price, 99);
  const feed = market.rows.find(row => row.liveFeed);
  assert.equal(feed.price, 3550);
  data = [{ crop: 0, price: '4000', cur: 'TZS', source: 'Buyer' }];
  await App.fetchPrices(true);
  assert.equal(feed.price, 4000);
  assert.equal(market.rows.filter(row => row.liveFeed).length, 1);
  data = [{ crop: 0, price: '', cur: 'TZS' }];
  await App.ui.actions.refreshPrices();
  assert.equal(messages.pop(), 'Could not refresh prices');
  assert.match(App.S.settings.priceErr, /No valid prices/);
  assert.equal(feed.price, 4000);
  context.fetch = async () => ({ ok: false, status: 503 });
  await App.ui.actions.refreshPrices();
  assert.match(App.S.settings.priceErr, /503/);
  App.S.settings.priceUrl = '';
  await App.ui.actions.refreshPrices();
  assert.equal(messages.pop(), 'Set a price feed URL first');
});

test('stale feed responses do not change state and concurrent requests are deduplicated', async () => {
  const { context, App } = setup();
  App.S.settings.priceUrl = 'https://example.test/first';
  let resolve;
  let calls = 0;
  context.fetch = () => { calls++; return new Promise(r => { resolve = r; }); };
  const first = App.fetchPrices();
  const second = App.fetchPrices(true);
  assert.equal(calls, 1);
  App.S.settings.priceUrl = 'https://example.test/second';
  resolve({ ok: true, json: async () => [{ crop: 0, price: 1 }] });
  assert.equal((await first).status, 'stale');
  assert.equal((await second).status, 'stale');
  assert.equal(App.S.fin.market.rows.some(row => row.liveFeed), false);
});

test('restoring backups preserves deliberately removed crops and market data', () => {
  const { App } = setup();
  App.S.fin.crops.splice(1);
  App.S.fin.seasonal.splice(1);
  App.S.fin.profile.splice(1);
  App.S.fin.market.rows = [];
  App.S.fin.shareholders = [];
  App.S.ops.blocks = [];
  App.importJson(JSON.stringify(App.S));
  assert.equal(App.S.fin.crops.length, 1);
  assert.equal(App.S.fin.seasonal.length, 1);
  assert.equal(App.S.fin.profile.length, 1);
  assert.equal(App.S.fin.market.rows.length, 0);
  assert.equal(App.S.fin.shareholders.length, 0);
  assert.equal(App.S.ops.blocks.length, 0);
});
