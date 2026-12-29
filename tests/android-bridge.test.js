const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Android exports connect only to the native message channel', () => {
  let handler, removed = false;
  const sent = [];
  const original = () => {};
  const app = { download: original };
  const window = {
    addEventListener(name, fn) { assert.equal(name, 'message'); handler = fn; },
    removeEventListener(name, fn) { assert.equal(fn, handler); removed = true; }
  };
  vm.runInNewContext(fs.readFileSync('android/bridge.js', 'utf8'), { window, App: app });
  const port = { postMessage: value => sent.push(JSON.parse(value)) };
  handler({ source: {}, data: 'farm-native-ready', ports: [port] });
  assert.equal(app.download, original);
  handler({ source: null, data: 'other', ports: [port] });
  assert.equal(app.download, original);
  handler({ source: null, data: 'farm-native-ready', ports: [port] });
  assert.equal(removed, true);
  app.download('farm.csv', 'x,y', 'text/csv');
  assert.deepEqual(sent[0], { type: 'export', name: 'farm.csv', text: 'x,y', mime: 'text/csv' });
});
