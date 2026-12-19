# Supabase (project: alt-nails)

This site uses its own dedicated Supabase project, `alt-nails` (ref `hiiekgesroagoffsmsoh`). Do not share it with other apps.

The phase 1 schema was applied to that project as the migration `phase1_foundation`:
21 public tables, row level security on every table, minimal grants, a signup trigger that creates a profile,
and a seed of the 6 collections and 24 products from `src/catalog.js`.

- Customers can only read and write their own rows. Roles, prices, stock and order status are never writable from the browser.
- Exact stock counts are not readable by the browser; only `in_stock` / `low_stock` flags are.
- `simranb2424@gmail.com` becomes `admin` automatically once that email address is confirmed (see `private.bootstrap_admins`).
- Writes from the server (orders, payments, admin tools) use the service-role key from `/api` functions only, from phase 3 onward.

To export the schema into this repo as SQL later, run `supabase db dump --schema public,private -f supabase/schema.sql` after linking the project.
