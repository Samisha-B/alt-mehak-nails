import { z } from 'zod';
import { must } from './adminKit.js';

// Data for printable packing slips. Never includes internal notes or the customer's email.
export const PACKING = {
  packing: {
    schema: z.object({ ids: z.array(z.string().uuid()).max(50).optional() }),
    run: async ({ db }, { ids }) => {
      let qb = db.from('orders').select('id,order_number,created_at,status,shipping_method,shipping_address').order('created_at');
      qb = ids && ids.length
        ? qb.in('id', ids)
        : qb.in('status', ['paid', 'processing', 'packed']).in('payment_status', ['paid', 'partially_refunded']).limit(100);
      const orders = must(await qb);
      const items = orders.length ? must(await db.from('order_items').select('order_id,name_snapshot,size,sku,qty').in('order_id', orders.map((o) => o.id)).order('name_snapshot')) : [];
      return {
        orders: orders.map((o) => {
          const a = o.shipping_address || {};
          const mine = items.filter((i) => i.order_id === o.id);
          return {
            id: o.id,
            number: o.order_number,
            placed: o.created_at,
            status: o.status,
            method: o.shipping_method || '',
            name: a.fullName || '',
            line1: a.line1 || '',
            line2: a.line2 || '',
            city: a.city || '',
            state: a.state || '',
            pincode: a.pincode || '',
            phone: a.phone || '',
            units: mine.reduce((s, i) => s + i.qty, 0),
            items: mine.map((i) => ({ name: i.name_snapshot, size: i.size, sku: i.sku, qty: i.qty })),
          };
        }),
      };
    },
  },
};
