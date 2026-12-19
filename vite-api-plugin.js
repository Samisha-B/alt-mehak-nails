// Runs the /api functions inside `npm run dev`, so you do not need the Vercel CLI locally.
// On Vercel the same files in /api are deployed as serverless functions. This plugin is dev-only.
import { loadEnv } from 'vite';

export default function apiDev() {
  return {
    name: 'alt-nails-api-dev',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (!(k in process.env)) process.env[k] = v;
      }
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) return next();
        const url = new URL(req.url, 'http://localhost');
        const p = url.pathname.replace('/api/', '').replace(/[/]+$/, '');
        const parts = p.split('/');
        if (!/^[a-z0-9/_-]+$/i.test(p) || parts.some((s) => s.startsWith('_') || s === '')) {
          res.statusCode = 404;
          return res.end('Not found');
        }
        try {
          const mod = await server.ssrLoadModule('/api/' + p + '.js');
          await mod.default(req, res);
        } catch (e) {
          console.error('[api dev]', e);
          if (!res.headersSent) {
            res.statusCode = e && e.code === 'ERR_MODULE_NOT_FOUND' ? 404 : 500;
            res.setHeader('content-type', 'application/json');
          }
          if (!res.writableEnded) res.end(JSON.stringify({ error: { code: 'DEV_API', message: String((e && e.message) || e) } }));
        }
      });
    },
  };
}
