// ============================================================================
// AETHER // STUDIO — SERVER-SIDE ATOMIC ORDER VERIFICATION ENDPOINT
// File: /server/api/orders.js (Compatible with Next.js App Router & Node)
// ============================================================================
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY
);

export async function handleCreateOrder(req, res) {
  try {
    const body = req.body;

    // Execute PostgreSQL Atomic Transaction RPC to verify prices, lock variant rows & deduct stock
    const { data, error } = await supabaseAdmin.rpc('create_atomic_order', {
      p_customer_name: body.customerName,
      p_customer_email: body.customerEmail,
      p_customer_phone: body.customerPhone,
      p_country: body.country,
      p_city: body.city,
      p_address: body.address,
      p_notes: body.notes || '',
      p_payment_method: body.paymentMethod,
      p_promo_code: body.promoCode || '',
      p_items: body.items
    });

    if (error) {
      return res.status(400).json({ success: false, error: error.message });
    }

    return res.status(201).json({ success: true, order: data });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
