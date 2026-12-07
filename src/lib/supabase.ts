import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://gcjhtrjvdtlkfdjywsrq.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_33fCAG3xqMp-TCZ72pVlBg_-pGWaeNR';

const envUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const isHttpUrl = (value: string): boolean => /^https?:\/\/.+/i.test(value);

// Handle both standard env vars and accidentally swapped URL/ANON_KEY env vars
const SUPABASE_URL = isHttpUrl(envUrl)
  ? envUrl
  : isHttpUrl(envKey)
    ? envKey
    : DEFAULT_SUPABASE_URL;

const SUPABASE_ANON_KEY =
  envKey && !isHttpUrl(envKey)
    ? envKey
    : envUrl && !isHttpUrl(envUrl)
      ? envUrl
      : DEFAULT_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});
