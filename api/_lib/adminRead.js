import { z } from 'zod';
import { HttpError } from './core.js';
import { clean, ist, must } from './adminKit.js';

const uuid = z.string().uuid();
const page = z.coerce.number().int().min(1).max(10000).default(1);
const empty = z.object({});
const PAID = ['paid', 'partially_refunded'];
const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL'];

async function paidOrders(db, from, to) {
  return must(await db.from('orders').select('id,total_paise,paid_at').in('payment_status', PAID).gte('paid_at', from).lt('paid_at', to).limit(10000));
}

const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);

export const READS = {
  stats: {
    schema: z.object({ days: z.coerce.number().refine((n) => [7, 30, 90].includes(n)).default(30) }),
    run: async ({ db }, { days }) => {
      const nowMs = Date.now();
      const to = new Date(nowMs + 1000).toISOString();
      const start = new Date(nowMs - days * 86400000).toISOString();
      const prevStart = new Date(nowMs - 2 * days * 86400000).toISOString();
      const [cur, prev, cc, pc, statusRows, variants, toPack, rets] = await Promise.all([
        paidOrders(db, start, to),
        paidOrders(db, prevStart, start),
        db.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', start),
        db.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', prevStart).lt('created_at', start),
        db.from('orders').select('status').gte('created_at', start).limit(10000),
        db.from('product_variants').select('id,sku,size,stock_qty,reserved_qty,low_stock_threshold,products(name,is_deleted)').limit(5000),
        db.from('orders').select('id', { count: 'exact', head: true }).in('status', ['paid', 'processing']),
        db.from('returns').select('id', { count: 'exact', head: true }).eq('status', 'requested'),
      ]);

      const revenue = sum(cur, (o) => o.total_paise);
      const prevRevenue = sum(prev, (o) => o.total_paise);

      const dayMap = new Map();
      for (let i = days - 1; i >= 0; i -= 1) dayMap.set(ist(new Date(nowMs - i * 86400000).toISOString()), { d: '', revenue: 0, orders: 0 });
      dayMap.forEach((v, k) => { v.d = k; });
      cur.forEach((o) => {
        const b = dayMap.get(ist(o.paid_at));
        if (b) {
          b.revenue += o.total_paise;
          b.orders += 1;
        }
      });

      const byStatus = {};
      (statusRows.data || []).forEach((r) => { byStatus[r.status] = (byStatus[r.status] || 0) + 1; });

      const agg = new Map();
      const ids = cur.map((o) => o.id);
      for (let i = 0; i < ids.length; i += 150) {
        const rows = must(await db.from('order_items').select('product_id,name_snapshot,qty,line_total_paise').in('order_id', ids.slice(i, i + 150)));
        rows.forEach((r) => {
          const k = r.product_id || r.name_snapshot;
          const a = agg.get(k) || { name: r.name_snapshot, units: 0, revenue: 0 };
          a.units += r.qty;
          a.revenue += r.line_total_paise;
          agg.set(k, a);
        });
      }
      const top = [...agg.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);

      const low = (variants.data || [])
        .filter((v) => v.products && !v.products.is_deleted && v.stock_qty - v.reserved_qty <= v.low_stock_threshold)
        .map((v) => ({ id: v.id, sku: v.sku, size: v.size, product: v.products.name, available: v.stock_qty - v.reserved_qty, threshold: v.low_stock_threshold }))
        .sort((a, b) => a.available - b.available)
        .slice(0, 12);

      return {
        days,
        revenue,
        prevRevenue,
        orders: cur.length,
        prevOrders: prev.length,
        aov: cur.length ? Math.round(revenue / cur.length) : 0,
        prevAov: prev.length ? Math.round(prevRevenue / prev.length) : 0,
        newCustomers: cc.count || 0,
        prevCustomers: pc.count || 0,
        byDay: [...dayMap.values()],
        byStatus,
        top,
        low,
        queue: { toPack: toPack.count || 0, returns: rets.count || 0 },
      };
    },
  },

  'orders.list': {
    schema: z.object({
      q: z.string().max(60).optional(),
      status: z.string().max(30).optional(),
      payment: z.string().max(30).optional(),
      coupon: z.string().max(40).optional(),
      from: z.string().max(10).optional(),
      to: z.string().max(10).optional(),
      sort: z.enum(['new', 'old', 'high', 'low']).default('new'),
      page,
    }),
    run: async ({ db }, d) => {
      const size = 25;
      let qb = db.from('orders').select('id,order_number,status,payment_status,total_paise,guest_email,coupon_code,created_at,shipping_address', { count: 'exact' });
      const s = clean(d.q);
      if (s) qb = qb.or(`order_number.ilike.*${s}*,guest_email.ilike.*${s}*,shipping_address->>phone.ilike.*${s}*`);
      if (d.status) qb = qb.eq('status', d.status);
      if (d.payment) qb = qb.eq('payment_status', d.payment);
      if (d.coupon) qb = qb.ilike('coupon_code', clean(d.coupon));
      if (d.from) qb = qb.gte('created_at', d.from);
      if (d.to) qb = qb.lt('created_at', new Date(new Date(d.to).getTime() + 86400000).toISOString());
      const order = { new: ['created_at', false], old: ['created_at', true], high: ['total_paise', false], low: ['total_paise', true] }[d.sort];
      qb = qb.order(order[0], { ascending: order[1] }).range((d.page - 1) * size, d.page * size - 1);
      const { data, count, error } = await qb;
      if (error) throw new HttpError(500, 'DB', 'Could not load orders.');
      return { rows: data.map((o) => ({ ...o, customer: (o.shipping_address && o.shipping_address.fullName) || '' })), total: count || 0, pageSize: size };
    },
  },

  'orders.get': {
    schema: z.object({ id: uuid }),
    run: async ({ db }, { id }) => {
      const order = must(await db.from('orders').select('*').eq('id', id).maybeSingle());
      if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
      delete order.access_token;
      delete order.idempotency_key;
      const [items, events, payments, refunds, returns, profile, next] = await Promise.all([
        db.from('order_items').select('*').eq('order_id', id).order('name_snapshot'),
        db.from('order_events').select('*').eq('order_id', id).order('created_at', { ascending: true }),
        db.from('payments').select('id,method,status,amount_paise,razorpay_payment_id,created_at').eq('order_id', id).order('created_at', { ascending: true }),
        db.from('refunds').select('*').eq('order_id', id).order('created_at', { ascending: true }),
        db.from('returns').select('*').eq('order_id', id).order('created_at', { ascending: false }),
        order.user_id ? db.from('profiles').select('id,full_name,email,phone').eq('id', order.user_id).maybeSingle() : Promise.resolve({ data: null }),
        db.rpc('order_transitions', { p_from: order.status }),
      ]);
      return {
        order,
        items: items.data || [],
        events: events.data || [],
        payments: payments.data || [],
        refunds: refunds.data || [],
        returns: returns.data || [],
        customer: profile.data,
        nextStates: next.data || [],
      };
    },
  },

  'products.list': {
    schema: z.object({ q: z.string().max(60).optional(), status: z.enum(['all', 'live', 'draft', 'deleted']).default('all'), page }),
    run: async ({ db }, d) => {
      const size = 25;
      let qb = db.from('products').select('id,name,slug,base_price_paise,is_published,is_deleted,coming_soon,publish_at,unpublish_at,tag,collections(name),product_variants(id,size,sku,stock_qty,reserved_qty),product_images(storage_path,sort_order)', { count: 'exact' });
      qb = d.status === 'deleted' ? qb.eq('is_deleted', true) : qb.eq('is_deleted', false);
      if (d.status === 'live') qb = qb.eq('is_published', true);
      if (d.status === 'draft') qb = qb.eq('is_published', false);
      const s = clean(d.q);
      if (s) qb = qb.or(`name.ilike.*${s}*,slug.ilike.*${s}*`);
      const { data, count, error } = await qb.order('created_at', { ascending: false }).range((d.page - 1) * size, d.page * size - 1);
      if (error) throw new HttpError(500, 'DB', 'Could not load products.');
      const rows = data.map((p) => {
        const imgs = [...(p.product_images || [])].sort((a, b) => a.sort_order - b.sort_order);
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          pricePaise: p.base_price_paise,
          isPublished: p.is_published,
          comingSoon: p.coming_soon,
          publishAt: p.publish_at,
          unpublishAt: p.unpublish_at,
          tag: p.tag,
          collection: p.collections ? p.collections.name : '',
          stock: sum(p.product_variants || [], (v) => v.stock_qty),
          sizes: (p.product_variants || []).map((v) => v.size),
          image: imgs[0] ? imgs[0].storage_path : null,
        };
      });
      return { rows, total: count || 0, pageSize: size };
    },
  },

  'products.get': {
    schema: z.object({ id: uuid }),
    run: async ({ db }, { id }) => {
      const product = must(await db.from('products').select('*').eq('id', id).maybeSingle());
      if (!product) throw new HttpError(404, 'NOT_FOUND', 'Product not found');
      const [variants, images] = await Promise.all([
        db.from('product_variants').select('id,size,sku,stock_qty,reserved_qty,low_stock_threshold,price_override_paise').eq('product_id', id),
        db.from('product_images').select('id,storage_path,alt,sort_order,is_hover_image').eq('product_id', id).order('sort_order'),
      ]);
      return { product, variants: (variants.data || []).sort((a, b) => SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size)), images: images.data || [] };
    },
  },

  'collections.list': {
    schema: empty,
    run: async ({ db }) => ({ rows: must(await db.from('collections').select('id,name,slug').order('sort_order')) }),
  },

  'inventory.list': {
    schema: z.object({ q: z.string().max(60).optional(), filter: z.enum(['all', 'low', 'out']).default('all'), page }),
    run: async ({ db }, d) => {
      const size = 50;
      const rows = must(await db.from('product_variants').select('id,sku,size,stock_qty,reserved_qty,low_stock_threshold,product_id,products(name,is_deleted)').limit(5000));
      const s = clean(d.q).toLowerCase();
      let list = rows
        .filter((v) => v.products && !v.products.is_deleted)
        .map((v) => ({ id: v.id, sku: v.sku, size: v.size, product: v.products.name, productId: v.product_id, stock: v.stock_qty, reserved: v.reserved_qty, available: v.stock_qty - v.reserved_qty, threshold: v.low_stock_threshold }));
      if (s) list = list.filter((v) => v.product.toLowerCase().includes(s) || v.sku.toLowerCase().includes(s));
      if (d.filter === 'out') list = list.filter((v) => v.available <= 0);
      if (d.filter === 'low') list = list.filter((v) => v.available > 0 && v.available <= v.threshold);
      list.sort((a, b) => a.product.localeCompare(b.product) || SIZE_ORDER.indexOf(a.size) - SIZE_ORDER.indexOf(b.size));
      return { rows: list.slice((d.page - 1) * size, d.page * size), total: list.length, pageSize: size };
    },
  },

  'inventory.history': {
    schema: z.object({ variantId: uuid }),
    run: async ({ db }, { variantId }) => ({
      rows: must(await db.from('inventory_movements').select('id,delta,reason,note,order_id,created_at').eq('variant_id', variantId).order('created_at', { ascending: false }).limit(50)),
    }),
  },

  'customers.list': {
    schema: z.object({ q: z.string().max(60).optional(), page }),
    run: async ({ db }, d) => {
      const size = 25;
      let qb = db.from('profiles').select('id,email,full_name,phone,role,created_at,marketing_consent', { count: 'exact' });
      const s = clean(d.q);
      if (s) qb = qb.or(`email.ilike.*${s}*,full_name.ilike.*${s}*,phone.ilike.*${s}*`);
      const { data, count, error } = await qb.order('created_at', { ascending: false }).range((d.page - 1) * size, d.page * size - 1);
      if (error) throw new HttpError(500, 'DB', 'Could not load customers.');
      const ids = data.map((p) => p.id);
      const orders = ids.length ? must(await db.from('orders').select('user_id,total_paise').in('user_id', ids).in('payment_status', PAID)) : [];
      const m = new Map();
      orders.forEach((o) => {
        const a = m.get(o.user_id) || { n: 0, v: 0 };
        a.n += 1;
        a.v += o.total_paise;
        m.set(o.user_id, a);
      });
      return { rows: data.map((p) => ({ ...p, orders: (m.get(p.id) || { n: 0 }).n, ltvPaise: (m.get(p.id) || { v: 0 }).v })), total: count || 0, pageSize: size };
    },
  },

  'customers.get': {
    schema: z.object({ id: uuid }),
    run: async ({ db }, { id }) => {
      const profile = must(await db.from('profiles').select('id,email,full_name,phone,role,created_at,marketing_consent,deletion_requested_at').eq('id', id).maybeSingle());
      if (!profile) throw new HttpError(404, 'NOT_FOUND', 'Customer not found');
      const [orders, sizes, addr] = await Promise.all([
        db.from('orders').select('id,order_number,status,payment_status,total_paise,created_at').eq('user_id', id).order('created_at', { ascending: false }).limit(50),
        db.from('nail_sizes').select('*').eq('user_id', id).order('created_at', { ascending: false }),
        db.from('addresses').select('id', { count: 'exact', head: true }).eq('user_id', id),
      ]);
      const paid = (orders.data || []).filter((o) => PAID.includes(o.payment_status));
      return { profile, orders: orders.data || [], sizes: sizes.data || [], addresses: addr.count || 0, ltvPaise: sum(paid, (o) => o.total_paise), paidOrders: paid.length };
    },
  },

  'coupons.list': {
    admin: true,
    schema: empty,
    run: async ({ db }) => ({ rows: must(await db.from('coupons').select('*').order('created_at', { ascending: false }).limit(200)) }),
  },

  'returns.list': {
    schema: z.object({ status: z.enum(['all', 'requested', 'approved', 'rejected', 'received', 'refunded']).default('all') }),
    run: async ({ db }, { status }) => {
      let qb = db.from('returns').select('*,orders(order_number,total_paise,payment_status,status)').order('created_at', { ascending: false }).limit(200);
      if (status !== 'all') qb = qb.eq('status', status);
      const rows = must(await qb);
      const uids = [...new Set(rows.map((r) => r.user_id))];
      const profs = uids.length ? must(await db.from('profiles').select('id,email,full_name').in('id', uids)) : [];
      const pm = new Map(profs.map((p) => [p.id, p]));
      return { rows: rows.map((r) => ({ ...r, customer: pm.get(r.user_id) || null })) };
    },
  },

  'settings.get': {
    admin: true,
    schema: empty,
    run: async ({ db }) => ({ settings: must(await db.from('site_settings').select('*').eq('id', true).maybeSingle()) }),
  },

  'audit.list': {
    admin: true,
    schema: z.object({ q: z.string().max(60).optional(), page }),
    run: async ({ db }, d) => {
      const size = 50;
      let qb = db.from('audit_log').select('id,action,entity,entity_id,diff,ip,created_at,actor_id', { count: 'exact' });
      const s = clean(d.q);
      if (s) qb = qb.or(`action.ilike.*${s}*,entity.ilike.*${s}*,entity_id.ilike.*${s}*`);
      const { data, count, error } = await qb.order('created_at', { ascending: false }).range((d.page - 1) * size, d.page * size - 1);
      if (error) throw new HttpError(500, 'DB', 'Could not load the audit log.');
      const ids = [...new Set(data.map((r) => r.actor_id).filter(Boolean))];
      const profs = ids.length ? must(await db.from('profiles').select('id,email').in('id', ids)) : [];
      const em = new Map(profs.map((p) => [p.id, p.email]));
      return { rows: data.map((r) => ({ ...r, actor: em.get(r.actor_id) || '' })), total: count || 0, pageSize: size };
    },
  },

  'users.list': {
    admin: true,
    schema: empty,
    run: async ({ db }) => ({ rows: must(await db.from('profiles').select('id,email,full_name,role,created_at').in('role', ['staff', 'admin']).order('created_at')) }),
  },

  search: {
    schema: z.object({ q: z.string().trim().min(2).max(60) }),
    run: async ({ db }, { q }) => {
      const s = clean(q);
      if (s.length < 2) return { orders: [], products: [], customers: [] };
      const [o, p, v, c] = await Promise.all([
        db.from('orders').select('id,order_number,guest_email,status').or(`order_number.ilike.*${s}*,guest_email.ilike.*${s}*`).order('created_at', { ascending: false }).limit(5),
        db.from('products').select('id,name,slug').eq('is_deleted', false).or(`name.ilike.*${s}*,slug.ilike.*${s}*`).limit(5),
        db.from('product_variants').select('product_id,sku,products(id,name)').ilike('sku', '%' + s + '%').limit(5),
        db.from('profiles').select('id,email,full_name').or(`email.ilike.*${s}*,full_name.ilike.*${s}*`).limit(5),
      ]);
      const prods = new Map((p.data || []).map((x) => [x.id, { id: x.id, name: x.name, sub: x.slug }]));
      (v.data || []).forEach((x) => { if (x.products && !prods.has(x.products.id)) prods.set(x.products.id, { id: x.products.id, name: x.products.name, sub: x.sku }); });
      return {
        orders: (o.data || []).map((x) => ({ id: x.id, name: x.order_number, sub: (x.guest_email || '') + ' - ' + x.status })),
        products: [...prods.values()].slice(0, 5),
        customers: (c.data || []).map((x) => ({ id: x.id, name: x.full_name || x.email, sub: x.email })),
      };
    },
  },

  'views.list': {
    schema: z.object({ scope: z.string().max(30) }),
    run: async (ctx, { scope }) => ({ rows: must(await ctx.db.from('admin_saved_views').select('id,name,filters').eq('admin_id', ctx.user.id).eq('scope', scope).order('created_at')) }),
  },
};
