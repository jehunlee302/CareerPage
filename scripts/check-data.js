// Checks that built JSON, index.html meta and YAML flags agree with the counts computed from data/career/*.yaml.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const { countCareer } = require('./counts');

const ROOT = path.join(__dirname, '..');
const CAREER = path.join(ROOT, 'data', 'career');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const loadAll = prefix => fs.readdirSync(CAREER)
  .filter(f => f.startsWith(prefix) && f.endsWith('.yaml'))
  .flatMap(f => yaml.load(fs.readFileSync(path.join(CAREER, f), 'utf8')) || []);
const loadOne = f => yaml.load(fs.readFileSync(path.join(CAREER, f), 'utf8')) || [];

const pubs = loadAll('publications-');
const counts = countCareer({
  projects: loadAll('projects-'), pubs, patents: loadOne('patents.yaml'),
});

for (const p of pubs) {
  if (/Korea(n)? (CDE|Institute)/.test(p.venue || '')) assert(!p.global, `Domestic venue marked global: ${p.title}`);
}

const en = JSON.parse(read('data/portfolio.json')), ko = JSON.parse(read('data/portfolio.ko.json'));
for (const [lang, built] of Object.entries({ en, ko })) {
  assert.deepStrictEqual(built.counts, counts, `${lang} portfolio JSON is stale; rebuild it`);
  assert(!/\{\w+\}/.test(built.basic.summary), `Unfilled placeholder in ${lang} summary`);
}

/* search.js pairs the two languages by position: same list sections, lengths and per-entry ids
   (id = the first language-neutral field an entry has) */
const entryId = x => x?.index ?? x?.period ?? x?.date ?? x?.applicationNumber ?? x?.column;
for (const s of new Set([...Object.keys(en), ...Object.keys(ko)])) {
  if (Array.isArray(en[s]) || Array.isArray(ko[s])) {
    assert.deepStrictEqual(ko[s]?.map(entryId), en[s]?.map(entryId), `${s}: entries differ between portfolio.json and portfolio.ko.json`);
  }
}

const meta = read('index.html').match(/(\d+) projects \(PM (\d+)\)/);
assert(meta, 'index.html meta description lost its "N projects (PM M)" text');
assert.deepStrictEqual([+meta[1], +meta[2]], [counts.projects, counts.pm], 'index.html meta counts differ from data');

console.log('check-data: ok', counts);
