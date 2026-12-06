/**
 * XSS regression test for assets/js/main.js: loads it in a vm with a minimal DOM stub, renders hostile data
 * through every render path (cards, timelines, popups) and checks the HTML written to innerHTML.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const SRC = fs.readFileSync(path.join(ROOT, 'assets', 'js', 'main.js'), 'utf8');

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

function loadMain() {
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
    localStorage: { getItem() { return null; }, setItem() {} },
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
  return { ctx, get, html, popupOf };
}

/* ─── Hostile data ─── */
const P = `"'><img src=x onerror=alert(1)><script>alert(1)</script>`;
const BAD_URL = 'javascript:alert(1)';

function evilProject(index) {
  return {
    index, isPM: true, isPL: true, client: P, title: `scheduling ${P}`, remarks: P, period: P, duration: P,
    teamSize: P, partners: [P, P], affiliatedInstitution: P, partnerInstitution: P,
    details: { situation: P, purpose: P, role: P, tasks: [P], achievements: P, notes: P },
  };
}

function evilData() {
  return {
    lastUpdated: P,
    counts: { projects: P, pm: P, journals: P, intl_conf: P, patents: P },
    basic: { summary: P, location: P, email: [P], googleSite: BAD_URL, titles: [P] },
    philosophy: { headline: P, lead: P, body: `${P}\n\n${P}`, pillars: [{ icon: P, title: P, desc: P }] },
    education: [
      { degree: P, major: P, period: P, institution: P, advisor: `Prof (${BAD_URL})`,
        thesis: { title: P, topic: P, priorLimitations: P, methodology: `1. ${P}`, performance: P } },
      { degree: P, major: P, period: P, institution: P, advisor: 'Advisor: X, https://a.example/"onmouseover="alert(1)' },
    ],
    workExperience: [
      { position: P, organization: P, division: P, period: P, region: P, roles: P, alt_service: P, responsibilities: [P], highlights: [P] },
      { position: P, organization: P, division: P, period: P, region: P, roles: P, responsibilities: [P], highlights: [P] },
    ],
    projects: [evilProject(27), evilProject(P)],
    publications: [
      { index: P, type: 'Journal', global: true, role: '1st Author', venue: P, year: P, remarks: P, link: BAD_URL, authors: P, title: P },
      { index: 2, type: 'Poster', link: ' JaVaScRiPt:alert(1)', authors: P, title: P },
      { index: 3, type: 'Conference', link: 'data:text/html,<script>alert(1)</script>', authors: P, title: P },
      { index: 4, type: 'Conference', link: 'java\tscript:alert(1)', authors: P, title: P },
    ],
    honors: [{ date: P, title: P, description: P, organization: P, remarks: P }],
    patents: [{ title: P, description: P, applicationNumber: P, applicationDate: P, applicant: P, authority: P, inventors: P, status: 'granted' }],
    activities: [{ role: P, organization: `${P} (${P})`, period: P, location: P }],
    skills: [{ label: P, items: [P, P], column: 1 }],
  };
}

function assertSafe(out, where) {
  assert.ok(out.length > 0, `${where}: nothing rendered`);
  assert.ok(out.includes('&lt;img src=x onerror=alert('), `${where}: payload must show as text`);
  assert.doesNotMatch(out, /<img|<script/i, `${where}: raw tag`);
  for (const [tag] of out.matchAll(/<[^<>]*>/g)) {
    assert.doesNotMatch(tag.replace(/"[^"]*"/g, '""'), /[\s"']on\w+=/i, `${where}: event attribute in ${tag}`);
  }
  assert.doesNotMatch(out, /="[^"]*'>/, `${where}: single-quote breakout`);
  for (const [, h] of out.matchAll(/(?:href|src)="([^"]*)"/g)) {
    assert.doesNotMatch(h.replace(/[\x00-\x20]/g, ''), /^(?!https?:|mailto:|#)[a-z][a-z0-9+.-]*:/i, `${where}: unsafe URL ${h}`);
  }
}

/* ─── One row per render path: [name, (app) => HTML] ─── */
const PATHS = [
  ['hero summary', a => a.html('heroSummary')],
  ['impact strip', a => a.html('impactStrip')],
  ['philosophy pillars', a => a.html('philosophyPillars')],
  ['philosophy popup', a => { a.get('philosophyMore').onclick(); return a.html('modalBody'); }],
  ['education timeline', a => a.html('educationTimeline')],
  ['education popup', a => a.popupOf('educationTimeline')],
  ['experience timeline', a => a.html('experienceTimeline')],
  ['experience popup', a => a.popupOf('experienceTimeline')],
  ['featured project card', a => a.html('featuredGrid')],
  ['project card + footer', a => a.html('projectsGrid')],
  ['project popup', a => { a.ctx.openProjectModal(evilProject(P)); return a.html('modalBody'); }],
  ['publication', a => a.html('pubList')],
  ['award', a => a.html('awardsList')],
  ['patent', a => a.html('patentsList')],
  ['activity', a => a.html('activitiesGrid')],
  ['skills card', a => a.html('skillsGrid')],
  ['contact', a => a.html('contactCards')],
];

for (const [name, pick] of PATHS) {
  test(`hostile data renders as text: ${name}`, () => {
    const app = loadMain();
    app.ctx.render(evilData());
    assertSafe(pick(app), name);
  });
}

test('javascript:/data: publication and contact links are dropped', () => {
  const app = loadMain();
  app.ctx.render(evilData());
  assert.doesNotMatch(app.html('pubList'), /href=/);
  assert.doesNotMatch(app.html('contactCards'), /href="\s*javascript:/i);
  assert.doesNotMatch(app.html('educationTimeline'), /href="\s*javascript:/i);
});

test('esc and safeUrl units', () => {
  const { ctx } = loadMain();
  const cases = [
    [ctx.esc('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;'],
    [ctx.esc(0), '0'], [ctx.esc(false), 'false'], [ctx.esc(null), ''], [ctx.esc(undefined), ''],
    [ctx.safeUrl('javascript:alert(1)'), ''], [ctx.safeUrl('  JAVASCRIPT:alert(1)'), ''],
    [ctx.safeUrl('java\tscript:alert(1)'), ''], [ctx.safeUrl('\x01javascript:alert(1)'), ''],
    [ctx.safeUrl('data:text/html,x'), ''], [ctx.safeUrl('vbscript:x'), ''], [ctx.safeUrl(null), ''], [ctx.safeUrl(''), ''],
    [ctx.safeUrl('https://a.example/?q="x"&y'), 'https://a.example/?q=&quot;x&quot;&amp;y'],
    [ctx.safeUrl('mailto:a@b.c'), 'mailto:a@b.c'], [ctx.safeUrl('data/resume-en.pdf'), 'data/resume-en.pdf'],
    [ctx.safeUrl('//evil.example/x'), ''], [ctx.safeUrl('\\\\evil.example'), ''], [ctx.safeUrl('/\\evil.example'), ''],
    [ctx.safeUrl('#projects'), '#projects'], [ctx.safeUrl('/x?a=1:2'), '/x?a=1:2'],
  ];
  cases.forEach(([got, want], i) => assert.equal(got, want, `case ${i}`));
});

test('normal content is unchanged: no double escaping, 0 still shown', () => {
  const app = loadMain();
  const data = {
    counts: { projects: 0, pm: 3 },
    basic: { summary: "R&D lead for 10+ years\nSamsung's 3 fabs", email: ['a@b.c'] },
    projects: [{ index: 27, title: 'R&D "Fab" scheduling', client: "Samsung's fab", period: '2020 - 2021', duration: '5m (5y)' }],
    publications: [{ index: 0, type: 'Journal', global: true, link: 'https://doi.org/10.1/x?a=1&b=2', authors: 'Lee & Kim', title: 'A&B' }],
    skills: [{ label: 'C++ & Python', items: ['<T>'], column: 1 }],
  };
  app.ctx.render(data);
  const all = ['heroSummary', 'impactStrip', 'projectsGrid', 'pubList', 'skillsGrid', 'contactCards'].map(app.html).join('\n');
  assert.doesNotMatch(all, /&amp;amp;|&amp;#39;|&amp;quot;/);
  assert.match(app.html('impactStrip'), /<span class="impact-num">0<\/span>/);
  assert.match(app.html('heroSummary'), /R&amp;D lead for <strong>10\+<\/strong> years/);
  assert.match(app.html('heroSummary'), /Samsung&#39;s <strong>3<\/strong> fabs/);
  assert.match(app.html('projectsGrid'), /R&amp;D &quot;Fab&quot; scheduling/);
  assert.match(app.html('projectsGrid'), /Samsung&#39;s fab/);
  assert.match(app.html('pubList'), /<span class="pub-num">\[0\]<\/span>/);
  assert.match(app.html('pubList'), /href="https:\/\/doi\.org\/10\.1\/x\?a=1&amp;b=2"/);
  assert.match(app.html('skillsGrid'), /C\+\+ &amp; Python.*&lt;T&gt;/);
  assert.match(app.html('contactCards'), /href="mailto:a@b\.c" target="_self"/);
});

test('real data (data/portfolio*.json) renders without errors', () => {
  for (const f of ['portfolio.json', 'portfolio.ko.json']) {
    const fp = path.join(ROOT, 'data', f);
    const app = loadMain();
    app.ctx.render(JSON.parse(fs.readFileSync(fp, 'utf8')));
    for (const id of ['impactStrip', 'projectsGrid', 'pubList', 'skillsGrid', 'contactCards']) {
      assert.ok(app.html(id).length > 0, `${f}: ${id} empty`);
    }
    assert.match(app.html('pubList'), /href="https:\/\//, `${f}: publication links dropped`);
  }
});
