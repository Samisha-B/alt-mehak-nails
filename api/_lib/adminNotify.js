import { z } from 'zod';
import { must } from './adminKit.js';

const DAY = 86400000;

// "Needs you" inbox: only things that need a human, each with a link to fix it.
export const NOTIFY = {
  notifications: {
    schema: z.object({}),
    run: async ({ db }) => {
      const now = Date.now();
      const ago = (ms) => new Date(now - ms).toISOString();
      const st = must(await db.from('site_settings').select('abandoned_after_hours').eq('id', true).maybeSingle());
      const hrs = (st && st.abandoned_after_hours) || 24;

      const [variants, rets, failed, aband, stuck, refunds] = (await Promise.all([
        db.from('product_variants').select('id,sku,size,stock_qty,reserved_qty,low_stock_threshold,products(name,is_deleted)').limit(5000),
        db.from('returns').select('id,created_at,order_id,orders(order_number)', { count: 'exact' }).eq('status', 'requested').order('created_at').limit(10),
        db.from('orders').select('id,order_number,guest_email,created_at', { count: 'exact' }).eq('status', 'payment_failed').gte('created_at', ago(7 * DAY)).order('created_at', { ascending: false }).limit(10),
        db.from('orders').select('id,order_number,guest_email,created_at', { count: 'exact' }).eq('status', 'pending_payment').lt('created_at', ago(hrs * 3600000)).gte('created_at', ago(7 * DAY)).order('created_at', { ascending: false }).limit(10),
        db.from('orders').select('id,order_number,guest_email,paid_at', { count: 'exact' }).in('status', ['paid', 'processing']).lt('paid_at', ago(2 * DAY)).order('paid_at').limit(10),
        db.from('refunds').select('id,amount_paise,order_id,created_at', { count: 'exact' }).eq('status', 'pending').lt('created_at', ago(3 * DAY)).order('created_at').limit(10),
      ])).map(must.bind(null));

      const out = [];
      const add = (key, title, hint, severity, count, link, rows) => {
        if (count > 0) out.push({ key, title, hint, severity, count, link, rows });
      };

      const low = variants
        .filter((v) => v.products && !v.products.is_deleted && v.stock_qty - v.reserved_qty <= v.low_stock_threshold)
        .sort((a, b) => a.stock_qty - a.reserved_qty - (b.stock_qty - b.reserved_qty));
      add('low', 'Low or sold-out sizes', 'Restock these so customers can keep buying.', 'warn', low.length, '#/admin/inventory',
        low.slice(0, 10).map((v) => ({ label: v.products.name + ' (' + v.size + ')', sub: v.sku + ' - ' + (v.stock_qty - v.reserved_qty) + ' available', href: '#/admin/inventory' })));

      add('returns', 'Return requests to review', 'Customers are waiting for an answer.', 'bad', rets.length ? rets.length : 0, '#/admin/returns',
        rets.map((r) => ({ label: r.orders ? r.orders.order_number : 'order', sub: 'asked ' + r.created_at.slice(0, 10), href: '#/admin/orders/' + r.order_id })));

      add('stuck', 'Paid orders not packed after 2 days', 'These are getting late.', 'bad', stuck.length, '#/admin/orders',
        stuck.map((o) => ({ label: o.order_number, sub: o.guest_email + ' - paid ' + String(o.paid_at).slice(0, 10), href: '#/admin/orders/' + o.id })));

      add('refunds', 'Refunds still pending after 3 days', 'Check Razorpay for these.', 'warn', refunds.length, '#/admin/orders',
        refunds.map((r) => ({ label: 'Refund of Rs. ' + (r.amount_paise / 100).toLocaleString('en-IN'), sub: 'started ' + r.created_at.slice(0, 10), href: '#/admin/orders/' + r.order_id })));

      add('failed', 'Failed payments (last 7 days)', 'A kind follow-up email can save the sale.', 'warn', failed.length, '#/admin/orders',
        failed.map((o) => ({ label: o.order_number, sub: o.guest_email + ' - ' + o.created_at.slice(0, 10), href: '#/admin/orders/' + o.id })));

      add('abandoned', 'Abandoned checkouts (last 7 days)', 'Started checkout, never paid (after ' + hrs + ' hours).', 'info', aband.length, '#/admin/orders',
        aband.map((o) => ({ label: o.order_number, sub: o.guest_email + ' - ' + o.created_at.slice(0, 10), href: '#/admin/orders/' + o.id })));

      return { items: out, total: out.reduce((a, i) => a + i.count, 0) };
    },
  },
};
