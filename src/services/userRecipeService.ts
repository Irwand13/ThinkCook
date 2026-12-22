import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserRecipe {
  id: string;
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
  createdAt: number;
}

const KEY = 'thinkcook:user-recipes';

export async function getUserRecipes(): Promise<UserRecipe[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as UserRecipe[]) : [];
  } catch {
    return [];
  }
}

export async function addUserRecipe(
  input: Omit<UserRecipe, 'id' | 'createdAt'>,
): Promise<UserRecipe[]> {
  const recipes = await getUserRecipes();
  const next = [
    { ...input, id: String(Date.now()), createdAt: Date.now() },
    ...recipes,
  ];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export async function removeUserRecipe(id: string): Promise<UserRecipe[]> {
  const recipes = await getUserRecipes();
  const next = recipes.filter((recipe) => recipe.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return next;
}
