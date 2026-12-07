-- Safqa Supabase Schema & Row Level Security (RLS)
-- Matches the exact production table schemas for profiles, listings, and buyer_requests.

create extension if not exists pgcrypto;

-- 1. Broker Profiles (linked 1:1 to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  whatsapp_phone text not null default '',
  brand_title text not null default ''
);

alter table public.profiles enable row level security;

drop policy if exists "Brokers can view own profile" on public.profiles;
create policy "Brokers can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Brokers can insert own profile" on public.profiles;
create policy "Brokers can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Brokers can update own profile" on public.profiles;
create policy "Brokers can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 2. Property Listings (linked to auth.users via user_id)
create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  property_type text not null,
  transaction_type text not null default 'Sale',
  area text not null,
  price numeric null,
  size numeric null,
  highlights text not null default '',
  co_broker_name text not null default '',
  co_broker_phone text not null default ''
);

create index if not exists listings_user_id_idx on public.listings(user_id);

alter table public.listings enable row level security;

drop policy if exists "Brokers can view own listings" on public.listings;
create policy "Brokers can view own listings"
  on public.listings for select
  using (auth.uid() = user_id);

drop policy if exists "Brokers can insert own listings" on public.listings;
create policy "Brokers can insert own listings"
  on public.listings for insert
  with check (auth.uid() = user_id);

drop policy if exists "Brokers can update own listings" on public.listings;
create policy "Brokers can update own listings"
  on public.listings for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Brokers can delete own listings" on public.listings;
create policy "Brokers can delete own listings"
  on public.listings for delete
  using (auth.uid() = user_id);

-- 3. Buyer Requests (linked to auth.users via user_id)
create table if not exists public.buyer_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  buyer_name text not null,
  area text not null,
  property_type text not null,
  transaction_type text not null default 'Sale',
  min_area numeric null,
  max_budget numeric not null
);

create index if not exists buyer_requests_user_id_idx on public.buyer_requests(user_id);

alter table public.buyer_requests enable row level security;

drop policy if exists "Brokers can view own buyer requests" on public.buyer_requests;
create policy "Brokers can view own buyer requests"
  on public.buyer_requests for select
  using (auth.uid() = user_id);

drop policy if exists "Brokers can insert own buyer requests" on public.buyer_requests;
create policy "Brokers can insert own buyer requests"
  on public.buyer_requests for insert
  with check (auth.uid() = user_id);

drop policy if exists "Brokers can update own buyer requests" on public.buyer_requests;
create policy "Brokers can update own buyer requests"
  on public.buyer_requests for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Brokers can delete own buyer requests" on public.buyer_requests;
create policy "Brokers can delete own buyer requests"
  on public.buyer_requests for delete
  using (auth.uid() = user_id);

-- 4. Grant table privileges to authenticated Supabase users (required alongside RLS)
grant usage on schema public to authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select, insert, update, delete on table public.listings to authenticated;
grant select, insert, update, delete on table public.buyer_requests to authenticated;

