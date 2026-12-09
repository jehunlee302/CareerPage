// Render golden for assets/js/main.js: every innerHTML (and the detail popups) for frozen en/ko data must match tests/golden/render.<lang>.json.
// After an intended markup change: UPDATE_GOLDEN=1 npm test, then review the golden diff.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadMain } = require('./harness');

const GOLDEN = path.join(__dirname, 'golden');

// Card click on a grid: the stub card carries the project number the real card has in data-proj-index.
const clickCard = (app, grid, index) => {
  app.get(grid).onclick({ target: { closest: sel => (sel === '.project-card' ? { dataset: { projIndex: String(index) } } : null) } });
  return app.html('modalBody');
};

function snapshot(data, lang) {
  const app = loadMain(lang);
  app.ctx.render(data);
  const out = Object.fromEntries(app.ids().filter(id => app.html(id)).sort().map(id => [id, app.html(id)]));
  const popups = {
    philosophy: () => { app.get('philosophyMore').onclick(); return app.html('modalBody'); },
    education: () => app.popupOf('educationTimeline'),
    experience: () => app.popupOf('experienceTimeline'),
    featuredCard: () => clickCard(app, 'featuredGrid', data.projects[0].index),
    projectCard: () => clickCard(app, 'projectsGrid', data.projects[0].index),
  };
  for (const [name, open] of Object.entries(popups)) {
    app.get('modalBody').innerHTML = '';
    out[`popup:${name}`] = open();
  }
  return out;
}

for (const lang of ['en', 'ko']) {
  test(`render golden: ${lang}`, () => {
    const data = JSON.parse(fs.readFileSync(path.join(GOLDEN, `input.${lang}.json`), 'utf8'));
    const got = snapshot(data, lang);
    const file = path.join(GOLDEN, `render.${lang}.json`);
    if (process.env.UPDATE_GOLDEN) fs.writeFileSync(file, JSON.stringify(got, null, 1) + '\n');
    const want = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(got['popup:projectCard'].includes(data.projects[0].title), 'project card click opens its popup');
    for (const key of new Set([...Object.keys(want), ...Object.keys(got)])) assert.equal(got[key], want[key], `${lang} ${key} differs`);
  });
}
