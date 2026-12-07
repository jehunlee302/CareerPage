// Career-history search: one box filters every career entry on the page, matching text in both languages.
const SEARCH_SECTIONS = ['education', 'workExperience', 'projects', 'publications', 'honors', 'patents', 'activities', 'skills'];
const SEARCH_TEXT = {
  en: { label: 'Search career history', placeholder: 'e.g. scheduling, Samsung, RL', clear: 'Clear',
    count: n => `${n} ${n === 1 ? 'match' : 'matches'}`, none: q => `No career entries match “${q}”` },
  ko: { label: '이력 검색', placeholder: '예: 스케줄링, 삼성, 강화학습', clear: '지우기',
    count: n => `${n}개 일치`, none: q => `‘${q}’와 일치하는 이력이 없습니다` },
};
const _searchData = {};
let _searchStatusTimer = null;

/* ─── Matching ─── */
function normText(s) { return String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim(); }
/* Fields are joined with \x01, not a space, so a space-free term cannot run across two fields */
function flatText(v) {
  if (v == null || typeof v === 'boolean') return '';
  return typeof v === 'object' ? Object.values(v).map(flatText).join('\x01') : String(v);
}
/* Keys "section:i" of entries whose text in either language holds every query term, with or without spaces.
   Both JSON files come from the same YAML, so entry i is the same entry in both (check-data.js asserts it). */
function findMatches(query, cur, other) {
  const terms = normText(query).split(' ').filter(Boolean);
  const keys = new Set();
  if (!terms.length) return keys;
  for (const s of SEARCH_SECTIONS) {
    (cur?.[s] || []).forEach((entry, i) => {
      const hay = normText(`${flatText(entry)}\x01${flatText(other?.[s]?.[i])}`);
      const tight = hay.replace(/ /g, '');
      if (terms.every(t => hay.includes(t) || tight.includes(t))) keys.add(`${s}:${i}`);
    });
  }
  return keys;
}

/* ─── Page ─── */
function setupSearch() {
  const input = document.getElementById('careerSearch'); if (!input) return;
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', onSearchInput);
  document.getElementById('searchClear').addEventListener('click', () => { input.value = ''; onSearchInput(); input.focus(); });
  /* A link to a section the search hid clears the search first, so the jump lands */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && document.getElementById(a.hash.slice(1))?.hidden) { input.value = ''; onSearchInput(); }
  });
}
function onSearchInput() {
  const q = document.getElementById('careerSearch').value;
  applySearch();
  const url = new URL(location.href);
  if (normText(q)) url.searchParams.set('q', q); else url.searchParams.delete('q');
  /* Safari throws after ~100 calls in 30 s; the URL is a convenience, the filter already ran */
  try { history.replaceState(history.state, '', url); } catch { /* keep the old URL */ }
}
/* Called by main.js render() with the new data, and on every input */
function applySearch(data) {
  if (data) _searchData[LANG] = data;
  const input = document.getElementById('careerSearch');
  if (!input || !_searchData[LANG]) return;
  const tx = SEARCH_TEXT[LANG] || SEARCH_TEXT.en;
  document.getElementById('searchLabel').textContent = tx.label;
  document.getElementById('searchClear').textContent = tx.clear;
  input.placeholder = tx.placeholder;

  const q = input.value.trim(), active = normText(q) !== '';
  const other = LANG === 'ko' ? 'en' : 'ko';
  if (active && !(other in _searchData)) loadOtherLang(other);
  const keys = findMatches(q, _searchData[LANG], _searchData[other]);

  let shown = 0;
  const changed = new Set();
  document.querySelectorAll('section:not(#featured) [data-sk]').forEach(card => {
    const [s, idx] = card.dataset.sk.split(':');
    const hit = !active || idx.split(',').some(i => keys.has(`${s}:${i}`));
    if (card.hasAttribute('data-paged')) {
      if ((card.dataset.unmatched || '') !== (hit ? '' : '1')) changed.add(card.closest('.carousel'));
      card.dataset.unmatched = hit ? '' : '1';
    } else card.hidden = !hit;
    if (hit && !card.dataset.filtered) shown++;
  });
  /* Re-page only carousels whose matches changed, so other carousels keep their page */
  changed.forEach(grid => grid?._layout?.());
  document.querySelectorAll('section:not(#featured)').forEach(sec => {
    if (sec.querySelector('[data-sk]')) sec.hidden = active && !sec.querySelector('[data-sk]:not([hidden]):not([data-unmatched="1"]):not([data-filtered="1"])');
  });
  /* Featured cards repeat All Projects */
  document.getElementById('featured').hidden = active;
  document.getElementById('searchClear').hidden = !active;

  clearTimeout(_searchStatusTimer);
  _searchStatusTimer = setTimeout(() => {
    document.getElementById('searchStatus').textContent = !active ? '' : shown ? tx.count(shown) : tx.none(q);
  }, 300);
}
/* The other language is fetched once, on the first search; until it arrives (or after a failure, retried on the
   next input) only the current language is searched */
function loadOtherLang(lang) {
  _searchData[lang] = null;
  fetch(DATA_URLS[lang])
    .then(res => (res.ok ? res.json() : Promise.reject(res.status)))
    .then(d => { _searchData[lang] = d; applySearch(); })
    .catch(() => { delete _searchData[lang]; });
}

document.addEventListener('DOMContentLoaded', setupSearch);
