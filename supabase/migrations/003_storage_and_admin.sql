-- ============================================================================
-- AETHER // STUDIO — STORAGE BUCKET & ADMIN ELEVATION SCRIPT
-- File: /supabase/migrations/003_storage_and_admin.sql
-- Description: Creates the public "product-images" storage bucket and provides
--              the command to grant administrator access to your account.
-- ============================================================================

-- 1. CREATE STORAGE BUCKET FOR PRODUCT IMAGES
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  10485760, -- 10MB limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do update set public = true;

-- 2. STORAGE POLICIES
-- Anyone can view product images
drop policy if exists "Public can view product images" on storage.objects;
create policy "Public can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Only authenticated users (Admins) can upload images
drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "Authenticated users can upload product images"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

-- Only authenticated users (Admins) can update/delete product images
drop policy if exists "Authenticated users can update product images" on storage.objects;
create policy "Authenticated users can update product images"
  on storage.objects for update
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

drop policy if exists "Authenticated users can delete product images" on storage.objects;
create policy "Authenticated users can delete product images"
  on storage.objects for delete
  using (bucket_id = 'product-images' and auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 3. INSTRUCTION: HOW TO ELEVATE YOUR USER TO STORE ADMIN
-- ----------------------------------------------------------------------------
-- After creating an account in your Supabase Auth (or via the Admin Login screen),
-- replace YOUR_EMAIL@DOMAIN.COM with your actual email and execute this query:
--
-- UPDATE public.profiles
-- SET role = 'admin'
-- WHERE email = 'YOUR_EMAIL@DOMAIN.COM';
--
-- To verify admin status:
-- SELECT id, email, full_name, role, created_at FROM public.profiles WHERE role = 'admin';
