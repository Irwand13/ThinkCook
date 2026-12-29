import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Animated, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ErrorMessage from '../../components/ErrorMessage';
import AppHeader from '../../components/AppHeader';
import { useHideOnScrollHeader } from '../../hooks/useHideOnScrollHeader';
import RecipeCard from '../../components/RecipeCard';
import { ListSkeleton } from '../../components/Skeleton';
import { spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useResponsive } from '../../constants/responsive';
import { detectArea } from '../../services/locationService';
import { getRandomRecipes, getRecipesByArea, searchRecipes } from '../../services/recipeService';
import { clearRecentSearches, getRecentSearches, rememberSearch } from '../../services/searchHistoryService';
import { RecipeSummary } from '../../types/recipe';

export default function SearchScreen() {
  const { theme, colors, styles } = useTheme();
  const { onScroll, onHeaderLayout, headerStyle } = useHideOnScrollHeader();
  const recommendStyles = recommendStylesByTheme[theme];
  const { q } = useLocalSearchParams<{ q?: string }>();
  const { columns, maxContentWidth } = useResponsive();

  const [query, setQuery] = useState(q ?? '');

  const [results, setResults] = useState<RecipeSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [recommendations, setRecommendations] = useState<RecipeSummary[]>([]);
  const [areaLabel, setAreaLabel] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  // samakan dengan param q dari Beranda kalau berubah
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) {
    setPrevQ(q);
    setQuery(q ?? '');
  }

  // rekomendasi acak dari API, berganti tiap halaman Cari dibuka
  useFocusEffect(
    useCallback(() => {
      let active = true;
      void Promise.all([getRecentSearches(), getRandomRecipes(8)]).then(([history, recipes]) => {
        if (active) {
          setRecentSearches(history);
          setRecommendations((prev) => (areaLabel ? prev : recipes));
        }
      }).catch(() => {
        if (active) void getRecentSearches().then(setRecentSearches);
      });
      return () => { active = false; };
    }, [areaLabel]),
  );

  const runSearch = async (keyword: string): Promise<void> => {
    setLoading(true);
    setError(null);
    void rememberSearch(keyword).then(setRecentSearches);
    try {
      const data = await searchRecipes(keyword);
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mencari resep.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  // debounce 300ms, biar tidak manggil API tiap huruf
  useEffect(() => {
    const keyword = query.trim();
    if (keyword.length === 0) {
      return;
    }
    const timer = setTimeout(() => {
      void runSearch(keyword);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const findLocalRecipes = async (): Promise<void> => {
    setLocating(true);
    setError(null);
    try {
      const detected = await detectArea();
      if (!detected.area) {
        setError('Daerahmu belum dikenali, coba cari manual ya.');
        return;
      }
      const local = await getRecipesByArea(detected.area);
      setRecommendations(local.slice(0, 10));
      setAreaLabel(detected.city ?? detected.country ?? detected.area);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membaca lokasi.');
    } finally {
      setLocating(false);
    }
  };

  const activeKeyword = query.trim();

  const renderContent = () => {
    if (loading) {
      return <ListSkeleton count={2} />;
    }
    if (error && activeKeyword.length > 0) {
      return (
        <ErrorMessage
          message={error}
          onRetry={() => runSearch(activeKeyword)}
        />
      );
    }
    if (activeKeyword.length === 0) {
      return (
        <FlatList
          data={recommendations}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <RecipeCard recipe={item} variant="row" />}
          ListHeaderComponent={(
            <View style={recommendStyles.panel}>
              {recentSearches.length > 0 ? (
                <View style={recommendStyles.historyBlock}>
                  <View style={recommendStyles.sectionHead}>
                    <Text style={recommendStyles.sectionTitle}>Pencarian terakhir</Text>
                    <Pressable onPress={() => { setRecentSearches([]); void clearRecentSearches(); }} accessibilityRole="button" accessibilityLabel="Hapus riwayat pencarian">
                      <Text style={recommendStyles.clearText}>Hapus</Text>
                    </Pressable>
                  </View>
                  <View style={recommendStyles.chips}>
                    {recentSearches.map((item) => (
                      <Pressable key={item} style={recommendStyles.historyChip} onPress={() => setQuery(item)} accessibilityRole="button">
                        <Ionicons name="time-outline" size={15} color={colors.secondary} />
                        <Text style={recommendStyles.historyText}>{item}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
              <View style={recommendStyles.sectionHead}>
                <Text style={recommendStyles.sectionTitle}>{areaLabel ? `Resep khas ${areaLabel}` : 'Rekomendasi menu'}</Text>
                <Ionicons name="sparkles-outline" size={18} color={colors.primary} />
              </View>
              <Text style={recommendStyles.caption}>{recentSearches.length ? 'Lanjutkan pencarian atau intip ide masak ini.' : 'Belum ada pencarian? Coba salah satu menu ini.'}</Text>
              <Pressable onPress={() => void findLocalRecipes()} disabled={locating} style={recommendStyles.locationButton} accessibilityRole="button" accessibilityLabel="Cari resep dari daerahku">
                <Ionicons name="location-outline" size={17} color={colors.primaryStrong} />
                <Text style={recommendStyles.locationText}>{locating ? 'Membaca lokasi...' : 'Resep dari daerahku'}</Text>
              </Pressable>
              {error ? <Text style={recommendStyles.caption}>{error}</Text> : null}
              {recommendations.length === 0 ? <Text style={recommendStyles.caption}>Rekomendasi akan muncul saat koneksi tersedia.</Text> : null}
            </View>
          )}
          contentContainerStyle={[styles.listContent, { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' }]}
          showsVerticalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
        />
      );
    }
    if (results.length === 0) {
      return (
        <View style={styles.emptyState}>
          <View style={styles.emptyIconCircle}>
            <Ionicons name="restaurant-outline" size={32} color={colors.primary} />
          </View>
          <Text style={styles.emptyText}>
            {`Tidak ada hasil untuk "${activeKeyword}"`}
          </Text>
          <Text style={styles.emptySubtext}>
            Coba kata Indonesia yang didukung, misalnya ayam, nasi goreng, rendang, udang, sup, atau kue.
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.emptyAction,
              pressed && { opacity: 0.85 },
            ]}
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
          >
            <Text style={styles.emptyActionText}>Hapus Pencarian</Text>
          </Pressable>
        </View>
      );
    }
    return (
      <FlatList
        data={results}
        key={columns === 2 ? 'grid-2' : 'list-1'}
        numColumns={columns}
        columnWrapperStyle={columns === 2 ? { gap: spacing.md } : undefined}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <RecipeCard recipe={item} variant={columns === 2 ? 'card' : 'row'} />
        )}
        ListHeaderComponent={
          <Text style={styles.resultCount}>
            {results.length} resep ditemukan untuk &ldquo;{activeKeyword}&rdquo;
          </Text>
        }
        contentContainerStyle={[
          styles.listContent,
          { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      <Animated.View style={headerStyle} onLayout={onHeaderLayout}>
        <AppHeader greeting="Jelajahi ribuan resep" title="Cari Resep" />
      </Animated.View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.secondary} />
        <TextInput
          keyboardAppearance={theme}
          style={styles.searchInput}
          placeholder="Ketik ayam, nasi goreng, rendang..."
          placeholderTextColor={colors.secondary}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          accessibilityLabel="Cari resep"
          accessibilityHint="Ketik nama masakan, hasil muncul otomatis"
        />
        {query.length > 0 && (
          <Pressable
            style={styles.clearButton}
            onPress={() => setQuery('')}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
          >
            <Ionicons name="close-circle" size={20} color={colors.secondary} />
          </Pressable>
        )}
      </View>

      {renderContent()}
    </SafeAreaView>
  );
}

const recommendStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  panel: { paddingHorizontal: spacing.xl, paddingTop: spacing.md, paddingBottom: spacing.md },
  historyBlock: { marginBottom: spacing.xl },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  sectionTitle: { fontSize: 18, fontFamily: 'Fraunces_600SemiBold', color: colors.text },
  clearText: { fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold', color: colors.primaryStrong },
  caption: { fontSize: 13, fontFamily: 'PlusJakartaSans_400Regular', lineHeight: 19, color: colors.secondary, marginBottom: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  historyChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, minHeight: 44, paddingHorizontal: spacing.md },
  historyText: { color: colors.text, fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold' },
  locationButton: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, minHeight: 40, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  locationText: { color: colors.primaryStrong, fontSize: 13, fontFamily: 'PlusJakartaSans_600SemiBold' },
}));
