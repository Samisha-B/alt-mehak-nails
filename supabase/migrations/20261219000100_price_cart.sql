-- Server-side cart pricing. SECURITY INVOKER: it only sees what the caller's row level security allows
-- (published products, in_stock flags), so it can never leak stock counts or unpublished items.
create or replace function public.price_cart(p_items jsonb)
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  lines jsonb;
  sub int;
  ship int;
  thr int;
  flat int;
begin
  if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items) > 50 then
    raise exception 'p_items must be an array of at most 50 items';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
      'variant_id', v.id,
      'product_id', p.id,
      'slug', p.slug,
      'name', p.name,
      'size', v.size,
      'qty', q.qty,
      'unit_price_paise', coalesce(v.price_override_paise, p.base_price_paise),
      'line_total_paise', coalesce(v.price_override_paise, p.base_price_paise) * q.qty,
      'in_stock', v.in_stock
    ) order by q.n), '[]'::jsonb)
  into lines
  from (
    select (t.e ->> 'variant_id')::uuid as variant_id,
           least(greatest(coalesce((t.e ->> 'qty')::int, 1), 1), 10) as qty,
           t.n
    from jsonb_array_elements(p_items) with ordinality as t(e, n)
  ) q
  join public.product_variants v on v.id = q.variant_id
  join public.products p on p.id = v.product_id;

  select coalesce(sum((l ->> 'line_total_paise')::int), 0) into sub
  from jsonb_array_elements(lines) as l
  where (l ->> 'in_stock')::boolean;

  select s.free_shipping_threshold_paise, s.flat_shipping_paise into thr, flat
  from public.site_settings s limit 1;

  ship := case when sub = 0 or sub >= coalesce(thr, 0) then 0 else coalesce(flat, 0) end;

  return jsonb_build_object(
    'lines', lines,
    'subtotal_paise', sub,
    'shipping_paise', ship,
    'total_paise', sub + ship,
    'free_shipping_threshold_paise', thr
  );
end $$;

revoke all on function public.price_cart(jsonb) from public;
grant execute on function public.price_cart(jsonb) to anon, authenticated;
