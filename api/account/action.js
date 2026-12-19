import { z } from 'zod';
import { route, readJson, send, rateLimit, HttpError } from '../_lib/core.js';
import { db, userFromReq } from '../_lib/db.js';
import { refundPayment } from '../_lib/razorpay.js';
import { parse } from '../_lib/validate.js';
import { rupees } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

const REASONS = ['wrong_size', 'poor_fit', 'damaged', 'wrong_item', 'colour_mismatch', 'quality_issue', 'arrived_late', 'changed_mind', 'other'];

const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel'), orderId: z.string().uuid() }),
  z.object({ action: z.literal('return'), orderId: z.string().uuid(), reasonCode: z.enum(REASONS), details: z.string().trim().max(1000).optional() }),
  z.object({ action: z.literal('delete_account') }),
]);

function mapError(error) {
  const m = String((error && error.message) || '');
  if (m.includes('NOT_FOUND')) return new HttpError(404, 'NOT_FOUND', 'Order not found');
  if (m.includes('NOT_CANCELLABLE')) return new HttpError(409, 'NOT_CANCELLABLE', 'This order has already shipped or closed, so it can no longer be cancelled.');
  if (m.includes('NOT_RETURNABLE')) return new HttpError(409, 'NOT_RETURNABLE', 'Returns can only be requested for delivered orders.');
  if (m.includes('RETURN_WINDOW')) return new HttpError(409, 'RETURN_WINDOW', 'The return window for this order has closed.');
  if (m.includes('RETURN_EXISTS')) return new HttpError(409, 'RETURN_EXISTS', 'A return has already been requested for this order.');
  console.error('[account]', m.slice(0, 120));
  return new HttpError(500, 'DB', 'Could not complete that. Please try again.');
}

// Customer actions that change orders. Only the signed-in owner can use them; the database re-checks ownership and rules.
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'account', 30, 600000);
  const user = await userFromReq(req);
  if (!user) throw new HttpError(401, 'UNAUTHORIZED', 'Please log in again.');
  const d = parse(schema, await readJson(req));

  if (d.action === 'cancel') {
    const { data, error } = await db().rpc('cancel_order', { p_order_id: d.orderId, p_user: user.id });
    if (error) throw mapError(error);
    let refund = 'none';
    if (data.refund_needed) {
      try {
        const rf = await refundPayment(data.razorpay_payment_id, data.amount_paise, { order: data.order_number, reason: 'customer cancelled' });
        await db().from('refunds').insert({
          order_id: data.order_id,
          payment_id: data.payment_id,
          razorpay_refund_id: rf.id,
          amount_paise: data.amount_paise,
          reason: 'Cancelled by customer',
          status: rf.status === 'processed' ? 'processed' : 'pending',
          created_by: user.id,
        });
        await db().from('orders').update({ payment_status: 'refunded' }).eq('id', data.order_id);
        await db().from('order_events').insert({ order_id: data.order_id, type: 'refund_initiated', message: 'Refund of ' + rupees(data.amount_paise) + ' started. It reaches your account in 5-7 working days.' });
        refund = 'started';
      } catch (e) {
        console.error('[account] refund failed for', data.order_number);
        await db().from('order_events').insert([
          { order_id: data.order_id, type: 'refund_pending', message: 'Your refund is being arranged by our team.' },
          { order_id: data.order_id, type: 'refund_failed', message: 'Automatic refund failed: ' + String((e && e.message) || 'unknown').slice(0, 200), is_internal: true },
        ]);
        refund = 'manual';
      }
    }
    return send(res, 200, { ok: true, refund, amountPaise: data.amount_paise });
  }

  if (d.action === 'return') {
    const { data, error } = await db().rpc('request_return', { p_order_id: d.orderId, p_user: user.id, p_reason: d.reasonCode, p_details: d.details || null });
    if (error) throw mapError(error);
    return send(res, 200, { ok: true, orderNumber: data.order_number });
  }

  // delete_account: a request only. Orders are kept for accounting; the shop team completes it.
  const { error } = await db().from('profiles').update({ deletion_requested_at: new Date().toISOString() }).eq('id', user.id);
  if (error) throw new HttpError(500, 'DB', 'Could not save your request. Please try again.');
  send(res, 200, { ok: true });
});
