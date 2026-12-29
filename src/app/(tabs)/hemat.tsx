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

  const stepCircle = (n: number, state: 'done' | 'active' | 'idle') => (
    <View style={[page.circle, state === 'active' && page.circleActive, state === 'done' && page.circleDone]}>
      {state === 'done'
        ? <Ionicons name="checkmark" size={15} color={colors.onAccent} />
        : <Text style={[page.circleText, state === 'active' && page.circleTextActive]}>{n}</Text>}
    </View>
  );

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

            <View style={page.step}>
              <View style={page.rail}>
                {stepCircle(1, budget ? 'done' : 'idle')}
                <View style={page.line} />
              </View>
              <View style={page.stepBody}>
                <Text style={page.heading}>Budget mingguan</Text>
                <View style={page.budgetStrip}>
                  <View style={page.budgetIcon}>
                    <Ionicons name="wallet-outline" size={20} color={colors.sageText} />
                  </View>
                  <View style={page.budgetInfo}>
                    <Text style={page.budgetValue}>{budget ? rupiah(budget) : 'Belum diatur'}</Text>
                    {targetPerMeal ? <Text style={page.budgetTarget}>±{rupiah(targetPerMeal)} / makan</Text> : null}
                  </View>
                  <View style={page.budgetEdit}>
                    <Text style={page.currency}>Rp</Text>
                    <TextInput value={budgetInput} onChangeText={setBudgetInput} keyboardType="number-pad" placeholder="250000" placeholderTextColor={colors.secondary} style={page.budgetInput} accessibilityLabel="Budget makan mingguan" />
                    <Pressable onPress={() => void storeBudget()} style={page.saveButton} accessibilityRole="button" accessibilityLabel="Simpan budget">
                      <Ionicons name={saved ? 'checkmark' : 'pencil'} size={17} color={colors.onAccent} />
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>

            <View style={page.step}>
              <View style={page.rail}>
                {stepCircle(2, results.length > 0 ? 'done' : 'active')}
                <View style={page.line} />
              </View>
              <View style={page.stepBody}>
                <Text style={page.heading}>Bahan di kos</Text>
                <View style={page.searchCard}>
                  <TextInput value={ingredients} onChangeText={setIngredients} placeholder="ayam, telur, nasi" placeholderTextColor={colors.secondary} style={page.ingredientInput} accessibilityLabel="Bahan yang tersedia" returnKeyType="search" onSubmitEditing={() => void searchByIngredients()} />
                  <Pressable onPress={() => void searchByIngredients()} disabled={loading} style={page.searchButton} accessibilityRole="button">
                    {loading ? <ActivityIndicator color={colors.onAccent} /> : <><Ionicons name="search" color={colors.onAccent} size={18} /><Text style={page.searchText}>Cari resep</Text></>}
                  </Pressable>
                  {error ? <ErrorMessage message={error} onRetry={() => void searchByIngredients()} /> : null}
                </View>
              </View>
            </View>

            {results.length > 0 ? (
              <View style={page.stepHeadOnly}>
                <View style={page.rail}>
                  {stepCircle(3, plan.length > 0 ? 'done' : 'active')}
                  <View style={page.line} />
                </View>
                <View style={page.stepBody}>
                  <View style={page.headRow}>
                    <Text style={page.heading}>Pilih resep</Text>
                    <Text style={page.count}>{results.length} resep</Text>
                  </View>
                </View>
              </View>
            ) : searched && !loading ? (
              <View style={page.step}>
                <View style={page.rail}>
                  {stepCircle(3, 'idle')}
                  <View style={page.line} />
                </View>
                <View style={page.stepBody}>
                  <View style={page.emptyBox}>
                    <Ionicons name="search-outline" size={34} color={colors.sage} />
                    <Text style={page.emptyText}>Belum ada yang cocok, coba bahan lain.</Text>
                  </View>
                </View>
              </View>
            ) : null}
          </>
        )}
        renderItem={({ item }) => {
          const inPlan = plan.some((entry) => entry.id === item.id);
          return (
            <View style={page.step}>
              <View style={page.rail}><View style={page.lineFull} /></View>
              <View style={[page.stepBody, page.resultBodyWrap]}>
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
              </View>
            </View>
          );
        }}
        ListFooterComponent={(
          <View style={page.step}>
            <View style={page.rail}>
              {stepCircle(4, plan.length > 0 ? 'active' : 'idle')}
            </View>
            <View style={page.stepBody}>
              <View style={page.headRow}>
                <Text style={page.heading}>Rencana & belanja</Text>
                {plan.length > 0 ? <Text style={page.count}>{plan.length} resep</Text> : null}
              </View>
              {plan.length === 0 ? (
                <View style={page.emptyBox}>
                  <Ionicons name="calendar-outline" size={34} color={colors.sage} />
                  <Text style={page.emptyText}>Rencana masih kosong.</Text>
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
                  <View style={page.headRow}>
                    <Text style={page.shoppingHeading}>Daftar belanja</Text>
                    <Text style={page.count}>{shopping.length} bahan</Text>
                  </View>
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
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const pageByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl * 3 },
  headerBleed: { marginHorizontal: -spacing.xl, marginBottom: spacing.lg },
  step: { flexDirection: 'row' },
  stepHeadOnly: { flexDirection: 'row' },
  rail: { width: 36, alignItems: 'center' },
  circle: { width: 28, height: 28, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  circleActive: { backgroundColor: colors.primaryStrong, borderColor: colors.primaryStrong },
  circleDone: { backgroundColor: colors.sage, borderColor: colors.sage },
  circleText: { ...type.bodySm, fontFamily: fonts.bodyBold, color: colors.secondary },
  circleTextActive: { color: colors.onAccent },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: spacing.xs, borderRadius: radius.pill },
  lineFull: { flex: 1, width: 2, backgroundColor: colors.border, borderRadius: radius.pill },
  stepBody: { flex: 1, paddingLeft: spacing.md, paddingBottom: spacing.xl },
  heading: { ...type.section, color: colors.text, marginTop: 2, marginBottom: spacing.md },
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  count: { ...type.caption, color: colors.sageText, backgroundColor: colors.sageLight, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, overflow: 'hidden', marginBottom: spacing.md },
  budgetStrip: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.sageLight, borderRadius: radius.lg, padding: spacing.md },
  budgetIcon: { width: 44, height: 44, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  budgetInfo: { flex: 1, marginLeft: spacing.md },
  budgetValue: { fontFamily: fonts.headingSemi, fontSize: type.section.fontSize, lineHeight: type.section.lineHeight, color: colors.text },
  budgetTarget: { ...type.bodySm, fontFamily: fonts.bodySemi, color: colors.sageText },
  budgetEdit: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingLeft: spacing.sm, marginLeft: spacing.sm },
  currency: { ...type.bodySm, fontFamily: fonts.bodySemi, color: colors.secondary },
  budgetInput: { width: 76, minHeight: 44, paddingHorizontal: spacing.xs, color: colors.text, fontFamily: fonts.body },
  saveButton: { backgroundColor: colors.primaryStrong, width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderTopRightRadius: radius.md, borderBottomRightRadius: radius.md },
  searchCard: { backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, ...cardShadow },
  ingredientInput: { minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, color: colors.text, fontFamily: fonts.body, marginBottom: spacing.sm },
  searchButton: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.primaryStrong, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  searchText: { color: colors.onAccent, fontFamily: fonts.bodySemi },
  emptyBox: { alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderStyle: 'dashed', borderRadius: radius.lg, paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  emptyText: { ...type.bodySm, color: colors.secondary, textAlign: 'center' },
  resultBodyWrap: { paddingBottom: 0 },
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
  planItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, padding: spacing.sm, marginBottom: spacing.sm },
  planThumb: { width: 52, height: 52, borderRadius: radius.sm, backgroundColor: colors.peach },
  planName: { ...type.bodySm, flex: 1, marginHorizontal: spacing.md, color: colors.text, fontFamily: fonts.bodySemi },
  removeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  shoppingBox: { backgroundColor: colors.sageLight, borderRadius: radius.lg, padding: spacing.lg, marginTop: spacing.md },
  shoppingHeading: { ...type.body, fontFamily: fonts.bodyBold, color: colors.sageText, marginBottom: spacing.md },
  shoppingGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  shoppingChip: { width: '48%', backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginBottom: spacing.sm },
  shoppingItem: { ...type.bodySm, color: colors.text },
}));
