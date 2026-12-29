const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(initialSettings = {}, initialStore = {}) {
  const store = { ...initialStore }, nodes = [];
  let photo = '';
  const localStorage = {
    getItem: key => store[key] || null,
    setItem(key, value) { store[key] = value; },
    removeItem(key) { delete store[key]; }
  };
  function element(tag) {
    const node = { tag, style: {}, children: [], classList: { toggle() {}, add() {}, remove() {} },
      appendChild(child) { this.children.push(child); } };
    if (tag === 'canvas') {
      node.getContext = () => ({ fillRect() {}, drawImage() {} });
      node.toDataURL = () => photo;
    }
    nodes.push(node);
    return node;
  }
  const document = {
    head: element('head'), body: element('body'), documentElement: {
      style: { setProperty(key, value) { this[key] = value; } },
      setAttribute(key, value) { this[key] = value; }
    },
    createElement: element, addEventListener() {}
  };
  class FileReader {
    readAsDataURL(file) { this.result = file.data; this.onload(); }
  }
  class Image {
    constructor() { this.naturalWidth = 100; this.naturalHeight = 100; }
    set src(value) { photo = value; this.onload(); }
  }
  const app = {
    S: { settings: initialSettings }, toast() {}, save() {}, fetchWeather() {}, fetchFx() {}, syncNow() {},
    ui: { actions: {}, views: {}, render() {} }, esc: String
  };
  const window = { App: app, addEventListener() {} };
  vm.runInNewContext(fs.readFileSync('extra-polish.js', 'utf8'), {
    window, document, localStorage, FileReader, Image, navigator: { userAgent: '' },
    setTimeout() {}, clearTimeout() {}, matchMedia() { return { matches: false }; }
  });
  return { app, store, nodes, document };
}

test('theme changes are stored on the device, not in farm settings', () => {
  const { app, store, document } = setup();
  app.ui.actions.appearanceTheme('oled');
  assert.equal(document.documentElement['data-theme'], 'oled');
  assert.equal(JSON.parse(store['farm.appearance.v1']).theme, 'oled');
  assert.deepEqual(app.S.settings, {});
  app.ui.actions.appearanceTheme('white');
  assert.equal(document.documentElement['data-theme'], 'white');
});

test('replacing a local background with a same-size image updates the displayed photo', () => {
  const { app, store, nodes } = setup();
  const file = data => ({ files: [{ type: 'image/png', size: 10, data }] });
  app.ui.actions.bgUpload(null, file('data:image/jpeg;base64,AAAA'));
  const sky = nodes.find(node => node.className === 'fxsky');
  assert.match(sky.style.backgroundImage, /AAAA/);
  app.ui.actions.bgUpload(null, file('data:image/jpeg;base64,BBBB'));
  assert.match(sky.style.backgroundImage, /BBBB/);
  assert.equal(JSON.parse(store['farm.appearance.v1']).bgLocal, true);
  assert.deepEqual(app.S.settings, {});
});

test('existing farm appearance remains visible after upgrading', () => {
  const { app, nodes } = setup({ bgLocal: true }, { 'farm.bg.v1': 'data:image/jpeg;base64,OLD' });
  app.ui.render();
  const sky = nodes.find(node => node.className === 'fxsky');
  assert.match(sky.style.backgroundImage, /OLD/);
});

test('glass opacity is saved per device, restored and retained when switching themes', () => {
  const first = setup();
  first.app.ui.render();
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0.8');
  first.app.ui.actions.appearanceOpacity(null, { value: '75' });
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0.75');
  assert.equal(JSON.parse(first.store['farm.appearance.v1']).glassOpacity, 75);
  first.app.ui.actions.appearanceTheme('oled');
  first.app.ui.actions.appearanceTheme('glass');
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0.75');
  const restored = setup({}, first.store);
  restored.app.ui.render();
  assert.equal(restored.document.documentElement.style['--glass-opacity'], '0.75');
  assert.match(restored.app.ui.views.app(), /value="75" selected/);
  assert.deepEqual(restored.app.S.settings, {});
});

test('invalid saved or submitted opacity cannot make the page unreadable', () => {
  const { app, store, document } = setup({}, { 'farm.appearance.v1': '{"glassOpacity":0}' });
  app.ui.render();
  assert.equal(document.documentElement.style['--glass-opacity'], '0.8');
  app.ui.actions.appearanceOpacity(null, { value: '0' });
  assert.equal(document.documentElement.style['--glass-opacity'], '0.8');
  assert.equal(JSON.parse(store['farm.appearance.v1']).glassOpacity, 0);
});
