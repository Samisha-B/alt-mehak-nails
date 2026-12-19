import { route, readJson, send, rateLimit } from '../_lib/core.js';
import { db } from '../_lib/db.js';
import { pincodeSchema, parse } from '../_lib/validate.js';

export const config = { api: { bodyParser: false } };

// Rule based for now: every valid Indian pincode is serviceable. A courier API can replace this later.
export default route(['POST'], async (req, res) => {
  rateLimit(req, 'pin', 60, 600000);
  const d = parse(pincodeSchema, await readJson(req));
  const { data: s } = await db().from('site_settings').select('flat_shipping_paise, free_shipping_threshold_paise').limit(1).maybeSingle();
  send(res, 200, {
    pincode: d.pincode,
    serviceable: true,
    etaDays: '4-7',
    flatShippingPaise: s ? s.flat_shipping_paise : 0,
    freeAbovePaise: s ? s.free_shipping_threshold_paise : 0,
  });
});
