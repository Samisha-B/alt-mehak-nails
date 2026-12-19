import { route, readJson, send, rateLimit, HttpError } from '../_lib/core.js';
import { db, authorizeOrder } from '../_lib/db.js';
import { checkoutSignature, safeEqualHex, fetchPayment, capturePayment } from '../_lib/razorpay.js';
import { verifySchema, parse } from '../_lib/validate.js';
import { loadOrderById, notifyPaid } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

// Called by the browser right after Razorpay reports success. Nothing is trusted from the browser:
// the signature is checked against the order id stored in OUR database, then the payment is re-read from Razorpay.
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'verify', 30, 600000);
  const d = parse(verifySchema, await readJson(req));
  const order = await loadOrderById(d.orderId);
  if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
  await authorizeOrder(req, order, d.token);

  if (order.payment_status === 'paid') {
    return send(res, 200, { ok: true, orderNumber: order.order_number, accessToken: order.access_token });
  }
  if (!order.razorpay_order_id) throw new HttpError(400, 'INVALID', 'This order has no payment to verify');

  const expected = checkoutSignature(order.razorpay_order_id, d.razorpay_payment_id);
  if (!safeEqualHex(expected, d.razorpay_signature)) {
    throw new HttpError(400, 'BAD_SIGNATURE', 'We could not verify this payment.');
  }

  let pay = await fetchPayment(d.razorpay_payment_id);
  if (pay.order_id !== order.razorpay_order_id) throw new HttpError(400, 'BAD_SIGNATURE', 'We could not verify this payment.');
  if (pay.status === 'authorized') pay = await capturePayment(pay.id, pay.amount);
  if (pay.status !== 'captured') throw new HttpError(402, 'NOT_PAID', 'The payment was not completed.');

  const { error } = await db().rpc('confirm_payment', {
    p_order_id: order.id,
    p_rzp_order_id: order.razorpay_order_id,
    p_payment_id: pay.id,
    p_amount: pay.amount,
    p_method: pay.method || null,
    p_raw: { id: pay.id, status: pay.status, method: pay.method, amount: pay.amount, currency: pay.currency },
    p_source: 'verify',
  });
  if (error) {
    console.error('[verify] confirm failed', String(error.message).slice(0, 120));
    throw new HttpError(500, 'CONFIRM', 'Payment received but the order could not be updated yet. It will be confirmed shortly.');
  }
  await notifyPaid(order.id);
  send(res, 200, { ok: true, orderNumber: order.order_number, accessToken: order.access_token });
});
