// site-01: below the intro (hero to research), every section folds to its title row.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', process.env.FOLD_HTML || 'index.html'), 'utf8');
const OPEN = ['hero', 'impact', 'philosophy', 'research', 'search'];

test('every section after the intro is a fold with a title summary', () => {
  const secs = [...html.matchAll(/<section id="(\w+)"[^>]*>\s*(<[^>]+>)\s*(<summary><h2[^>]*>)?/g)];
  assert.ok(secs.length > 10);
  for (const [, id, first, summary] of secs) {
    if (OPEN.includes(id)) continue;
    assert.match(first, /^<details class="fold/, `#${id} does not fold`);
    assert.ok(summary, `#${id} fold has no title summary`);
  }
});
