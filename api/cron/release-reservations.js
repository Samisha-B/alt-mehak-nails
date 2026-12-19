import { route, send, env, HttpError } from '../_lib/core.js';
import { db } from '../_lib/db.js';

export const config = { api: { bodyParser: false } };

// Vercel Cron sends Authorization: Bearer <CRON_SECRET> when CRON_SECRET is set in the project.
export default route(['GET'], async (req, res) => {
  const secret = env('CRON_SECRET');
  if (!secret || req.headers.authorization !== 'Bearer ' + secret) throw new HttpError(401, 'UNAUTHORIZED', 'Unauthorized');
  const { data, error } = await db().rpc('release_expired_reservations');
  if (error) throw new HttpError(500, 'DB', 'release failed');
  send(res, 200, { released: data });
});
