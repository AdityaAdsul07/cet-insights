export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
      key &&
      url.startsWith('http') &&
      !url.includes('your-project-ref') &&
      !key.includes('your-anon-key')
  );
}

export const DEV_PREVIEW_COOKIE = 'cet_dev_preview';
export const DEV_SEED_STORAGE_KEY = 'cet_insight_use_dev_seed';
