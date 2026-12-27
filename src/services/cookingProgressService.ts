import AsyncStorage from '@react-native-async-storage/async-storage';
import { pullUserData, pushUserData } from './userDataSync';

const KEY = 'thinkcook:cooking-progress';

type ProgressMap = Record<string, number[]>;

async function readLocal(): Promise<ProgressMap> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ProgressMap) : {};
  } catch {
    return {};
  }
}

export async function getCookingProgress(recipeId: number): Promise<number[]> {
  const local = await readLocal();
  const remote = await pullUserData<ProgressMap>('cooking-progress');
  const merged: ProgressMap = { ...(remote ?? {}) };
  for (const [id, indices] of Object.entries(local)) {
    merged[id] = [...new Set([...(merged[id] ?? []), ...indices])];
  }
  await AsyncStorage.setItem(KEY, JSON.stringify(merged)).catch(() => {});
  return merged[String(recipeId)] ?? [];
}

export async function saveCookingProgress(
  recipeId: number,
  checked: number[],
): Promise<void> {
  const local = await readLocal();
  local[String(recipeId)] = checked;
  await AsyncStorage.setItem(KEY, JSON.stringify(local)).catch(() => {});
  void pushUserData('cooking-progress', local);
}
