const IST = 'Asia/Kolkata';

export const money = (paise) => '₹' + (paise / 100).toLocaleString('en-IN');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: IST }) : '');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: IST }) : '');

// status -> [label, tone]
export const STATUS = {
  pending_payment: ['awaiting payment', 'warn'],
  paid: ['paid', 'ok'],
  processing: ['processing', 'ok'],
  packed: ['packed', 'ok'],
  shipped: ['shipped', 'ok'],
  out_for_delivery: ['out for delivery', 'ok'],
  delivered: ['delivered', 'done'],
  cancelled: ['cancelled', 'bad'],
  payment_failed: ['payment failed', 'bad'],
  return_requested: ['return requested', 'warn'],
  return_approved: ['return approved', 'warn'],
  returned: ['returned', 'done'],
  refunded: ['refunded', 'done'],
};

export const CANCELLABLE = ['pending_payment', 'paid', 'processing', 'packed'];

export const REASONS = [
  ['wrong_size', 'wrong size'],
  ['poor_fit', 'poor fit'],
  ['damaged', 'arrived damaged'],
  ['wrong_item', 'wrong item sent'],
  ['colour_mismatch', 'colour looks different'],
  ['quality_issue', 'quality issue'],
  ['arrived_late', 'arrived late'],
  ['changed_mind', 'changed my mind'],
  ['other', 'something else'],
];

export const FLOW = ['placed', 'paid', 'packed', 'shipped', 'delivered'];
const RANK = { pending_payment: 0, paid: 1, processing: 1, packed: 2, shipped: 3, out_for_delivery: 3, delivered: 4, return_requested: 4, return_approved: 4, returned: 4, refunded: 4 };
export const rank = (s) => (s in RANK ? RANK[s] : -1);
