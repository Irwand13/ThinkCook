import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecipeSummary } from '../types/recipe';
import { pullUserData, pushUserData, unionById } from './userDataSync';

const FAVORITES_KEY = 'thinkcook:favorites';

export async function getFavorites(): Promise<RecipeSummary[]> {
  let local: RecipeSummary[] = [];
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    local = raw ? (JSON.parse(raw) as RecipeSummary[]) : [];
  } catch {
    local = [];
  }
  const remote = await pullUserData<RecipeSummary[]>('favorites');
  const merged = unionById(local, Array.isArray(remote) ? remote : null);
  if (merged.length !== local.length) {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(merged)).catch(() => {});
  }
  return merged;
}

async function saveFavorites(favorites: RecipeSummary[]): Promise<void> {
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  void pushUserData('favorites', favorites);
}

export async function addFavorite(recipe: RecipeSummary): Promise<void> {
  try {
    const favorites = await getFavorites();
    if (!favorites.some((fav) => fav.id === recipe.id)) {
      await saveFavorites([...favorites, recipe]);
    }
  } catch {
    // gagal simpan favorit tidak usah bikin crash
  }
}

export async function removeFavorite(id: number): Promise<void> {
  try {
    const favorites = await getFavorites();
    await saveFavorites(favorites.filter((fav) => fav.id !== id));
  } catch {
  }
}

export async function isFavorite(id: number): Promise<boolean> {
  const favorites = await getFavorites();
  return favorites.some((fav) => fav.id === id);
}

export async function toggleFavorite(recipe: RecipeSummary): Promise<boolean> {
  const favorites = await getFavorites();

  if (favorites.some((fav) => fav.id === recipe.id)) {
    await saveFavorites(favorites.filter((fav) => fav.id !== recipe.id));
    return false;
  }

  await saveFavorites([...favorites, recipe]);
  return true;
}
