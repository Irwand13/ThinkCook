import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { cardShadow, fonts, radius, spacing } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { useRecipePhoto } from '../hooks/useRecipePhoto';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { isFavorite, toggleFavorite } from '../services/favoriteService';
import { categoryLabel } from '../services/ingredientTranslation';
import { RecipeSummary } from '../types/recipe';

export default function RecipeCard({
  recipe,
  variant = 'card',
}: {
  recipe: RecipeSummary;
  variant?: 'card' | 'row';
}) {
  const { theme, colors } = useTheme();
  const cardStyles = cardStylesByTheme[theme];
  const rowStyles = rowStylesByTheme[theme];
  const [isFav, setIsFav] = useState(false);
  const reducedMotion = useReducedMotion();
  const heartPulse = useRef(new Animated.Value(1)).current;
  const { photoUri } = useRecipePhoto(recipe.id, recipe.image);

  useEffect(() => {
    let aktif = true;

    isFavorite(recipe.id).then((status) => {
      if (aktif) {
        setIsFav(status);
      }
    });

    return () => {
      aktif = false;
    };
  }, [recipe.id]);

  const handleToggleFavorite = async (): Promise<void> => {
    if (!reducedMotion) {
      heartPulse.setValue(0.7);
      Animated.spring(heartPulse, {
        toValue: 1,
        friction: 4,
        tension: 220,
        useNativeDriver: true,
      }).start();
    }
    const statusTerbaru = await toggleFavorite(recipe);
    setIsFav(statusTerbaru);
  };

  const handleViewDetail = (): void => {
    router.push({
      pathname: '/recipes/[id]',
      params: { id: String(recipe.id) },
    });
  };

  const heartButton = (
    <Pressable
      style={({ pressed }) => [
        cardStyles.heartButton,
        isFav && cardStyles.heartButtonActive,
        pressed && cardStyles.heartPressed,
      ]}
      onPress={handleToggleFavorite}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={
        isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'
      }
      accessibilityState={{ selected: isFav }}
    >
      <Animated.View style={{ transform: [{ scale: heartPulse }] }}>
        <Ionicons
          name={isFav ? 'heart' : 'heart-outline'}
          size={21}
          color={colors.primary}
        />
      </Animated.View>
    </Pressable>
  );

  if (variant === 'row') {
    return (
      <View style={rowStyles.card}>
        <Pressable
          style={({ pressed }) => [
            rowStyles.main,
            pressed && rowStyles.cardPressed,
          ]}
          onPress={handleViewDetail}
          accessibilityRole="button"
          accessibilityLabel={`Buka detail resep ${recipe.title}`}
        >
          <Image
            source={{ uri: photoUri }}
            style={rowStyles.image}
            accessible={false}
          />
          <View style={rowStyles.body}>
            <Text style={rowStyles.title} numberOfLines={2}>
              {recipe.title}
            </Text>
            <View style={rowStyles.chip}>
              <Ionicons name="restaurant-outline" size={12} color={colors.sageText} />
              <Text style={rowStyles.chipText}>{categoryLabel(recipe.category)}</Text>
            </View>
          </View>
        </Pressable>
        {heartButton}
      </View>
    );
  }

  return (
    <View style={cardStyles.card}>
      <Pressable
        style={({ pressed }) => pressed && cardStyles.cardPressed}
        onPress={handleViewDetail}
        accessibilityRole="button"
        accessibilityLabel={`Buka detail resep ${recipe.title}`}
      >
        <Image
          source={{ uri: photoUri }}
          style={cardStyles.image}
          accessible={false}
        />

        <View style={cardStyles.body}>
          <View style={cardStyles.titleRow}>
            <Text style={cardStyles.title} numberOfLines={2}>
              {recipe.title}
            </Text>
          </View>

          <View style={cardStyles.metaRow}>
            <View style={cardStyles.chip}>
              <Ionicons name="restaurant-outline" size={13} color={colors.sageText} />
              <Text style={cardStyles.chipText}>{categoryLabel(recipe.category)}</Text>
            </View>
          </View>
        </View>
      </Pressable>
      <View style={cardStyles.heartWrap}>{heartButton}</View>
    </View>
  );
}

const cardStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.lg,
    overflow: 'hidden',
    ...cardShadow,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  image: {
    width: '100%',
    height: 180,
    backgroundColor: colors.peach,
  },
  body: {
    padding: 15,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingRight: 56,
  },
  heartWrap: {
    position: 'absolute',
    right: 15,
    top: 195,
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    lineHeight: 24,
    paddingTop: 3,
  },
  heartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heartButtonActive: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primaryLight,
  },
  heartPressed: {
    transform: [{ scale: 0.9 }],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.sageLight,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  chipText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.sageText,
    marginLeft: 5,
  },
}));

const rowStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    padding: spacing.md,
    ...cardShadow,
  },
  cardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.98 }],
  },
  main: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: 88,
    height: 88,
    borderRadius: radius.md,
    backgroundColor: colors.peach,
  },
  body: {
    flex: 1,
    marginLeft: spacing.md,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    lineHeight: 22,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.sageLight,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: spacing.sm,
  },
  chipText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.sageText,
    marginLeft: 5,
  },
}));
