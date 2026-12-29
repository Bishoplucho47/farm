const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(state, confirmation = true) {
  let handler, removed = false, timer;
  const sent = [], app = {
    S: state, save() {}, start() { this.S = { fin: {}, ops: {}, settings: {} }; }, syncNow: async () => {},
    importJson(text) { this.S = JSON.parse(text); },
    toast() {}, ui: { actions: {}, render() {}, welcome() {}, boot() {} }
  };
  const window = {
    addEventListener(name, fn) { assert.equal(name, 'message'); handler = fn; },
    removeEventListener(name, fn) { assert.equal(fn, handler); removed = true; }
  };
  const document = { addEventListener() {} };
  vm.runInNewContext(fs.readFileSync('android/bridge.js', 'utf8'), {
    window, document, App: app, location: { hash: '' }, confirm: () => confirmation,
    setTimeout(fn) { timer = fn; return 1; }, clearTimeout() { timer = null; }
  });
  const port = { postMessage: value => sent.push(JSON.parse(value)) };
  return {
    app, port, sent, getHandler: () => handler, removed: () => removed,
    runTimer() { const fn = timer; timer = null; if (fn) fn(); }
  };
}

test('Android exports connect only to the native message channel', () => {
  const env = setup(null), original = env.app.download;
  env.getHandler()({ source: {}, data: 'farm-native-ready', ports: [env.port] });
  assert.equal(env.app.download, original);
  env.getHandler()({ source: null, data: 'other', ports: [env.port] });
  assert.equal(env.app.download, original);
  env.getHandler()({ source: null, data: 'farm-native-ready', ports: [env.port] });
  assert.equal(env.removed(), true);
  env.app.download('farm.csv', 'x,y', 'text/csv');
  assert.deepEqual(env.sent[0], { type: 'export', name: 'farm.csv', text: 'x,y', mime: 'text/csv' });
});

test('automatic snapshots omit credentials without changing farm state', () => {
  const state = { fin: {}, ops: {}, settings: { pinHash: 'secret', gist: { id: 'id', token: 'secret', auto: true }, bgLocal: true } };
  const env = setup(state);
  env.getHandler()({ source: null, data: 'farm-native-ready', ports: [env.port] });
  env.port.onmessage({ data: JSON.stringify({ type: 'ready' }) });
  env.runTimer();
  assert.equal(env.sent[0].type, 'backup');
  const snapshot = JSON.parse(env.sent[0].text);
  assert.equal(snapshot.settings.pinHash, '');
  assert.equal(snapshot.settings.gist.token, '');
  assert.equal(snapshot.settings.gist.id, '');
  assert.equal(snapshot.settings.bgLocal, false);
  assert.equal(state.settings.pinHash, 'secret');
  assert.equal(state.settings.gist.token, 'secret');
});

test('a recovered Android snapshot is offered before creating a farm', () => {
  const env = setup(null), snapshot = JSON.stringify({ fin: {}, ops: {}, settings: {} });
  let welcomed = false, booted = false;
  env.app.ui.welcome = () => { welcomed = true; };
  env.app.ui.boot = () => { booted = true; };
  env.getHandler()({ source: null, data: 'farm-native-ready', ports: [env.port] });
  env.port.onmessage({ data: JSON.stringify({ type: 'ready', text: snapshot }) });
  assert.equal(env.app.androidBackupData, snapshot);
  assert.equal(welcomed, true);
  env.app.ui.actions.androidRestore();
  assert.equal(booted, true);
  assert.ok(env.app.S.fin);
  env.runTimer();
  assert.equal(env.sent[0].type, 'backup');
});

test('declining a new farm preserves the recovered Android snapshot', () => {
  const env = setup(null, false), snapshot = JSON.stringify({ fin: {}, ops: {} });
  env.getHandler()({ source: null, data: 'farm-native-ready', ports: [env.port] });
  env.port.onmessage({ data: JSON.stringify({ type: 'ready', text: snapshot }) });
  env.app.start('blank');
  env.runTimer();
  assert.equal(env.app.S, null);
  assert.equal(env.app.androidBackupData, snapshot);
  assert.equal(env.sent.length, 0);
});

test('invalid recovered snapshots cannot be overwritten automatically', () => {
  const env = setup(null);
  env.getHandler()({ source: null, data: 'farm-native-ready', ports: [env.port] });
  env.port.onmessage({ data: JSON.stringify({ type: 'ready', text: '{"oops":true}' }) });
  env.runTimer();
  assert.equal(env.app.androidBackupUnavailable, true);
  assert.equal(env.app.androidBackupReady, undefined);
  assert.equal(env.sent.length, 0);
});
