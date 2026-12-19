import { route, send, query, rateLimit, HttpError } from '../_lib/core.js';
import { authorizeOrder } from '../_lib/db.js';
import { loadOrderByNumber, loadItems, publicOrder } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

export default route(['GET'], async (req, res) => {
  rateLimit(req, 'status', 120, 600000);
  const q = query(req);
  const number = q.get('number') || '';
  if (!number || number.length > 30) throw new HttpError(400, 'INVALID', 'number is required');
  const order = await loadOrderByNumber(number);
  if (!order) throw new HttpError(404, 'NOT_FOUND', 'Order not found');
  await authorizeOrder(req, order, q.get('t'));
  const items = await loadItems(order.id);
  send(res, 200, { order: publicOrder(order, items), accessToken: order.access_token });
});
