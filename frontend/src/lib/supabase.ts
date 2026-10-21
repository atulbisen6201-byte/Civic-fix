import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseUrl = rawSupabaseUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl !== 'https://placeholder.supabase.co' &&
  !supabaseUrl.includes('your-project-id')
);

if (!isSupabaseConfigured) {
  console.info(
    '%c[CivicFix]%c Supabase credentials not set or using placeholder. Running in interactive demo mode with persistent local state.',
    'color: #16a34a; font-weight: bold;',
    'color: inherit;'
  );
}

// Fallback dummy client if credentials aren't provided yet so code doesn't crash on boot
export const supabase = createClient(
  isSupabaseConfigured ? supabaseUrl : 'https://demo.supabase.co',
  isSupabaseConfigured ? supabaseAnonKey : 'dummy-anon-key'
);
