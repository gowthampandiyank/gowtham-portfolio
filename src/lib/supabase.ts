/// <reference types="vite/client" />
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Vite replaces these environment variables at build time. The public
// publishable key is intentionally usable in browser code; never put a
// service_role/secret key in this file.
const env = (import.meta as any).env || {};
const supabaseUrl =
  env.VITE_SUPABASE_URL || 'https://bjltmjioexjbtdrzfekz.supabase.co';
const supabaseAnonKey =
  env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_4hQGSJLblCrfO9UfjGkGYA_iUoP2FW7';

let client: SupabaseClient | null = null;

if (
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-supabase-project')
) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch (e) {
    console.warn('Supabase client creation failed:', e);
  }
}

export const supabase = client;

export const isSupabaseConfigured = () => !!client;
