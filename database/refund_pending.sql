-- Run once in the Supabase SQL editor BEFORE deploying the new backend.
alter table public.tickets add column if not exists refund_method text;
