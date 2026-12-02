-- Each item on an order carries its own price (per piece), so an order can hold
-- several pastries priced separately. orders.price stays as the items' total.
alter table public.order_items add column unit_price numeric;

-- The one existing single-item order: move its price onto its item
update public.order_items i
set unit_price = round(o.price / greatest(i.quantity, 1), 2), updated_at = now()
from public.orders o
where o.id = i.order_id and not i.deleted and o.price > 0 and i.unit_price is null
  and (select count(*) from public.order_items x where x.order_id = o.id and not x.deleted) = 1;
