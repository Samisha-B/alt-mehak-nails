import { route, readRaw, send, HttpError } from '../_lib/core.js';
import { db } from '../_lib/db.js';
import { webhookSignature, safeEqualHex } from '../_lib/razorpay.js';
import { notifyPaid } from '../_lib/orders.js';

// The signature is computed over the exact raw bytes, so the body must not be parsed first.
export const config = { api: { bodyParser: false } };

export default route(['POST'], async (req, res) => {
  const raw = await readRaw(req);
  const sig = String(req.headers['x-razorpay-signature'] || '');
  if (!sig || !safeEqualHex(webhookSignature(raw), sig)) throw new HttpError(400, 'BAD_SIGNATURE', 'Invalid signature');

  let ev;
  try {
    ev = JSON.parse(raw.toString('utf8'));
  } catch (e) {
    throw new HttpError(400, 'BAD_JSON', 'Invalid JSON');
  }

  const eventId = String(req.headers['x-razorpay-event-id'] || '');
  if (eventId) {
    const { data: seen } = await db().from('webhook_events').select('id').eq('id', eventId).maybeSingle();
    if (seen) return send(res, 200, { ok: true, duplicate: true });
  }

  const pay = ev.payload && ev.payload.payment && ev.payload.payment.entity;
  if (pay && pay.order_id) {
    const { data: order } = await db().from('orders').select('id').eq('razorpay_order_id', pay.order_id).maybeSingle();
    if (order && (ev.event === 'payment.captured' || ev.event === 'order.paid')) {
      const { error } = await db().rpc('confirm_payment', {
        p_order_id: order.id,
        p_rzp_order_id: pay.order_id,
        p_payment_id: pay.id,
        p_amount: pay.amount,
        p_method: pay.method || null,
        p_raw: { id: pay.id, status: pay.status, method: pay.method, amount: pay.amount, currency: pay.currency },
        p_source: 'webhook',
      });
      if (error && !String(error.message).includes('MISMATCH')) {
        console.error('[webhook] confirm failed', String(error.message).slice(0, 120));
        throw new HttpError(500, 'CONFIRM', 'Could not process the event');
      }
      if (!error) await notifyPaid(order.id);
    } else if (order && ev.event === 'payment.failed') {
      await db().rpc('mark_payment_failed', {
        p_order_id: order.id,
        p_rzp_order_id: pay.order_id,
        p_payment_id: pay.id,
        p_reason: pay.error_description || 'Payment failed',
        p_raw: { id: pay.id, status: pay.status, method: pay.method, amount: pay.amount },
      });
    }
  }

  if (eventId) await db().from('webhook_events').upsert({ id: eventId, type: String(ev.event || '') }, { onConflict: 'id', ignoreDuplicates: true });
  send(res, 200, { ok: true });
});
