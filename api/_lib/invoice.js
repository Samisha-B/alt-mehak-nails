import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

// The built-in PDF fonts only support basic Latin, so anything else becomes a question mark.
const safe = (s) => [...String(s == null ? '' : s)].map((c) => (c.charCodeAt(0) >= 32 && c.charCodeAt(0) <= 126 ? c : '?')).join('');
const rs = (p) => 'Rs. ' + (p / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function buildInvoice({ order, items, settings }) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.07, 0.07, 0.07);
  let page = pdf.addPage([595, 842]);
  let y = 842;

  const text = (t, x, size, f) => page.drawText(safe(t), { x, y, size, font: f || font, color: ink });
  const rtext = (t, xr, size, f) => {
    const ff = f || font;
    const s = safe(t);
    page.drawText(s, { x: xr - ff.widthOfTextAtSize(s, size), y, size, font: ff, color: ink });
  };
  const rule = () => page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 0.6, color: rgb(0.6, 0.6, 0.6) });

  page.drawRectangle({ x: 0, y: 800, width: 595, height: 42, color: rgb(1, 0.18, 0.58) });
  y = 815;
  text('TAX INVOICE', 40, 18, bold);

  y = 775;
  text((settings && settings.business_name) || 'ALT NAILS', 40, 14, bold);
  if (settings && settings.business_address) {
    y -= 13;
    text(settings.business_address, 40, 9);
  }
  if (settings && settings.gstin) {
    y -= 12;
    text('GSTIN: ' + settings.gstin, 40, 9);
  }

  y -= 26;
  text('Invoice no: ' + order.order_number, 40, 10, bold);
  rtext('Date: ' + new Date(order.paid_at || order.created_at).toLocaleDateString('en-IN'), 555, 10);
  y -= 14;
  text('Payment: ' + (order.payment_status === 'paid' ? 'Paid online (Razorpay)' : order.payment_status), 40, 10);

  const a = order.shipping_address || {};
  y -= 24;
  text('Ship to', 40, 10, bold);
  const lines = [a.fullName, a.line1, a.line2, a.landmark, [a.city, a.state, a.pincode].filter(Boolean).join(', '), a.phone ? 'Phone: ' + a.phone : '']
    .filter(Boolean);
  lines.forEach((l) => {
    y -= 12;
    text(l, 40, 9);
  });

  y -= 24;
  rule();
  y -= 14;
  text('Item', 40, 9, bold);
  text('Size', 300, 9, bold);
  text('Qty', 345, 9, bold);
  rtext('Price', 450, 9, bold);
  rtext('Total', 555, 9, bold);
  y -= 6;
  rule();

  for (const it of items) {
    if (y < 150) {
      page = pdf.addPage([595, 842]);
      y = 800;
    }
    y -= 16;
    const name = String(it.name_snapshot || '');
    text(name.length > 44 ? name.slice(0, 43) + '.' : name, 40, 9);
    text(it.size, 300, 9);
    text(it.qty, 345, 9);
    rtext(rs(it.unit_price_paise), 450, 9);
    rtext(rs(it.line_total_paise), 555, 9);
  }

  y -= 10;
  rule();
  const row = (label, value, strong) => {
    y -= 16;
    rtext(label, 450, 10, strong ? bold : font);
    rtext(value, 555, 10, strong ? bold : font);
  };
  row('Subtotal', rs(order.subtotal_paise));
  if (order.discount_paise > 0) row('Discount' + (order.coupon_code ? ' (' + order.coupon_code + ')' : ''), '- ' + rs(order.discount_paise));
  row('Shipping', order.shipping_paise > 0 ? rs(order.shipping_paise) : 'Free');
  row('Total', rs(order.total_paise), true);

  y -= 24;
  const tax = order.tax_paise || 0;
  const same = settings && settings.business_state && a.state && String(settings.business_state).toLowerCase() === String(a.state).toLowerCase();
  if (settings && settings.business_state && a.state) {
    if (same) {
      const half = Math.floor(tax / 2);
      text('GST included in prices: CGST ' + rs(half) + ' + SGST ' + rs(tax - half), 40, 9);
    } else {
      text('GST included in prices: IGST ' + rs(tax), 40, 9);
    }
  } else {
    text('GST included in prices: ' + rs(tax), 40, 9);
  }
  y -= 24;
  text('This is a computer generated invoice.', 40, 8);

  return pdf.save();
}
