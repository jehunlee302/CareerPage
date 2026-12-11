// ux-05: one view at a time — every section belongs to a view the nav and CSS know.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), css = read('assets/css/style.css');

test('each section has a view with a nav link and a CSS hide rule', () => {
  const sections = [...html.matchAll(/<section id="([\w-]+)"( data-view="(\w+)")?/g)];
  const navViews = new Set([...html.matchAll(/<a href="#([\w-]+)" data-view="(\w+)"/g)].map(m => m[2]));
  assert.ok(sections.length > 10);
  for (const [, id, , view] of sections) {
    assert.ok(view, `#${id} has no data-view`);
    assert.ok(navViews.has(view), `no nav link for view ${view}`);
    assert.ok(css.includes(`body[data-view=${view}]:not(.searching) main > section:not([data-view=${view}])`), `no CSS rule for ${view}`);
  }
  for (const [, href, view] of html.matchAll(/<a href="#([\w-]+)" data-view="(\w+)"/g))
    assert.ok(html.includes(`<section id="${href}" data-view="${view}"`), `nav #${href} is not in view ${view}`);
});
