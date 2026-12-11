// Career-search matching table for assets/js/search.js findMatches(), over the real built JSON.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const ctx = { document: { addEventListener() {} } };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets', 'js', 'search.js'), 'utf8'), ctx);
const load = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'));
const EN = load('portfolio.json'), KO = load('portfolio.ko.json');
const XSS = '<img src=x onerror=alert(1)>';
const FIXTURE = { honors: [{ title: 'plain', organization: 'board' }, { title: `award ${XSS}` }] };
const find = (q, cur, other) => [...ctx.findMatches(q, cur, other)].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* [case, query, current-language data, other-language data, check(keys)] */
const CASES = [
  ['case-insensitive', 'PWC', EN, KO, k => ['workExperience:0', 'projects:0'].every(x => k.includes(x))],
  ['full-width = half-width', 'ＰｗＣ', EN, KO, k => same(k, find('PwC', EN, KO))],
  ['NFD Hangul = NFC', '컨설턴트'.normalize('NFD'), KO, EN, k => k.includes('workExperience:0') && same(k, find('컨설턴트', KO, EN))],
  ['extra spaces, every term must match', '  rag   samsung ', EN, KO, k => k.includes('projects:0') && k.every(x => find('samsung', EN, KO).includes(x) && find('rag', EN, KO).includes(x))],
  ['Korean query on the English page', '삼성', EN, KO, k => ['workExperience:0', 'honors:5'].every(x => k.includes(x))],
  ['other language not loaded yet', '삼성', EN, undefined, k => k.length === 0],
  ['Korean spacing: 데이터분석 finds 데이터 분석', '데이터분석', KO, EN, k => k.includes('projects:1')],
  ['space-free term does not run across two fields', 'plainboard', FIXTURE, undefined, k => k.length === 0],
  ['no match','zzqxv', EN, KO, k => k.length === 0],
  ['카이스트 finds the KAIST entries', '카이스트', EN, KO, k => k.includes('education:0') && same(k, find('KAIST', EN, KO))],
  ['research focus cards are searched', 'twin', { research: [{ title: 'Digital Twin' }] }, undefined, k => same(k, ['research:0'])],
  ['empty query filters nothing', '   ', EN, KO, k => k.length === 0],
  ['markup in the query is a literal string', XSS, FIXTURE, undefined, k => same(k, ['honors:1'])],
  ['markup query in real data', XSS, EN, KO, k => k.length === 0],
];

for (const [name, q, cur, other, check] of CASES) {
  test(`search: ${name}`, () => {
    const keys = find(q, cur, other);
    assert.ok(check(keys), `${JSON.stringify(q)} → ${keys.join(' ')}`);
  });
}
