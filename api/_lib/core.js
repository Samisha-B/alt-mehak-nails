export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const env = (name) => process.env[name] || '';

export function need(name) {
  const v = process.env[name];
  if (!v) throw new HttpError(500, 'CONFIG', 'Server is missing ' + name);
  return v;
}

export async function readRaw(req) {
  const chunks = [];
  for await (const c of req) chunks.push(typeof c === 'string' ? Buffer.from(c) : c);
  return Buffer.concat(chunks);
}

export async function readJson(req) {
  const raw = await readRaw(req);
  if (!raw.length) return {};
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch (e) {
    throw new HttpError(400, 'BAD_JSON', 'Invalid JSON');
  }
}

export const query = (req) => new URL(req.url, 'http://localhost').searchParams;

export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify(body));
}

const hits = new Map();
export function rateLimit(req, bucket, max, windowMs) {
  const fwd = String(req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || 'ip');
  const key = bucket + ':' + fwd.split(',')[0].trim();
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) throw new HttpError(429, 'RATE_LIMIT', 'Too many requests. Please wait a moment and try again.');
  arr.push(now);
  hits.set(key, arr);
}

export function route(methods, fn) {
  return async (req, res) => {
    try {
      if (!methods.includes(req.method)) {
        res.setHeader('allow', methods.join(', '));
        return send(res, 405, { error: { code: 'METHOD', message: 'Method not allowed' } });
      }
      await fn(req, res);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: { code: e.code, message: e.message } });
      console.error('[api]', req.method, req.url, e && e.message);
      send(res, 500, { error: { code: 'SERVER', message: 'Something went wrong. Please try again.' } });
    }
  };
}
