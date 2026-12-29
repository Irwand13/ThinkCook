import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorMessage from '../../components/ErrorMessage';
import AppHeader from '../../components/AppHeader';
import { cardShadow, fonts, radius, spacing, type } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { categoryLabel } from '../../services/ingredientTranslation';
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
  const [searched, setSearched] = useState(false);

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
      setSearched(true);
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
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <FlatList
        data={results}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={page.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={(
          <>
            <View style={page.headerBleed}>
              <AppHeader greeting="Masak dari bahan yang ada" title="Menu Anak Kos" />
            </View>

            <Text style={page.concept}>
              Masak hemat dari bahan yang sudah ada di kos. Atur budget mingguanmu, cari resep dari stok bahan, lalu susun rencana menu dan daftar belanjanya sekalian.
            </Text>
            <View style={page.stepsRow}>
              {['Atur budget', 'Tulis bahan', 'Pilih resep', 'Belanja'].map((label, index) => (
                <View key={label} style={page.stepChip}>
                  <View style={page.stepNumber}><Text style={page.stepNumberText}>{index + 1}</Text></View>
                  <Text style={page.stepLabel}>{label}</Text>
                </View>
              ))}
            </View>

            <View style={page.stepHead}>
              <View style={page.stepBadge}><Text style={page.stepBadgeText}>1</Text></View>
              <View style={page.stepHeadText}>
                <Text style={page.heading}>Atur budget mingguan</Text>
                <Text style={page.helper}>Berapa uang makanmu seminggu? Dari situ kami hitungkan target per makan.</Text>
              </View>
            </View>
            <View style={page.budgetStrip}>
              <View style={page.budgetIcon}>
                <Ionicons name="wallet-outline" size={20} color={colors.sageText} />
              </View>
              <View style={page.budgetInfo}>
                <Text style={page.budgetLabel}>Budget mingguan</Text>
                <Text style={page.budgetValue}>
                  {budget ? rupiah(budget) : 'Belum diatur'}
                  {targetPerMeal ? <Text style={page.budgetTarget}>  ·  ±{rupiah(targetPerMeal)}/makan</Text> : null}
                </Text>
              </View>
              <View style={page.budgetEdit}>
                <Text style={page.currency}>Rp</Text>
                <TextInput value={budgetInput} onChangeText={setBudgetInput} keyboardType="number-pad" placeholder="250000" placeholderTextColor={colors.secondary} style={page.budgetInput} accessibilityLabel="Budget makan mingguan" />
                <Pressable onPress={() => void storeBudget()} style={page.saveButton} accessibilityRole="button" accessibilityLabel="Simpan budget">
                  <Ionicons name={saved ? 'checkmark' : 'pencil'} size={17} color={colors.onAccent} />
                </Pressable>
              </View>
            </View>
            <Text style={page.budgetNote}>Target per makan = budget dibagi 21 (7 hari × 3 kali makan). Ini patokan biar tidak boros, bukan harga resepnya.</Text>

            <View style={page.searchCard}>
              <View style={page.stepHead}>
                <View style={page.stepBadge}><Text style={page.stepBadgeText}>2</Text></View>
                <View style={page.stepHeadText}>
                  <Text style={page.heading}>Tulis bahan yang ada di kos</Text>
                  <Text style={page.helper}>Sisa stok di kulkas atau rak, tulis saja. Bahasa Indonesia atau Inggris bisa, pisahkan dengan koma.</Text>
                </View>
              </View>
              <TextInput value={ingredients} onChangeText={setIngredients} placeholder="ayam, telur, nasi" placeholderTextColor={colors.secondary} style={page.ingredientInput} accessibilityLabel="Bahan yang tersedia" returnKeyType="search" onSubmitEditing={() => void searchByIngredients()} />
              <Pressable onPress={() => void searchByIngredients()} disabled={loading} style={page.searchButton} accessibilityRole="button">
                {loading ? <ActivityIndicator color={colors.onAccent} /> : <><Ionicons name="search" color={colors.onAccent} size={18} /><Text style={page.searchText}>Cari resep</Text></>}
              </Pressable>
              {error ? <ErrorMessage message={error} onRetry={() => void searchByIngredients()} /> : null}
            </View>

            {results.length > 0 ? (
              <View style={page.resultsHead}>
                <View style={page.stepHead}>
                  <View style={page.stepBadge}><Text style={page.stepBadgeText}>3</Text></View>
                  <View style={page.stepHeadText}>
                    <Text style={page.heading}>Pilih resep masuk rencana</Text>
                    <Text style={page.helper}>{results.length} resep ketemu, yang bahannya paling cocok di atas. Ketuk kartu buat lihat detail, tambah yang sreg ke rencana.</Text>
                  </View>
                </View>
              </View>
            ) : searched && !loading ? (
              <View style={page.emptyBox}>
                <Ionicons name="search-outline" size={22} color={colors.sageText} />
                <Text style={page.emptyText}>Tidak ada resep yang cocok. Coba kurangi bahan atau pakai nama bahan yang lebih umum.</Text>
              </View>
            ) : null}
          </>
        )}
        renderItem={({ item }) => {
          const inPlan = plan.some((entry) => entry.id === item.id);
          return (
            <View style={page.resultCard}>
              <Pressable
                style={page.resultMain}
                onPress={() => router.push({ pathname: '/recipes/[id]', params: { id: String(item.id) } })}
                accessibilityRole="button"
                accessibilityLabel={`Buka detail resep ${item.title}`}
              >
                <Image source={{ uri: item.image }} style={page.resultImage} accessible={false} />
                <View style={page.resultBody}>
                  <Text style={page.resultTitle} numberOfLines={2}>{item.title}</Text>
                  <View style={page.chip}>
                    <Ionicons name="restaurant-outline" size={12} color={colors.sageText} />
                    <Text style={page.chipText}>{categoryLabel(item.category)}</Text>
                  </View>
                </View>
              </Pressable>
              <Pressable
                onPress={() => void togglePlan(item)}
                style={[page.addButton, inPlan && page.addButtonActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: inPlan }}
                accessibilityLabel={inPlan ? `Hapus ${item.title} dari rencana` : `Tambah ${item.title} ke rencana`}
              >
                <Ionicons name={inPlan ? 'checkmark-circle' : 'add-circle-outline'} size={18} color={inPlan ? colors.sageText : colors.primaryStrong} />
                <Text style={[page.addText, inPlan && page.addTextActive]}>{inPlan ? 'Ada di rencana' : 'Tambah ke rencana'}</Text>
              </Pressable>
            </View>
          );
        }}
        ListFooterComponent={(
          <View style={page.planSection}>
            <View style={page.planHead}>
              <View style={page.stepHead}>
                <View style={page.stepBadge}><Text style={page.stepBadgeText}>4</Text></View>
                <View style={page.stepHeadText}>
                  <Text style={page.heading}>Rencana menu & daftar belanja</Text>
                  <Text style={page.helper}>Resep pilihanmu terkumpul di sini, bahan yang kurang jadi satu daftar belanja.</Text>
                </View>
              </View>
              {plan.length > 0 ? <Text style={page.planCount}>{plan.length} resep</Text> : null}
            </View>
            {plan.length === 0 ? (
              <View style={page.emptyBox}>
                <Ionicons name="calendar-outline" size={22} color={colors.sageText} />
                <Text style={page.emptyText}>Rencanamu masih kosong. Ikuti langkah 2 dan 3 di atas, nanti resep pilihan dan daftar belanjanya muncul di sini.</Text>
              </View>
            ) : plan.map((item) => (
              <View key={item.id} style={page.planItem}>
                <Image source={{ uri: item.image }} style={page.planThumb} accessible={false} />
                <Text numberOfLines={2} style={page.planName}>{item.title}</Text>
                <Pressable onPress={() => void togglePlan(item)} style={page.removeButton} accessibilityRole="button" accessibilityLabel={`Hapus ${item.title} dari rencana`}>
                  <Ionicons name="close-circle-outline" size={23} color={colors.primaryStrong} />
                </Pressable>
              </View>
            ))}
            {shopping.length > 0 ? (
              <View style={page.shoppingBox}>
                <Text style={page.shoppingHeading}>Daftar belanja · {shopping.length} bahan</Text>
                <Text style={page.shoppingNote}>Semua bahan dari resep rencanamu digabung jadi satu, yang sama tidak dobel. Coret yang sudah ada di kos sebelum belanja.</Text>
                <View style={page.shoppingGrid}>
                  {shopping.map((name) => (
                    <View key={name} style={page.shoppingChip}>
                      <Text style={page.shoppingItem} numberOfLines={1}>{name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const pageByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl * 3 },
  headerBleed: { marginHorizontal: -spacing.xl },
  heading: { ...type.section, color: colors.text },
  helper: { ...type.bodySm, color: colors.secondary, marginTop: spacing.xs },
  concept: { ...type.body, color: colors.secondary, marginTop: spacing.md },
  stepsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md, marginBottom: spacing.lg },
  stepChip: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs },
  stepNumber: { width: 20, height: 20, borderRadius: radius.pill, backgroundColor: colors.primaryStrong, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { ...type.caption, color: colors.onAccent },
  stepLabel: { ...type.caption, color: colors.text },
  stepHead: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  stepBadge: { width: 28, height: 28, borderRadius: radius.pill, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  stepBadgeText: { ...type.bodySm, fontFamily: fonts.bodyBold, color: colors.sageText },
  stepHeadText: { flex: 1 },
  budgetStrip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.sageLight, borderRadius: radius.lg, padding: spacing.md, marginTop: spacing.md },
  budgetIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  budgetInfo: { flex: 1, marginLeft: spacing.md },
  budgetLabel: { ...type.caption, color: colors.sageText },
  budgetValue: { fontFamily: fonts.headingSemi, fontSize: type.section.fontSize, lineHeight: type.section.lineHeight, color: colors.text },
  budgetTarget: { ...type.bodySm, fontFamily: fonts.bodySemi, color: colors.sageText },
  budgetEdit: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingLeft: spacing.sm, marginLeft: spacing.sm },
  currency: { ...type.bodySm, fontFamily: fonts.bodySemi, color: colors.secondary },
  budgetInput: { width: 76, minHeight: 44, paddingHorizontal: spacing.xs, color: colors.text, fontFamily: fonts.body },
  saveButton: { backgroundColor: colors.primaryStrong, width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md },
  budgetNote: { ...type.caption, fontFamily: fonts.body, color: colors.secondary, marginTop: spacing.sm, marginBottom: spacing.lg },
  searchCard: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.xl, ...cardShadow },
  ingredientInput: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, fontFamily: fonts.body, marginTop: spacing.md, marginBottom: spacing.sm },
  searchButton: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.primaryStrong, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  searchText: { color: colors.onAccent, fontFamily: fonts.bodySemi },
  resultsHead: { marginBottom: spacing.md },
  emptyBox: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  emptyText: { ...type.bodySm, flex: 1, color: colors.secondary },
  resultCard: { backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md, ...cardShadow },
  resultMain: { flexDirection: 'row', alignItems: 'center' },
  resultImage: { width: 80, height: 80, borderRadius: radius.md, backgroundColor: colors.peach },
  resultBody: { flex: 1, marginLeft: spacing.md, justifyContent: 'center' },
  resultTitle: { fontFamily: fonts.headingSemi, fontSize: type.body.fontSize, lineHeight: type.body.lineHeight, color: colors.text },
  chip: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: colors.sageLight, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, marginTop: spacing.sm },
  chipText: { ...type.caption, color: colors.sageText, marginLeft: spacing.xs },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, minHeight: 44, borderRadius: radius.md, backgroundColor: colors.primaryLight, marginTop: spacing.md },
  addButtonActive: { backgroundColor: colors.sageLight },
  addText: { ...type.bodySm, fontFamily: fonts.bodySemi, color: colors.primaryStrong },
  addTextActive: { color: colors.sageText },
  planSection: { marginTop: spacing.xl },
  planHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  planCount: { ...type.caption, color: colors.sageText, backgroundColor: colors.sageLight, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, overflow: 'hidden' },
  planItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.sm, marginBottom: spacing.sm },
  planThumb: { width: 52, height: 52, borderRadius: radius.sm, backgroundColor: colors.peach },
  planName: { ...type.bodySm, flex: 1, marginHorizontal: spacing.md, color: colors.text, fontFamily: fonts.bodySemi },
  removeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shoppingBox: { backgroundColor: colors.sageLight, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md },
  shoppingHeading: { ...type.body, fontFamily: fonts.bodyBold, color: colors.sageText },
  shoppingNote: { ...type.caption, fontFamily: fonts.body, color: colors.secondary, marginTop: spacing.xs, marginBottom: spacing.md },
  shoppingGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  shoppingChip: { width: '48%', backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.sm },
  shoppingItem: { ...type.bodySm, color: colors.text },
}));
