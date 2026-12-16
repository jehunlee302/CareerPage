const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'assets', 'css', 'style.css'), 'utf8');
const SCALE_PX = [11.3, 13, 14.5, 16, 17.5, 20, 28, 32, 44];
const ALLOWED = ['clamp(var(--fs-name), calc(3vw * var(--ts, 1)), var(--fs-name-max))', 'max(16px, var(--fs-lead))', '16px', '100%'];

test('type scale: tokens are exactly the agreed px set', () => {
  const tokens = [...CSS.matchAll(/--fs-[\w-]+:\s*([\d.]+)rem/g)].map(m => +m[1] * 16);
  assert.deepStrictEqual([...tokens].sort((a, b) => a - b), SCALE_PX);
});

test('type scale: every font-size is a token', () => {
  const bad = [...CSS.matchAll(/font-size:\s*([^;}\n]+)/g)].map(m => m[1].trim())
    .filter(v => !/^var\(--fs-[\w-]+\)$/.test(v) && !ALLOWED.includes(v));
  assert.deepStrictEqual(bad, []);
});

/* [token, multiplier] */
const LINE_HEIGHTS = [['title', 1.3], ['text', 1.6], ['row', 1.4], ['display', 1.15]];

test('line spacing: tokens are exactly the role table', () => {
  const tokens = [...CSS.matchAll(/--lh-([\w-]+):\s*([\d.]+);/g)].map(m => [m[1], +m[2]]);
  assert.deepStrictEqual(tokens, LINE_HEIGHTS);
});

test('line spacing: every line-height is a token or a marked exemption', () => {
  const bad = [...CSS.matchAll(/line-height:\s*([^\r\n]+)/g)].map(m => m[1].trim())
    .filter(v => !/^var\(--lh-(title|text|row|display)\);?$/.test(v) && !/^1;? \/\* lh-exempt: [\w ]+ \*\/$/.test(v));
  assert.deepStrictEqual(bad, []);
});

/* selectors of the base row rule */
const ROW_ITEMS = ['button', 'input', '.btn', '.nav-logo', '.nav-links a', '.detail-hint',
  '.tag', '.skill-tag', '.badge', '.alt-badge', '.modal-badge',
  '.section-label', '.impact-label', '.search-label', '.skill-category', '.activity-role',
  '.modal-field-label', '.modal-section-label', '.contact-label', '.contact-value',
  '.tl-region-sm', '.activity-location', '.award-remarks', '.paged-info', '.project-period',
  '.pub-num', '.project-num'];

test('line spacing: one-line items share the base row rule', () => {
  const rule = CSS.match(/\/\* One-line items \*\/\s*([^{]+)\{\s*line-height: var\(--lh-row\)\s*\}/);
  assert.deepStrictEqual(rule[1].split(',').map(s => s.trim()), ROW_ITEMS);
});
