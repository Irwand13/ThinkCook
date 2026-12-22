import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface UserRecipe {
  id: string;
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
  authorName: string;
  mine: boolean;
  createdAt: number;
}

const KEY = 'thinkcook:user-recipes';

interface UserRecipeRow {
  id: string;
  user_id: string;
  author_name: string;
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
  created_at: string;
}

async function currentUser(): Promise<{ id: string; name: string } | null> {
  if (!isSupabaseConfigured) return null;
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const name =
    (data.user.user_metadata?.name as string | undefined) ??
    data.user.email ??
    'Pengguna ThinkCook';
  return { id: data.user.id, name };
}

// Resep semua user dari Supabase. Kalau tabelnya belum dibuat atau
// sedang offline, jatuh ke salinan lokal supaya halaman tetap jalan.
export async function getUserRecipes(): Promise<{
  recipes: UserRecipe[];
  online: boolean;
}> {
  const me = await currentUser();
  if (me) {
    const { data, error } = await supabase
      .from('user_recipes')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      const recipes = (data as UserRecipeRow[]).map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category,
        ingredients: row.ingredients,
        instructions: row.instructions,
        authorName: row.author_name,
        mine: row.user_id === me.id,
        createdAt: new Date(row.created_at).getTime(),
      }));
      await AsyncStorage.setItem(KEY, JSON.stringify(recipes));
      return { recipes, online: true };
    }
  }
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return {
      recipes: raw ? (JSON.parse(raw) as UserRecipe[]) : [],
      online: false,
    };
  } catch {
    return { recipes: [], online: false };
  }
}

export async function addUserRecipe(input: {
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
}): Promise<{ recipes: UserRecipe[]; online: boolean }> {
  const me = await currentUser();
  if (me) {
    const { error } = await supabase.from('user_recipes').insert({
      user_id: me.id,
      author_name: me.name,
      title: input.title,
      category: input.category,
      ingredients: input.ingredients,
      instructions: input.instructions,
    });
    if (!error) {
      return getUserRecipes();
    }
  }
  const { recipes } = await getUserRecipes();
  const next = [
    {
      ...input,
      id: String(Date.now()),
      authorName: me?.name ?? 'Saya',
      mine: true,
      createdAt: Date.now(),
    },
    ...recipes,
  ];
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return { recipes: next, online: false };
}

export async function removeUserRecipe(
  id: string,
): Promise<{ recipes: UserRecipe[]; online: boolean }> {
  const me = await currentUser();
  if (me) {
    await supabase.from('user_recipes').delete().eq('id', id);
  }
  const { recipes, online } = await getUserRecipes();
  const next = recipes.filter((recipe) => recipe.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return { recipes: next, online };
}
