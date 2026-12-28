import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorMessage from '../../components/ErrorMessage';
import RecipeCard from '../../components/RecipeCard';
import { fonts, radius, spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { findRecipesByIngredients, getRecipeById } from '../../services/recipeService';
import { getKosPlan, getWeeklyBudget, saveKosPlan, saveWeeklyBudget } from '../../services/kosPlanService';
import { RecipeSummary } from '../../types/recipe';

const rupiah = (value: number) => `Rp${Math.round(value).toLocaleString('id-ID')}`;

export default function HematScreen() {
  const { theme, colors, styles } = useTheme();
  const page = pageByTheme[theme];
  const [ingredients, setIngredients] = useState('');
  const [results, setResults] = useState<RecipeSummary[]>([]);
  const [plan, setPlan] = useState<RecipeSummary[]>([]);
  const [budgetInput, setBudgetInput] = useState('');
  const [budget, setBudget] = useState<number | null>(null);
  const [shopping, setShopping] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getKosPlan(), getWeeklyBudget()]).then(([savedPlan, savedBudget]) => {
      if (active) {
        setPlan(savedPlan);
        setBudget(savedBudget);
        setBudgetInput(savedBudget ? String(savedBudget) : '');
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (plan.length === 0) {
      Promise.resolve().then(() => { if (active) setShopping([]); });
      return () => { active = false; };
    }
    Promise.all(plan.map((item) => getRecipeById(item.id).catch(() => null))).then((recipes) => {
      if (!active) return;
      const names = new Map<string, string>();
      recipes.forEach((recipe) => recipe?.ingredients.forEach((ingredient) => {
        const key = ingredient.name.trim().toLowerCase();
        if (key) names.set(key, ingredient.name.trim());
      }));
      setShopping([...names.values()].sort((a, b) => a.localeCompare(b)));
    });
    return () => { active = false; };
  }, [plan]);

  const targetPerMeal = useMemo(() => budget ? budget / 21 : null, [budget]);

  async function searchByIngredients() {
    if (!ingredients.trim()) return;
    setLoading(true);
    setError(null);
    try {
      setResults(await findRecipesByIngredients(ingredients));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mencari resep.');
    } finally {
      setLoading(false);
    }
  }

  async function togglePlan(recipe: RecipeSummary) {
    const next = plan.some((item) => item.id === recipe.id)
      ? plan.filter((item) => item.id !== recipe.id)
      : [...plan, recipe];
    setPlan(next);
    await saveKosPlan(next);
  }

  async function storeBudget() {
    const value = Number(budgetInput.replace(/[^\d]/g, ''));
    if (!Number.isFinite(value) || value <= 0) return;
    setBudget(value);
    await saveWeeklyBudget(value);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={page.content}
        ListHeaderComponent={(
          <>
            <Text style={styles.pageTitle}>Menu Anak Kos</Text>
            <Text style={styles.pageSubtitle}>Cari ide dari bahan yang ada, atur budget, dan susun daftar belanja.</Text>

            <View style={page.section}>
              <Text style={page.heading}>Budget mingguan</Text>
              <Text style={page.helper}>Target rata-rata per makan untuk 7 hari × 3 kali makan. Ini panduan budget, bukan harga resep.</Text>
              <View style={page.row}>
                <Text style={page.currency}>Rp</Text>
                <TextInput keyboardAppearance={theme} value={budgetInput} onChangeText={setBudgetInput} keyboardType="number-pad" placeholder="Contoh: 250000" placeholderTextColor={colors.secondary} style={page.budgetInput} accessibilityLabel="Budget makan mingguan" />
                <Pressable onPress={() => void storeBudget()} style={page.saveButton} accessibilityRole="button"><Text style={page.saveText}>{saved ? 'Tersimpan' : 'Simpan'}</Text></Pressable>
              </View>
              {targetPerMeal ? <Text style={page.target}>Target sekitar {rupiah(targetPerMeal)} per makan</Text> : null}
            </View>

            <View style={page.section}>
              <Text style={page.heading}>Masak dari bahan yang ada</Text>
              <Text style={page.helper}>Bisa pakai bahasa Indonesia atau Inggris. Pisahkan bahan dengan koma.</Text>
              <TextInput keyboardAppearance={theme} value={ingredients} onChangeText={setIngredients} placeholder="ayam, telur, nasi" placeholderTextColor={colors.secondary} style={page.ingredientInput} accessibilityLabel="Bahan yang tersedia" />
              <Pressable onPress={() => void searchByIngredients()} disabled={loading} style={page.searchButton} accessibilityRole="button">
                {loading ? <ActivityIndicator color={colors.onAccent} /> : <><Ionicons name="search" color={colors.onAccent} size={18} /><Text style={page.searchText}>Cari resep</Text></>}
              </Pressable>
              {error ? <ErrorMessage message={error} onRetry={() => void searchByIngredients()} /> : null}
              {!loading && results.length > 0 ? <Text style={page.helper}>{results.length} resep ditemukan; resep dengan kecocokan bahan lebih banyak tampil di atas.</Text> : null}
            </View>

            <View style={page.section}>
              <Text style={page.heading}>Rencana menu & daftar belanja</Text>
              <Text style={page.helper}>Tambahkan resep dari hasil pencarian. Bahan yang sama digabung otomatis; cek stokmu sebelum belanja.</Text>
              {plan.length === 0 ? <Text style={page.empty}>Belum ada resep. Cari bahan di atas, lalu tambahkan menu pilihanmu.</Text> : plan.map((item) => (
                <View key={item.id} style={page.planItem}>
                  <Text numberOfLines={2} style={page.planName}>{item.title}</Text>
                  <Pressable onPress={() => void togglePlan(item)} accessibilityRole="button" accessibilityLabel={`Hapus ${item.title} dari rencana`}><Ionicons name="close-circle-outline" size={23} color={colors.primaryStrong} /></Pressable>
                </View>
              ))}
              {shopping.length > 0 ? <View style={page.shoppingBox}><Text style={page.shoppingHeading}>Daftar belanja gabungan</Text>{shopping.map((name) => <Text key={name} style={page.shoppingItem}>• {name}</Text>)}</View> : null}
            </View>
            {results.length > 0 ? <Text style={page.heading}>Hasil pencarian</Text> : null}
          </>
        )}
        renderItem={({ item }) => (
          <View style={page.result}>
            <RecipeCard recipe={item} variant="row" />
            <Pressable onPress={() => void togglePlan(item)} style={page.addButton} accessibilityRole="button">
              <Ionicons name={plan.some((entry) => entry.id === item.id) ? 'checkmark' : 'add'} size={18} color={colors.primaryStrong} />
              <Text style={page.addText}>{plan.some((entry) => entry.id === item.id) ? 'Ada di rencana' : 'Tambah ke rencana'}</Text>
            </Pressable>
          </View>
        )}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const pageByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingBottom: 120 },
  section: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.lg },
  heading: { fontFamily: fonts.headingSemi, fontSize: 19, color: colors.text, marginBottom: spacing.sm },
  helper: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.secondary, marginBottom: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingLeft: spacing.md },
  currency: { fontFamily: fonts.bodySemi, color: colors.secondary },
  budgetInput: { flex: 1, paddingHorizontal: spacing.sm, paddingVertical: 12, color: colors.text, fontFamily: fonts.body },
  saveButton: { backgroundColor: colors.primaryStrong, minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.md, borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md },
  saveText: { color: colors.onAccent, fontFamily: fonts.bodySemi },
  target: { marginTop: spacing.sm, color: colors.sageText, fontFamily: fonts.bodySemi, fontSize: 13 },
  ingredientInput: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, fontFamily: fonts.body, marginBottom: spacing.sm },
  searchButton: { minHeight: 46, borderRadius: radius.md, backgroundColor: colors.primaryStrong, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  searchText: { color: colors.onAccent, fontFamily: fonts.bodySemi },
  empty: { color: colors.secondary, fontFamily: fonts.body, fontSize: 13, lineHeight: 19 },
  planItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderColor: colors.border, paddingVertical: spacing.sm },
  planName: { flex: 1, marginRight: spacing.md, color: colors.text, fontFamily: fonts.bodySemi },
  shoppingBox: { backgroundColor: colors.sageLight, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
  shoppingHeading: { color: colors.sageText, fontFamily: fonts.bodySemi, marginBottom: spacing.xs },
  shoppingItem: { color: colors.text, fontFamily: fonts.body, lineHeight: 22 },
  result: { marginBottom: spacing.sm },
  addButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: -spacing.sm, marginBottom: spacing.md, paddingHorizontal: spacing.sm, minHeight: 38 },
  addText: { color: colors.primaryStrong, fontFamily: fonts.bodySemi, fontSize: 13 },
}));
