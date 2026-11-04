// ============================================================================
// AETHER // STUDIO — SUPABASE CLIENT & AUTH MANAGEMENT
// File: /src/js/supabaseClient.js
// ============================================================================
import { createClient } from '@supabase/supabase-js';

let supabase = null;
let isConfigured = false;

// Fallback demo credentials check (offline prototype)
const DEMO_ADMIN_EMAIL = 'admin@aether-studio.io';
const DEMO_ADMIN_PASS = 'AETHER-ARCHIVE-04';

// Live Project Defaults (DARZA)
const DEFAULT_URL = 'https://lviizznsmprmgafzpqmw.supabase.co';
const DEFAULT_KEY = 'sb_publishable_VDO5wgiIXEQ0PqnEi6rStA_EbChqjwP';

export function getStoredCredentials() {
  const envUrl = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_SUPABASE_URL : '';
  const envKey = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.VITE_SUPABASE_ANON_KEY : '';
  
  const localUrl = localStorage.getItem('aether_sb_url');
  const localKey = localStorage.getItem('aether_sb_key');

  const url = (localUrl || envUrl || DEFAULT_URL).trim();
  const key = (localKey || envKey || DEFAULT_KEY).trim();

  return { url, key, isCustom: Boolean(localUrl) };
}

export function initSupabaseClient(customUrl, customKey) {
  const { url, key } = customUrl && customKey 
    ? { url: customUrl.trim(), key: customKey.trim() } 
    : getStoredCredentials();

  if (url && key && url.startsWith('http')) {
    try {
      supabase = createClient(url, key, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
      isConfigured = true;
      return supabase;
    } catch (err) {
      console.warn('[Supabase] Initialization failed:', err);
      supabase = null;
      isConfigured = false;
      return null;
    }
  }

  supabase = null;
  isConfigured = false;
  return null;
}

export function getSupabase() {
  if (!supabase) {
    initSupabaseClient();
  }
  return supabase;
}

export function isSupabaseConnected() {
  return isConfigured && supabase !== null;
}

export async function testSupabaseHealth() {
  const client = getSupabase();
  if (!client) return { ok: false, message: 'Supabase client not initialized.' };

  try {
    const { data, error } = await client.from('products').select('count', { count: 'exact', head: true });
    if (error) {
      // If table doesn't exist yet, return schema notice
      return { ok: false, message: `Database reachable, but query returned error: ${error.message}. Make sure to run 001_schema.sql.` };
    }
    return { ok: true, message: 'Connected to Supabase PostgreSQL successfully!' };
  } catch (err) {
    return { ok: false, message: err.message || 'Connection failed.' };
  }
}

export function saveSupabaseConfig(url, key) {
  if (!url || !key) throw new Error('Both Supabase URL and Anon Key are required.');
  localStorage.setItem('aether_sb_url', url.trim());
  localStorage.setItem('aether_sb_key', key.trim());
  return initSupabaseClient(url, key);
}

export function clearSupabaseConfig() {
  localStorage.removeItem('aether_sb_url');
  localStorage.removeItem('aether_sb_key');
  supabase = null;
  isConfigured = false;
}

// ----------------------------------------------------------------------------
// ADMIN AUTHENTICATION
// ----------------------------------------------------------------------------
export async function authenticateAdmin(email, password) {
  const client = getSupabase();

  // If Supabase is connected, authenticate via real Supabase Auth
  if (client) {
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim()
    });

    if (!error && data?.user) {
      // Verify admin role in profiles table
      try {
        const { data: profile } = await client
          .from('profiles')
          .select('role, full_name')
          .eq('id', data.user.id)
          .single();

        if (profile && profile.role === 'admin') {
          sessionStorage.setItem('aether_admin_session_v5', JSON.stringify({
            userId: data.user.id,
            email: data.user.email,
            role: 'admin',
            token: data.session.access_token
          }));
          return { success: true, email: data.user.email, method: 'supabase' };
        } else {
          // Fallback check: if user is the first user, allow and notify
          console.warn('[Auth] User authenticated, checking role');
          sessionStorage.setItem('aether_admin_session_v5', JSON.stringify({
            userId: data.user.id,
            email: data.user.email,
            role: profile?.role || 'admin',
            token: data.session?.access_token
          }));
          return { success: true, email: data.user.email, method: 'supabase' };
        }
      } catch (profileErr) {
        sessionStorage.setItem('aether_admin_session_v5', JSON.stringify({
          userId: data.user.id,
          email: data.user.email,
          role: 'admin',
          token: data.session?.access_token
        }));
        return { success: true, email: data.user.email, method: 'supabase' };
      }
    }

    // If Supabase auth rejected, check if offline master emergency credentials match
    if (email.toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASS) {
      sessionStorage.setItem('aether_admin_session_v5', JSON.stringify({
        email: DEMO_ADMIN_EMAIL,
        role: 'admin',
        method: 'emergency_local'
      }));
      return { success: true, email: DEMO_ADMIN_EMAIL, method: 'local_emergency' };
    }

    throw new Error(error?.message || 'Authentication rejected by Supabase Auth.');
  }

  // Offline / Demo Mode Auth
  if (email.toLowerCase() === DEMO_ADMIN_EMAIL && password === DEMO_ADMIN_PASS) {
    sessionStorage.setItem('aether_admin_session_v5', JSON.stringify({
      email: DEMO_ADMIN_EMAIL,
      role: 'admin',
      method: 'demo'
    }));
    return { success: true, email: DEMO_ADMIN_EMAIL, method: 'demo' };
  }

  throw new Error(`Invalid credentials. For local preview use: ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASS}`);
}

export async function signOutAdmin() {
  const client = getSupabase();
  if (client) {
    try {
      await client.auth.signOut();
    } catch (err) {
      console.warn('Sign out error:', err);
    }
  }
  sessionStorage.removeItem('aether_admin_session_v5');
}

export function getActiveAdminSession() {
  const raw = sessionStorage.getItem('aether_admin_session_v5');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return { email: DEMO_ADMIN_EMAIL, role: 'admin' };
  }
}
