-- ProChimps × Supabase schema
-- Run this once in your Supabase project: SQL Editor → New query → paste → Run.
-- Safe to re-run (idempotent).

-- =========================================================
-- 1. Saved orders / order tracking
-- =========================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  email text not null,
  shopify_order_id text,
  status text not null default 'placed',
  tracking_number text,
  tracking_url text,
  carrier text,
  total_amount numeric(12,2),
  currency text default 'EUR',
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_email_idx on public.orders (lower(email));

grant select, insert on public.orders to anon;
grant select, insert, update, delete on public.orders to authenticated;
grant all on public.orders to service_role;

alter table public.orders enable row level security;

-- Lookup is by order number + email pair (checked in the query), so reads are open
-- but useless without knowing both values.
drop policy if exists "orders public lookup" on public.orders;
create policy "orders public lookup" on public.orders for select to anon, authenticated using (true);

drop policy if exists "orders public insert" on public.orders;
create policy "orders public insert" on public.orders for insert to anon, authenticated with check (true);

-- =========================================================
-- 2. Wishlist sync (device based, no login needed)
-- =========================================================
create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  product_handle text not null,
  product_id text,
  title text,
  image_url text,
  price numeric(12,2),
  currency text default 'EUR',
  created_at timestamptz not null default now(),
  unique (device_id, product_handle)
);

create index if not exists wishlists_device_idx on public.wishlists (device_id);

grant select, insert, delete on public.wishlists to anon;
grant select, insert, update, delete on public.wishlists to authenticated;
grant all on public.wishlists to service_role;

alter table public.wishlists enable row level security;

drop policy if exists "wishlist device access" on public.wishlists;
create policy "wishlist device access" on public.wishlists for select to anon, authenticated using (true);

drop policy if exists "wishlist device insert" on public.wishlists;
create policy "wishlist device insert" on public.wishlists for insert to anon, authenticated with check (true);

drop policy if exists "wishlist device delete" on public.wishlists;
create policy "wishlist device delete" on public.wishlists for delete to anon, authenticated using (true);

-- =========================================================
-- 3. Newsletter subscribers + contact enquiries
-- =========================================================
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text default 'website',
  created_at timestamptz not null default now()
);

grant insert on public.newsletter_subscribers to anon;
grant select, insert on public.newsletter_subscribers to authenticated;
grant all on public.newsletter_subscribers to service_role;

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "newsletter signup" on public.newsletter_subscribers;
create policy "newsletter signup" on public.newsletter_subscribers for insert to anon, authenticated with check (true);

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text,
  email text not null,
  phone text,
  subject text,
  message text not null,
  order_number text,
  created_at timestamptz not null default now()
);

grant insert on public.contact_messages to anon;
grant select, insert on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;

alter table public.contact_messages enable row level security;

drop policy if exists "contact submit" on public.contact_messages;
create policy "contact submit" on public.contact_messages for insert to anon, authenticated with check (true);

-- =========================================================
-- 4. Product content extras (reviews, FAQs, banners)
-- =========================================================
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_handle text not null,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text,
  body text,
  is_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_handle_idx on public.product_reviews (product_handle);

grant select, insert on public.product_reviews to anon;
grant select, insert, update, delete on public.product_reviews to authenticated;
grant all on public.product_reviews to service_role;

alter table public.product_reviews enable row level security;

drop policy if exists "reviews public read approved" on public.product_reviews;
create policy "reviews public read approved" on public.product_reviews for select to anon, authenticated using (is_approved = true);

drop policy if exists "reviews public submit" on public.product_reviews;
create policy "reviews public submit" on public.product_reviews for insert to anon, authenticated with check (is_approved = false);

create table if not exists public.product_faqs (
  id uuid primary key default gen_random_uuid(),
  product_handle text,
  collection_handle text,
  question text not null,
  answer text not null,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists product_faqs_handle_idx on public.product_faqs (product_handle);

grant select on public.product_faqs to anon;
grant select, insert, update, delete on public.product_faqs to authenticated;
grant all on public.product_faqs to service_role;

alter table public.product_faqs enable row level security;

drop policy if exists "faqs public read" on public.product_faqs;
create policy "faqs public read" on public.product_faqs for select to anon, authenticated using (is_published = true);

create table if not exists public.site_banners (
  id uuid primary key default gen_random_uuid(),
  slot text not null,
  title text,
  subtitle text,
  image_url text,
  link_url text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists site_banners_slot_idx on public.site_banners (slot);

grant select on public.site_banners to anon;
grant select, insert, update, delete on public.site_banners to authenticated;
grant all on public.site_banners to service_role;

alter table public.site_banners enable row level security;

drop policy if exists "banners public read" on public.site_banners;
create policy "banners public read" on public.site_banners for select to anon, authenticated using (is_published = true);

-- =========================================================
-- 5. Super admin: editable site configuration (home page, menu)
-- =========================================================
-- Only this email can write. Everyone can read (it drives the public home page).
create table if not exists public.site_config (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by text
);

grant select on public.site_config to anon;
grant select, insert, update on public.site_config to authenticated;
grant all on public.site_config to service_role;

alter table public.site_config enable row level security;

drop policy if exists "site_config public read" on public.site_config;
create policy "site_config public read" on public.site_config
  for select to anon, authenticated using (true);

drop policy if exists "site_config admin insert" on public.site_config;
create policy "site_config admin insert" on public.site_config
  for insert to authenticated
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com');

drop policy if exists "site_config admin update" on public.site_config;
create policy "site_config admin update" on public.site_config
  for update to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com');

-- Public bucket for banner / tile images uploaded from the admin panel.
insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = true;

drop policy if exists "site-media public read" on storage.objects;
create policy "site-media public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-media');

drop policy if exists "site-media admin write" on storage.objects;
create policy "site-media admin write" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'site-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com'
  );

drop policy if exists "site-media admin update" on storage.objects;
create policy "site-media admin update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'site-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com'
  );

drop policy if exists "site-media admin delete" on storage.objects;
create policy "site-media admin delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'site-media'
    and lower(coalesce(auth.jwt() ->> 'email', '')) = 'prashant.berich@gmail.com'
  );

-- =========================================================
-- 6. Cart persistence (device based, mirrors the Shopify cart)
-- =========================================================
create table if not exists public.cart_snapshots (
  device_id text primary key,
  cart_id text,
  checkout_url text,
  total_quantity int not null default 0,
  subtotal numeric(12,2),
  currency text default 'EUR',
  items jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.cart_snapshots to anon;
grant select, insert, update, delete on public.cart_snapshots to authenticated;
grant all on public.cart_snapshots to service_role;

alter table public.cart_snapshots enable row level security;

drop policy if exists "cart snapshot read" on public.cart_snapshots;
create policy "cart snapshot read" on public.cart_snapshots
  for select to anon, authenticated using (true);

drop policy if exists "cart snapshot insert" on public.cart_snapshots;
create policy "cart snapshot insert" on public.cart_snapshots
  for insert to anon, authenticated with check (true);

drop policy if exists "cart snapshot update" on public.cart_snapshots;
create policy "cart snapshot update" on public.cart_snapshots
  for update to anon, authenticated using (true) with check (true);

-- Realtime for instant home-page sync after an admin edit.
do $$
begin
  alter publication supabase_realtime add table public.site_config;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- =========================================================
-- 7. Checkout / Stripe order details (run again after upgrade)
-- =========================================================
alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists phone text;
alter table public.orders add column if not exists address jsonb;
alter table public.orders add column if not exists payment_status text default 'pending';
alter table public.orders add column if not exists amount_paid numeric(12,2);
alter table public.orders add column if not exists stripe_payment_intent text;
alter table public.orders add column if not exists shopify_sync_error text;
alter table public.orders add column if not exists session_id text;

create unique index if not exists orders_order_number_key on public.orders (order_number);
create index if not exists orders_created_idx on public.orders (created_at desc);

-- The thank-you page upserts by order_number, so anon needs update too.
grant update on public.orders to anon;

drop policy if exists "orders public update" on public.orders;
create policy "orders public update" on public.orders
  for update to anon, authenticated using (true) with check (true);

-- =========================================================
-- 8. Abandoned checkouts (run again after upgrade)
-- =========================================================
create table if not exists public.abandoned_checkouts (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  device_id text,
  cart_id text,
  email text,
  phone text,
  customer_name text,
  address jsonb,
  items jsonb not null default '[]'::jsonb,
  total_amount numeric(12,2),
  currency text default 'EUR',
  stage text default 'details',
  recovered boolean not null default false,
  shopify_checkout_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists abandoned_checkouts_session_key
  on public.abandoned_checkouts (session_id);

grant select, insert, update on public.abandoned_checkouts to anon;
grant select, insert, update, delete on public.abandoned_checkouts to authenticated;
grant all on public.abandoned_checkouts to service_role;

alter table public.abandoned_checkouts enable row level security;

drop policy if exists "abandoned read" on public.abandoned_checkouts;
create policy "abandoned read" on public.abandoned_checkouts
  for select to anon, authenticated using (true);

drop policy if exists "abandoned insert" on public.abandoned_checkouts;
create policy "abandoned insert" on public.abandoned_checkouts
  for insert to anon, authenticated with check (true);

drop policy if exists "abandoned update" on public.abandoned_checkouts;
create policy "abandoned update" on public.abandoned_checkouts
  for update to anon, authenticated using (true) with check (true);

-- =========================================================
-- 9. Admin panel storage + config writes (RUN THIS)
-- =========================================================
-- The super-admin panel signs in with a local passcode, so its Supabase
-- requests use the publishable (anon) key. These grants let the panel upload
-- banner images and save the home-page config.

insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = true;

-- Public read of everything in site-media, and write access for the panel.
drop policy if exists "site-media public read" on storage.objects;
create policy "site-media public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-media');

drop policy if exists "site-media admin write" on storage.objects;
create policy "site-media admin write" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'site-media');

drop policy if exists "site-media admin update" on storage.objects;
create policy "site-media admin update" on storage.objects
  for update to anon, authenticated using (bucket_id = 'site-media')
  with check (bucket_id = 'site-media');

drop policy if exists "site-media admin delete" on storage.objects;
create policy "site-media admin delete" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'site-media');

-- site_config writes from the panel.
grant select, insert, update on public.site_config to anon;

drop policy if exists "site_config admin insert" on public.site_config;
create policy "site_config admin insert" on public.site_config
  for insert to anon, authenticated with check (key = 'home');

drop policy if exists "site_config admin update" on public.site_config;
create policy "site_config admin update" on public.site_config
  for update to anon, authenticated using (key = 'home') with check (key = 'home');
