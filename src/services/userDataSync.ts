import { isSupabaseConfigured, supabase } from '../lib/supabase';

// Sinkron per akun lewat tabel user_data. Semua gagal diam-diam:
// tanpa jaringan atau tabel belum dibuat, aplikasi tetap jalan lokal.

export async function pullUserData<T>(key: string): Promise<T | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return null;
    const { data, error } = await supabase
      .from('user_data')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (error || !data) return null;
    return data.value as T;
  } catch {
    return null;
  }
}

export async function pushUserData(key: string, value: unknown): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) return;
    await supabase.from('user_data').upsert(
      { user_id: userId, key, value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,key' },
    );
  } catch {
    // lokal tetap tersimpan, sinkron menyusul lain kali
  }
}

export function unionById<T extends { id: number }>(local: T[], remote: T[] | null): T[] {
  if (!remote) return local;
  const seen = new Set(local.map((item) => item.id));
  return [...local, ...remote.filter((item) => item && !seen.has(item.id))];
}
