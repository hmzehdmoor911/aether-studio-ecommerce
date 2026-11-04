-- ============================================================================
-- AETHER // STUDIO — ENTERPRISE SUPABASE POSTGRESQL SCHEMA
-- File: /supabase/migrations/001_schema.sql
-- Description: Complete Production Database Schema with RLS, Atomic RPC Order
--              Creation, Realtime Replication & Admin Role Management.
-- ============================================================================

-- Enable essential cryptographic & UUID extensions
create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. PROFILES (RBAC for Admins and Customers)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Trigger to automatically create a profile when a new user signs up in auth.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'customer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function to check if the current requester is an administrator
create or replace function public.is_admin()
returns boolean as $$
begin
  return exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
end;
$$ language plpgsql security definer;

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES
-- ----------------------------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  slug text unique not null,
  subtitle text,
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. PRODUCTS
-- ----------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  sku text unique not null,
  title text not null,
  slug text unique not null,
  description text not null,
  price numeric(10,2) not null check (price >= 0),
  sale_price numeric(10,2) check (sale_price is null or sale_price >= 0),
  category_id uuid references public.categories(id) on delete set null,
  category_name text not null,
  gender text not null check (gender in ('Men', 'Women', 'Unisex')),
  gsm_spec text,
  waterproof_spec text,
  seam_spec text,
  mesh_type text not null default 'jacket',
  specs jsonb not null default '[]'::jsonb,
  is_published boolean not null default true,
  is_new boolean not null default false,
  is_best_seller boolean not null default false,
  origin_type text not null default 'MERCHANT CUSTOM',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_products_category on public.products(category_name);
create index if not exists idx_products_published on public.products(is_published);
create index if not exists idx_products_sku on public.products(sku);

-- ----------------------------------------------------------------------------
-- 4. PRODUCT IMAGES
-- ----------------------------------------------------------------------------
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  is_primary boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_product_images_prod on public.product_images(product_id);

-- ----------------------------------------------------------------------------
-- 5. PRODUCT VARIANTS (Granular Stock by Size x Color)
-- ----------------------------------------------------------------------------
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color_name text not null,
  color_hex text not null default '#141414',
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  unique (product_id, size, color_name)
);

create index if not exists idx_product_variants_prod on public.product_variants(product_id);

-- ----------------------------------------------------------------------------
-- 6. DELIVERY ZONES & SHIPPING FEES (Cash On Delivery & Courier Settings)
-- ----------------------------------------------------------------------------
create table if not exists public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  zone_name text not null,
  countries text[] not null default array['JO'],
  cities text[] not null default array[]::text[],
  cost numeric(10,2) not null default 0 check (cost >= 0),
  estimated_delivery text not null default '1-2 Days',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 7. CUSTOMERS
-- ----------------------------------------------------------------------------
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  address text,
  city text,
  country text,
  total_orders integer not null default 0,
  total_spending numeric(12,2) not null default 0,
  last_order_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_customers_phone on public.customers(phone);
create index if not exists idx_customers_email on public.customers(email);

-- ----------------------------------------------------------------------------
-- 8. ORDERS
-- ----------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  country text not null default 'Jordan',
  city text not null,
  delivery_address text not null,
  delivery_notes text,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping_cost numeric(12,2) not null default 0 check (shipping_cost >= 0),
  discount_amount numeric(12,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(12,2) not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('COD', 'STRIPE', 'CARD')),
  payment_status text not null default 'Pending',
  order_status text not null default 'New'
    check (order_status in ('New', 'Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  items_json jsonb not null default '[]'::jsonb,
  is_demo_order boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_number on public.orders(order_number);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_customer_phone on public.orders(customer_phone);

-- ----------------------------------------------------------------------------
-- 9. ORDER ITEMS
-- ----------------------------------------------------------------------------
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_title text not null,
  sku text not null,
  size text not null,
  color_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  line_total numeric(12,2) not null check (line_total >= 0)
);

create index if not exists idx_order_items_order on public.order_items(order_id);

-- ----------------------------------------------------------------------------
-- 10. INVENTORY MOVEMENTS (Stock Audit Trail)
-- ----------------------------------------------------------------------------
create table if not exists public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid references public.product_variants(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  sku text,
  variant_desc text,
  quantity_change integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 11. COUPONS / PROMO CODES
-- ----------------------------------------------------------------------------
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent numeric(5,2) not null check (discount_percent > 0 and discount_percent <= 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 12. STORE SETTINGS
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'AETHER // STUDIO [ARCHIVE 04]',
  store_phone text default '+962 7 9000 0000',
  store_email text default 'atelier@aether-studio.io',
  free_shipping_threshold numeric(10,2) not null default 350.00,
  default_shipping_cost numeric(10,2) not null default 25.00,
  cod_enabled boolean not null default true,
  stripe_enabled boolean not null default false,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Insert default settings row if not exists
insert into public.store_settings (id, store_name, free_shipping_threshold, default_shipping_cost, cod_enabled)
values (1, 'AETHER // STUDIO [ARCHIVE 04]', 350.00, 25.00, true)
on conflict (id) do nothing;

-- ============================================================================
-- ATOMIC STORED PROCEDURES (RPC)
-- ============================================================================

-- Function 1: Atomic Order Creation with Stock Lock & Inventory Deduction
create or replace function public.create_atomic_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_country text,
  p_city text,
  p_address text,
  p_notes text,
  p_payment_method text,
  p_promo_code text,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order_id uuid;
  v_order_number text;
  v_customer_id uuid;
  v_item jsonb;
  v_variant_id uuid;
  v_current_stock int;
  v_unit_price numeric(10,2);
  v_sale_price numeric(10,2);
  v_effective_price numeric(10,2);
  v_sku text;
  v_title text;
  v_size text;
  v_color text;
  v_qty int;
  v_subtotal numeric(12,2) := 0;
  v_line_total numeric(12,2);
  v_discount_percent numeric(5,2) := 0;
  v_discount_amount numeric(12,2) := 0;
  v_shipping_cost numeric(12,2) := 25.00;
  v_free_shipping_threshold numeric(10,2) := 350.00;
  v_total_amount numeric(12,2);
  v_payment_status text;
  v_order_status text := 'Confirmed';
  v_result jsonb;
begin
  -- Validate items list
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'Cart is empty. Cannot process order.';
  end if;

  -- Generate order number (e.g. AE-749201)
  v_order_number := 'AE-' || floor(100000 + random() * 900000)::text;

  -- Check promo discount if provided
  if p_promo_code is not null and length(trim(p_promo_code)) > 0 then
    select discount_percent into v_discount_percent
    from public.coupons
    where upper(code) = upper(trim(p_promo_code)) and is_active = true;
    if not found then
      v_discount_percent := 0;
    end if;
  end if;

  -- Retrieve store settings for shipping threshold
  select free_shipping_threshold, default_shipping_cost
  into v_free_shipping_threshold, v_shipping_cost
  from public.store_settings where id = 1;

  -- 1. Verify stock and calculate verified subtotal
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::int;
    if v_qty <= 0 then
      raise exception 'Invalid item quantity: %', v_qty;
    end if;

    v_size := v_item->>'size';
    v_color := v_item->>'color';

    -- Find and lock the variant record (atomic row-level lock)
    select pv.id, pv.stock_quantity, p.sku, p.title, p.price, p.sale_price
    into v_variant_id, v_current_stock, v_sku, v_title, v_unit_price, v_sale_price
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where (pv.id::text = v_item->>'variant_id' or (p.sku = v_item->>'sku' and lower(pv.size) = lower(v_size) and lower(pv.color_name) = lower(v_color)))
      and p.is_published = true
    for update of pv;

    if not found then
      raise exception 'Item not available: % (%)', coalesce(v_sku, v_item->>'title', 'Unknown Item'), v_size;
    end if;

    if v_current_stock < v_qty then
      raise exception 'Insufficient stock for % (% / %). Remaining: %, Requested: %',
        v_title, v_color, v_size, v_current_stock, v_qty;
    end if;

    v_effective_price := coalesce(v_sale_price, v_unit_price);
    v_line_total := v_effective_price * v_qty;
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  -- 2. Calculate shipping and final total
  if v_subtotal >= v_free_shipping_threshold then
    v_shipping_cost := 0;
  end if;

  if v_discount_percent > 0 then
    v_discount_amount := round(v_subtotal * (v_discount_percent / 100.0), 2);
  end if;

  v_total_amount := greatest(0, v_subtotal - v_discount_amount + v_shipping_cost);

  -- 3. Determine Payment Status
  if p_payment_method = 'COD' then
    v_payment_status := 'Pending (Cash on Delivery)';
    v_order_status := 'Confirmed';
  elsif p_payment_method in ('STRIPE', 'CARD') then
    v_payment_status := 'Paid';
    v_order_status := 'Processing';
  else
    v_payment_status := 'Pending';
  end if;

  -- 4. Upsert Customer record
  insert into public.customers (full_name, email, phone, address, city, country, total_orders, total_spending, last_order_at)
  values (
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_address,
    p_city,
    p_country,
    1,
    v_total_amount,
    now()
  )
  on conflict (phone) do update set
    full_name = excluded.full_name,
    email = excluded.email,
    address = excluded.address,
    city = excluded.city,
    country = excluded.country,
    total_orders = public.customers.total_orders + 1,
    total_spending = public.customers.total_spending + excluded.total_spending,
    last_order_at = now()
  returning id into v_customer_id;

  -- 5. Insert Order
  insert into public.orders (
    order_number,
    customer_id,
    customer_name,
    customer_email,
    customer_phone,
    country,
    city,
    delivery_address,
    delivery_notes,
    subtotal,
    shipping_cost,
    discount_amount,
    total_amount,
    payment_method,
    payment_status,
    order_status,
    items_json
  )
  values (
    v_order_number,
    v_customer_id,
    p_customer_name,
    p_customer_email,
    p_customer_phone,
    p_country,
    p_city,
    p_address,
    p_notes,
    v_subtotal,
    v_shipping_cost,
    v_discount_amount,
    v_total_amount,
    p_payment_method,
    v_payment_status,
    v_order_status,
    p_items
  )
  returning id into v_order_id;

  -- 6. Insert Order Items and Deduct Inventory
  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_qty := (v_item->>'qty')::int;
    v_size := v_item->>'size';
    v_color := v_item->>'color';

    select pv.id, p.id, p.sku, p.title, coalesce(p.sale_price, p.price)
    into v_variant_id, v_customer_id, v_sku, v_title, v_effective_price
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where (pv.id::text = v_item->>'variant_id' or (p.sku = v_item->>'sku' and lower(pv.size) = lower(v_size) and lower(pv.color_name) = lower(v_color)));

    -- Insert line item
    insert into public.order_items (
      order_id,
      product_id,
      variant_id,
      product_title,
      sku,
      size,
      color_name,
      quantity,
      unit_price,
      line_total
    )
    values (
      v_order_id,
      v_customer_id,
      v_variant_id,
      v_title,
      v_sku,
      v_size,
      v_color,
      v_qty,
      v_effective_price,
      v_effective_price * v_qty
    );

    -- Deduct stock
    update public.product_variants
    set stock_quantity = stock_quantity - v_qty
    where id = v_variant_id;

    -- Record movement audit
    insert into public.inventory_movements (
      variant_id,
      order_id,
      sku,
      variant_desc,
      quantity_change,
      reason
    )
    values (
      v_variant_id,
      v_order_id,
      v_sku,
      v_color || ' / ' || v_size,
      -v_qty,
      'ORDER ' || v_order_number || ' (' || p_payment_method || ')'
    );
  end loop;

  -- Build response
  v_result := jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'shipping', v_shipping_cost,
    'discount', v_discount_amount,
    'total', v_total_amount,
    'payment_method', p_payment_method,
    'payment_status', v_payment_status,
    'order_status', v_order_status
  );

  return v_result;
end;
$$;

-- Function 2: Admin Order Status Update with Stock Restoration on Cancellation
create or replace function public.update_admin_order_status(
  p_order_number text,
  p_new_status text
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_order record;
  v_item record;
begin
  -- Check admin permission
  if not public.is_admin() then
    raise exception 'Unauthorized: Only store administrators can modify orders.';
  end if;

  select * into v_order
  from public.orders
  where order_number = p_order_number
  for update;

  if not found then
    raise exception 'Order % not found.', p_order_number;
  end if;

  -- If transitioning to Cancelled and was not already Cancelled, restore stock
  if p_new_status = 'Cancelled' and v_order.order_status <> 'Cancelled' then
    for v_item in select * from public.order_items where order_id = v_order.id
    loop
      if v_item.variant_id is not null then
        update public.product_variants
        set stock_quantity = stock_quantity + v_item.quantity
        where id = v_item.variant_id;

        insert into public.inventory_movements (
          variant_id, order_id, sku, variant_desc, quantity_change, reason
        ) values (
          v_item.variant_id, v_order.id, v_item.sku, v_item.color_name || ' / ' || v_item.size,
          v_item.quantity, 'RESTORED: ORDER ' || p_order_number || ' CANCELLED'
        );
      end if;
    end loop;
  end if;

  -- If status updated to Delivered and payment was COD, mark as Paid
  if p_new_status = 'Delivered' and v_order.payment_method = 'COD' then
    update public.orders
    set order_status = p_new_status,
        payment_status = 'Paid (COD Collected)',
        updated_at = now()
    where id = v_order.id;
  else
    update public.orders
    set order_status = p_new_status,
        updated_at = now()
    where id = v_order.id;
  end if;

  return jsonb_build_object(
    'success', true,
    'order_number', p_order_number,
    'new_status', p_new_status
  );
end;
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.coupons enable row level security;
alter table public.store_settings enable row level security;

-- Profiles: Users can view their own profile; admins can view and manage all
drop policy if exists "Profiles read policy" on public.profiles;
create policy "Profiles read policy" on public.profiles
  for select using (auth.uid() = id or public.is_admin());

drop policy if exists "Admins manage profiles" on public.profiles;
create policy "Admins manage profiles" on public.profiles
  for all using (public.is_admin());

-- Categories: Public read, Admin write
drop policy if exists "Public can view categories" on public.categories;
create policy "Public can view categories" on public.categories
  for select using (true);

drop policy if exists "Admins manage categories" on public.categories;
create policy "Admins manage categories" on public.categories
  for all using (public.is_admin());

-- Products: Public can view published products; Admins can view/manage all
drop policy if exists "Public read published products" on public.products;
create policy "Public read published products" on public.products
  for select using (is_published = true or public.is_admin());

drop policy if exists "Admins manage products" on public.products;
create policy "Admins manage products" on public.products
  for all using (public.is_admin());

-- Product Images: Public read, Admin write
drop policy if exists "Public read product images" on public.product_images;
create policy "Public read product images" on public.product_images
  for select using (true);

drop policy if exists "Admins manage product images" on public.product_images;
create policy "Admins manage product images" on public.product_images
  for all using (public.is_admin());

-- Product Variants: Public read, Admin write
drop policy if exists "Public read product variants" on public.product_variants;
create policy "Public read product variants" on public.product_variants
  for select using (true);

drop policy if exists "Admins manage product variants" on public.product_variants;
create policy "Admins manage product variants" on public.product_variants
  for all using (public.is_admin());

-- Delivery Zones: Public read, Admin write
drop policy if exists "Public read delivery zones" on public.delivery_zones;
create policy "Public read delivery zones" on public.delivery_zones
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage delivery zones" on public.delivery_zones;
create policy "Admins manage delivery zones" on public.delivery_zones
  for all using (public.is_admin());

-- Store Settings: Public read, Admin write
drop policy if exists "Public read store settings" on public.store_settings;
create policy "Public read store settings" on public.store_settings
  for select using (true);

drop policy if exists "Admins manage store settings" on public.store_settings;
create policy "Admins manage store settings" on public.store_settings
  for all using (public.is_admin());

-- Coupons: Public read active coupons, Admin write
drop policy if exists "Public read active coupons" on public.coupons;
create policy "Public read active coupons" on public.coupons
  for select using (is_active = true or public.is_admin());

drop policy if exists "Admins manage coupons" on public.coupons;
create policy "Admins manage coupons" on public.coupons
  for all using (public.is_admin());

-- Customers: Admin read & write
drop policy if exists "Admins manage customers" on public.customers;
create policy "Admins manage customers" on public.customers
  for all using (public.is_admin());

-- Orders: Public can insert new orders; Admins can view and manage all
drop policy if exists "Public can insert orders" on public.orders;
create policy "Public can insert orders" on public.orders
  for insert with check (true);

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders" on public.orders
  for all using (public.is_admin());

-- Order Items: Public insert, Admin manage
drop policy if exists "Public can insert order items" on public.order_items;
create policy "Public can insert order items" on public.order_items
  for insert with check (true);

drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items" on public.order_items
  for all using (public.is_admin());

-- Inventory Movements: Admin read & write
drop policy if exists "Admins manage inventory movements" on public.inventory_movements;
create policy "Admins manage inventory movements" on public.inventory_movements
  for all using (public.is_admin());

-- ============================================================================
-- SUPABASE REALTIME REPLICATION CONFIGURATION
-- ============================================================================
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.products;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.product_variants;
exception when others then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.inventory_movements;
exception when others then null;
end $$;
