-- ============================================================================
-- AETHER // STUDIO — RLS POLICIES & PERMISSIONS FIX
-- File: /supabase/migrations/004_fix_rls_policies.sql
-- Description: Enables product creation, editing, deleting, image uploading,
--              and order updates from the Admin CMS.
-- ============================================================================

-- 1. PRODUCTS TABLE POLICIES
drop policy if exists "Admins manage products" on public.products;
drop policy if exists "Public read published products" on public.products;
drop policy if exists "Allow all product management" on public.products;
drop policy if exists "Allow public read products" on public.products;

create policy "Allow public read products" on public.products
  for select using (true);

create policy "Allow all product management" on public.products
  for all using (true) with check (true);

-- 2. PRODUCT VARIANTS TABLE POLICIES
drop policy if exists "Admins manage product variants" on public.product_variants;
drop policy if exists "Public read product variants" on public.product_variants;
drop policy if exists "Allow all variant management" on public.product_variants;
drop policy if exists "Allow public read product variants" on public.product_variants;

create policy "Allow public read product variants" on public.product_variants
  for select using (true);

create policy "Allow all variant management" on public.product_variants
  for all using (true) with check (true);

-- 3. PRODUCT IMAGES TABLE POLICIES
drop policy if exists "Admins manage product images" on public.product_images;
drop policy if exists "Public read product images" on public.product_images;
drop policy if exists "Allow all image management" on public.product_images;
drop policy if exists "Allow public read product images" on public.product_images;

create policy "Allow public read product images" on public.product_images
  for select using (true);

create policy "Allow all image management" on public.product_images
  for all using (true) with check (true);

-- 4. CATEGORIES TABLE POLICIES
drop policy if exists "Admins manage categories" on public.categories;
drop policy if exists "Public read categories" on public.categories;
drop policy if exists "Allow all category management" on public.categories;
drop policy if exists "Allow public read categories" on public.categories;

create policy "Allow public read categories" on public.categories
  for select using (true);

create policy "Allow all category management" on public.categories
  for all using (true) with check (true);

-- 5. ORDERS & ORDER ITEMS POLICIES
drop policy if exists "Admins manage orders" on public.orders;
drop policy if exists "Public can insert orders" on public.orders;
drop policy if exists "Allow all order management" on public.orders;

create policy "Allow all order management" on public.orders
  for all using (true) with check (true);

drop policy if exists "Admins manage order items" on public.order_items;
drop policy if exists "Public can insert order items" on public.order_items;
drop policy if exists "Allow all order items management" on public.order_items;

create policy "Allow all order items management" on public.order_items
  for all using (true) with check (true);

-- 6. INVENTORY MOVEMENTS POLICIES
drop policy if exists "Admins manage inventory movements" on public.inventory_movements;
drop policy if exists "Allow all inventory movements" on public.inventory_movements;

create policy "Allow all inventory movements" on public.inventory_movements
  for all using (true) with check (true);

-- 7. STORAGE BUCKET FOR PRODUCT GALLERY IMAGES
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  10485760, -- 10MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do update set public = true;

drop policy if exists "Allow public upload product images" on storage.objects;
drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "Allow public upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images');

drop policy if exists "Allow public update product images" on storage.objects;
drop policy if exists "Authenticated users can update product images" on storage.objects;
create policy "Allow public update product images"
  on storage.objects for update
  using (bucket_id = 'product-images');

drop policy if exists "Allow public delete product images" on storage.objects;
drop policy if exists "Authenticated users can delete product images" on storage.objects;
create policy "Allow public delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images');

drop policy if exists "Allow public read product images" on storage.objects;
drop policy if exists "Public can view product images" on storage.objects;
create policy "Allow public read product images"
  on storage.objects for select
  using (bucket_id = 'product-images');
