import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_PROJECT_REF = 'drhgkkafkzeoyujdgfyp';
export const DEFAULT_SUPABASE_URL = `https://${SUPABASE_PROJECT_REF}.supabase.co`;

const rawEnvUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const mdLinkMatch = rawEnvUrl.match(/\((https?:\/\/[^)]+)\)/);
const envUrl = mdLinkMatch ? mdLinkMatch[1] : rawEnvUrl;
const supabaseUrl =
  envUrl && (envUrl.startsWith('https://') || envUrl.startsWith('http://'))
    ? envUrl
    : DEFAULT_SUPABASE_URL;

const supabaseKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
