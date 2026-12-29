import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Animated,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../../components/AppHeader';
import { useHideOnScrollHeader } from '../../hooks/useHideOnScrollHeader';
import ErrorMessage from '../../components/ErrorMessage';
import RecipeCard from '../../components/RecipeCard';
import { ListSkeleton, SkeletonBlock } from '../../components/Skeleton';
import { cardShadow, fonts, radius, spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useResponsive } from '../../constants/responsive';
import { useShake } from '../../hooks/useShake';
import { getCategories, getRandomRecipe, getRandomRecipes, getRecipes } from '../../services/recipeService';
import { categoryLabel } from '../../services/ingredientTranslation';
import { Recipe, RecipeSummary } from '../../types/recipe';


function acak<T>(items: T[]): T[] {
  const hasil = [...items];
  for (let i = hasil.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
  }
  return hasil;
}

export default function HomeScreen() {
  const { theme, colors, styles } = useTheme();
  const { onScroll, onHeaderLayout, headerStyle } = useHideOnScrollHeader();
  const homeStyles = homeStylesByTheme[theme];
  const [search, setSearch] = useState('');
  const { columns, maxContentWidth, heroHeight } = useResponsive();

  const [heroRecipe, setHeroRecipe] = useState<Recipe | null>(null);
  const [heroLoading, setHeroLoading] = useState(true);

  const [categories, setCategories] = useState<string[]>(['Semua']);
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  const [recipes, setRecipes] = useState<RecipeSummary[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState<string | null>(null);


  const loadHero = async (): Promise<void> => {
    setHeroLoading(true);
    try {
      const recipe = await getRandomRecipe();
      setHeroRecipe(recipe);
    } catch {
      setHeroRecipe(null);
    } finally {
      setHeroLoading(false);
    }
  };

  const loadFeed = async (category: string): Promise<void> => {
    setFeedLoading(true);
    setFeedError(null);
    try {
      const data =
        category === 'Semua'
          ? await getRandomRecipes(12)
          : acak(await getRecipes(category));
      setRecipes(data);
    } catch (error) {
      setFeedError(
        error instanceof Error ? error.message : 'Gagal memuat resep.',
      );
    } finally {
      setFeedLoading(false);
    }
  };

  useShake(() => {
    void loadHero();
  });

  useEffect(() => {
    let aktif = true;

    getCategories()
      .then((names) => {
        if (aktif) {
          setCategories(['Semua', ...names]);
        }
      })
      .catch(() => {
        if (aktif) {
          setCategories(['Semua']);
        }
      });

    getRandomRecipe()
      .then((recipe) => {
        if (aktif) {
          setHeroRecipe(recipe);
        }
      })
      .catch(() => {
        if (aktif) {
          setHeroRecipe(null);
        }
      })
      .finally(() => {
        if (aktif) {
          setHeroLoading(false);
        }
      });

    // abaikan hasil kalau layarnya sudah tidak aktif lagi
    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    let aktif = true;

    const source =
      selectedCategory === 'Semua'
        ? getRandomRecipes(12)
        : getRecipes(selectedCategory).then(acak);
    source
      .then((data) => {
        if (aktif) {
          setRecipes(data);
          setFeedError(null);
          setFeedLoading(false);
        }
      })
      .catch((error: unknown) => {
        if (aktif) {
          setFeedError(
            error instanceof Error ? error.message : 'Gagal memuat resep.',
          );
          setFeedLoading(false);
        }
      });

    return () => {
      aktif = false;
    };
  }, [selectedCategory]);

  const handleSearchSubmit = (): void => {
    router.push({ pathname: '/search', params: { q: search } });
  };

  const renderHeader = () => (
    <View>
      <Text style={styles.feedTitle}>Pilihan Hari Ini</Text>
      {heroLoading ? (
        <SkeletonBlock height={heroHeight} style={{ borderRadius: radius.xl }} />
      ) : heroRecipe ? (
        <View style={homeStyles.heroWrap}>
          <Pressable
            style={({ pressed }) => [
              homeStyles.heroCard,
              pressed && homeStyles.heroPressed,
            ]}
            onPress={() =>
              router.push({
                pathname: '/recipes/[id]',
                params: { id: String(heroRecipe.id) },
              })
            }
            accessibilityRole="button"
            accessibilityLabel={`Buka detail resep ${heroRecipe.title}`}
          >
            <Image
              source={{ uri: heroRecipe.image }}
              style={[homeStyles.heroImage, { height: heroHeight }]}
              accessible={false}
            />
            <LinearGradient
              colors={[
                'rgba(43, 33, 24, 0)',
                'rgba(43, 33, 24, 0.25)',
                'rgba(43, 33, 24, 0.82)',
              ]}
              locations={[0, 0.45, 1]}
              style={homeStyles.heroScrim}
            />
            <View style={homeStyles.heroOverlay}>
              <Text style={homeStyles.heroTitle} numberOfLines={2}>
                {heroRecipe.title}
              </Text>
              <View style={homeStyles.chipRow}>
                <View style={homeStyles.chipSolid}>
                  <Text style={homeStyles.chipSolidText}>{categoryLabel(heroRecipe.category)}</Text>
                </View>
                <View style={homeStyles.chipSolid}>
                  <Text style={homeStyles.chipSolidText}>{heroRecipe.area}</Text>
                </View>
              </View>
            </View>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              homeStyles.heroRefresh,
              pressed && homeStyles.heroRefreshPressed,
            ]}
            onPress={loadHero}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Acak resep pilihan lain"
          >
            <Ionicons name="reload" size={20} color={colors.primary} />
          </Pressable>
        </View>
      ) : null}

      <Text style={homeStyles.shakeHint}>
        Goyang HP untuk mengacak resep pilihan.
      </Text>

      <Pressable
        style={homeStyles.berbagiShortcut}
        onPress={() =>
          router.push({ pathname: '/(tabs)/koleksi', params: { segmen: 'berbagi' } })
        }
        accessibilityRole="button"
        accessibilityLabel="Buka resep dari pengguna"
      >
        <Ionicons name="share-social-outline" size={18} color={colors.primaryStrong} />
        <Text style={homeStyles.berbagiShortcutText}>
          Resep dari pengguna, lihat dan bagikan punyamu
        </Text>
        <Ionicons name="chevron-forward" size={16} color={colors.secondary} />
      </Pressable>

      <View style={homeStyles.categoryBlock}>
        <Text style={styles.categoryTitle}>Kategori</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {categories.map((category) => (
            <Pressable
              key={category}
              style={({ pressed }) => [
                styles.categoryChip,
                selectedCategory === category && styles.categoryChipActive,
                pressed && homeStyles.chipPressed,
              ]}
              onPress={() => {
                setFeedLoading(true);
                setSelectedCategory(category);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Filter kategori ${categoryLabel(category)}`}
              accessibilityState={{ selected: selectedCategory === category }}
            >
              {selectedCategory === category && (
                <Ionicons
                  name="checkmark"
                  size={14}
                  color={colors.onAccent}
                  style={{ marginRight: 4 }}
                />
              )}
              <Text
                style={[
                  styles.categoryText,
                  selectedCategory === category && styles.categoryTextActive,
                ]}
              >
                {categoryLabel(category)}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <Text style={styles.feedTitle}>Resep Terbaru</Text>
      <Text style={styles.feedSubtitle}>
        {`Menampilkan ${recipes.length} resep dari TheMealDB`}
      </Text>
    </View>
  );

  const renderEmpty = () => {
    if (feedLoading) {
      return <ListSkeleton count={3} />;
    }
    if (feedError) {
      return (
        <ErrorMessage
          message={feedError}
          onRetry={() => loadFeed(selectedCategory)}
        />
      );
    }
    return (
      <View style={styles.emptyState}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="restaurant-outline" size={32} color={colors.primary} />
        </View>
        <Text style={styles.emptyText}>Belum ada resep pada kategori ini</Text>
        <Text style={styles.emptySubtext}>
          Coba pilih kategori lain atau kembali lagi nanti.
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      <Animated.View style={headerStyle} onLayout={onHeaderLayout}>
        <AppHeader greeting="Selamat datang di dapurmu" title="Mau masak apa hari ini?" />
      </Animated.View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={colors.secondary} />
        <TextInput
          keyboardAppearance={theme}
          style={styles.searchInput}
          placeholder="Cari ayam, nasi goreng, rendang..."
          placeholderTextColor={colors.secondary}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={handleSearchSubmit}
          returnKeyType="search"
          accessibilityLabel="Cari resep"
          accessibilityHint="Ketik nama masakan, lalu tekan cari untuk membuka halaman pencarian"
        />
        {search.length > 0 && (
          <Pressable
            style={styles.clearButton}
            onPress={() => setSearch('')}
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
          >
            <Ionicons name="close-circle" size={20} color={colors.secondary} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={recipes}
        key={columns === 2 ? 'grid-2' : 'list-1'}
        numColumns={columns}
        columnWrapperStyle={columns === 2 ? { gap: spacing.md } : undefined}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <RecipeCard recipe={item} variant={columns === 2 ? 'card' : 'row'} />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={[
          styles.listContent,
          { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      />
    </SafeAreaView>
  );
}

const homeStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  // Pembungkus hero: tombol acak duduk sebagai saudara kartu hero, bukan
  // di dalamnya — dua area ketuk bersarang rawan konflik gestur.
  heroWrap: {
    marginBottom: spacing.xl,
  },
  heroCard: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...cardShadow,
  },
  heroPressed: {
    opacity: 0.94,
    transform: [{ scale: 0.99 }],
  },
  heroImage: {
    width: '100%',
    height: 220,
    backgroundColor: colors.peach,
  },
  heroScrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 150,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: spacing.lg,
  },
  heroTitle: {
    fontSize: 22,
    fontFamily: fonts.heading,
    color: colors.white,
    lineHeight: 28,
  },
  chipRow: {
    flexDirection: 'row',
    marginTop: spacing.sm,
  },
  chipSolid: {
    backgroundColor: colors.sage,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: spacing.sm,
  },
  chipSolidText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.onAccent,
  },
  heroRefresh: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  heroRefreshPressed: {
    transform: [{ scale: 0.92 }],
  },
  chipPressed: {
    opacity: 0.85,
  },
  shakeHint: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  berbagiShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: spacing.md,
    minHeight: 48,
  },
  berbagiShortcutText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.primaryStrong,
    marginHorizontal: 8,
  },
  categoryBlock: {
    marginBottom: 6,
  },
}));
