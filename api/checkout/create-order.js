import { route, readJson, send, rateLimit, HttpError } from '../_lib/core.js';
import { db, userFromReq } from '../_lib/db.js';
import { createRzpOrder, keyId } from '../_lib/razorpay.js';
import { createOrderSchema, parse } from '../_lib/validate.js';
import { mapDbError } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

export default route(['POST'], async (req, res) => {
  rateLimit(req, 'create', 20, 600000);
  const d = parse(createOrderSchema, await readJson(req));
  const user = await userFromReq(req);
  const email = user ? user.email : d.email;
  if (!email) throw new HttpError(400, 'INVALID', 'email: required');

  // The database prices the cart, checks stock, reserves it for 15 minutes and creates the order in one transaction.
  const { data, error } = await db().rpc('place_order', {
    p: {
      user_id: user ? user.id : null,
      guest_email: email,
      items: d.items.map((i) => ({ variant_id: i.variantId, qty: i.qty })),
      shipping_address: d.shippingAddress,
      billing_address: d.billingAddress || d.shippingAddress,
      shipping_method: d.shippingMethod,
      coupon_code: d.couponCode || null,
      idempotency_key: d.idempotencyKey,
      utm_source: d.utmSource || null,
      device: d.device || null,
    },
  });
  if (error) throw mapDbError(error);

  if (data.payment_status === 'paid') {
    return send(res, 200, { paid: true, orderNumber: data.order_number, accessToken: data.access_token });
  }

  if (!data.razorpay_order_id) {
    try {
      const rz = await createRzpOrder(data.total_paise, data.order_number, { order_id: data.order_id });
      const { error: upErr } = await db().from('orders').update({ razorpay_order_id: rz.id }).eq('id', data.order_id);
      if (upErr) throw new Error('could not save razorpay order id');
      data.razorpay_order_id = rz.id;
    } catch (e) {
      // give the stock back right away
      await db().from('orders').update({ reservation_expires_at: new Date(Date.now() - 1000).toISOString() }).eq('id', data.order_id);
      await db().rpc('release_expired_reservations');
      throw e instanceof HttpError ? e : new HttpError(502, 'RAZORPAY', 'Could not start the payment. Please try again.');
    }
  }

  send(res, 200, {
    orderId: data.order_id,
    orderNumber: data.order_number,
    accessToken: data.access_token,
    razorpayOrderId: data.razorpay_order_id,
    amount: data.total_paise,
    currency: 'INR',
    keyId: keyId(),
  });
});
