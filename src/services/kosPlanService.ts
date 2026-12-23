import AsyncStorage from '@react-native-async-storage/async-storage';
import { RecipeSummary } from '../types/recipe';

const KEY = 'thinkcook:kos-plan';
const BUDGET_KEY = 'thinkcook:kos-weekly-budget';

export async function getKosPlan(): Promise<RecipeSummary[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? JSON.parse(raw) as RecipeSummary[] : [];
  } catch {
    return [];
  }
}

export async function saveKosPlan(recipes: RecipeSummary[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(recipes));
}

export async function getWeeklyBudget(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(BUDGET_KEY);
  const value = Number(raw);
  return raw && Number.isFinite(value) && value > 0 ? value : null;
}

export async function saveWeeklyBudget(value: number): Promise<void> {
  await AsyncStorage.setItem(BUDGET_KEY, String(value));
}
