import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const NAMES = ['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_DB_POOLED_URL', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET', 'RESEND_API_KEY', 'CRON_SECRET'];
const dir = 'dist';
if (!existsSync(dir)) {
  console.error('dist/ not found. Run npm run build first.');
  process.exit(1);
}

const hits = [];
const walk = (d) => {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/[.](js|css|html|map)$/.test(f)) {
      const text = readFileSync(p, 'utf8');
      for (const n of NAMES) if (text.includes(n)) hits.push(p + ' contains ' + n);
    }
  }
};
walk(dir);

if (hits.length) {
  console.error('Server-only secret names found in the build:\n' + hits.join('\n'));
  process.exit(1);
}
console.log('OK: no server-only secret names found in dist/.');
