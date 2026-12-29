const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function setup() {
  const documentEvents = {}, windowEvents = {};
  let nav;
  class Element {
    constructor(tag) {
      this.tagName = tag;
      this.children = [];
      this.attributes = {};
      this.events = {};
      this.classes = new Set();
      this.classList = { toggle: (name, value) => value ? this.classes.add(name) : this.classes.delete(name) };
    }
    get firstChild() { return this.children[0]; }
    appendChild(child) {
      if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1);
      this.children.push(child); child.parent = this; return child;
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    getAttribute(name) { return this.attributes[name]; }
    addEventListener(name, fn) { this.events[name] = fn; }
    querySelector(selector) {
      return this.children.find(child => selector === '.' + child.className) || null;
    }
    contains(child) {
      return this === child || this.children.some(item => item.contains(child));
    }
    focus() { this.focused = true; }
  }
  const document = {
    head: new Element('head'),
    createElement(tag) { return new Element(tag); },
    querySelector(selector) { return selector === 'nav.bar' ? nav : null; },
    addEventListener(name, fn) { documentEvents[name] = fn; }
  };
  const window = {
    App: { ui: { render() { nav = new Element('nav'); nav.appendChild(new Element('a')); } } },
    addEventListener(name, fn) { windowEvents[name] = fn; }
  };
  vm.runInNewContext(fs.readFileSync('extra-nav.js', 'utf8'), { window, document });
  window.App.ui.render();
  return { window, documentEvents, windowEvents, getNav: () => nav };
}

test('menu opens, survives rendering and closes on Escape with focus restored', () => {
  const { window, documentEvents, getNav } = setup();
  let button = getNav().querySelector('.navtoggle');
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.events.click();
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  window.App.ui.render();
  button = getNav().querySelector('.navtoggle');
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  documentEvents.keydown({ key: 'Escape' });
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  assert.equal(button.focused, true);
});

test('menu closes on link selection, outside click, and hash changes', () => {
  const { documentEvents, windowEvents, getNav } = setup();
  const nav = getNav(), button = nav.querySelector('.navtoggle'), links = nav.querySelector('.navlinks');
  button.events.click();
  links.events.click({ target: { closest: () => true } });
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.events.click();
  documentEvents.click({ target: {} });
  assert.equal(button.getAttribute('aria-expanded'), 'false');
  button.events.click();
  windowEvents.hashchange();
  assert.equal(button.getAttribute('aria-expanded'), 'false');
});
