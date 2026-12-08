// Text size (ux-07): the navbar and footer button groups scale the root font; the step is kept in this browser.
{
  const STEPS = [12, 13, 14, 15].map(n => n / 13); // body px per step / 13: scales the whole type scale
  const DEFAULT = 1;
  const KEY = 'textStep'; // new key: old indexes meant other sizes
  let step = DEFAULT;
  try { const v = localStorage.getItem(KEY); if (STEPS[v]) step = Number(v); } catch { /* storage blocked: default */ }

  // --ts lets the clamp(..vw..) headings in style.css scale with the step too.
  const apply = () => {
    const root = document.documentElement;
    root.style.fontSize = `${STEPS[step] * 100}%`;
    root.style.setProperty('--ts', STEPS[step]);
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
