import { z } from 'zod';
import { HttpError } from './core.js';

const phone = z.string().trim().regex(/^[6-9][0-9]{9}$/, 'Enter a 10-digit mobile number');

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the recipient name').max(80),
  phone,
  line1: z.string().trim().min(3, 'Enter the address').max(120),
  line2: z.string().trim().max(120).optional().default(''),
  landmark: z.string().trim().max(80).optional().default(''),
  city: z.string().trim().min(2, 'Enter the city').max(60),
  state: z.string().trim().min(2, 'Choose the state').max(60),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a 6-digit pincode'),
});

const item = z.object({ variantId: z.string().uuid(), qty: z.number().int().min(1).max(10) });

export const priceSchema = z.object({
  items: z.array(item).min(1).max(50),
  couponCode: z.string().trim().max(40).optional(),
});

export const createOrderSchema = z.object({
  items: z.array(item).min(1).max(50),
  email: z.string().trim().toLowerCase().email().max(254).optional(),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  shippingMethod: z.enum(['standard']).default('standard'),
  couponCode: z.string().trim().max(40).optional(),
  idempotencyKey: z.string().uuid(),
  utmSource: z.string().max(100).optional(),
  device: z.string().max(50).optional(),
});

export const verifySchema = z.object({
  orderId: z.string().uuid(),
  token: z.string().uuid().optional(),
  razorpay_order_id: z.string().min(5).max(64),
  razorpay_payment_id: z.string().min(5).max(64),
  razorpay_signature: z.string().min(10).max(200),
});

export const resumeSchema = z.object({ orderId: z.string().uuid(), token: z.string().uuid().optional() });

export const pincodeSchema = z.object({ pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Enter a 6-digit pincode') });

export function parse(schema, data) {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const i = r.error.issues[0];
  const where = i.path.length ? i.path.join('.') + ': ' : '';
  throw new HttpError(400, 'INVALID', where + i.message);
}
