// Text size (ux-07): the navbar and footer button groups scale the root font; the step is kept in this browser.
{
  const STEPS = [[16.2, 12, 10.4], [17.5, 13, 11.3], [18.9, 14, 12.2], [20.2, 15, 13]]; // title / body / secondary px
  const DEFAULT = 1;
  const KEY = 'textStep'; // new key: old indexes meant other sizes
  let step = DEFAULT;
  try { const v = localStorage.getItem(KEY); if (/^[0-3]$/.test(v)) step = Number(v); } catch { /* storage blocked: default */ }

  // The root font follows the body size; --ts scales the clamp(..vw..) headings; title and secondary are pinned.
  const apply = () => {
    const root = document.documentElement;
    const [title, body, sub] = STEPS[step];
    const ts = body / 13;
    root.style.fontSize = `${ts * 100}%`;
    root.style.setProperty('--ts', ts);
    root.style.setProperty('--fs-title', `${title / 16 / ts}rem`);
    root.style.setProperty('--fs-sub', `${sub / 16 / ts}rem`);
    document.querySelectorAll('[data-text-step]').forEach(b => {
      const by = Number(b.dataset.textStep);
      b.disabled = by ? !STEPS[step + by] : step === DEFAULT;
    });
  };

  apply();
  document.addEventListener('DOMContentLoaded', apply);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-text-step]');
    if (!b) return;
    const by = Number(b.dataset.textStep);
    step = by ? step + by : DEFAULT;
    try { localStorage.setItem(KEY, step); } catch { /* storage blocked: this visit only */ }
    apply();
  });
}
