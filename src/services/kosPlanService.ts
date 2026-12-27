import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecipeSummary } from '../types/recipe';
import { pullUserData, pushUserData, unionById } from './userDataSync';

const KEY = 'thinkcook:kos-plan';
const BUDGET_KEY = 'thinkcook:kos-weekly-budget';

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

export async function getWeeklyBudget(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(BUDGET_KEY);
  const value = Number(raw);
  if (raw && Number.isFinite(value) && value > 0) return value;
  const remote = await pullUserData<number>('kos-weekly-budget');
  if (typeof remote === 'number' && remote > 0) {
    await AsyncStorage.setItem(BUDGET_KEY, String(remote)).catch(() => {});
    return remote;
  }
  return null;
}

export async function saveWeeklyBudget(value: number): Promise<void> {
  await AsyncStorage.setItem(BUDGET_KEY, String(value));
  void pushUserData('kos-weekly-budget', value);
}
