import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { cardShadow, fonts, radius, spacing } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { categoryLabel } from '../services/ingredientTranslation';
import {
  addUserRecipe,
  getUserRecipes,
  UserRecipe,
  UserRecipeInput,
} from '../services/userRecipeService';
import UserRecipeFormModal from './UserRecipeFormModal';

// Segmen Berbagi di tab Koleksi: resep dari semua pengguna.
export default function BerbagiSection() {
  const { theme, colors } = useTheme();
  const styles = stylesByTheme[theme];
  const [recipes, setRecipes] = useState<UserRecipe[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [status, setStatus] = useState('');

  useFocusEffect(
    useCallback(() => {
      void getUserRecipes().then((r) => setRecipes(r.recipes));
    }, []),
  );

  const simpan = async (input: UserRecipeInput): Promise<string> => {
    const result = await addUserRecipe(input);
    setRecipes(result.recipes);
    const pesan = result.online
      ? 'Resepmu sudah terbit.'
      : 'Resep tersimpan di HP ini. Nanti terbit sendiri kalau sudah ada internet.';
    setStatus(pesan);
    return pesan;
  };

  const bagikan = async (recipe: UserRecipe) => {
    await Share.share({
      title: recipe.title,
      message:
        `${recipe.title} (${categoryLabel(recipe.category)})\n\n` +
        `Bahan:\n${recipe.ingredients}\n\n` +
        `Langkah:\n${recipe.instructions}\n\n` +
        'Dibagikan dari ThinkCook',
    });
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.description}>
        Tulis resep andalanmu, simpan, lalu bagikan ke teman lewat aplikasi lain.
      </Text>

      <Pressable style={styles.addButton} onPress={() => setFormOpen(true)}>
        <Ionicons name="add" size={20} color={colors.onAccent} />
        <Text style={styles.addButtonText}>Tambah Resep</Text>
      </Pressable>
      {status ? <Text style={styles.status}>{status}</Text> : null}

      <Text style={styles.sectionTitle}>Resep dari pengguna ({recipes.length})</Text>
      {recipes.length === 0 ? (
        <Text style={styles.description}>
          Belum ada resep dari pengguna. Ketuk Tambah Resep untuk mulai berbagi.
        </Text>
      ) : (
        recipes.map((recipe) => (
          <Pressable
            key={recipe.id}
            style={styles.recipeCard}
            onPress={() =>
              router.push({ pathname: '/berbagi/[id]', params: { id: recipe.id } })
            }
            accessibilityRole="button"
            accessibilityLabel={`Buka detail resep ${recipe.title}`}
          >
            {recipe.imageUrl ? (
              <Image source={{ uri: recipe.imageUrl }} style={styles.recipePhoto} />
            ) : null}
            <Text style={styles.recipeTitle}>{recipe.title}</Text>
            <Text style={styles.recipeMeta}>
              {categoryLabel(recipe.category)} · oleh {recipe.authorName}
              {recipe.mine ? ' (kamu)' : ''}
            </Text>
            <Text style={styles.recipeBody} numberOfLines={5}>
              {recipe.ingredients}
            </Text>
            <View style={styles.recipeActions}>
              <Pressable
                style={styles.shareButton}
                onPress={() => void bagikan(recipe)}
                accessibilityRole="button"
                accessibilityLabel={`Bagikan resep ${recipe.title}`}
              >
                <Ionicons name="share-social-outline" size={16} color={colors.onAccent} />
                <Text style={styles.shareButtonText}>Bagikan</Text>
              </Pressable>
              <Text style={styles.detailHint}>Ketuk kartu untuk detail</Text>
            </View>
          </Pressable>
        ))
      )}

      <UserRecipeFormModal
        key={formOpen ? 'tambah-buka' : 'tambah-tutup'}
        visible={formOpen}
        onClose={() => setFormOpen(false)}
        onSubmit={simpan}
      />
    </ScrollView>
  );
}

const stylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: 112,
  },
  description: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 14,
    minHeight: 52,
  },
  addButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  status: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: spacing.md,
    lineHeight: 17,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  recipeCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  recipePhoto: {
    width: '100%',
    height: 240,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  recipeTitle: {
    fontSize: 20,
    fontFamily: fonts.headingSemi,
    color: colors.text,
  },
  recipeMeta: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  recipeBody: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
  },
  recipeActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.md,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: spacing.md,
    minHeight: 44,
  },
  shareButtonText: {
    color: colors.onAccent,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  detailHint: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
  },
}));
