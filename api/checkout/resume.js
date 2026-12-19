import { route, readJson, send, rateLimit, HttpError } from '../_lib/core.js';
import { authorizeOrder } from '../_lib/db.js';
import { keyId } from '../_lib/razorpay.js';
import { resumeSchema, parse } from '../_lib/validate.js';
import { loadOrderById } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

// Re-open payment for an order that is still waiting (for example the customer closed the payment window).
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'resume', 30, 600000);
  const d = parse(resumeSchema, await readJson(req));
  const order = await loadOrderById(d.orderId);
  if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
  await authorizeOrder(req, order, d.token);
  if (order.payment_status === 'paid') {
    return send(res, 200, { paid: true, orderNumber: order.order_number, accessToken: order.access_token });
  }
  const expired = order.status !== 'pending_payment' || !order.razorpay_order_id || (order.reservation_expires_at && new Date(order.reservation_expires_at) < new Date());
  if (expired) throw new HttpError(410, 'EXPIRED', 'This order expired. Please place it again.');
  send(res, 200, {
    orderId: order.id,
    orderNumber: order.order_number,
    accessToken: order.access_token,
    razorpayOrderId: order.razorpay_order_id,
    amount: order.total_paise,
    currency: 'INR',
    keyId: keyId(),
  });
});
