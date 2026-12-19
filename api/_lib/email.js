import { env } from './core.js';

export function esc(s) {
  return String(s == null ? '' : s)
    .split('&').join('&amp;')
    .split('<').join('&lt;')
    .split('>').join('&gt;')
    .split(String.fromCharCode(34)).join('&quot;');
}

// Sends through Resend. Returns {skipped:true} when email is not configured, so orders never fail because of email.
export async function sendEmail({ to, subject, html, text }) {
  const key = env('RESEND_API_KEY');
  const from = env('EMAIL_FROM');
  if (!key || !from || !to) return { skipped: true };
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, html, text }),
    });
    if (!r.ok) {
      console.error('[email] send failed', r.status);
      return { ok: false };
    }
    return { ok: true };
  } catch (e) {
    console.error('[email] send error');
    return { ok: false };
  }
}
