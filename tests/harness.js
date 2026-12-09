// Loads assets/js/main.js in a vm with a minimal DOM stub; shared by the render tests.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'main.js'), 'utf8');

/* ─── DOM stub ─── */
function makeEl() {
  return {
    innerHTML: '', textContent: '', className: '', id: '', href: '', hidden: false,
    style: {}, dataset: {}, disabled: false, scrollLeft: 0, clientWidth: 0,
    nextElementSibling: null, parentNode: { insertBefore() {} }, nextSibling: null,
    setAttribute() {}, getAttribute() { return null; }, addEventListener() {},
    after() {}, append() {}, replaceChildren() {}, scrollTo() {}, focus() {},
    querySelector() { return makeEl(); }, querySelectorAll() { return []; },
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
  };
}

function loadMain(lang = null) {
  const els = new Map();
  const get = id => { if (!els.has(id)) els.set(id, makeEl()); return els.get(id); };
  const document = {
    documentElement: { setAttribute() {}, getAttribute() { return 'light'; }, lang: 'en' },
    body: { style: {} }, activeElement: null,
    getElementById: get, createElement: makeEl,
    querySelector() { return makeEl(); }, querySelectorAll() { return []; }, addEventListener() {},
  };
  const ctx = {
    document, console, innerWidth: 1280,
    localStorage: { getItem: k => (k === 'lang' ? lang : null), setItem() {} },
    window: { addEventListener() {}, scrollY: 0 },
    addEventListener() {}, removeEventListener() {}, getSelection() { return ''; },
    IntersectionObserver: class { observe() {} unobserve() {} },
    setTimeout() { return 0; }, clearTimeout() {},
  };
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'main.js' });
  const html = id => get(id).innerHTML;
  /* Popup HTML: click the first card with a detail body in a timeline grid */
  const popupOf = id => {
    get(id).onclick({ target: { closest: sel => (sel === 'a' ? null : { dataset: { detail: '0' } }) } });
    return html('modalBody');
  };
  return { ctx, get, html, popupOf, ids: () => [...els.keys()] };
}

module.exports = { loadMain };
