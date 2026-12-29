import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecipeSummary } from '../types/recipe';
import { pullUserData, pushUserData, unionById } from './userDataSync';

const KEY = 'thinkcook:kos-plan';

export async function getKosPlan(): Promise<RecipeSummary[]> {
  let local: RecipeSummary[] = [];
  try {
    const raw = await AsyncStorage.getItem(KEY);
    local = raw ? (JSON.parse(raw) as RecipeSummary[]) : [];
  } catch {
    local = [];
  }
  const remote = await pullUserData<RecipeSummary[]>('kos-plan');
  const merged = unionById(local, Array.isArray(remote) ? remote : null);
  if (merged.length !== local.length) {
    await AsyncStorage.setItem(KEY, JSON.stringify(merged)).catch(() => {});
  }
  return merged;
}

export async function saveKosPlan(recipes: RecipeSummary[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(recipes));
  void pushUserData('kos-plan', recipes);
}


const CHECKED_KEY = 'thinkcook:kos-shopping-checked';

export async function getCheckedShopping(): Promise<string[]> {
  let local: string[] = [];
  try {
    const raw = await AsyncStorage.getItem(CHECKED_KEY);
    local = raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    local = [];
  }
  const remote = await pullUserData<string[]>('kos-shopping-checked');
  const merged = [...new Set([...local, ...(Array.isArray(remote) ? remote : [])])];
  if (merged.length !== local.length) {
    await AsyncStorage.setItem(CHECKED_KEY, JSON.stringify(merged)).catch(() => {});
  }
  return merged;
}

export async function saveCheckedShopping(names: string[]): Promise<void> {
  await AsyncStorage.setItem(CHECKED_KEY, JSON.stringify(names));
  void pushUserData('kos-shopping-checked', names);
}
