import crypto from 'node:crypto';
import { need, HttpError } from './core.js';

const API = 'https://api.razorpay.com/v1';

function auth() {
  return 'Basic ' + Buffer.from(need('RAZORPAY_KEY_ID') + ':' + need('RAZORPAY_KEY_SECRET')).toString('base64');
}

async function rz(path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { authorization: auth(), 'content-type': 'application/json' } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new HttpError(502, 'RAZORPAY', (j.error && j.error.description) || 'Razorpay request failed');
  return j;
}

export const createRzpOrder = (amount, receipt, notes) =>
  rz('/orders', { method: 'POST', body: JSON.stringify({ amount, currency: 'INR', receipt, notes }) });

export const fetchPayment = (id) => rz('/payments/' + encodeURIComponent(id));

export const capturePayment = (id, amount) =>
  rz('/payments/' + encodeURIComponent(id) + '/capture', { method: 'POST', body: JSON.stringify({ amount, currency: 'INR' }) });

// Full or partial refund of a captured payment (amount in paise)
export const refundPayment = (id, amount, notes) =>
  rz('/payments/' + encodeURIComponent(id) + '/refund', { method: 'POST', body: JSON.stringify({ amount, speed: 'normal', notes }) });

export function safeEqualHex(a, b) {
  const x = Buffer.from(String(a), 'utf8');
  const y = Buffer.from(String(b), 'utf8');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Checkout signature = HMAC-SHA256(order_id + '|' + payment_id) with the key secret
export function checkoutSignature(orderId, paymentId) {
  return crypto.createHmac('sha256', need('RAZORPAY_KEY_SECRET')).update(orderId + '|' + paymentId).digest('hex');
}

// Webhook signature = HMAC-SHA256(raw request body) with the webhook secret
export function webhookSignature(rawBody) {
  return crypto.createHmac('sha256', need('RAZORPAY_WEBHOOK_SECRET')).update(rawBody).digest('hex');
}

export const keyId = () => need('RAZORPAY_KEY_ID');
