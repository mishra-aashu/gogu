import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in environment.'
  );
}

export function getSupabaseAuthSettingsUrl(): string {
  try {
    const host = new URL(supabaseUrl).hostname;
    const projectRef = host.endsWith('.supabase.co') ? host.split('.')[0] : null;
    if (projectRef) {
      return `https://supabase.com/dashboard/project/${projectRef}/auth/providers`;
    }
  } catch {
    // Fallback to dashboard root
  }
  return 'https://supabase.com/dashboard';
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 20,
    },
  },
});
