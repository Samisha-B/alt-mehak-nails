import { z } from 'zod';
import crypto from 'node:crypto';
import { HttpError } from './core.js';
import { refundPayment } from './razorpay.js';
import { notifyPaid, rupees } from './orders.js';
import { audit, mapError, must, paise } from './adminKit.js';

const uuid = z.string().uuid();
const iso = z.string().datetime({ offset: true }).nullable().optional();
const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL'];

const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'set';

async function uniqueSlug(db, base, selfId) {
  let slug = base;
  let n = 1;
  for (;;) {
    const { data } = await db.from('products').select('id').eq('slug', slug).maybeSingle();
    if (!data || data.id === selfId) return slug;
    n += 1;
    slug = base + '-' + n;
  }
}

const variantSchema = z.object({
  id: uuid.optional(),
  size: z.enum(SIZES),
  sku: z.string().trim().min(2).max(40),
  stockQty: z.number().int().min(0).max(100000).optional(),
  lowStockThreshold: z.number().int().min(0).max(1000).default(5),
  priceOverrideInr: z.number().min(0).max(100000).nullable().optional(),
});

const imageSchema = z.object({
  id: uuid.optional(),
  storagePath: z.string().max(200).regex(/^products[/][A-Za-z0-9._/-]+$/).refine((p) => !p.includes('..')),
  alt: z.string().trim().max(200).default(''),
  isHover: z.boolean().default(false),
});

const productSchema = z.object({
  id: uuid.optional(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().max(60).regex(/^[a-z0-9-]*$/).optional(),
  description: z.string().trim().max(2000).default(''),
  collectionId: uuid.nullable().optional(),
  shape: z.string().trim().max(40).default(''),
  length: z.string().trim().max(40).default(''),
  finish: z.string().trim().max(40).default(''),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).nullable().optional(),
  tag: z.string().trim().max(30).default(''),
  priceInr: z.number().min(1).max(100000),
  compareAtInr: z.number().min(0).max(100000).nullable().optional(),
  hsnCode: z.string().trim().max(10).default(''),
  gstRate: z.number().min(0).max(28),
  weightGrams: z.number().int().min(1).max(2000),
  isPublished: z.boolean(),
  comingSoon: z.boolean().default(false),
  publishAt: iso,
  unpublishAt: iso,
  variants: z.array(variantSchema).min(1).max(6),
  images: z.array(imageSchema).max(8).default([]),
});

const settingsSchema = z.object({
  freeShippingInr: z.number().min(0).max(1000000),
  flatShippingInr: z.number().min(0).max(10000),
  gstEnabled: z.boolean(),
  businessName: z.string().trim().min(1).max(80),
  gstin: z.string().trim().toUpperCase().regex(/^([0-9A-Z]{15})?$/),
  businessAddress: z.string().trim().max(300),
  businessState: z.string().trim().max(40),
  pickupPincode: z.string().trim().regex(/^([1-9][0-9]{5})?$/),
  supportEmail: z.string().trim().max(120).refine((v) => v === '' || /^[^@ ]+@[^@ ]+[.][^@ ]+$/.test(v)),
  lowStockDefault: z.number().int().min(0).max(1000),
  returnWindowDays: z.number().int().min(0).max(60),
  leadTimeDays: z.number().int().min(0).max(365),
  abandonedAfterHours: z.number().int().min(1).max(720),
  vipLtvInr: z.number().min(0).max(10000000),
  vipOrderCount: z.number().int().min(1).max(1000),
  highReturnRatePercent: z.number().int().min(1).max(100),
});

const couponSchema = z.object({
  id: uuid.optional(),
  code: z.string().trim().regex(/^[A-Za-z0-9_-]{3,30}$/),
  type: z.enum(['percent', 'flat']),
  value: z.number().min(1).max(100000),
  minSubtotalInr: z.number().min(0).max(1000000).default(0),
  maxDiscountInr: z.number().min(0).max(1000000).nullable().optional(),
  startsAt: iso,
  endsAt: iso,
  usageLimit: z.number().int().min(1).nullable().optional(),
  perUserLimit: z.number().int().min(1).nullable().optional(),
  isActive: z.boolean(),
}).refine((c) => c.type !== 'percent' || (c.value <= 100 && Number.isInteger(c.value)), { message: 'A percent coupon must be a whole number up to 100' });

export const WRITES = {
  'orders.transition': {
    schema: z.object({ id: uuid, to: z.string().min(3).max(30), trackingNumber: z.string().trim().max(60).optional(), courier: z.string().trim().max(40).optional(), note: z.string().trim().max(200).optional() }),
    run: async (ctx, d) => {
      const { data, error } = await ctx.db.rpc('admin_transition_order', { p_order_id: d.id, p_to: d.to, p_actor: ctx.user.id, p_tracking: d.trackingNumber || null, p_courier: d.courier || null, p_note: d.note || null });
      if (error) throw mapError(error);
      await audit(ctx, 'order.' + d.to, 'order', d.id, { from: data.from, to: data.to });
      return data;
    },
  },

  'orders.update': {
    schema: z.object({ id: uuid, trackingNumber: z.string().trim().max(60).optional(), courier: z.string().trim().max(40).optional(), notes: z.string().trim().max(2000).optional() }),
    run: async (ctx, d) => {
      const before = must(await ctx.db.from('orders').select('tracking_number,courier,notes').eq('id', d.id).maybeSingle());
      if (!before) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
      const patch = {};
      if (d.trackingNumber !== undefined) patch.tracking_number = d.trackingNumber || null;
      if (d.courier !== undefined) patch.courier = d.courier || null;
      if (d.notes !== undefined) patch.notes = d.notes || null;
      if (!Object.keys(patch).length) throw new HttpError(400, 'INVALID', 'Nothing to update');
      must(await ctx.db.from('orders').update(patch).eq('id', d.id));
      if (patch.tracking_number && patch.tracking_number !== before.tracking_number) {
        must(await ctx.db.from('order_events').insert({ order_id: d.id, type: 'tracking_updated', actor_id: ctx.user.id, actor_role: 'admin', message: 'Tracking: ' + (patch.courier || before.courier || '') + ' ' + patch.tracking_number }));
      }
      await audit(ctx, 'order.update', 'order', d.id, { before, after: patch });
      return { ok: true };
    },
  },

  'orders.resend': {
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      must(await ctx.db.from('order_events').delete().eq('order_id', id).eq('type', 'email_confirmation_sent'));
      await notifyPaid(id);
      await audit(ctx, 'order.resend_email', 'order', id, null);
      return { ok: true };
    },
  },

  'orders.refund': {
    admin: true,
    schema: z.object({ id: uuid, amountInr: z.number().positive().max(1000000), reason: z.string().trim().min(3).max(200), restock: z.boolean().default(false), returnId: uuid.optional() }),
    run: async (ctx, d) => {
      const db = ctx.db;
      const order = must(await db.from('orders').select('id,order_number,status,payment_status,total_paise').eq('id', d.id).maybeSingle());
      if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
      const pay = must(await db.from('payments').select('id,razorpay_payment_id').eq('order_id', d.id).eq('status', 'captured').order('created_at').limit(1).maybeSingle());
      if (!pay) throw new HttpError(409, 'NO_PAYMENT', 'This order has no captured payment to refund.');
      const prior = must(await db.from('refunds').select('amount_paise,status').eq('order_id', d.id));
      const done = prior.filter((r) => r.status !== 'failed').reduce((a, r) => a + r.amount_paise, 0);
      const amount = paise(d.amountInr);
      if (amount > order.total_paise - done) throw new HttpError(400, 'TOO_MUCH', 'You can refund at most ' + rupees(order.total_paise - done) + ' on this order.');

      const rf = await refundPayment(pay.razorpay_payment_id, amount, { order: order.order_number, reason: d.reason.slice(0, 60) });
      must(await db.from('refunds').insert({ order_id: d.id, payment_id: pay.id, razorpay_refund_id: rf.id, amount_paise: amount, reason: d.reason, status: rf.status === 'processed' ? 'processed' : 'pending', created_by: ctx.user.id }));
      const full = done + amount >= order.total_paise;
      must(await db.from('orders').update({ payment_status: full ? 'refunded' : 'partially_refunded' }).eq('id', d.id));
      must(await db.from('order_events').insert({ order_id: d.id, type: 'refund_initiated', actor_id: ctx.user.id, actor_role: 'admin', message: 'Refund of ' + rupees(amount) + ' started. It reaches your account in 5-7 working days.' }));

      let restocked = false;
      if (d.restock) {
        const mv = must(await db.from('inventory_movements').select('id').eq('order_id', d.id).in('reason', ['cancel', 'return']).limit(1));
        if (!mv.length) {
          const items = must(await db.from('order_items').select('variant_id,qty').eq('order_id', d.id).not('variant_id', 'is', null));
          for (const it of items) {
            const { error } = await db.rpc('admin_adjust_stock', { p_variant: it.variant_id, p_delta: it.qty, p_reason: 'return', p_note: 'Refund restock ' + order.order_number, p_actor: ctx.user.id });
            if (error) throw mapError(error);
          }
          restocked = true;
        }
      }

      if (d.returnId) {
        must(await db.from('returns').update({ status: 'refunded', resolved_at: new Date().toISOString() }).eq('id', d.returnId));
        if (order.status === 'returned') {
          const { error } = await db.rpc('admin_transition_order', { p_order_id: d.id, p_to: 'refunded', p_actor: ctx.user.id, p_tracking: null, p_courier: null, p_note: null });
          if (error) throw mapError(error);
        }
      }
      await audit(ctx, 'order.refund', 'order', d.id, { amount_paise: amount, reason: d.reason, restocked, refund: rf.id });
      return { ok: true, restocked, full };
    },
  },

  'returns.action': {
    schema: z.object({ id: uuid, action: z.enum(['approve', 'reject', 'receive']), restock: z.boolean().default(false) }),
    run: async (ctx, d) => {
      const { data, error } = await ctx.db.rpc('admin_return_action', { p_return_id: d.id, p_action: d.action, p_actor: ctx.user.id, p_restock: d.restock });
      if (error) throw mapError(error);
      await audit(ctx, 'return.' + d.action, 'return', d.id, { order: data.order_number, restock: d.restock });
      return data;
    },
  },

  'products.save': {
    schema: productSchema,
    run: async (ctx, d) => {
      const db = ctx.db;
      const sizes = d.variants.map((v) => v.size);
      if (new Set(sizes).size !== sizes.length) throw new HttpError(400, 'INVALID', 'Each size can only appear once.');
      const slug = await uniqueSlug(db, d.slug || slugify(d.name), d.id);
      const row = {
        name: d.name,
        slug,
        description: d.description || null,
        collection_id: d.collectionId || null,
        shape: d.shape || null,
        length: d.length || null,
        finish: d.finish || null,
        color_hex: d.colorHex || null,
        tag: d.tag || null,
        base_price_paise: paise(d.priceInr),
        compare_at_price_paise: d.compareAtInr ? paise(d.compareAtInr) : null,
        hsn_code: d.hsnCode || null,
        gst_rate_percent: d.gstRate,
        weight_grams: d.weightGrams,
        is_published: d.isPublished,
        coming_soon: d.comingSoon,
        publish_at: d.publishAt || null,
        unpublish_at: d.unpublishAt || null,
        updated_at: new Date().toISOString(),
      };
      let id = d.id;
      let before = null;
      if (id) {
        before = must(await db.from('products').select('name,slug,base_price_paise,is_published,coming_soon,publish_at,unpublish_at,gst_rate_percent').eq('id', id).maybeSingle());
        if (!before) throw new HttpError(404, 'NOT_FOUND', 'Product not found');
        must(await db.from('products').update(row).eq('id', id));
      } else {
        id = must(await db.from('products').insert(row).select('id').single()).id;
      }

      try {
        for (const v of d.variants) {
          const vr = { sku: v.sku.toUpperCase(), low_stock_threshold: v.lowStockThreshold, price_override_paise: v.priceOverrideInr == null ? null : paise(v.priceOverrideInr) };
          if (v.id) {
            must(await db.from('product_variants').update({ ...vr, updated_at: new Date().toISOString() }).eq('id', v.id).eq('product_id', id));
          } else {
            const stock = v.stockQty || 0;
            const nv = must(await db.from('product_variants').insert({ ...vr, product_id: id, size: v.size, stock_qty: stock }).select('id').single());
            if (stock > 0) must(await db.from('inventory_movements').insert({ variant_id: nv.id, delta: stock, reason: 'restock', actor_id: ctx.user.id, note: 'Initial stock' }));
          }
        }
      } catch (e) {
        if (!d.id) {
          await db.from('product_variants').delete().eq('product_id', id);
          await db.from('products').delete().eq('id', id);
        }
        throw e;
      }

      const existing = must(await db.from('product_images').select('id,storage_path').eq('product_id', id));
      const keep = new Set(d.images.filter((i) => i.id).map((i) => i.id));
      const gone = existing.filter((e) => !keep.has(e.id));
      if (gone.length) {
        must(await db.from('product_images').delete().in('id', gone.map((g) => g.id)));
        await db.storage.from('product-images').remove(gone.map((g) => g.storage_path));
      }
      let hoverSet = false;
      for (const [i, im] of d.images.entries()) {
        const hover = im.isHover && !hoverSet;
        if (hover) hoverSet = true;
        const ir = { alt: im.alt || null, sort_order: i, is_hover_image: hover };
        if (im.id) must(await db.from('product_images').update(ir).eq('id', im.id).eq('product_id', id));
        else must(await db.from('product_images').insert({ ...ir, product_id: id, storage_path: im.storagePath }));
      }

      await audit(ctx, d.id ? 'product.update' : 'product.create', 'product', id, { before, after: { name: row.name, slug, price_paise: row.base_price_paise, published: row.is_published } });
      return { id, slug };
    },
  },

  'products.duplicate': {
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      const db = ctx.db;
      const p = must(await db.from('products').select('*').eq('id', id).maybeSingle());
      if (!p) throw new HttpError(404, 'NOT_FOUND', 'Product not found');
      const vs = must(await db.from('product_variants').select('size,sku,low_stock_threshold,price_override_paise').eq('product_id', id));
      const { id: oldId, created_at, updated_at, legacy_id, ...rest } = p;
      const slug = await uniqueSlug(db, slugify(p.name + ' copy'), null);
      const np = must(await db.from('products').insert({ ...rest, name: p.name + ' (copy)', slug, is_published: false, is_deleted: false }).select('id').single());
      const tag = crypto.randomBytes(2).toString('hex').toUpperCase();
      try {
        for (const v of vs) {
          must(await db.from('product_variants').insert({ product_id: np.id, size: v.size, sku: (v.sku + '-' + tag).slice(0, 40), low_stock_threshold: v.low_stock_threshold, price_override_paise: v.price_override_paise, stock_qty: 0 }));
        }
      } catch (e) {
        await db.from('product_variants').delete().eq('product_id', np.id);
        await db.from('products').delete().eq('id', np.id);
        throw e;
      }
      await audit(ctx, 'product.duplicate', 'product', np.id, { from: id });
      return { id: np.id };
    },
  },

  'products.delete': {
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      must(await ctx.db.from('products').update({ is_deleted: true, is_published: false, updated_at: new Date().toISOString() }).eq('id', id));
      await audit(ctx, 'product.delete', 'product', id, null);
      return { ok: true };
    },
  },

  'products.restore': {
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      must(await ctx.db.from('products').update({ is_deleted: false, updated_at: new Date().toISOString() }).eq('id', id));
      await audit(ctx, 'product.restore', 'product', id, null);
      return { ok: true };
    },
  },

  'uploads.sign': {
    schema: z.object({ contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']), size: z.number().int().min(1).max(3145728) }),
    run: async ({ db }, d) => {
      const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[d.contentType];
      const path = 'products/' + new Date().toISOString().slice(0, 7) + '/' + crypto.randomUUID() + '.' + ext;
      const { data, error } = await db.storage.from('product-images').createSignedUploadUrl(path);
      if (error) throw new HttpError(500, 'STORAGE', 'Could not prepare the upload.');
      return { path, token: data.token, publicUrl: db.storage.from('product-images').getPublicUrl(path).data.publicUrl };
    },
  },

  'inventory.adjust': {
    schema: z.object({ variantId: uuid, delta: z.number().int().min(-10000).max(10000).refine((n) => n !== 0), reason: z.enum(['manual', 'restock']).default('manual'), note: z.string().trim().max(200).default('') }),
    run: async (ctx, d) => {
      const { data, error } = await ctx.db.rpc('admin_adjust_stock', { p_variant: d.variantId, p_delta: d.delta, p_reason: d.reason, p_note: d.note, p_actor: ctx.user.id });
      if (error) throw mapError(error);
      await audit(ctx, 'inventory.adjust', 'variant', d.variantId, { delta: d.delta, reason: d.reason, note: d.note, stock_after: data.stock_qty });
      return data;
    },
  },

  'coupons.save': {
    admin: true,
    schema: couponSchema,
    run: async (ctx, d) => {
      const row = {
        code: d.code.toUpperCase(),
        type: d.type,
        value: d.type === 'percent' ? d.value : paise(d.value),
        min_subtotal_paise: paise(d.minSubtotalInr),
        max_discount_paise: d.type === 'percent' && d.maxDiscountInr ? paise(d.maxDiscountInr) : null,
        starts_at: d.startsAt || null,
        ends_at: d.endsAt || null,
        usage_limit: d.usageLimit || null,
        per_user_limit: d.perUserLimit || null,
        is_active: d.isActive,
      };
      let id = d.id;
      if (id) must(await ctx.db.from('coupons').update(row).eq('id', id));
      else id = must(await ctx.db.from('coupons').insert(row).select('id').single()).id;
      await audit(ctx, d.id ? 'coupon.update' : 'coupon.create', 'coupon', id, row);
      return { id };
    },
  },

  'coupons.delete': {
    admin: true,
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      const c = must(await ctx.db.from('coupons').select('code,used_count').eq('id', id).maybeSingle());
      if (!c) throw new HttpError(404, 'NOT_FOUND', 'Coupon not found');
      if (c.used_count > 0) throw new HttpError(409, 'IN_USE', 'This coupon was used already. Switch it off instead of deleting it.');
      must(await ctx.db.from('coupons').delete().eq('id', id));
      await audit(ctx, 'coupon.delete', 'coupon', id, { code: c.code });
      return { ok: true };
    },
  },

  'settings.save': {
    admin: true,
    schema: settingsSchema,
    run: async (ctx, d) => {
      const row = {
        free_shipping_threshold_paise: paise(d.freeShippingInr),
        flat_shipping_paise: paise(d.flatShippingInr),
        gst_enabled: d.gstEnabled,
        business_name: d.businessName,
        gstin: d.gstin || null,
        business_address: d.businessAddress || null,
        business_state: d.businessState || null,
        pickup_pincode: d.pickupPincode || null,
        support_email: d.supportEmail || null,
        low_stock_default: d.lowStockDefault,
        return_window_days: d.returnWindowDays,
        lead_time_days: d.leadTimeDays,
        abandoned_after_hours: d.abandonedAfterHours,
        vip_ltv_paise: paise(d.vipLtvInr),
        vip_order_count: d.vipOrderCount,
        high_return_rate_percent: d.highReturnRatePercent,
        updated_at: new Date().toISOString(),
      };
      const before = must(await ctx.db.from('site_settings').select('*').eq('id', true).maybeSingle());
      must(await ctx.db.from('site_settings').update(row).eq('id', true));
      await audit(ctx, 'settings.update', 'settings', 'site', { before, after: row });
      return { ok: true };
    },
  },

  'users.setRole': {
    admin: true,
    schema: z.object({ email: z.string().trim().toLowerCase().email().max(254), role: z.enum(['customer', 'staff', 'admin']) }),
    run: async (ctx, d) => {
      const p = must(await ctx.db.from('profiles').select('id').eq('email', d.email).maybeSingle());
      if (!p) throw new HttpError(404, 'NOT_FOUND', 'No account with that email. They need to sign up first.');
      const { data, error } = await ctx.db.rpc('admin_set_role', { p_target: p.id, p_role: d.role, p_actor: ctx.user.id });
      if (error) throw mapError(error);
      await audit(ctx, 'user.role', 'user', p.id, { email: d.email, from: data.from, to: data.to });
      return data;
    },
  },

  'views.save': {
    schema: z.object({ scope: z.string().max(30), name: z.string().trim().min(1).max(60), filters: z.record(z.string().max(60)).default({}) }),
    run: async (ctx, d) => {
      const r = must(await ctx.db.from('admin_saved_views').insert({ admin_id: ctx.user.id, scope: d.scope, name: d.name, filters: d.filters }).select('id').single());
      return { id: r.id };
    },
  },

  'views.delete': {
    schema: z.object({ id: uuid }),
    run: async (ctx, { id }) => {
      must(await ctx.db.from('admin_saved_views').delete().eq('id', id).eq('admin_id', ctx.user.id));
      return { ok: true };
    },
  },
};
