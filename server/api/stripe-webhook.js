// ============================================================================
// AETHER // STUDIO — STRIPE WEBHOOK HANDLER
// File: /server/api/stripe-webhook.js
// ============================================================================
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function handleStripeWebhook(req, res) {
  const event = req.body;

  // Handle successful payment capture
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const orderNumber = paymentIntent.metadata?.order_number;

    if (orderNumber) {
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'Paid (Stripe Succeeded)',
          order_status: 'Processing',
          updated_at: new Date().toISOString()
        })
        .eq('order_number', orderNumber);
    }
  }

  return res.json({ received: true });
}
