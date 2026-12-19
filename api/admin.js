import { route, readJson, send, rateLimit, HttpError } from './_lib/core.js';
import { db, userFromReq } from './_lib/db.js';
import { parse } from './_lib/validate.js';
import { READS } from './_lib/adminRead.js';
import { WRITES } from './_lib/adminWrite.js';
import { NOTIFY } from './_lib/adminNotify.js';
import { REPORTS } from './_lib/adminReports.js';
import { PACKING } from './_lib/adminPacking.js';

export const config = { api: { bodyParser: false } };

const OPS = { ...READS, ...WRITES, ...NOTIFY, ...REPORTS, ...PACKING };

// ONE endpoint for the whole admin area (keeps the project under Vercel's free function limit).
// Every call: verified login -> role read from the DATABASE (never from the browser) -> zod-checked input -> action.
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'admin', 600, 600000);
  const user = await userFromReq(req);
  if (!user) throw new HttpError(401, 'UNAUTHORIZED', 'Please log in again.');
  const { data: prof } = await db().from('profiles').select('role').eq('id', user.id).maybeSingle();
  const role = prof && prof.role;
  if (role !== 'admin' && role !== 'staff') throw new HttpError(403, 'FORBIDDEN', 'This area is for the team.');

  const body = await readJson(req);
  const op = Object.prototype.hasOwnProperty.call(OPS, body && body.op) ? OPS[body.op] : null;
  if (!op) throw new HttpError(400, 'UNKNOWN_OP', 'Unknown action');
  if (op.admin && role !== 'admin') throw new HttpError(403, 'FORBIDDEN', 'Only an admin can do this.');

  const input = parse(op.schema, body);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || null;
  const out = await op.run({ user, role, ip, db: db() }, input);
  send(res, 200, out == null ? { ok: true } : out);
});
