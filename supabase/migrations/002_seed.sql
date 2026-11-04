-- ============================================================================
-- AETHER // STUDIO — SEED DATA INITIALIZATION
-- File: /supabase/migrations/002_seed.sql
-- Description: Pre-populates Categories, 8 Luxury Technical Garments,
--              Variants (Sizes & Colors), Images, Delivery Zones, and Coupons.
-- ============================================================================

-- 1. SEED CATEGORIES
insert into public.categories (name, slug, subtitle, image_url, sort_order)
values 
  ('Jackets', 'jackets', '3L MEMBRANE SHELLS', 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80', 1),
  ('Hoodies', 'hoodies', '720 GSM HEAVY KNIT', 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80', 2),
  ('Pants', 'pants', 'ARTICULATED CARGO', 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80', 3),
  ('Sneakers', 'sneakers', 'MONOLITH FOOTWEAR', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', 4),
  ('T-Shirts', 't-shirts', 'SEAM-TAPED JERSEY', 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80', 5),
  ('Accessories', 'accessories', 'DYNEEMA HARDWARE', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80', 6)
on conflict (slug) do nothing;

-- 2. SEED DELIVERY ZONES (Jordan & Regional/International)
insert into public.delivery_zones (zone_name, countries, cities, cost, estimated_delivery, is_active)
values
  ('Amman Express (عمان وضواحيها)', array['JO', 'Jordan'], array['Amman', 'عمان'], 3.00, 'Same Day / 24 Hours', true),
  ('Jordan All Governorates (باقي محافظات المملكة)', array['JO', 'Jordan'], array['Zarqa', 'Irbid', 'Aqaba', 'Salt', 'Madaba', 'الزرقاء', 'إربد', 'العقبة', 'السلط'], 4.00, '24-48 Hours', true),
  ('GCC Express (الخليج العربي)', array['AE', 'SA', 'QA', 'KW', 'OM', 'BH'], array[]::text[], 25.00, '2-4 Business Days', true),
  ('Worldwide Courier (DHL Express)', array['US', 'UK', 'CA', 'DE', 'FR', 'IT', 'GLOBAL'], array[]::text[], 45.00, '3-5 Business Days', true);

-- 3. SEED COUPONS
insert into public.coupons (code, discount_percent, is_active)
values 
  ('ARCHIVE15', 15.00, true),
  ('WELCOME10', 10.00, true)
on conflict (code) do nothing;

-- 4. SEED PRODUCTS & VARIANTS
do $$
declare
  v_p1 uuid; v_p2 uuid; v_p3 uuid; v_p4 uuid;
  v_p5 uuid; v_p6 uuid; v_p7 uuid; v_p8 uuid;
begin

  -- PRODUCT 1: VORTEX 3L GORE SHELL JACKET
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-JKT', 'VORTEX 3L GORE SHELL JACKET', 'vortex-3l-gore-shell-jacket',
    'Engineered from 3-layer high-tenacity carbon-nylon membrane. Features articulated storm hood, laser-cut ventilation gills, Fidlock magnetic chest array, and internal diagonal sling straps.',
    890.00, 'Jackets', 'Men', '640 GSM 3-LAYER', '28,000 MM', 'ULTRASONIC TAPED', 'jacket',
    '["Face Fabric: 100% High-Tenacity Ballistic Nylon 6.6 (640 GSM)", "Membrane: Microporous PTFE Hydrophobic Layer (28,000mm)", "Hardware: Anodized Aircraft Aluminum & YKK AquaGuard", "Origin: Assembled in Milan, Italy"]'::jsonb,
    true, true, true, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p1;

  if v_p1 is not null then
    -- Images
    delete from public.product_images where product_id = v_p1;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p1, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p1, 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=85', false, 2),
      (v_p1, 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1000&q=85', false, 3);

    -- Variants
    delete from public.product_variants where product_id = v_p1;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p1, 'S', 'Obsidian Black', '#141414', 5),
      (v_p1, 'M', 'Obsidian Black', '#141414', 8),
      (v_p1, 'L', 'Obsidian Black', '#141414', 6),
      (v_p1, 'XL', 'Obsidian Black', '#141414', 4),
      (v_p1, 'M', 'Acid Lime', '#D4FF00', 3),
      (v_p1, 'L', 'Acid Lime', '#D4FF00', 2);
  end if;

  -- PRODUCT 2: MONOLITH 720GSM ARCHITECTURAL HOODIE
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-HDY', 'MONOLITH 720GSM ARCHITECTURAL HOODIE', 'monolith-720gsm-architectural-hoodie',
    'Ultra-dense 720 GSM organic Japanese loopback jersey with a self-supporting sculptural scuba hood, dropped geometric shoulders, and concealed zip security kangaroo vault.',
    460.00, 'Hoodies', 'Unisex', '720 GSM HEAVY LOOPBACK', 'DWR COATED', 'FLATLOCK STRUCTURAL', 'hoodie',
    '["Fabric: 100% Combed Heavyweight Japanese Cotton (720 GSM)", "Treatment: Fluorocarbon-free water-repellent mist finish", "Cut: Boxy architectural silhouette with articulated gussets", "Origin: Knit & constructed in Okayama, Japan"]'::jsonb,
    true, true, true, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p2;

  if v_p2 is not null then
    delete from public.product_images where product_id = v_p2;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p2, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p2, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p2;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p2, 'S', 'Carbon Matte', '#1A1A1A', 8),
      (v_p2, 'M', 'Carbon Matte', '#1A1A1A', 12),
      (v_p2, 'L', 'Carbon Matte', '#1A1A1A', 10),
      (v_p2, 'M', 'Concrete Ash', '#8C8C8C', 6),
      (v_p2, 'L', 'Concrete Ash', '#8C8C8C', 5);
  end if;

  -- PRODUCT 3: KINETIC MONOLITH RUNNER [04]
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-SNK', 'KINETIC MONOLITH RUNNER [04]', 'kinetic-monolith-runner-04',
    'Cantilevered dual-density nitrogen-infused midsole paired with a Kevlar-reinforced ripstop upper, quick-lace torsion dial, and custom Vibram Megagrip lug geometry.',
    680.00, 'Sneakers', 'Unisex', 'KEVLAR + VIBRAM', 'GORE-TEX BOOTIE', 'THERMO-WELDED', 'sneaker',
    '["Upper: Thermo-welded Dyneema ripstop & rubberized exo-cage", "Outsole: Custom Vibram Arctic Grip cantilevered platform", "Lacing: Stainless steel micro-ratchet tension system", "Origin: Crafted in Veneto, Italy"]'::jsonb,
    true, true, true, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p3;

  if v_p3 is not null then
    delete from public.product_images where product_id = v_p3;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p3, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p3, 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p3;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p3, '40', 'Obsidian / Acid', '#181818', 4),
      (v_p3, '41', 'Obsidian / Acid', '#181818', 6),
      (v_p3, '42', 'Obsidian / Acid', '#181818', 8),
      (v_p3, '43', 'Obsidian / Acid', '#181818', 5),
      (v_p3, '44', 'Obsidian / Acid', '#181818', 3);
  end if;

  -- PRODUCT 4: VECTOR ARTICULATED CARGO PANT
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-PNT', 'VECTOR ARTICULATED CARGO PANT', 'vector-articulated-cargo-pant',
    '12-panel 3D articulated cargo trouser featuring expandable origami bellow pockets, full-length leg zip gussets to transform silhouette from tapered to wide-leg, and Cobra belt hardware.',
    540.00, 'Pants', 'Men', '410 GSM RIPSTOP', '15,000 MM', 'REINFORCED BAR-TACK', 'pants',
    '["Fabric: Schoeller 4-way stretch ballistic nylon blend (410 GSM)", "Pockets: 8 modular compartments with waterproof zips", "Hem: Adjustable anodized snap tabs & boot lace hook", "Origin: Produced in Portugal"]'::jsonb,
    true, true, true, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p4;

  if v_p4 is not null then
    delete from public.product_images where product_id = v_p4;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p4, 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p4, 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p4;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p4, 'S', 'Tactical Black', '#121212', 6),
      (v_p4, 'M', 'Tactical Black', '#121212', 10),
      (v_p4, 'L', 'Tactical Black', '#121212', 7),
      (v_p4, 'M', 'Industrial Slate', '#4F5459', 5);
  end if;

  -- PRODUCT 5: AERO SCULPTED CROPPED PUFFER
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-WJK', 'AERO SCULPTED CROPPED PUFFER', 'aero-sculpted-cropped-puffer',
    'High-volume cropped architectural down jacket with asymmetrical magnetic storm placket, internal snow gaiter, and dramatic high-stand acoustic collar.',
    760.00, 'Jackets', 'Women', '800-FILL GOOSE DOWN', '20,000 MM', '3D BAFFLE WELD', 'jacket',
    '["Insulation: 90/10 Certified Ethical 800-Fill Power Goose Down", "Shell: Japanese metallic-backed micro-ripstop nylon", "Fit: Cropped architectural volume with cinchable hem", "Origin: Milan Atelier"]'::jsonb,
    true, true, false, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p5;

  if v_p5 is not null then
    delete from public.product_images where product_id = v_p5;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p5, 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p5, 'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p5;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p5, 'XS', 'Liquid Onyx', '#0F0F0F', 4),
      (v_p5, 'S', 'Liquid Onyx', '#0F0F0F', 5),
      (v_p5, 'M', 'Liquid Onyx', '#0F0F0F', 6);
  end if;

  -- PRODUCT 6: ISOTOPE SEAM-TAPED HEAVY TEE
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-TEE', 'ISOTOPE SEAM-TAPED HEAVY TEE', 'isotope-seam-taped-heavy-tee',
    'Constructed from compact-spun 380 GSM cotton with external laser-bonded 3M reflective seam taping along the spine and ergonomic spiral shoulder seams.',
    240.00, 'T-Shirts', 'Unisex', '380 GSM JERSEY', 'BREATHABLE KNIT', 'EXTERNAL REFLECTIVE TAPE', 'tshirt',
    '["Fabric: 100% Compact Organic Mako Cotton (380 GSM)", "Collar: High-ribbed 3cm mock-neck structural collar", "Details: Cold-stamped aluminum serial tag at hem", "Origin: Portugal"]'::jsonb,
    true, true, false, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p6;

  if v_p6 is not null then
    delete from public.product_images where product_id = v_p6;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p6, 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p6, 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p6;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p6, 'S', 'Obsidian', '#121212', 15),
      (v_p6, 'M', 'Obsidian', '#121212', 20),
      (v_p6, 'L', 'Obsidian', '#121212', 18),
      (v_p6, 'XL', 'Obsidian', '#121212', 10);
  end if;

  -- PRODUCT 7: HALO DYNEEMA CROSSBODY HARNESS
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-BAG', 'HALO DYNEEMA CROSSBODY HARNESS', 'halo-dyneema-crossbody-harness',
    'Ultralight chest and crossbody tactical harness engineered from non-stretch Dyneema Composite Fabric with quick-release AustriAlpin Cobra buckles and padded 14" tech sleeve.',
    390.00, 'Accessories', 'Unisex', 'DYNEEMA COMPOSITE', '100% SUBMERSIBLE ZIP', 'LASER FUSED', 'bag',
    '["Material: 5.0 oz Dyneema Composite Laminate (15x stronger than steel)", "Buckles: CNC-machined AustriAlpin Cobra quick-release", "Capacity: 11 Liters expandable modular volume", "Origin: Tokyo Technical Lab"]'::jsonb,
    true, true, false, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p7;

  if v_p7 is not null then
    delete from public.product_images where product_id = v_p7;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p7, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p7, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p7;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p7, 'M', 'Carbon Dyneema', '#1C1C1C', 10),
      (v_p7, 'L', 'Carbon Dyneema', '#1C1C1C', 6);
  end if;

  -- PRODUCT 8: HELIX WIDE-LEG ARCHITECTURAL TROUSER
  insert into public.products (
    sku, title, slug, description, price, category_name, gender, gsm_spec,
    waterproof_spec, seam_spec, mesh_type, specs, is_published, is_new, is_best_seller, origin_type
  ) values (
    'AE-026-WPT', 'HELIX WIDE-LEG ARCHITECTURAL TROUSER', 'helix-wide-leg-architectural-trouser',
    'High-waisted sculptural wide-leg trouser tailored from technical wool-nylon gabardine with spiral seam architecture that creates an unmistakable monolithic drape.',
    510.00, 'Pants', 'Women', '450 GSM GABARDINE', 'NANO-SHIELD', 'TWISTED SEAM DART', 'pants',
    '["Fabric: 60% Virgin Wool / 40% Cordura Nylon Gabardine (450 GSM)", "Waistband: Integrated webbing tension cinch", "Finish: Stain and water-repellent Nano-Shield treatment", "Origin: Milan, Italy"]'::jsonb,
    true, true, false, 'MERCHANT CORE'
  ) on conflict (sku) do update set price = excluded.price returning id into v_p8;

  if v_p8 is not null then
    delete from public.product_images where product_id = v_p8;
    insert into public.product_images (product_id, image_url, is_primary, sort_order) values
      (v_p8, 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=85', true, 1),
      (v_p8, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85', false, 2);

    delete from public.product_variants where product_id = v_p8;
    insert into public.product_variants (product_id, size, color_name, color_hex, stock_quantity) values
      (v_p8, 'XS', 'Obsidian', '#101010', 5),
      (v_p8, 'S', 'Obsidian', '#101010', 7),
      (v_p8, 'M', 'Obsidian', '#101010', 8);
  end if;

end $$;
