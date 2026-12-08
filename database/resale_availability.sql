-- Cancelled seats are on sale again, so their old booking must not be counted.
-- Run this once in the Supabase SQL editor.
CREATE OR REPLACE FUNCTION public.slot_available_count(p_slot_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
AS $function$
  select s.capacity - coalesce((
    select count(*) from bookings b
    left join tickets t on t.id = b.ticket_id
    where b.slot_id = p_slot_id
      and (
        (b.status = 'confirmed'
          and (t.id is null or coalesce(t.status, 'sold') not in ('cancelled', 'refunded')))
        or (b.status = 'pending' and b.expires_at > now())
      )
  ), 0)
  from slots s
  where s.id = p_slot_id;
$function$;
