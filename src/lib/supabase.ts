import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

/**
 * Bernilai true jika variabel lingkungan Supabase sudah terkonfigurasi.
 * Jika false, aplikasi tetap berjalan normal dalam mode offline lokal (Dexie.js).
 */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

/**
 * Instance utama Supabase client untuk autentikasi & sinkronisasi cloud WACEL.
 * Bernilai null bila VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'wacel-supabase-auth',
      },
    })
  : null;

/**
 * Mengembalikan Supabase client yang siap pakai atau melempar pesan error yang jelas.
 */
export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Konfigurasi Supabase belum lengkap. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY tersedia di file .env.',
    );
  }
  return supabase;
}
