// build.mjs supplies REVISION, PATHS, INLINE, LIMITS and the progress handler.
const types = {
  js: 'text/javascript; charset=utf-8',
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  webp: 'image/webp',
  png: 'image/png',
  svg: 'image/svg+xml',
  md: 'text/plain; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
};
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/progress') return progress(request, env, LIMITS);
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
    if (url.pathname === '/api/health') {
      try {
        const ok = await env.DB.prepare(
          'SELECT 1 AS ready FROM checkpoints WHERE 1=0 UNION ALL SELECT 1 AS ready',
        ).first();
        if (ok?.ready !== 1) throw Error();
        return Response.json(
          { ready: true, revision: REVISION.slice(0, 10), edge: request.cf?.colo || null },
          { headers: { 'Cache-Control': 'no-store' } },
        );
      } catch {
        return Response.json({ ready: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
      }
    }
    const name = url.pathname === '/' ? '/index.html' : url.pathname;
    const own = Object.hasOwn(INLINE, name);
    if (!own && !PATHS.has(name)) return new Response('Not found', { status: 404 });
    const headers = {
      'Content-Type': types[name.split('.').pop()] || 'application/octet-stream',
      'Cache-Control': name.endsWith('.html')
        ? 'no-cache'
        : 'public, max-age=600, stale-while-revalidate=3600',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    };
    if (own) return new Response(request.method === 'HEAD' ? null : INLINE[name], { headers });
    // Only paths present at build time are valid. A pinned SHA makes the upstream cache immutable.
    const upstream =
      'https://raw.githubusercontent.com/LiriothTeltanion/LeonidaGuide/' + REVISION + '/docs' + name;
    try {
      const asset = await fetch(upstream, {
        method: request.method,
        redirect: 'error',
        cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 86400, '400-599': 0 } },
      });
      if (asset.status === 200) return new Response(asset.body, { headers });
    } catch {}
    return new Response('Asset unavailable. Try the GitHub Pages edition.', {
      status: 502,
      headers: { 'Cache-Control': 'no-store' },
    });
  },
};
