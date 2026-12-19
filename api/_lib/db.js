import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { env, need, HttpError } from './core.js';

let admin;

// Service-role client. Server only. It bypasses row level security, so every caller must check access itself.
export function db() {
  if (!admin) {
    const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
    if (!url) throw new HttpError(500, 'CONFIG', 'Server is missing SUPABASE_URL');
    admin = createClient(url, need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return admin;
}

export async function userFromReq(req) {
  const m = String(req.headers.authorization || '').match(/^Bearer (.+)$/i);
  if (!m) return null;
  const { data, error } = await db().auth.getUser(m[1]);
  return error || !data.user ? null : data.user;
}

function sameToken(a, b) {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
}

// The owner (signed in), anyone holding the private order link token, or the team (staff/admin, role read from the database)
// may see an order. Everyone else gets "not found" so order numbers cannot be guessed.
export async function authorizeOrder(req, order, token) {
  const user = await userFromReq(req);
  if (user && order.user_id && order.user_id === user.id) return user;
  if (token && sameToken(order.access_token, token)) return user;
  if (user) {
    const { data: p } = await db().from('profiles').select('role').eq('id', user.id).maybeSingle();
    if (p && (p.role === 'staff' || p.role === 'admin')) return user;
  }
  throw new HttpError(404, 'NOT_FOUND', 'Order not found');
}
