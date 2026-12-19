import { HttpError } from './core.js';

export const paise = (inr) => Math.round(Number(inr) * 100);
// keeps search text safe inside a filter string
export const clean = (s) => String(s || '').replace(/[^A-Za-z0-9@._+ -]/g, '').trim().slice(0, 60);
export const ist = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// every admin write goes through here
export async function audit(ctx, action, entity, entityId, diff) {
  const { error } = await ctx.db.from('audit_log').insert({ actor_id: ctx.user.id, action, entity, entity_id: entityId ? String(entityId) : null, diff: diff || null, ip: ctx.ip });
  if (error) console.error('[audit] failed', action);
}

export function mapError(error) {
  const m = String((error && error.message) || '');
  if (error && error.code === '23505') return new HttpError(409, 'DUPLICATE', 'That value is already used (a SKU, slug or coupon code must be unique).');
  if (error && error.code === '23503') return new HttpError(409, 'IN_USE', 'This is still used by other records.');
  if (m.includes('NOT_FOUND')) return new HttpError(404, 'NOT_FOUND', 'Not found');
  let x = m.match(/BAD_TRANSITION:([a-z_]+):([a-z_]+)/);
  if (x) return new HttpError(409, 'BAD_TRANSITION', 'An order cannot move from ' + x[1].split('_').join(' ') + ' to ' + x[2].split('_').join(' ') + '.');
  if (m.includes('TRACKING_REQUIRED')) return new HttpError(400, 'TRACKING_REQUIRED', 'Add the courier and tracking number before marking it shipped.');
  if (m.includes('BAD_RETURN_STATE')) return new HttpError(409, 'BAD_RETURN_STATE', 'That return is not in a state where this can be done.');
  if (m.includes('NO_CHANGE')) return new HttpError(400, 'NO_CHANGE', 'Nothing to change.');
  x = m.match(/BELOW_RESERVED:([0-9]+)/);
  if (x) return new HttpError(409, 'BELOW_RESERVED', 'Stock cannot go below ' + x[1] + ', which is held for unpaid orders.');
  if (m.includes('LAST_ADMIN')) return new HttpError(409, 'LAST_ADMIN', 'You cannot remove the last admin.');
  console.error('[admin]', m.slice(0, 160));
  return new HttpError(500, 'DB', 'Could not complete that. Please try again.');
}

// unwrap a supabase result or throw a friendly error
export function must(res) {
  if (res.error) throw mapError(res.error);
  return res.data;
}
