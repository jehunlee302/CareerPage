// Career-history search: one box filters every career entry on the page, matching text in both languages.
const SEARCH_SECTIONS = ['research', 'education', 'workExperience', 'projects', 'publications', 'honors', 'patents', 'activities', 'skills'];
/* Status lines; the label, placeholder and clear text are in main.js I18N */
const SEARCH_STATUS = {
  en: { count: n => `${n} ${n === 1 ? 'match' : 'matches'}`, none: q => `No career entries match “${q}”` },
  ko: { count: n => `${n}개 일치`, none: q => `‘${q}’와 일치하는 이력이 없습니다` },
};
/* Common names the data never spells out */
const SEARCH_ALIASES = { '카이스트': 'kaist' };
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
      if (terms.every(t => [t, SEARCH_ALIASES[t]].some(x => x && (hay.includes(x) || tight.includes(x))))) keys.add(`${s}:${i}`);
    });
  }
  return keys;
}

/* ─── Page ─── */
function setupSearch() {
  const input = document.getElementById('careerSearch'); if (!input) return;
  const clear = () => { input.value = ''; onSearchInput(); };
  input.value = new URLSearchParams(location.search).get('q') || '';
  input.addEventListener('input', onSearchInput);
  /* Enter jumps to the first match; typing alone does not scroll */
  input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !normText(input.value)) return;
    e.preventDefault();
    input.blur(); // closes the phone keyboard
    [...document.querySelectorAll('section:not(#featured) [data-sk]')]
      .find(c => c.getClientRects().length && !c.dataset.filtered)?.scrollIntoView({ block: 'start' });
  });
  document.getElementById('searchClear').addEventListener('click', () => { clear(); input.focus(); });
  /* A link to a section the search hid clears the search first, so the jump lands */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (a && document.getElementById(a.hash.slice(1))?.hidden) clear();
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
  const input = document.getElementById('careerSearch');
  if (data) { _searchData[LANG] = data; if (input) input.placeholder = t('ui.searchPh'); }
  if (!input || !_searchData[LANG]) return;

  const q = input.value.trim(), active = normText(q) !== '';
  const other = LANG === 'ko' ? 'en' : 'ko';
  if (active && !(other in _searchData)) loadOtherLang(other);
  const withResearch = (d, l) => d && { ...d, research: RESEARCH_INTERESTS[l] };
  const keys = findMatches(q, withResearch(_searchData[LANG], LANG), withResearch(_searchData[other], other));

  let shown = 0;
  const changed = new Set(), owners = new Set(), live = new Set();
  document.querySelectorAll('section:not(#featured) [data-sk]').forEach(card => {
    const [s, idx] = card.dataset.sk.split(':');
    const hit = !active || idx.split(',').some(i => keys.has(`${s}:${i}`));
    if (card.hidden !== !hit) { card.hidden = !hit; changed.add(card.closest('.carousel')); }
    const sec = card.closest('section'), panel = card.closest('[data-panel]');
    owners.add(sec); if (panel) owners.add(panel);
    if (hit && !card.dataset.filtered) { shown++; live.add(sec); live.add(panel); }
  });
  /* Re-page only carousels whose matches changed, so other carousels keep their page */
  changed.forEach(grid => grid?._layout?.());
  owners.forEach(sec => {
    sec.hidden = active && !live.has(sec);
    /* Matches open their fold; clearing restores it */
    const fold = sec.querySelector(':scope > .fold'); if (!fold) return;
    if (active) { fold.dataset.was ??= fold.open; fold.open ||= live.has(sec); }
    else if (fold.dataset.was) { fold.open = fold.dataset.was === 'true'; delete fold.dataset.was; }
  });
  /* Featured cards repeat All Projects */
  document.getElementById('featured').hidden = active;
  document.getElementById('searchClear').hidden = !active;
  /* Matches in every tab show while searching */
  document.getElementById('awards')?.classList.toggle('searching', active);

  const tx = SEARCH_STATUS[LANG] || SEARCH_STATUS.en;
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
