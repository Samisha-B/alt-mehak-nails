# Payments setup (Razorpay test mode)

1. Razorpay Dashboard -> switch to **Test Mode** -> Account & Settings -> API Keys -> Generate Key. Put the Key Id and Key Secret in `.env.local` as `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
2. Supabase -> project `alt-nails` -> Project Settings -> API Keys -> copy the **service_role** key into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`. Never put it in a `VITE_` variable and never commit it.
3. Set `SUPABASE_URL` to the same URL as `VITE_SUPABASE_URL`, and `SITE_URL=http://localhost:5173`.
4. Optional emails: create a Resend account, add an API key as `RESEND_API_KEY` and a sender as `EMAIL_FROM`. Without them, orders still work and emails are skipped.
5. Restart `npm run dev` after changing `.env.local`.

Test cards and UPI ids are listed in Razorpay's Test Mode docs (Dashboard -> Payments -> test card details).

## Webhook (needed on the live site, optional on localhost)
The browser calls `/api/payments/verify` right after payment, which is enough for local testing. For production add a webhook so payments are still recorded if the customer closes the tab:

- Razorpay Dashboard -> Account & Settings -> Webhooks -> Add new webhook
- URL: `https://YOUR-SITE/api/webhooks/razorpay`
- Secret: any long random string, also set as `RAZORPAY_WEBHOOK_SECRET`
- Events: `payment.captured`, `order.paid`, `payment.failed`

## Vercel
Add every variable from `.env.example` (server-only ones without the VITE_ prefix) in Project Settings -> Environment Variables. Use test keys for Preview and live keys only for Production.
