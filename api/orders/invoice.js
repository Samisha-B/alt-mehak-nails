import { route, query, rateLimit, HttpError } from '../_lib/core.js';
import { db, authorizeOrder } from '../_lib/db.js';
import { loadOrderByNumber, loadItems } from '../_lib/orders.js';
import { buildInvoice } from '../_lib/invoice.js';

export const config = { api: { bodyParser: false } };

export default route(['GET'], async (req, res) => {
  rateLimit(req, 'invoice', 30, 600000);
  const q = query(req);
  const order = await loadOrderByNumber(q.get('number') || '');
  if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
  await authorizeOrder(req, order, q.get('t'));
  if (order.payment_status !== 'paid') throw new HttpError(409, 'NOT_PAID', 'An invoice is available once the order is paid.');
  const items = await loadItems(order.id);
  const { data: settings } = await db().from('site_settings').select('business_name, gstin, business_address, business_state').limit(1).maybeSingle();
  const bytes = await buildInvoice({ order, items, settings });
  res.statusCode = 200;
  res.setHeader('content-type', 'application/pdf');
  res.setHeader('content-disposition', 'inline; filename=invoice-' + order.order_number + '.pdf');
  res.end(Buffer.from(bytes));
});
