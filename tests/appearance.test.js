const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup(initialSettings = {}, initialStore = {}) {
  const store = { ...initialStore }, nodes = [], listeners = {}, output = {};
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
    createElement: element,
    addEventListener(type, handler) { (listeners[type] ||= []).push(handler); },
    getElementById(id) { return id === 'glass-opacity-value' ? output : null; }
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
  function dispatch(type, target) {
    for (const handler of listeners[type] || []) handler({ target });
  }
  return { app, store, nodes, document, dispatch, output, localStorage };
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

test('slider previews the full range and saves on release without rerendering', () => {
  const first = setup();
  first.app.ui.render();
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0.8');
  const input = { id: 'glass-opacity', value: '0', setAttribute(key, value) { this[key] = value; } };
  first.dispatch('input', input);
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0');
  assert.equal(first.output.textContent, '0%');
  assert.equal(first.store['farm.appearance.v1'], undefined);
  first.dispatch('change', input);
  assert.equal(JSON.parse(first.store['farm.appearance.v1']).glassOpacity, 0);
  input.value = '37';
  first.dispatch('input', input);
  first.dispatch('change', input);
  assert.equal(first.document.documentElement.style['--glass-opacity'], '0.37');
  assert.equal(input['aria-valuetext'], '37%');
  input.value = '100';
  first.dispatch('input', input);
  first.dispatch('change', input);
  assert.equal(first.document.documentElement.style['--glass-opacity'], '1');
  assert.equal(JSON.parse(first.store['farm.appearance.v1']).glassOpacity, 100);
  first.app.ui.actions.appearanceTheme('oled');
  first.app.ui.actions.appearanceTheme('glass');
  assert.equal(first.document.documentElement.style['--glass-opacity'], '1');
  const restored = setup({}, first.store);
  restored.app.ui.render();
  assert.equal(restored.document.documentElement.style['--glass-opacity'], '1');
  assert.match(restored.app.ui.views.app(), /type="range" min="0" max="100" step="1" value="100"/);
  assert.deepEqual(restored.app.S.settings, {});
});

test('glassy text colour can be overridden and is remembered', () => {
  const { app, store, document } = setup();
  app.ui.render();
  assert.equal(document.documentElement['data-tone'], 'dark');
  app.ui.actions.appearanceText('dark');
  app.ui.render();
  assert.equal(document.documentElement['data-tone'], 'light');
  app.ui.actions.appearanceText('purple');
  assert.equal(JSON.parse(store['farm.appearance.v1']).glassText, 'dark');
  const restored = setup({}, store);
  restored.app.ui.render();
  assert.equal(restored.document.documentElement['data-tone'], 'light');
});

test('light and dark glass controls preserve existing opacity and theme settings', () => {
  const { app, store, document } = setup({}, {
    'farm.appearance.v1': '{"theme":"glass","glassOpacity":37,"glassText":"auto"}'
  });
  app.ui.actions.appearanceText('white');
  assert.equal(document.documentElement['data-tone'], 'dark');
  assert.equal(document.documentElement.style['--glass-opacity'], '0.37');
  assert.match(app.ui.views.app(), /White text \/ dark glass/);
  app.ui.actions.appearanceText('dark');
  assert.equal(document.documentElement['data-tone'], 'light');
  assert.match(app.ui.views.app(), /Dark text \/ light glass/);
  assert.equal(JSON.parse(store['farm.appearance.v1']).theme, 'glass');
  assert.equal(JSON.parse(store['farm.appearance.v1']).glassOpacity, 37);
});

test('invalid saved or submitted opacity is rejected and failed saves restore the prior value', () => {
  const { app, document, dispatch, localStorage, output } = setup({}, { 'farm.appearance.v1': '{"glassOpacity":101}' });
  app.ui.render();
  assert.equal(document.documentElement.style['--glass-opacity'], '0.8');
  const input = { id: 'glass-opacity', value: '101', setAttribute() {} };
  dispatch('change', input);
  assert.equal(document.documentElement.style['--glass-opacity'], '0.8');
  assert.equal(input.value, '80');
  input.value = '0';
  dispatch('input', input);
  localStorage.setItem = () => { throw new Error('storage full'); };
  dispatch('change', input);
  assert.equal(document.documentElement.style['--glass-opacity'], '0.8');
  assert.equal(input.value, '80');
  assert.equal(output.textContent, '80%');
});
