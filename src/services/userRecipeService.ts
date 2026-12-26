import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export interface UserRecipe {
  id: string;
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
  authorName: string;
  imageUrl: string | null;
  mine: boolean;
  createdAt: number;
}

export interface UserRecipeInput {
  title: string;
  category: string;
  ingredients: string;
  instructions: string;
  imageUrl: string | null;
}

const KEY = 'thinkcook:user-recipes';

interface UserRecipeRow {
  id: string;
  user_id: string;
  author_name: string;
  image_url: string | null;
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
        imageUrl: row.image_url,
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

export async function addUserRecipe(
  input: UserRecipeInput,
): Promise<{ recipes: UserRecipe[]; online: boolean }> {
  const me = await currentUser();
  if (me) {
    const { error } = await supabase.from('user_recipes').insert({
      user_id: me.id,
      author_name: me.name,
      title: input.title,
      category: input.category,
      ingredients: input.ingredients,
      instructions: input.instructions,
      image_url: input.imageUrl,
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

export async function getUserRecipeById(id: string): Promise<UserRecipe | null> {
  const { recipes } = await getUserRecipes();
  return recipes.find((recipe) => recipe.id === id) ?? null;
}

// Edit resep sendiri. Online butuh policy update di user_recipes.sql;
// kalau belum dijalankan, perubahan disimpan lokal dulu.
export async function updateUserRecipe(
  id: string,
  input: UserRecipeInput,
): Promise<{ recipe: UserRecipe | null; online: boolean }> {
  const me = await currentUser();
  if (me) {
    const { error } = await supabase
      .from('user_recipes')
      .update({
        title: input.title,
        category: input.category,
        ingredients: input.ingredients,
        instructions: input.instructions,
        image_url: input.imageUrl,
      })
      .eq('id', id)
      .eq('user_id', me.id);
    if (!error) {
      return { recipe: await getUserRecipeById(id), online: true };
    }
  }
  const { recipes } = await getUserRecipes();
  const next = recipes.map((recipe) =>
    recipe.id === id ? { ...recipe, ...input } : recipe,
  );
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
  return {
    recipe: next.find((recipe) => recipe.id === id) ?? null,
    online: false,
  };
}
