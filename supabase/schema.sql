create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Fungsi Utility: Auto-update kolom updated_at
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 2. Tabel Inti: businesses & profiles
-- -----------------------------------------------------------------------------
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Usaha Saya',
  address text not null default '',
  open_hours text not null default '',
  join_code text not null unique
    constraint businesses_join_code_format_chk
      check (char_length(join_code) = 6 and join_code = upper(join_code)),
  active_lines jsonb not null default '{"sembako": true, "kue": true, "pulsa": true, "brilink": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  full_name text not null default 'Pengguna',
  phone text not null default '',
  avatar_url text,
  role text not null default 'member'
    constraint profiles_role_chk check (role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_business_id
  on public.profiles (business_id);

-- -----------------------------------------------------------------------------
-- 3. Tabel Data Usaha (semua memiliki business_id, updated_at, deleted_at)
-- -----------------------------------------------------------------------------

-- 3.1 Aset (tepat 3 tempat per usaha: cash, bri, jolona)
create table if not exists public.assets (
  id text not null
    constraint assets_id_chk check (id in ('cash', 'bri', 'jolona')),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  subtitle text not null default '',
  masked_account text not null default '',
  initial_balance bigint not null default 0,
  current_balance bigint not null default 0,
  image_url text,
  sort_order integer not null default 1,
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (business_id, id)
);

create index if not exists idx_assets_business_updated
  on public.assets (business_id, updated_at);

-- 3.2 Kategori Produk (Sembako & Kue Pesanan)
create table if not exists public.categories (
  id text not null,
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  type text not null
    constraint categories_type_chk check (type in ('sembako', 'kue')),
  icon text not null default 'tag',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (business_id, id)
);

create index if not exists idx_categories_business_updated
  on public.categories (business_id, updated_at);

-- 3.3 Produk Etalase (Sembako & Kue Made-to-Order; stock NULL untuk kue)
create table if not exists public.products (
  id text not null,
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id text,
  type text not null
    constraint products_type_chk check (type in ('sembako', 'kue')),
  name text not null,
  description text not null default '',
  price bigint not null default 0
    constraint products_price_chk check (price >= 0),
  stock integer,
  min_stock_alert integer not null default 5,
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (business_id, id)
);

create index if not exists idx_products_business_updated
  on public.products (business_id, updated_at);

-- 3.4 Transaksi (wajib memuat recorded_by_id & recorded_by_name)
create table if not exists public.transactions (
  id text not null,
  business_id uuid not null references public.businesses(id) on delete cascade,
  type text not null
    constraint transactions_type_chk check (
      type in (
        'sale_sembako',
        'stock_in',
        'cake_order',
        'pulsa',
        'brilink',
        'cash_general',
        'transfer_asset',
        'debt_payment'
      )
    ),
  business_line text not null
    constraint transactions_business_line_chk check (
      business_line in ('sembako', 'kue', 'pulsa', 'brilink', 'umum', 'transfer')
    ),
  timestamp bigint not null,
  title text not null,
  items jsonb not null default '[]'::jsonb,
  amount bigint not null default 0,
  fee bigint not null default 0,
  cost_amount bigint not null default 0,
  from_asset_id text
    constraint transactions_from_asset_chk
      check (from_asset_id is null or from_asset_id in ('cash', 'bri', 'jolona')),
  to_asset_id text
    constraint transactions_to_asset_chk
      check (to_asset_id is null or to_asset_id in ('cash', 'bri', 'jolona')),
  fee_asset_id text
    constraint transactions_fee_asset_chk
      check (fee_asset_id is null or fee_asset_id in ('cash', 'bri')),
  brilink_service text
    constraint transactions_brilink_service_chk
      check (
        brilink_service is null
        or brilink_service in ('Transfer', 'Tarik Tunai', 'Setor Tunai')
      ),
  cash_direction text
    constraint transactions_cash_direction_chk
      check (cash_direction is null or cash_direction in ('income', 'expense')),
  cake_meta jsonb,
  debt_id text,
  debt_payment_id text,
  asset_deltas jsonb not null default '{}'::jsonb,
  stock_deltas jsonb not null default '[]'::jsonb,
  income_impact bigint not null default 0,
  expense_impact bigint not null default 0,
  net_profit_impact bigint not null default 0,
  note text not null default '',
  image_url text,
  recorded_by_id uuid references auth.users(id) on delete set null,
  recorded_by_name text not null default 'Pengguna',
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (business_id, id)
);

create index if not exists idx_transactions_business_updated
  on public.transactions (business_id, updated_at);

create index if not exists idx_transactions_business_timestamp
  on public.transactions (business_id, timestamp desc);

-- 3.5 Hutang & Piutang
create table if not exists public.debts (
  id text not null,
  business_id uuid not null references public.businesses(id) on delete cascade,
  type text not null
    constraint debts_type_chk check (type in ('piutang', 'hutang')),
  person_name text not null,
  total_amount bigint not null default 0
    constraint debts_total_amount_chk check (total_amount >= 0),
  paid_amount bigint not null default 0
    constraint debts_paid_amount_chk check (paid_amount >= 0),
  status text not null default 'belum_lunas'
    constraint debts_status_chk check (status in ('belum_lunas', 'lunas')),
  due_date date,
  note text not null default '',
  payments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  primary key (business_id, id)
);

create index if not exists idx_debts_business_updated
  on public.debts (business_id, updated_at);

-- -----------------------------------------------------------------------------
-- 4. Trigger updated_at pada seluruh tabel
-- -----------------------------------------------------------------------------
drop trigger if exists trg_businesses_updated_at on public.businesses;
create trigger trg_businesses_updated_at
  before update on public.businesses
  for each row execute function public.set_updated_at();

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_assets_updated_at on public.assets;
create trigger trg_assets_updated_at
  before update on public.assets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_categories_updated_at on public.categories;
create trigger trg_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_transactions_updated_at on public.transactions;
create trigger trg_transactions_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_debts_updated_at on public.debts;
create trigger trg_debts_updated_at
  before update on public.debts
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 5. Otomatis buat profil saat pengguna baru mendaftar di auth.users
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    'Pengguna'
  );

  insert into public.profiles (id, full_name, role)
  values (new.id, v_full_name, 'member')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 6. Helper SECURITY DEFINER untuk RLS (mencegah rekursi pada tabel profiles)
-- -----------------------------------------------------------------------------
create or replace function public.current_user_business_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select business_id
  from public.profiles
  where id = auth.uid()
  limit 1;
$$;

create or replace function public.current_user_is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'owner'
      and business_id is not null
  );
$$;

-- -----------------------------------------------------------------------------
-- 7. RPC Onboarding Usaha (Buat Usaha Baru & Gabung dengan Kode 6 Karakter)
-- -----------------------------------------------------------------------------
create or replace function public.generate_unique_join_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i integer;
begin
  loop
    candidate := '';
    for i in 1..6 loop
      candidate := candidate || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;

    exit when not exists (
      select 1 from public.businesses where join_code = candidate
    );
  end loop;

  return candidate;
end;
$$;

create or replace function public.create_business_with_defaults(
  p_name text default 'Usaha Saya',
  p_address text default '',
  p_open_hours text default ''
)
returns public.businesses
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_business public.businesses;
  v_clean_name text := coalesce(nullif(trim(p_name), ''), 'Usaha Saya');
begin
  if v_user_id is null then
    raise exception 'Pengguna harus masuk terlebih dahulu.';
  end if;

  insert into public.businesses (name, address, open_hours, join_code)
  values (
    v_clean_name,
    coalesce(trim(p_address), ''),
    coalesce(trim(p_open_hours), ''),
    public.generate_unique_join_code()
  )
  returning * into v_business;

  insert into public.profiles (id, business_id, full_name, role)
  values (v_user_id, v_business.id, 'Pengguna', 'owner')
  on conflict (id) do update
    set business_id = excluded.business_id,
        role = 'owner',
        updated_at = now();

  -- Inisialisasi 3 aset default dengan saldo awal 0
  insert into public.assets (
    id, business_id, name, subtitle, masked_account, initial_balance, current_balance, image_url, sort_order
  ) values
    ('cash', v_business.id, 'Cash', 'Uang tunai di laci', '', 0, 0, '/images/asset-cash.svg', 1),
    ('bri', v_business.id, 'BRI', 'BRI ••••1234', 'BRI ••••1234', 0, 0, '/images/asset-bri.svg', 2),
    ('jolona', v_business.id, 'JOLONA', 'Saldo aplikasi pulsa', '', 0, 0, '/images/asset-jolona.svg', 3)
  on conflict (business_id, id) do nothing;

  -- Inisialisasi 2 kategori dasar etalase (tanpa produk dummy)
  insert into public.categories (id, business_id, name, type, icon) values
    ('cat-sembako', v_business.id, 'Sembako', 'sembako', 'shopping-basket'),
    ('cat-kue', v_business.id, 'Kue Pesanan', 'kue', 'cake-slice')
  on conflict (business_id, id) do nothing;

  return v_business;
end;
$$;

create or replace function public.join_business_by_code(p_join_code text)
returns public.businesses
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_join_code, '')));
  v_business public.businesses;
begin
  if v_user_id is null then
    raise exception 'Pengguna harus masuk terlebih dahulu.';
  end if;

  select * into v_business
  from public.businesses
  where join_code = v_code
  limit 1;

  if not found then
    raise exception 'Kode gabung usaha tidak ditemukan.';
  end if;

  insert into public.profiles (id, business_id, full_name, role)
  values (v_user_id, v_business.id, 'Pengguna', 'member')
  on conflict (id) do update
    set business_id = excluded.business_id,
        role = 'member',
        updated_at = now();

  return v_business;
end;
$$;

grant execute on function public.current_user_business_id() to authenticated;
grant execute on function public.current_user_is_owner() to authenticated;
grant execute on function public.create_business_with_defaults(text, text, text) to authenticated;
grant execute on function public.join_business_by_code(text) to authenticated;

-- -----------------------------------------------------------------------------
-- 8. Row Level Security (RLS)
-- Hanya user dengan business_id yang sama yang boleh membaca & menulis data.
-- -----------------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.assets enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.debts enable row level security;

-- 8.1 Policies: businesses
drop policy if exists "businesses_select_same_business" on public.businesses;
create policy "businesses_select_same_business"
  on public.businesses
  for select
  to authenticated
  using (id = public.current_user_business_id());

drop policy if exists "businesses_insert_authenticated" on public.businesses;
create policy "businesses_insert_authenticated"
  on public.businesses
  for insert
  to authenticated
  with check (auth.uid() is not null);

drop policy if exists "businesses_update_same_business" on public.businesses;
create policy "businesses_update_same_business"
  on public.businesses
  for update
  to authenticated
  using (id = public.current_user_business_id())
  with check (id = public.current_user_business_id());

drop policy if exists "businesses_delete_owner_only" on public.businesses;
create policy "businesses_delete_owner_only"
  on public.businesses
  for delete
  to authenticated
  using (
    id = public.current_user_business_id()
    and public.current_user_is_owner()
  );

-- 8.2 Policies: profiles
drop policy if exists "profiles_select_self_or_same_business" on public.profiles;
create policy "profiles_select_self_or_same_business"
  on public.profiles
  for select
  to authenticated
  using (
    id = auth.uid()
    or (
      business_id is not null
      and business_id = public.current_user_business_id()
    )
  );

drop policy if exists "profiles_insert_self" on public.profiles;
create policy "profiles_insert_self"
  on public.profiles
  for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and (
      business_id is null
      or business_id = public.current_user_business_id()
    )
  );

-- 8.3 Policies: assets
drop policy if exists "assets_select_same_business" on public.assets;
create policy "assets_select_same_business"
  on public.assets
  for select
  to authenticated
  using (business_id = public.current_user_business_id());

drop policy if exists "assets_insert_same_business" on public.assets;
create policy "assets_insert_same_business"
  on public.assets
  for insert
  to authenticated
  with check (business_id = public.current_user_business_id());

drop policy if exists "assets_update_same_business" on public.assets;
create policy "assets_update_same_business"
  on public.assets
  for update
  to authenticated
  using (business_id = public.current_user_business_id())
  with check (business_id = public.current_user_business_id());

drop policy if exists "assets_delete_same_business" on public.assets;
create policy "assets_delete_same_business"
  on public.assets
  for delete
  to authenticated
  using (business_id = public.current_user_business_id());

-- 8.4 Policies: categories
drop policy if exists "categories_select_same_business" on public.categories;
create policy "categories_select_same_business"
  on public.categories
  for select
  to authenticated
  using (business_id = public.current_user_business_id());

drop policy if exists "categories_insert_same_business" on public.categories;
create policy "categories_insert_same_business"
  on public.categories
  for insert
  to authenticated
  with check (business_id = public.current_user_business_id());

drop policy if exists "categories_update_same_business" on public.categories;
create policy "categories_update_same_business"
  on public.categories
  for update
  to authenticated
  using (business_id = public.current_user_business_id())
  with check (business_id = public.current_user_business_id());

drop policy if exists "categories_delete_same_business" on public.categories;
create policy "categories_delete_same_business"
  on public.categories
  for delete
  to authenticated
  using (business_id = public.current_user_business_id());

-- 8.5 Policies: products
drop policy if exists "products_select_same_business" on public.products;
create policy "products_select_same_business"
  on public.products
  for select
  to authenticated
  using (business_id = public.current_user_business_id());

drop policy if exists "products_insert_same_business" on public.products;
create policy "products_insert_same_business"
  on public.products
  for insert
  to authenticated
  with check (business_id = public.current_user_business_id());

drop policy if exists "products_update_same_business" on public.products;
create policy "products_update_same_business"
  on public.products
  for update
  to authenticated
  using (business_id = public.current_user_business_id())
  with check (business_id = public.current_user_business_id());

drop policy if exists "products_delete_same_business" on public.products;
create policy "products_delete_same_business"
  on public.products
  for delete
  to authenticated
  using (business_id = public.current_user_business_id());

-- 8.6 Policies: transactions
drop policy if exists "transactions_select_same_business" on public.transactions;
create policy "transactions_select_same_business"
  on public.transactions
  for select
  to authenticated
  using (business_id = public.current_user_business_id());

drop policy if exists "transactions_insert_same_business" on public.transactions;
create policy "transactions_insert_same_business"
  on public.transactions
  for insert
  to authenticated
  with check (business_id = public.current_user_business_id());

drop policy if exists "transactions_update_same_business" on public.transactions;
create policy "transactions_update_same_business"
  on public.transactions
  for update
  to authenticated
  using (business_id = public.current_user_business_id())
  with check (business_id = public.current_user_business_id());

drop policy if exists "transactions_delete_same_business" on public.transactions;
create policy "transactions_delete_same_business"
  on public.transactions
  for delete
  to authenticated
  using (business_id = public.current_user_business_id());

-- 8.7 Policies: debts
drop policy if exists "debts_select_same_business" on public.debts;
create policy "debts_select_same_business"
  on public.debts
  for select
  to authenticated
  using (business_id = public.current_user_business_id());

drop policy if exists "debts_insert_same_business" on public.debts;
create policy "debts_insert_same_business"
  on public.debts
  for insert
  to authenticated
  with check (business_id = public.current_user_business_id());

drop policy if exists "debts_update_same_business" on public.debts;
create policy "debts_update_same_business"
  on public.debts
  for update
  to authenticated
  using (business_id = public.current_user_business_id())
  with check (business_id = public.current_user_business_id());

drop policy if exists "debts_delete_same_business" on public.debts;
create policy "debts_delete_same_business"
  on public.debts
  for delete
  to authenticated
  using (business_id = public.current_user_business_id());
