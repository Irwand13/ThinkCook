import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'thinkcook:recent-searches';

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as string[] : [];
  } catch {
    return [];
  }
}

export async function rememberSearch(query: string): Promise<string[]> {
  const normalized = query.trim();
  if (!normalized) return getRecentSearches();
  const next = [normalized, ...(await getRecentSearches()).filter((item) => item.toLowerCase() !== normalized.toLowerCase())].slice(0, 6);
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Riwayat hanya membantu; pencarian tetap berjalan jika penyimpanan gagal.
  }
  return next;
}

export async function clearRecentSearches(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Abaikan kegagalan menghapus riwayat.
  }
}
