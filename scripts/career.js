const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const ROOT = path.join(__dirname, '..');
const CAREER = path.join(ROOT, 'data', 'career');

function parseArgs(argv = process.argv) {
  const i = argv.indexOf('--lang');
  const lang = i >= 0 ? argv[i + 1] : 'en';
  if (!['en', 'ko'].includes(lang)) throw new Error(`--lang must be en or ko, got ${lang}`);
  return { lang, brief: argv.includes('--brief') };
}

function load(filename) {
  const fp = path.join(CAREER, filename);
  if (!fs.existsSync(fp)) { console.warn(`  ⚠ ${filename} not found, skipping`); return null; }
  return yaml.load(fs.readFileSync(fp, 'utf8'));
}

function loadMerged(prefix) {
  return fs.readdirSync(CAREER)
    .filter(f => f.startsWith(prefix) && f.endsWith('.yaml')).sort()
    .flatMap(f => { const d = load(f); return Array.isArray(d) ? d : []; })
    .sort((a, b) => (b.index || 0) - (a.index || 0)); // newest first
}

function extractLang(v, lang) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => extractLang(x, lang));
  if ('en' in v || 'ko' in v) return v[lang] || v.en || ''; // en fallback
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, extractLang(x, lang)]));
}

module.exports = { ROOT, parseArgs, load, loadMerged, extractLang };
