import { z } from 'zod';
import { HttpError } from './core.js';
import { audit, ist, must } from './adminKit.js';

const DAY = 86400000;
const PAID = ['paid', 'partially_refunded'];
const QT = String.fromCharCode(34);
const AP = String.fromCharCode(39);

const inr = (p) => Number(((p || 0) / 100).toFixed(2));
// numbers stay numbers; text that could run as a spreadsheet formula is neutralised
const cell = (v) => {
  if (typeof v === 'number') return String(v);
  const s = String(v == null ? '' : v);
  const t = /^[=+@-]/.test(s) ? AP + s : s;
  return QT + t.split(QT).join(QT + QT) + QT;
};
const toCsv = (cols, rows) => [cols.join(',')].concat(rows.map((r) => cols.map((c) => cell(r[c])).join(','))).join('\r\n');
const dateStr = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);

function range(from, to) {
  const a = new Date(from + 'T00:00:00+05:30').getTime();
  const b = new Date(to + 'T00:00:00+05:30').getTime() + DAY;
  if (!(a > 0) || !(b > a) || b - a > 367 * DAY) throw new HttpError(400, 'INVALID', 'Pick a date range of up to one year.');
  return [new Date(a).toISOString(), new Date(b).toISOString()];
}

async function itemsFor(db, ids, cols) {
  const out = [];
  for (let i = 0; i < ids.length; i += 150) out.push(...must(await db.from('order_items').select(cols).in('order_id', ids.slice(i, i + 150))));
  return out;
}

const taxSplit = (tax, intra) => {
  if (!intra) return { cgst: 0, sgst: 0, igst: tax };
  const h = Math.floor(tax / 2);
  return { cgst: h, sgst: tax - h, igst: 0 };
};
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

const BUILD = {
  orders: async (db, d) => {
    const [a, b] = range(d.from, d.to);
    const rows = must(await db.from('orders').select('order_number,status,payment_status,subtotal_paise,discount_paise,shipping_paise,tax_paise,total_paise,coupon_code,courier,tracking_number,utm_source,device,created_at,paid_at,guest_email,shipping_address').gte('created_at', a).lt('created_at', b).order('created_at').limit(10000));
    return {
      cols: ['order', 'placed_on', 'paid_on', 'status', 'payment', 'customer', 'email', 'phone', 'city', 'state', 'pincode', 'subtotal_inr', 'discount_inr', 'shipping_inr', 'gst_inr', 'total_inr', 'coupon', 'courier', 'tracking', 'source', 'device'],
      rows: rows.map((o) => {
        const x = o.shipping_address || {};
        return { order: o.order_number, placed_on: ist(o.created_at), paid_on: o.paid_at ? ist(o.paid_at) : '', status: o.status, payment: o.payment_status, customer: x.fullName, email: o.guest_email, phone: x.phone, city: x.city, state: x.state, pincode: x.pincode, subtotal_inr: inr(o.subtotal_paise), discount_inr: inr(o.discount_paise), shipping_inr: inr(o.shipping_paise), gst_inr: inr(o.tax_paise), total_inr: inr(o.total_paise), coupon: o.coupon_code, courier: o.courier, tracking: o.tracking_number, source: o.utm_source, device: o.device };
      }),
    };
  },

  gst_register: async (db, d) => {
    const [a, b] = range(d.from, d.to);
    const st = must(await db.from('site_settings').select('business_state').eq('id', true).maybeSingle());
    const rows = must(await db.from('orders').select('order_number,paid_at,total_paise,tax_paise,shipping_address').in('payment_status', PAID).gte('paid_at', a).lt('paid_at', b).order('paid_at').limit(10000));
    return {
      cols: ['order', 'paid_on', 'state', 'pincode', 'total_inr', 'taxable_inr', 'cgst_inr', 'sgst_inr', 'igst_inr', 'gst_inr'],
      rows: rows.map((o) => {
        const x = o.shipping_address || {};
        const t = taxSplit(o.tax_paise || 0, same(x.state, st && st.business_state));
        return { order: o.order_number, paid_on: ist(o.paid_at), state: x.state, pincode: x.pincode, total_inr: inr(o.total_paise), taxable_inr: inr(o.total_paise - (o.tax_paise || 0)), cgst_inr: inr(t.cgst), sgst_inr: inr(t.sgst), igst_inr: inr(t.igst), gst_inr: inr(o.tax_paise) };
      }),
    };
  },

  gst_summary: async (db, d) => {
    const [a, b] = range(d.from, d.to);
    const st = must(await db.from('site_settings').select('business_state').eq('id', true).maybeSingle());
    const orders = must(await db.from('orders').select('id,shipping_address').in('payment_status', PAID).gte('paid_at', a).lt('paid_at', b).limit(10000));
    const stateOf = new Map(orders.map((o) => [o.id, (o.shipping_address && o.shipping_address.state) || 'unknown']));
    const items = await itemsFor(db, orders.map((o) => o.id), 'order_id,line_total_paise,gst_rate_percent');
    const g = new Map();
    items.forEach((i) => {
      const state = stateOf.get(i.order_id);
      const rate = Number(i.gst_rate_percent || 0);
      const k = state + '|' + rate;
      const taxable = Math.round((i.line_total_paise * 100) / (100 + rate));
      const x = g.get(k) || { state, rate, taxable: 0, tax: 0 };
      x.taxable += taxable;
      x.tax += i.line_total_paise - taxable;
      g.set(k, x);
    });
    const rows = [...g.values()].sort((p, q) => p.state.localeCompare(q.state) || p.rate - q.rate).map((x) => {
      const t = taxSplit(x.tax, same(x.state, st && st.business_state));
      return { state: x.state, gst_rate_percent: x.rate, taxable_inr: inr(x.taxable), cgst_inr: inr(t.cgst), sgst_inr: inr(t.sgst), igst_inr: inr(t.igst), gst_inr: inr(x.tax) };
    });
    return { cols: ['state', 'gst_rate_percent', 'taxable_inr', 'cgst_inr', 'sgst_inr', 'igst_inr', 'gst_inr'], rows };
  },

  inventory: async (db) => {
    const rows = must(await db.from('product_variants').select('sku,size,stock_qty,reserved_qty,low_stock_threshold,price_override_paise,products(name,base_price_paise,is_deleted)').limit(5000));
    return {
      cols: ['set', 'size', 'sku', 'in_stock', 'held', 'available', 'low_stock_alert', 'price_inr', 'stock_value_inr'],
      rows: rows.filter((v) => v.products && !v.products.is_deleted).map((v) => {
        const price = v.price_override_paise != null ? v.price_override_paise : v.products.base_price_paise;
        return { set: v.products.name, size: v.size, sku: v.sku, in_stock: v.stock_qty, held: v.reserved_qty, available: v.stock_qty - v.reserved_qty, low_stock_alert: v.low_stock_threshold, price_inr: inr(price), stock_value_inr: inr(price * v.stock_qty) };
      }),
    };
  },

  customers: async (db) => {
    const [profs, orders] = (await Promise.all([
      db.from('profiles').select('id,email,full_name,phone,role,created_at,marketing_consent').order('created_at').limit(10000),
      db.from('orders').select('user_id,total_paise').in('payment_status', PAID).not('user_id', 'is', null).limit(10000),
    ])).map(must.bind(null));
    const m = new Map();
    orders.forEach((o) => {
      const x = m.get(o.user_id) || { n: 0, v: 0 };
      x.n += 1;
      x.v += o.total_paise;
      m.set(o.user_id, x);
    });
    return {
      cols: ['email', 'name', 'phone', 'role', 'joined_on', 'emails_allowed', 'paid_orders', 'lifetime_value_inr'],
      rows: profs.map((p) => ({ email: p.email, name: p.full_name, phone: p.phone, role: p.role, joined_on: ist(p.created_at), emails_allowed: p.marketing_consent ? 'yes' : 'no', paid_orders: (m.get(p.id) || { n: 0 }).n, lifetime_value_inr: inr((m.get(p.id) || { v: 0 }).v) })),
    };
  },
};

const CONTENT_KEYS = ['announcement', 'announcement_on', 'shipping_note', 'footer_note', 'hero_tagline'];

export const REPORTS = {
  analytics: {
    schema: z.object({ days: z.coerce.number().refine((n) => [30, 90, 365].includes(n)).default(90) }),
    run: async ({ db }, { days }) => {
      const nowMs = Date.now();
      const start = new Date(nowMs - days * DAY).toISOString();
      const rs = await Promise.all([
        db.from('orders').select('id,total_paise,paid_at,user_id,guest_email,coupon_code,discount_paise').in('payment_status', PAID).gte('paid_at', start).limit(10000),
        db.from('orders').select('paid_at,shipped_at,delivered_at').gte('created_at', start).limit(10000),
        db.from('returns').select('order_id').gte('created_at', start).limit(10000),
        db.from('products').select('id,collections(name)').limit(5000),
        db.from('site_settings').select('high_return_rate_percent').eq('id', true).maybeSingle(),
      ]);
      const [paid, placed, rets, prods, st] = rs.map((r) => must(r));

      const collOf = new Map(prods.map((p) => [p.id, (p.collections && p.collections.name) || 'no collection']));
      const retSet = new Set(rets.map((r) => r.order_id));
      const items = await itemsFor(db, paid.map((o) => o.id), 'order_id,product_id,name_snapshot,qty,line_total_paise');

      const sets = new Map();
      const cols = new Map();
      items.forEach((i) => {
        const k = i.product_id || i.name_snapshot;
        const s = sets.get(k) || { name: i.name_snapshot, units: 0, revenue: 0, orders: new Set(), returned: new Set() };
        s.units += i.qty;
        s.revenue += i.line_total_paise;
        s.orders.add(i.order_id);
        if (retSet.has(i.order_id)) s.returned.add(i.order_id);
        sets.set(k, s);
        const cn = collOf.get(i.product_id) || 'no collection';
        const c = cols.get(cn) || { name: cn, units: 0, revenue: 0 };
        c.units += i.qty;
        c.revenue += i.line_total_paise;
        cols.set(cn, c);
      });

      const cust = new Map();
      paid.forEach((o) => {
        const k = o.user_id || String(o.guest_email || '').toLowerCase() || o.id;
        cust.set(k, (cust.get(k) || 0) + 1);
      });
      const repeat = [...cust.values()].filter((n) => n >= 2).length;

      const cp = new Map();
      paid.forEach((o) => {
        if (!o.coupon_code) return;
        const k = o.coupon_code.toUpperCase();
        const c = cp.get(k) || { code: k, orders: 0, discount: 0, revenue: 0 };
        c.orders += 1;
        c.discount += o.discount_paise || 0;
        c.revenue += o.total_paise;
        cp.set(k, c);
      });

      const dayMap = new Map();
      for (let i = days - 1; i >= 0; i -= 1) dayMap.set(ist(new Date(nowMs - i * DAY).toISOString()), { d: '', revenue: 0, orders: 0 });
      dayMap.forEach((v, k) => { v.d = k; });
      paid.forEach((o) => {
        const b = dayMap.get(ist(o.paid_at));
        if (b) {
          b.revenue += o.total_paise;
          b.orders += 1;
        }
      });

      const revenue = paid.reduce((a, o) => a + o.total_paise, 0);
      return {
        days,
        revenue,
        orders: paid.length,
        aov: paid.length ? Math.round(revenue / paid.length) : 0,
        customers: { total: cust.size, repeat, repeatRate: cust.size ? Math.round((repeat / cust.size) * 100) : 0 },
        highReturnRate: (st && st.high_return_rate_percent) || 15,
        byDay: [...dayMap.values()],
        byCollection: [...cols.values()].sort((a, b) => b.revenue - a.revenue),
        topSets: [...sets.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 10).map((s) => ({ name: s.name, units: s.units, revenue: s.revenue, orders: s.orders.size, returnRate: s.orders.size ? Math.round((s.returned.size / s.orders.size) * 100) : 0 })),
        coupons: [...cp.values()].sort((a, b) => b.orders - a.orders),
        funnel: { placed: placed.length, paid: placed.filter((o) => o.paid_at).length, shipped: placed.filter((o) => o.shipped_at).length, delivered: placed.filter((o) => o.delivered_at).length },
      };
    },
  },

  report: {
    admin: true,
    schema: z.object({ type: z.enum(['orders', 'gst_register', 'gst_summary', 'inventory', 'customers']), from: dateStr.optional(), to: dateStr.optional() }),
    run: async (ctx, d) => {
      const needsDates = ['orders', 'gst_register', 'gst_summary'].includes(d.type);
      if (needsDates && (!d.from || !d.to)) throw new HttpError(400, 'INVALID', 'Choose a start and end date.');
      const out = await BUILD[d.type](ctx.db, d);
      await audit(ctx, 'report.export', 'report', d.type, { from: d.from || null, to: d.to || null, rows: out.rows.length });
      const stamp = needsDates ? d.from + '_to_' + d.to : ist(new Date().toISOString());
      return { filename: d.type + '_' + stamp + '.csv', csv: toCsv(out.cols, out.rows), count: out.rows.length };
    },
  },

  'content.get': {
    schema: z.object({}),
    run: async ({ db }) => {
      const rows = must(await db.from('site_content').select('key,value'));
      return { values: Object.fromEntries(rows.map((r) => [r.key, r.value])) };
    },
  },

  'content.save': {
    admin: true,
    schema: z.object({ items: z.array(z.object({ key: z.enum(CONTENT_KEYS), value: z.string().trim().max(300) })).min(1).max(10) }),
    run: async (ctx, d) => {
      const now = new Date().toISOString();
      const before = must(await ctx.db.from('site_content').select('key,value'));
      must(await ctx.db.from('site_content').upsert(d.items.map((i) => ({ key: i.key, value: i.value, updated_at: now, updated_by: ctx.user.id })), { onConflict: 'key' }));
      await audit(ctx, 'content.update', 'content', 'site', { before: Object.fromEntries(before.map((r) => [r.key, r.value])), after: Object.fromEntries(d.items.map((i) => [i.key, i.value])) });
      return { ok: true };
    },
  },
};
