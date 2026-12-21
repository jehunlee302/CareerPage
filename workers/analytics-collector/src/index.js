const ALLOWED_ORIGIN = 'https://jehun-lee.work';
const MAX_BODY = 512; // bytes

function cors(origin) {
  // Pinned origin: other sites fail CORS
  const allow = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

function clamp(n, lo, hi) {
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(Math.max(n, lo), hi) : 0;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const headers = cors(origin);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return new Response(null, { status: 405, headers });

    const len = Number(request.headers.get('content-length') || '0');
    if (len > MAX_BODY) return new Response(null, { status: 413, headers });

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(null, { status: 400, headers });
    }

    const path = typeof body.path === 'string' ? body.path.slice(0, 200) : '/';
    const dwellMs = clamp(body.dwell_ms, 0, 86400000);
    const scrollPct = clamp(body.scroll_pct, 0, 100);

    // AE unbound in local dev: skip
    if (env && env.AE && typeof env.AE.writeDataPoint === 'function') {
      env.AE.writeDataPoint({
        indexes: [path],
        blobs: [path],
        doubles: [dwellMs, scrollPct],
      });
    }

    return new Response(null, { status: 204, headers });
  },
};
