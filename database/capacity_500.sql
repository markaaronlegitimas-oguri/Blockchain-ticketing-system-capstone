-- Capacity 500 per event: General 300, Premium 150, VIP 50.
-- Step 1: look first (should show one row per tier per session).
select s.event_id, sl.session_id, sl.tier, sl.capacity from slots sl join sessions s on s.id = sl.session_id order by 1, 3;

-- Step 2: run AFTER the three events are redeployed with the new capacity.
update slots set capacity = case tier when 2 then 50 when 1 then 150 else 300 end;
update events set max_tickets = 500;
