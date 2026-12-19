import { db } from './db.js';
import { env, HttpError } from './core.js';
import { sendEmail, esc } from './email.js';

export const rupees = (paise) => 'Rs. ' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export async function loadOrderByNumber(number) {
  const { data } = await db().from('orders').select('*').eq('order_number', number).maybeSingle();
  return data;
}

export async function loadOrderById(id) {
  const { data } = await db().from('orders').select('*').eq('id', id).maybeSingle();
  return data;
}

export async function loadItems(orderId) {
  const { data } = await db().from('order_items').select('*').eq('order_id', orderId).order('name_snapshot');
  return data || [];
}

// Only what the customer is allowed to see
export function publicOrder(order, items) {
  return {
    number: order.order_number,
    status: order.status,
    paymentStatus: order.payment_status,
    createdAt: order.created_at,
    paidAt: order.paid_at,
    subtotalPaise: order.subtotal_paise,
    discountPaise: order.discount_paise,
    shippingPaise: order.shipping_paise,
    taxPaise: order.tax_paise,
    totalPaise: order.total_paise,
    couponCode: order.coupon_code,
    shippingAddress: order.shipping_address,
    trackingNumber: order.tracking_number,
    courier: order.courier,
    email: order.guest_email,
    items: items.map((i) => ({ name: i.name_snapshot, size: i.size, qty: i.qty, unitPaise: i.unit_price_paise, linePaise: i.line_total_paise })),
  };
}

export function mapDbError(error) {
  const m = String((error && error.message) || '');
  let x = m.match(/OUT_OF_STOCK:([^:]+):([A-Za-z]+)/);
  if (x) return new HttpError(409, 'OUT_OF_STOCK', x[1] + ' (' + x[2] + ') is sold out or does not have enough left.');
  x = m.match(/UNAVAILABLE:(.+)/);
  if (x) return new HttpError(409, 'UNAVAILABLE', x[1] + ' is no longer available.');
  if (m.includes('COUPON_INVALID')) return new HttpError(400, 'COUPON_INVALID', 'That coupon code is not valid.');
  if (m.includes('COUPON_MIN')) return new HttpError(400, 'COUPON_MIN', 'Your cart is below the minimum for this coupon.');
  if (m.includes('COUPON_LIMIT')) return new HttpError(400, 'COUPON_LIMIT', 'You have already used this coupon.');
  if (m.includes('TOTAL_TOO_LOW')) return new HttpError(400, 'TOTAL_TOO_LOW', 'The order total is too low to pay for online.');
  if (m.includes('BAD_ITEMS')) return new HttpError(400, 'BAD_ITEMS', 'Some items in your cart are not valid any more. Please review your cart.');
  if (m.includes('EMAIL_REQUIRED')) return new HttpError(400, 'INVALID', 'email: required');
  console.error('[db]', m);
  return new HttpError(500, 'DB', 'Could not complete that. Please try again.');
}

function emailHtml(order, items, link) {
  const rows = items
    .map((i) => `<tr><td style='padding:6px 0'>${esc(i.name_snapshot)} (${esc(i.size)}) x ${i.qty}</td><td style='padding:6px 0;text-align:right'>${rupees(i.line_total_paise)}</td></tr>`)
    .join('');
  return `<div style='font-family:Arial,sans-serif;max-width:520px;margin:0 auto;border:2px solid #111;border-radius:16px;overflow:hidden;background:#fff8f0;color:#111'>
<div style='background:#ff2e93;padding:12px 18px;font-weight:700'>order confirmed</div>
<div style='padding:18px'>
<h2 style='margin:0 0 6px'>thank you, bestie!</h2>
<p style='margin:0 0 14px'>Your order <b>${esc(order.order_number)}</b> is confirmed.</p>
<table style='width:100%;border-collapse:collapse'>${rows}
<tr><td style='padding-top:10px;border-top:2px solid #111'><b>Total</b></td><td style='padding-top:10px;border-top:2px solid #111;text-align:right'><b>${rupees(order.total_paise)}</b></td></tr></table>
<p style='margin:18px 0'><a href='${esc(link)}' style='background:#62E6DF;color:#111;border:2px solid #111;border-radius:999px;padding:10px 18px;text-decoration:none;font-weight:700'>view your order</a></p>
<p style='font-size:12px;opacity:.7'>Keep this email. The button above is your private link to this order and invoice.</p>
</div></div>`;
}

// Sends the confirmation email once. Never throws, so a mail problem cannot break a paid order.
export async function notifyPaid(orderId) {
  try {
    const { data: sent } = await db().from('order_events').select('id').eq('order_id', orderId).eq('type', 'email_confirmation_sent').limit(1);
    if (sent && sent.length) return;
    const order = await loadOrderById(orderId);
    if (!order || order.payment_status !== 'paid' || !order.guest_email) return;
    const items = await loadItems(orderId);
    const site = env('SITE_URL') || env('VITE_SITE_URL') || 'http://localhost:5173';
    const base = site.endsWith('/') ? site.slice(0, -1) : site;
    const link = base + '/#/order/' + order.order_number + '?t=' + order.access_token;
    const text = 'Your ALT NAILS order ' + order.order_number + ' is confirmed. Total ' + rupees(order.total_paise) + '. View it here: ' + link;
    const r = await sendEmail({ to: order.guest_email, subject: 'Order ' + order.order_number + ' confirmed', html: emailHtml(order, items, link), text });
    if (r.ok) {
      await db().from('order_events').insert({ order_id: orderId, type: 'email_confirmation_sent', message: 'Confirmation email sent', is_internal: true });
    }
  } catch (e) {
    console.error('[notifyPaid]', e && e.message);
  }
}
