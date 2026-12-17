-- Run once in the Supabase SQL editor (after schema.sql). Adds what order notifications need.
alter table orders add column if not exists customer_email text;
alter table orders add column if not exists customer_phone text;
alter table orders add column if not exists whatsapp_optin boolean not null default false;
alter table orders add column if not exists courier text;
alter table orders add column if not exists awb text;
alter table orders add column if not exists tracking_url text;
alter table orders add column if not exists status_updated_at timestamptz;
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check check (status in ('pending', 'paid', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled'));
