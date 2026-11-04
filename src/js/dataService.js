// ============================================================================
// AETHER // STUDIO — DATA SERVICE (PRODUCTS, ORDERS, STORAGE & REALTIME)
// File: /src/js/dataService.js
// ============================================================================
import { getSupabase, isSupabaseConnected } from './supabaseClient.js';

export const DEMO_SEED_PRODUCTS = [
  {
    id: 'prod-1',
    sku: 'AE-026-JKT',
    title: 'VORTEX 3L GORE SHELL JACKET',
    price: 890,
    category: 'Jackets',
    gender: 'Men',
    isNew: true,
    isBestSeller: true,
    stock: 14,
    gsm: '640 GSM 3-LAYER',
    waterproof: '28,000 MM',
    seam: 'ULTRASONIC TAPED',
    meshType: 'jacket',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Obsidian Black', hex: '#141414' },
      { name: 'Acid Lime', hex: '#D4FF00' },
      { name: 'Titanium Silver', hex: '#B8B8B8' }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    images: [
      'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1544022613-e87ca75a784a?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'Engineered from 3-layer high-tenacity carbon-nylon membrane. Features articulated storm hood, laser-cut ventilation gills, Fidlock magnetic chest array, and internal diagonal sling straps.',
    specs: [
      'Face Fabric: 100% High-Tenacity Ballistic Nylon 6.6 (640 GSM)',
      'Membrane: Microporous PTFE Hydrophobic Layer (28,000mm Water Column)',
      'Hardware: Anodized Aircraft Aluminum & YKK AquaGuard Matte Zips',
      'Origin: Assembled in Milan, Italy'
    ]
  },
  {
    id: 'prod-2',
    sku: 'AE-026-HDY',
    title: 'MONOLITH 720GSM ARCHITECTURAL HOODIE',
    price: 460,
    category: 'Hoodies',
    gender: 'Unisex',
    isNew: true,
    isBestSeller: true,
    stock: 28,
    gsm: '720 GSM HEAVY LOOPBACK',
    waterproof: 'DWR COATED',
    seam: 'FLATLOCK STRUCTURAL',
    meshType: 'hoodie',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Carbon Matte', hex: '#1A1A1A' },
      { name: 'Concrete Ash', hex: '#8C8C8C' },
      { name: 'Alabaster Bone', hex: '#E8E4DC' }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    images: [
      'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'Ultra-dense 720 GSM organic Japanese loopback jersey with a self-supporting sculptural scuba hood, dropped geometric shoulders, and concealed zip security kangaroo vault.',
    specs: [
      'Fabric: 100% Combed Heavyweight Japanese Cotton (720 GSM)',
      'Treatment: Fluorocarbon-free water-repellent mist finish',
      'Cut: Boxy architectural silhouette with articulated gussets',
      'Origin: Knit & constructed in Okayama, Japan'
    ]
  },
  {
    id: 'prod-3',
    sku: 'AE-026-SNK',
    title: 'KINETIC MONOLITH RUNNER [04]',
    price: 680,
    category: 'Sneakers',
    gender: 'Unisex',
    isNew: true,
    isBestSeller: true,
    stock: 9,
    gsm: 'KEVLAR + VIBRAM',
    waterproof: 'GORE-TEX BOOTIE',
    seam: 'THERMO-WELDED',
    meshType: 'sneaker',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Obsidian / Acid', hex: '#181818' },
      { name: 'Chalk Monolith', hex: '#EAE8E1' },
      { name: 'Metallic Chrome', hex: '#A9ACB0' }
    ],
    sizes: ['S', 'M', 'L', 'XL'],
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'Cantilevered dual-density nitrogen-infused midsole paired with a Kevlar-reinforced ripstop upper, quick-lace torsion dial, and custom Vibram Megagrip lug geometry.',
    specs: [
      'Upper: Thermo-welded Dyneema ripstop & rubberized exo-cage',
      'Outsole: Custom Vibram Arctic Grip cantilevered platform',
      'Lacing: Stainless steel micro-ratchet tension system',
      'Origin: Crafted in Veneto, Italy'
    ]
  },
  {
    id: 'prod-4',
    sku: 'AE-026-PNT',
    title: 'VECTOR ARTICULATED CARGO PANT',
    price: 540,
    category: 'Pants',
    gender: 'Men',
    isNew: true,
    isBestSeller: true,
    stock: 19,
    gsm: '410 GSM RIPSTOP',
    waterproof: '15,000 MM',
    seam: 'REINFORCED BAR-TACK',
    meshType: 'pants',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Tactical Black', hex: '#121212' },
      { name: 'Industrial Slate', hex: '#4F5459' }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    images: [
      'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?auto=format&fit=crop&w=1000&q=85'
    ],
    description: '12-panel 3D articulated cargo trouser featuring expandable origami bellow pockets, full-length leg zip gussets to transform silhouette from tapered to wide-leg, and Cobra belt hardware.',
    specs: [
      'Fabric: Schoeller 4-way stretch ballistic nylon blend (410 GSM)',
      'Pockets: 8 modular compartments with waterproof zips',
      'Hem: Adjustable anodized snap tabs & boot lace hook',
      'Origin: Produced in Portugal'
    ]
  },
  {
    id: 'prod-5',
    sku: 'AE-026-WJK',
    title: 'AERO SCULPTED CROPPED PUFFER',
    price: 760,
    category: 'Jackets',
    gender: 'Women',
    isNew: true,
    isBestSeller: false,
    stock: 11,
    gsm: '800-FILL GOOSE DOWN',
    waterproof: '20,000 MM',
    seam: '3D BAFFLE WELD',
    meshType: 'jacket',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Liquid Onyx', hex: '#0F0F0F' },
      { name: 'Brushed Silver', hex: '#D0D2D6' }
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    images: [
      'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'High-volume cropped architectural down jacket with asymmetrical magnetic storm placket, internal snow gaiter, and dramatic high-stand acoustic collar.',
    specs: [
      'Insulation: 90/10 Certified Ethical 800-Fill Power Goose Down',
      'Shell: Japanese metallic-backed micro-ripstop nylon',
      'Fit: Cropped architectural volume with cinchable hem',
      'Origin: Milan Atelier'
    ]
  },
  {
    id: 'prod-6',
    sku: 'AE-026-TEE',
    title: 'ISOTOPE SEAM-TAPED HEAVY TEE',
    price: 240,
    category: 'T-Shirts',
    gender: 'Unisex',
    isNew: true,
    isBestSeller: false,
    stock: 42,
    gsm: '380 GSM JERSEY',
    waterproof: 'BREATHABLE KNIT',
    seam: 'EXTERNAL REFLECTIVE TAPE',
    meshType: 'tshirt',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Obsidian', hex: '#121212' },
      { name: 'Alabaster', hex: '#F5F3EF' },
      { name: 'Acid Volt', hex: '#D4FF00' }
    ],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'Constructed from compact-spun 380 GSM cotton with external laser-bonded 3M reflective seam taping along the spine and ergonomic spiral shoulder seams.',
    specs: [
      'Fabric: 100% Compact Organic Mako Cotton (380 GSM)',
      'Collar: High-ribbed 3cm mock-neck structural collar',
      'Details: Cold-stamped aluminum serial tag at hem',
      'Origin: Portugal'
    ]
  },
  {
    id: 'prod-7',
    sku: 'AE-026-BAG',
    title: 'HALO DYNEEMA CROSSBODY HARNESS',
    price: 390,
    category: 'Accessories',
    gender: 'Unisex',
    isNew: true,
    isBestSeller: false,
    stock: 16,
    gsm: 'DYNEEMA COMPOSITE',
    waterproof: '100% SUBMERSIBLE ZIP',
    seam: 'LASER FUSED',
    meshType: 'bag',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Carbon Dyneema', hex: '#1C1C1C' },
      { name: 'Acid Spec', hex: '#D4FF00' }
    ],
    sizes: ['M', 'L'],
    images: [
      'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'Ultralight chest and crossbody tactical harness engineered from non-stretch Dyneema Composite Fabric with quick-release AustriAlpin Cobra buckles and padded 14" tech sleeve.',
    specs: [
      'Material: 5.0 oz Dyneema Composite Laminate (15x stronger than steel)',
      'Buckles: CNC-machined AustriAlpin Cobra quick-release',
      'Capacity: 11 Liters expandable modular volume',
      'Origin: Tokyo Technical Lab'
    ]
  },
  {
    id: 'prod-8',
    sku: 'AE-026-WPT',
    title: 'HELIX WIDE-LEG ARCHITECTURAL TROUSER',
    price: 510,
    category: 'Pants',
    gender: 'Women',
    isNew: true,
    isBestSeller: false,
    stock: 15,
    gsm: '450 GSM GABARDINE',
    waterproof: 'NANO-SHIELD',
    seam: 'TWISTED SEAM DART',
    meshType: 'pants',
    originType: 'DEMO SEED',
    colors: [
      { name: 'Obsidian', hex: '#101010' },
      { name: 'Concrete', hex: '#9A9A9A' }
    ],
    sizes: ['XS', 'S', 'M', 'L'],
    images: [
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1000&q=85',
      'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=85'
    ],
    description: 'High-waisted sculptural wide-leg trouser tailored from technical wool-nylon gabardine with spiral seam architecture that creates an unmistakable monolithic drape.',
    specs: [
      'Fabric: 60% Virgin Wool / 40% Cordura Nylon Gabardine (450 GSM)',
      'Waistband: Integrated webbing tension cinch',
      'Finish: Stain and water-repellent Nano-Shield treatment',
      'Origin: Milan, Italy'
    ]
  }
];

export const CATEGORY_CARDS = [
  { name: 'Jackets', subtitle: '3L MEMBRANE SHELLS', count: '04 SPECIMENS', img: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80' },
  { name: 'Hoodies', subtitle: '720 GSM HEAVY KNIT', count: '03 SPECIMENS', img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80' },
  { name: 'Pants', subtitle: 'ARTICULATED CARGO', count: '05 SPECIMENS', img: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80' },
  { name: 'Sneakers', subtitle: 'MONOLITH FOOTWEAR', count: '02 SPECIMENS', img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80' },
  { name: 'T-Shirts', subtitle: 'SEAM-TAPED JERSEY', count: '04 SPECIMENS', img: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80' },
  { name: 'Accessories', subtitle: 'DYNEEMA HARDWARE', count: '03 SPECIMENS', img: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=800&q=80' }
];

export function normalizeProduct(p) {
  const copy = { ...p };
  if (typeof copy.published === 'undefined') copy.published = copy.is_published !== undefined ? copy.is_published : true;
  if (typeof copy.salePrice === 'undefined') copy.salePrice = copy.sale_price !== undefined ? copy.sale_price : null;
  if (!copy.images || !copy.images.length) copy.images = ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85'];
  
  if (!Array.isArray(copy.variants) || copy.variants.length === 0) {
    const sizes = copy.sizes || ['S', 'M', 'L', 'XL'];
    const colors = copy.colors || [{ name: 'Obsidian', hex: '#141414' }];
    const perCombo = Math.max(2, Math.floor((copy.stock || 16) / (sizes.length * colors.length)));
    copy.variants = [];
    colors.forEach(c => {
      sizes.forEach(s => {
        copy.variants.push({
          id: `${copy.id}-${c.name}-${s}`.replace(/\s+/g, '-').toLowerCase(),
          color: c.name,
          colorHex: c.hex,
          size: s,
          stock: perCombo
        });
      });
    });
  }
  copy.stock = copy.variants.reduce((sum, v) => sum + Number(v.stock || 0), 0);
  return copy;
}

// ----------------------------------------------------------------------------
// PRODUCTS API
// ----------------------------------------------------------------------------
export async function loadProducts() {
  const client = getSupabase();
  if (client) {
    try {
      const { data, error } = await client
        .from('products')
        .select(`
          *,
          product_images(image_url, is_primary, sort_order),
          product_variants(id, size, color_name, color_hex, stock_quantity)
        `)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        const formatted = data.map(dbProd => {
          const imgs = (dbProd.product_images || [])
            .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
            .map(i => i.image_url);

          const variants = (dbProd.product_variants || []).map(v => ({
            id: v.id,
            size: v.size,
            color: v.color_name,
            colorHex: v.color_hex || '#141414',
            stock: Number(v.stock_quantity || 0)
          }));

          const uniqueSizes = [...new Set(variants.map(v => v.size))];
          const uniqueColors = [];
          const seen = new Set();
          variants.forEach(v => {
            if (!seen.has(v.color)) {
              seen.add(v.color);
              uniqueColors.push({ name: v.color, hex: v.colorHex });
            }
          });

          return {
            id: dbProd.id,
            sku: dbProd.sku,
            title: dbProd.title,
            price: Number(dbProd.price),
            salePrice: dbProd.sale_price ? Number(dbProd.sale_price) : null,
            category: dbProd.category_name,
            gender: dbProd.gender,
            gsm: dbProd.gsm_spec || 'N/A',
            waterproof: dbProd.waterproof_spec || 'N/A',
            seam: dbProd.seam_spec || 'N/A',
            meshType: dbProd.mesh_type || 'jacket',
            originType: dbProd.origin_type || 'CLOUD POSTGRES',
            published: dbProd.is_published,
            isNew: dbProd.is_new,
            isBestSeller: dbProd.is_best_seller,
            description: dbProd.description,
            specs: Array.isArray(dbProd.specs) ? dbProd.specs : [],
            images: imgs.length ? imgs : ['https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85'],
            variants: variants,
            sizes: uniqueSizes.length ? uniqueSizes : ['S', 'M', 'L'],
            colors: uniqueColors.length ? uniqueColors : [{ name: 'Obsidian', hex: '#141414' }],
            stock: variants.reduce((s, v) => s + v.stock, 0)
          };
        });

        localStorage.setItem('aether_central_products_v5', JSON.stringify(formatted));
        return { products: formatted, source: 'supabase' };
      }
    } catch (err) {
      console.warn('[DataService] Failed to load from Supabase:', err);
    }
  }

  // Fallback to local storage or demo seed
  const saved = localStorage.getItem('aether_central_products_v5');
  const catalog = saved
    ? JSON.parse(saved).map(normalizeProduct)
    : DEMO_SEED_PRODUCTS.map(normalizeProduct);

  return { products: catalog, source: 'local' };
}

export async function saveProductToSupabase(productData) {
  const client = getSupabase();
  if (!client) {
    // Save to local storage only
    return { success: true, localOnly: true };
  }

  try {
    const slug = productData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const isNewRecord = !productData.id || productData.id.startsWith('prod-cust-') || productData.id.startsWith('prod-');

    const productPayload = {
      sku: productData.sku,
      title: productData.title,
      slug: slug,
      price: productData.price,
      sale_price: productData.salePrice,
      category_name: productData.category,
      gender: productData.gender,
      gsm_spec: productData.gsm,
      waterproof_spec: productData.waterproof,
      seam_spec: productData.seam,
      mesh_type: productData.meshType,
      is_published: productData.published !== false,
      is_new: Boolean(productData.isNew),
      is_best_seller: Boolean(productData.isBestSeller),
      description: productData.description,
      specs: productData.specs,
      origin_type: 'MERCHANT CUSTOM'
    };

    let targetProductId = productData.id;

    if (isNewRecord) {
      const { data: newProd, error: insertErr } = await client
        .from('products')
        .insert([productPayload])
        .select('id')
        .single();
      if (insertErr) throw insertErr;
      targetProductId = newProd.id;
    } else {
      const { error: updateErr } = await client
        .from('products')
        .update(productPayload)
        .eq('id', targetProductId);
      if (updateErr) throw updateErr;
    }

    // Sync Images
    if (Array.isArray(productData.images) && productData.images.length > 0) {
      await client.from('product_images').delete().eq('product_id', targetProductId);
      const imageRows = productData.images.map((url, idx) => ({
        product_id: targetProductId,
        image_url: url,
        is_primary: idx === 0,
        sort_order: idx + 1
      }));
      await client.from('product_images').insert(imageRows);
    }

    // Sync Variants
    if (Array.isArray(productData.variants) && productData.variants.length > 0) {
      await client.from('product_variants').delete().eq('product_id', targetProductId);
      const variantRows = productData.variants.map(v => ({
        product_id: targetProductId,
        size: v.size,
        color_name: v.color,
        color_hex: v.colorHex || '#141414',
        stock_quantity: Number(v.stock || 0)
      }));
      await client.from('product_variants').insert(variantRows);
    }

    return { success: true, productId: targetProductId };
  } catch (err) {
    console.error('[DataService] Error saving product to Supabase:', err);
    throw err;
  }
}

export async function deleteProductFromSupabase(productId) {
  const client = getSupabase();
  if (client) {
    try {
      await client.from('products').delete().eq('id', productId);
    } catch (err) {
      console.warn('[DataService] Delete from Supabase failed:', err);
    }
  }
}

// ----------------------------------------------------------------------------
// SUPABASE STORAGE (IMAGE UPLOADER)
// ----------------------------------------------------------------------------
export async function uploadImageToStorage(file) {
  const client = getSupabase();
  if (client) {
    try {
      const ext = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
      const filePath = `products/${fileName}`;

      const { data, error } = await client.storage
        .from('product-images')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (!error && data) {
        const { data: pubData } = client.storage
          .from('product-images')
          .getPublicUrl(filePath);
        if (pubData?.publicUrl) {
          return { url: pubData.publicUrl, method: 'supabase_storage' };
        }
      }
    } catch (err) {
      console.warn('[Storage] Supabase upload failed, falling back to DataURL:', err);
    }
  }

  // Fallback: Client-side compressed DataURL
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve({ url: e.target.result, method: 'data_url' });
    reader.readAsDataURL(file);
  });
}

// ----------------------------------------------------------------------------
// ORDERS API & REALTIME
// ----------------------------------------------------------------------------
export async function submitCustomerOrder(orderPayload) {
  const client = getSupabase();

  if (client) {
    try {
      // Execute Atomic RPC transaction
      const { data: rpcRes, error: rpcErr } = await client.rpc('create_atomic_order', {
        p_customer_name: orderPayload.customerName,
        p_customer_email: orderPayload.customerEmail,
        p_customer_phone: orderPayload.customerPhone,
        p_country: orderPayload.country,
        p_city: orderPayload.city,
        p_address: orderPayload.address,
        p_notes: orderPayload.notes || '',
        p_payment_method: orderPayload.paymentMethod,
        p_promo_code: orderPayload.promoCode || '',
        p_items: orderPayload.items
      });

      if (!rpcErr && rpcRes?.order_number) {
        return {
          success: true,
          orderId: rpcRes.order_number,
          total: rpcRes.total,
          method: 'supabase_rpc'
        };
      }

      // If RPC is missing, insert directly into orders table
      console.warn('[Orders] RPC failed or not installed, executing direct table insert:', rpcErr);
      const fallbackOrderNumber = 'AE-' + Math.floor(100000 + Math.random() * 900000);
      const { error: directErr } = await client.from('orders').insert([{
        order_number: fallbackOrderNumber,
        customer_name: orderPayload.customerName,
        customer_email: orderPayload.customerEmail,
        customer_phone: orderPayload.customerPhone,
        country: orderPayload.country,
        city: orderPayload.city,
        delivery_address: orderPayload.address,
        delivery_notes: orderPayload.notes,
        subtotal: orderPayload.subtotal,
        shipping_cost: orderPayload.shippingCost,
        discount_amount: orderPayload.discountAmount || 0,
        total_amount: orderPayload.total,
        payment_method: orderPayload.paymentMethod,
        payment_status: orderPayload.paymentMethod === 'COD' ? 'Pending (Cash on Delivery)' : 'Paid',
        order_status: 'Confirmed',
        items_json: orderPayload.items
      }]);

      if (!directErr) {
        return {
          success: true,
          orderId: fallbackOrderNumber,
          total: orderPayload.total,
          method: 'supabase_direct'
        };
      }
    } catch (err) {
      console.error('[Orders] Supabase order submission error:', err);
    }
  }

  // Local state fallback
  const localOrderId = 'AE-' + Math.floor(100000 + Math.random() * 900000);
  return {
    success: true,
    orderId: localOrderId,
    total: orderPayload.total,
    method: 'local_staged'
  };
}

export async function loadOrdersFromSupabase() {
  const client = getSupabase();
  if (client) {
    try {
      const { data, error } = await client
        .from('orders')
        .select('*, order_items(*)')
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        return data.map(o => ({
          orderId: o.order_number,
          customerName: o.customer_name,
          customerEmail: o.customer_email,
          customerPhone: o.customer_phone,
          country: o.country,
          city: o.city,
          address: o.delivery_address,
          notes: o.delivery_notes,
          items: Array.isArray(o.items_json) && o.items_json.length ? o.items_json : (o.order_items || []),
          itemsCount: (o.items_json || o.order_items || []).reduce((sum, i) => sum + (Number(i.qty || i.quantity || 1)), 0),
          subtotalUSD: Number(o.subtotal || 0),
          shippingUSD: Number(o.shipping_cost || 0),
          discountUSD: Number(o.discount_amount || 0),
          totalUSD: Number(o.total_amount || 0),
          paymentMethod: o.payment_method,
          paymentStatus: o.payment_status,
          status: o.order_status,
          date: (o.created_at || new Date().toISOString()).split('T')[0],
          createdAt: o.created_at
        }));
      }
    } catch (err) {
      console.warn('[Orders] Supabase fetch error:', err);
    }
  }

  const local = localStorage.getItem('aether_central_orders_v5');
  return local ? JSON.parse(local) : [];
}

export async function setOrderStatusInSupabase(orderNumber, newStatus) {
  const client = getSupabase();
  if (client) {
    try {
      // Try RPC first
      const { error: rpcErr } = await client.rpc('update_admin_order_status', {
        p_order_number: orderNumber,
        p_new_status: newStatus
      });

      if (rpcErr) {
        // Fallback direct update
        await client
          .from('orders')
          .update({
            order_status: newStatus,
            payment_status: newStatus === 'Delivered' ? 'Paid (COD Collected)' : undefined
          })
          .eq('order_number', orderNumber);
      }
    } catch (err) {
      console.warn('[Orders] Status update in Supabase failed:', err);
    }
  }
}

export function subscribeToRealtimeOrders(onNewOrder) {
  const client = getSupabase();
  if (!client) return null;

  try {
    const channel = client
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          if (typeof onNewOrder === 'function') {
            onNewOrder(payload.new);
          }
        }
      )
      .subscribe();

    return channel;
  } catch (err) {
    console.warn('[Realtime] Subscription error:', err);
    return null;
  }
}

// ----------------------------------------------------------------------------
// DELIVERY ZONES API
// ----------------------------------------------------------------------------
export const DEFAULT_DELIVERY_ZONES = [
  { id: 'zone-1', name: 'عمان وضواحيها (Amman Metropolitan)', cost: 3.00, time: 'Same Day / 24 Hours' },
  { id: 'zone-2', name: 'باقي محافظات الأردن (All Governorates)', cost: 4.00, time: '24-48 Hours' },
  { id: 'zone-3', name: 'الخليج العربي (GCC Express)', cost: 25.00, time: '2-4 Days' },
  { id: 'zone-4', name: 'شحن دولي (DHL Express Worldwide)', cost: 45.00, time: '3-5 Days' }
];

export async function loadDeliveryZones() {
  const client = getSupabase();
  if (client) {
    try {
      const { data, error } = await client
        .from('delivery_zones')
        .select('*')
        .eq('is_active', true);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map(z => ({
          id: z.id,
          name: z.zone_name,
          cost: Number(z.cost),
          time: z.estimated_delivery
        }));
      }
    } catch (err) {
      console.warn('[Delivery] Fallback to default zones:', err);
    }
  }
  return DEFAULT_DELIVERY_ZONES;
}
