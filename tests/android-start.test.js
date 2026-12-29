const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('Android startup clears old app caches without touching farm data', async () => {
  const html = fs.readFileSync('android/android-start.html', 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const keys = new Set(['farm-v19', 'farm-v20', 'other-cache']);
  const storage = { farm: 'saved data' };
  let unregistered = false, navigated;
  const navigator = { serviceWorker: { getRegistrations: async () => [{ unregister: async () => { unregistered = true; } }] } };
  const caches = { keys: async () => Array.from(keys), delete: async key => keys.delete(key) };
  const document = { getElementById() { return { addEventListener() {} }; } };
  vm.runInNewContext(script, {
    navigator, caches, document, window: { caches }, localStorage: storage,
    location: { replace: url => { navigated = url; } }
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(unregistered, true);
  assert.deepEqual(Array.from(keys), ['other-cache']);
  assert.equal(storage.farm, 'saved data');
  assert.equal(navigated, './index.html');
});
