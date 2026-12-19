import { route, readJson, send, rateLimit } from '../_lib/core.js';
import { db, userFromReq } from '../_lib/db.js';
import { priceSchema, parse } from '../_lib/validate.js';
import { mapDbError } from '../_lib/orders.js';

export const config = { api: { bodyParser: false } };

// Prices a cart on the server (stock, coupon, shipping, tax). The browser only displays the result.
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'price', 120, 600000);
  const d = parse(priceSchema, await readJson(req));
  const user = await userFromReq(req);
  const { data, error } = await db().rpc('quote_cart', {
    p_items: d.items.map((i) => ({ variant_id: i.variantId, qty: i.qty })),
    p_coupon: d.couponCode || null,
    p_user: user ? user.id : null,
    p_lock: false,
  });
  if (error) throw mapDbError(error);
  send(res, 200, data);
});
