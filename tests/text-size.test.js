// Text-size table for assets/js/text-size.js (ux-07): saved step, clicks, limits, blocked storage.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'text-size.js'), 'utf8');

// Runs the script against a stub page with one 가−/가/가+ group; returns the root style and a click helper.
function page(saved, { blocked = false, old } = {}) {
  const store = new Map([...(saved === undefined ? [] : [['textStep', saved]]), ...(old === undefined ? [] : [['textSize', old]])]);
  const vars = {}, rootStyle = { fontSize: '', setProperty: (k, v) => { vars[k] = String(v); } };
  const buttons = ['-1', '0', '1'].map(textStep => ({ dataset: { textStep }, disabled: false, closest() { return this; } }));
  let onClick;
  const localStorage = blocked
    ? { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }
    : { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
  const document = {
    documentElement: { style: rootStyle },
    querySelectorAll: () => buttons,
    addEventListener: (type, fn) => { if (type === 'click') onClick = fn; },
  };
  vm.runInNewContext(SRC, { document, localStorage });
  const [smaller, reset, larger] = buttons;
  const click = b => { if (!b.disabled) onClick({ target: b }); };
  return { rootStyle, vars, store, smaller, reset, larger, click };
}

/* [case, saved value, options, actions(p), expected root font-size, check(p)] */
const pct = n => `${(n / 13) * 100}%`;
// title and secondary px the pinned tokens give at a body size
const pinned = (p, body) => ['--fs-title', '--fs-sub'].map(k => Math.round(parseFloat(p.vars[k]) * 16 * (body / 13) * 1000) / 1000).join('/');
const CASES = [
  ['no saved step = default 100%, reset disabled', undefined, {}, () => {}, '100%', p => p.reset.disabled && !p.smaller.disabled && !p.larger.disabled],
  ['saved largest step applies before paint', '3', {}, () => {}, pct(15), p => p.larger.disabled && !p.reset.disabled && p.vars['--ts'] === String(15 / 13) && pinned(p, 15) === '20.2/13'],
  ['saved smallest step applies', '0', {}, () => {}, pct(12), p => p.smaller.disabled && !p.reset.disabled && pinned(p, 12) === '16.2/10.4'],
  ['junk saved value = default', 'x', {}, () => {}, '100%', p => p.vars['--ts'] === '1' && pinned(p, 13) === '17.5/11.3'],
  ['saved array property name = default', 'length', {}, () => {}, '100%', p => p.vars['--ts'] === '1'],
  ['out-of-range saved value = default', '9', {}, () => {}, '100%', p => p.vars['--ts'] === '1'],
  ['old textSize key is ignored', undefined, { old: '0' }, () => {}, '100%', p => p.vars['--ts'] === '1'],
  ['larger twice: saved, --ts follows', undefined, {}, p => { p.click(p.larger); p.click(p.larger); }, pct(15), p => p.store.get('textStep') === '3' && p.vars['--ts'] === String(15 / 13)],
  ['cannot go past the largest step', '3', {}, p => p.click(p.larger), pct(15), p => p.store.get('textStep') === '3'],
  ['cannot go below the smallest step', '0', {}, p => p.click(p.smaller), pct(12), p => p.store.get('textStep') === '0'],
  ['moving down re-enables larger', '3', {}, p => p.click(p.smaller), pct(14), p => !p.larger.disabled && !p.smaller.disabled && pinned(p, 14) === '18.9/12.2'],
  ['reset returns to default and saves it', '3', {}, p => p.click(p.reset), '100%', p => p.store.get('textStep') === '1' && !p.larger.disabled],
  ['storage blocked: default, clicks still work', undefined, { blocked: true }, p => p.click(p.larger), pct(14), p => p.vars['--ts'] === String(14 / 13)],
];

for (const [name, saved, opts, act, size, check] of CASES) {
  test(`text size: ${name}`, () => {
    const p = page(saved, opts);
    act(p);
    assert.equal(p.rootStyle.fontSize, size);
    assert.ok(check(p));
  });
}
