-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor atau via `npm run db:migrate`

-- Helper function to check ADMIN role without RLS recursion
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'ADMIN'
  );
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null,
  phone text not null default '',
  birth_date text,
  gender text check (gender in ('L', 'P')),
  role text not null default 'CUSTOMER' check (role in ('CUSTOMER', 'ADMIN')),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles add column if not exists birth_date text;
alter table public.profiles add column if not exists gender text;

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data ->> 'phone', ''),
    case
      when new.raw_user_meta_data ->> 'role' = 'ADMIN' then 'ADMIN'
      else 'CUSTOMER'
    end
  )
  on conflict (id) do update
    set name = excluded.name,
        email = excluded.email,
        phone = excluded.phone,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. CATEGORIES (Admin CRUD + Storefront)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null unique,
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Public read categories" on public.categories;
create policy "Public read categories"
  on public.categories for select
  using (true);

drop policy if exists "Admin manage categories" on public.categories;
create policy "Admin manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

-- 3. PRODUCTS (Admin CRUD + Storefront)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null default 'Hand Bouquet',
  price integer not null default 0,
  original_price integer,
  rating numeric(3, 2) not null default 5.0,
  reviews_count integer not null default 0,
  badge text,
  short_description text not null default '',
  description text not null default '',
  flower_composition jsonb not null default '[]'::jsonb,
  images jsonb not null default '[]'::jsonb,
  color text not null default 'pink',
  color_name text not null default 'Pink',
  occasions jsonb not null default '[]'::jsonb,
  variants jsonb not null default '[]'::jsonb,
  addons jsonb not null default '[]'::jsonb,
  stock integer not null default 10,
  is_fresh_guarantee boolean not null default true,
  same_day_delivery boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

drop policy if exists "Public read products" on public.products;
create policy "Public read products"
  on public.products for select
  using (true);

drop policy if exists "Admin manage products" on public.products;
create policy "Admin manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- 4. INVENTORY ITEMS (Admin CRUD)
create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'Bunga Segar',
  current_stock integer not null default 0,
  min_stock integer not null default 10,
  unit text not null default 'Tangkai',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.inventory_items enable row level security;

drop policy if exists "Admin manage inventory" on public.inventory_items;
create policy "Admin manage inventory"
  on public.inventory_items for all
  using (public.is_admin())
  with check (public.is_admin());

-- 5. STORE SETTINGS (Admin Update + Storefront Read)
create table if not exists public.store_settings (
  id text primary key default 'default',
  store_name text not null default 'Florétta Florist & Gifting',
  cutoff_time text not null default '15:00',
  delivery_fee integer not null default 30000,
  announcement text not null default 'Lebih dari sekadar bunga, untuk setiap cerita berharga. | Pengiriman Hari yang Sama Tersedia',
  updated_at timestamptz not null default now()
);

alter table public.store_settings enable row level security;

drop policy if exists "Public read store_settings" on public.store_settings;
create policy "Public read store_settings"
  on public.store_settings for select
  using (true);

drop policy if exists "Admin manage store_settings" on public.store_settings;
create policy "Admin manage store_settings"
  on public.store_settings for all
  using (public.is_admin())
  with check (public.is_admin());

-- 6. CART ITEMS (per user)
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  name text not null,
  image text not null default '',
  variant_name text not null default 'Regular',
  variant_price integer not null default 0,
  addons jsonb not null default '[]'::jsonb,
  quantity integer not null default 1 check (quantity > 0),
  florist_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.cart_items enable row level security;

drop policy if exists "Users manage own cart" on public.cart_items;
create policy "Users manage own cart"
  on public.cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 7. FAVORITES (per user)
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.favorites enable row level security;

drop policy if exists "Users manage own favorites" on public.favorites;
create policy "Users manage own favorites"
  on public.favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 8. ADDRESSES (per user)
create table if not exists public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  recipient_name text not null,
  phone text not null,
  address_line text not null,
  city text not null,
  postal_code text not null default '',
  is_default boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.addresses enable row level security;

drop policy if exists "Users manage own addresses" on public.addresses;
create policy "Users manage own addresses"
  on public.addresses for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 9. RECIPIENTS (per user)
create table if not exists public.recipients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  phone text not null,
  relationship text not null default '',
  address text not null,
  city text not null,
  postal_code text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.recipients enable row level security;

drop policy if exists "Users manage own recipients" on public.recipients;
create policy "Users manage own recipients"
  on public.recipients for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 10. IMPORTANT DATES / REMINDERS (per user)
create table if not exists public.important_dates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  recipient_id uuid references public.recipients(id) on delete set null,
  title text not null,
  date text not null,
  occasion text not null default '',
  recipient_name text not null default '',
  relationship text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.important_dates enable row level security;

drop policy if exists "Users manage own important_dates" on public.important_dates;
create policy "Users manage own important_dates"
  on public.important_dates for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 11. ORDERS (per user + admin)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  status text not null default 'MENUNGGU_PEMBAYARAN' check (
    status in (
      'MENUNGGU_PEMBAYARAN',
      'SEDANG_DIRANGKAI',
      'QUALITY_CHECK',
      'DIKIRIM',
      'SELESAI'
    )
  ),
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  recipient jsonb not null,
  delivery jsonb not null,
  message_card jsonb,
  items jsonb not null,
  subtotal integer not null default 0,
  delivery_fee integer not null default 0,
  total integer not null default 0,
  qc_photo_url text,
  qc_photo_timestamp text,
  qc_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.orders enable row level security;

drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Users can create own orders" on public.orders;
create policy "Users can create own orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

drop policy if exists "Admins can update orders" on public.orders;
create policy "Admins can update orders"
  on public.orders for update
  using (public.is_admin());
