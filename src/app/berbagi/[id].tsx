import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import UserRecipeFormModal from '../../components/UserRecipeFormModal';
import { cardShadow, fonts, radius, spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { categoryLabel } from '../../services/ingredientTranslation';
import {
  getUserRecipeById,
  removeUserRecipe,
  updateUserRecipe,
  UserRecipe,
  UserRecipeInput,
} from '../../services/userRecipeService';

// Detail resep pengguna: bahan dan langkah penuh. Edit dan hapus
// hanya muncul untuk resep milik sendiri.
export default function BerbagiDetailScreen() {
  const { theme, colors } = useTheme();
  const styles = stylesByTheme[theme];
  const { id } = useLocalSearchParams<{ id: string }>();
  const [recipe, setRecipe] = useState<UserRecipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [status, setStatus] = useState('');

  useFocusEffect(
    useCallback(() => {
      let aktif = true;
      if (id) {
        void getUserRecipeById(id).then((data) => {
          if (aktif) {
            setRecipe(data);
            setLoading(false);
          }
        });
      } else {
        setLoading(false);
      }
      return () => {
        aktif = false;
      };
    }, [id]),
  );

  const simpanEdit = async (input: UserRecipeInput): Promise<string> => {
    if (!recipe) return '';
    const result = await updateUserRecipe(recipe.id, input);
    if (result.recipe) setRecipe(result.recipe);
    const pesan = result.online
      ? 'Perubahan tersimpan.'
      : 'Perubahan tersimpan di HP ini. Edit online butuh policy update di Supabase.';
    setStatus(pesan);
    return pesan;
  };

  const hapus = async () => {
    if (!recipe) return;
    await removeUserRecipe(recipe.id);
    setConfirmDelete(false);
    router.back();
  };

  const bagikan = async () => {
    if (!recipe) return;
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
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <View style={styles.head}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={styles.headTitle}>Detail Resep</Text>
        <View style={{ width: 24 }} />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 48 }} />
      ) : !recipe ? (
        <Text style={styles.description}>Resep tidak ditemukan.</Text>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          {recipe.imageUrl ? (
            <Image source={{ uri: recipe.imageUrl }} style={styles.photo} />
          ) : null}
          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.meta}>
            {categoryLabel(recipe.category)} · oleh {recipe.authorName}
            {recipe.mine ? ' (kamu)' : ''}
          </Text>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Bahan</Text>
            <Text style={styles.body}>{recipe.ingredients}</Text>
            <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>
              Langkah memasak
            </Text>
            <Text style={styles.body}>{recipe.instructions}</Text>
          </View>

          {status ? <Text style={styles.status}>{status}</Text> : null}

          <View style={styles.actions}>
            <Pressable style={styles.shareButton} onPress={() => void bagikan()}>
              <Ionicons name="share-social-outline" size={16} color={colors.onAccent} />
              <Text style={styles.shareButtonText}>Bagikan</Text>
            </Pressable>
            {recipe.mine ? (
              <>
                <Pressable style={styles.outlineButton} onPress={() => setEditOpen(true)}>
                  <Ionicons name="create-outline" size={16} color={colors.primaryStrong} />
                  <Text style={styles.outlineButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.outlineButton}
                  onPress={() => setConfirmDelete(true)}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.primaryStrong} />
                  <Text style={styles.outlineButtonText}>Hapus</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </ScrollView>
      )}

      <UserRecipeFormModal
        key={editOpen ? `edit-${recipe?.id}` : 'edit-tutup'}
        visible={editOpen}
        initial={recipe}
        onClose={() => setEditOpen(false)}
        onSubmit={simpanEdit}
      />

      <Modal
        visible={confirmDelete}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmDelete(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Hapus resep ini?</Text>
            <Text style={styles.description}>
              “{recipe?.title}” akan dihapus dan tidak bisa dikembalikan.
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                style={styles.outlineButton}
                onPress={() => setConfirmDelete(false)}
              >
                <Text style={styles.outlineButtonText}>Batal</Text>
              </Pressable>
              <Pressable style={styles.deleteButton} onPress={() => void hapus()}>
                <Text style={styles.shareButtonText}>Ya, hapus</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const stylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  headTitle: {
    fontSize: 16,
    fontFamily: fonts.headingSemi,
    color: colors.text,
  },
  content: {
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  photo: {
    width: '100%',
    height: 260,
    borderRadius: radius.xl,
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.text,
  },
  meta: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: spacing.lg,
  },
  description: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    paddingHorizontal: 20,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...cardShadow,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  body: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 21,
  },
  status: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: spacing.md,
    lineHeight: 17,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.lg,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  shareButtonText: {
    color: colors.onAccent,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: spacing.md,
    marginBottom: spacing.sm,
    minHeight: 44,
  },
  outlineButtonText: {
    color: colors.primaryStrong,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    ...cardShadow,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: spacing.lg,
  },
}));
