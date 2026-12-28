import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ErrorMessage from '../../components/ErrorMessage';
import { DetailSkeleton } from '../../components/Skeleton';
import { cardShadow, fonts, radius, spacing, type } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useResponsive } from '../../constants/responsive';
import { useRecipePhoto } from '../../hooks/useRecipePhoto';
import { getCookingProgress, saveCookingProgress } from '../../services/cookingProgressService';
import { isFavorite, toggleFavorite } from '../../services/favoriteService';
import { notifyFavoriteAdded } from '../../services/notificationService';
import {
  removeRecipePhoto,
  saveRecipePhoto,
} from '../../services/recipePhotoService';
import { categoryLabel } from '../../services/ingredientTranslation';
import { getRecipeById } from '../../services/recipeService';
import { shareRecipeBySms } from '../../services/shareService';
import { Recipe } from '../../types/recipe';

export default function RecipeDetailScreen() {
  const { theme, colors } = useTheme();
  const detailStyles = detailStylesByTheme[theme];
  const isFocused = useIsFocused();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { detailImageHeight, maxContentWidth } = useResponsive();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isFav, setIsFav] = useState(false);
  const [smsNote, setSmsNote] = useState<string | null>(null);

  // Foto custom resep ini (null bila belum pernah diganti).
  const { photoUri, hasCustomPhoto, refresh: refreshPhoto } = useRecipePhoto(
    recipe?.id ?? 0,
    recipe?.image ?? '',
  );
  const [galleryPreview, setGalleryPreview] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState<string | null>(null);

  // Kembali dari layar kamera: muat ulang foto custom bila ada.
  useFocusEffect(
    useCallback(() => {
      void refreshPhoto();
    }, [refreshPhoto]),
  );

  const handlePickFromGallery = async (): Promise<void> => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setPhotoNote(
        'Izin galeri ditolak — foto tidak bisa dipilih. Izinkan dari Pengaturan perangkat.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) {
      setGalleryPreview(result.assets[0].uri);
      setPhotoNote(null);
    }
  };

  const handleSaveGalleryPhoto = async (): Promise<void> => {
    if (!galleryPreview || !recipe) {
      return;
    }
    setPhotoBusy(true);
    try {
      await saveRecipePhoto(recipe.id, galleryPreview);
      setGalleryPreview(null);
      setPhotoNote('Foto resep disimpan di perangkatmu.');
      await refreshPhoto();
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePhoto = async (): Promise<void> => {
    if (!recipe) {
      return;
    }
    await removeRecipePhoto(recipe.id);
    setPhotoNote('Foto kembali ke foto bawaan resep.');
    await refreshPhoto();
  };

  const [checkedIngredients, setCheckedIngredients] = useState<number[]>([]);
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [cookingMode, setCookingMode] = useState(false);

  const loadRecipe = async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const data = await getRecipeById(Number(id));
      setRecipe(data);
      setIsFav(await isFavorite(data.id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat detail resep.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let aktif = true;

    (async () => {
      try {
        const data = await getRecipeById(Number(id));
        if (!aktif) {
          return;
        }
        setRecipe(data);
        setIsFav(await isFavorite(data.id));
        setCheckedIngredients(await getCookingProgress(data.id));
        setDoneSteps([]);
        setCookingMode(false);
        setError(null);
      } catch (err) {
        if (aktif) {
          setError(
            err instanceof Error ? err.message : 'Gagal memuat detail resep.',
          );
        }
      } finally {
        if (aktif) {
          setLoading(false);
        }
      }
    })();

    return () => {
      aktif = false;
    };
  }, [id]);

  const handleGoBack = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const handleToggleFavorite = async (): Promise<void> => {
    if (!recipe) {
      return;
    }
    const statusTerbaru = await toggleFavorite({
      id: recipe.id,
      title: recipe.title,
      category: recipe.category,
      image: recipe.image,
    });
    setIsFav(statusTerbaru);
    if (statusTerbaru) {
      void notifyFavoriteAdded(recipe.title);
    }
  };

  const handleShareSms = async (): Promise<void> => {
    if (!recipe) {
      return;
    }
    const result = await shareRecipeBySms(recipe);
    if (result === 'unavailable') {
      setSmsNote('SMS tidak tersedia di perangkat ini.');
    } else if (result === 'cancelled') {
      setSmsNote(null);
    } else {
      setSmsNote('Aplikasi SMS dibuka — tinggal pilih penerima dan kirim.');
    }
  };

  const toggleIngredient = (index: number): void => {
    const next = checkedIngredients.includes(index)
      ? checkedIngredients.filter((i) => i !== index)
      : [...checkedIngredients, index];
    setCheckedIngredients(next);
    if (recipe) void saveCookingProgress(recipe.id, next);
  };

  const toggleStep = (index: number): void => {
    setDoneSteps((prev) =>
      prev.includes(index)
        ? prev.filter((i) => i !== index)
        : [...prev, index],
    );
  };

  if (loading) {
    return (
      <View style={detailStyles.statusContainer}>
        <DetailSkeleton />
      </View>
    );
  }

  if (error || !recipe) {
    return (
      <View style={detailStyles.statusContainer}>
        <ErrorMessage
          message={error ?? 'Resep tidak ditemukan'}
          onRetry={loadRecipe}
        />
        <Pressable style={detailStyles.backButton} onPress={handleGoBack}>
          <Ionicons name="arrow-back" size={18} color={colors.onAccent} />
          <Text style={detailStyles.backButtonText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  // instruksi dari API masih satu teks panjang, pecah per baris di sini
  const steps = recipe.instructions
    .split(/\r?\n+/)
    .map((step) => step.replace(/^\s*(STEP\s*)?\d+[.)]?\s*/i, '').trim())
    .filter((step) => step.length > 3 && !/^step\s*\d+$/i.test(step));

  const ingredientPct =
    recipe.ingredients.length === 0
      ? 0
      : Math.round(
          (checkedIngredients.length / recipe.ingredients.length) * 100,
        );
  const stepPct =
    steps.length === 0
      ? 0
      : Math.round((doneSteps.length / steps.length) * 100);

  return (
    <ScrollView
      style={detailStyles.container}
      showsVerticalScrollIndicator={false}
    >
      {isFocused && <StatusBar style="light" />}
      <Image
        source={{ uri: photoUri }}
        style={[detailStyles.image, { height: detailImageHeight }]}
        accessible={false}
      />

      <View style={[detailStyles.overlayBar, { top: insets.top + 12 }]}>
        <Pressable
          style={({ pressed }) => [
            detailStyles.overlayButton,
            pressed && detailStyles.overlayPressed,
          ]}
          onPress={handleGoBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          style={({ pressed }) => [
            detailStyles.overlayButton,
            pressed && detailStyles.overlayPressed,
          ]}
          onPress={handleToggleFavorite}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={
            isFav ? 'Hapus dari favorit' : 'Simpan ke favorit'
          }
        >
          <Ionicons
            name={isFav ? 'heart' : 'heart-outline'}
            size={22}
            color={colors.primary}
          />
        </Pressable>
      </View>

      <View
        style={[
          detailStyles.content,
          { maxWidth: maxContentWidth, width: '100%', alignSelf: 'center' },
        ]}
      >
        <Text style={detailStyles.title}>{recipe.title}</Text>

        <View style={detailStyles.chipRow}>
          <View style={detailStyles.chipPrimary}>
            <Text style={detailStyles.chipPrimaryText}>{categoryLabel(recipe.category)}</Text>
          </View>
          <View style={detailStyles.chipSage}>
            <Text style={detailStyles.chipSageText}>{recipe.area}</Text>
          </View>
          {recipe.tags.map((tag) => (
            <View key={tag} style={detailStyles.chipOutline}>
              <Text style={detailStyles.chipOutlineText}>{tag}</Text>
            </View>
          ))}
        </View>

        <Text style={detailStyles.sectionTitle}>Foto Masakan</Text>
        <Text style={detailStyles.sectionHint}>
          {hasCustomPhoto
            ? 'Foto ini hasil jepretanmu, tersimpan di perangkat.'
            : 'Foto di atas masih foto bawaan — ganti dengan hasil masakanmu.'}
        </Text>
        {galleryPreview ? (
          <View style={detailStyles.photoPreviewCard}>
            <Image
              source={{ uri: galleryPreview }}
              style={detailStyles.photoPreview}
              accessible={false}
            />
            <View style={detailStyles.photoButtons}>
              <Pressable
                style={({ pressed }) => [
                  detailStyles.photoButtonPrimary,
                  pressed && detailStyles.buttonPressed,
                  photoBusy && detailStyles.buttonBusy,
                ]}
                onPress={() => void handleSaveGalleryPhoto()}
                disabled={photoBusy}
                accessibilityRole="button"
                accessibilityLabel="Simpan foto dari galeri"
              >
                <Ionicons name="checkmark" size={19} color={colors.onAccent} />
                <Text style={detailStyles.photoButtonPrimaryText}>
                  {photoBusy ? 'Menyimpan...' : 'Simpan Foto'}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  detailStyles.photoButtonOutline,
                  pressed && detailStyles.buttonPressed,
                ]}
                onPress={() => setGalleryPreview(null)}
                accessibilityRole="button"
                accessibilityLabel="Batal pilih foto"
              >
                <Text style={detailStyles.photoButtonOutlineText}>Batal</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={detailStyles.photoButtons}>
            <Pressable
              style={({ pressed }) => [
                detailStyles.photoButtonPrimary,
                pressed && detailStyles.buttonPressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/camera',
                  params: { recipeId: String(recipe.id) },
                })
              }
              accessibilityRole="button"
              accessibilityLabel="Ambil foto dengan kamera"
            >
              <Ionicons name="camera" size={19} color={colors.onAccent} />
              <Text style={detailStyles.photoButtonPrimaryText}>
                Ambil Foto
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                detailStyles.photoButtonOutline,
                pressed && detailStyles.buttonPressed,
              ]}
              onPress={() => void handlePickFromGallery()}
              accessibilityRole="button"
              accessibilityLabel="Pilih foto dari galeri"
            >
              <Ionicons
                name="images-outline"
                size={19}
                color={colors.primaryStrong}
              />
              <Text style={detailStyles.photoButtonOutlineText}>
                Pilih dari Galeri
              </Text>
            </Pressable>
            {hasCustomPhoto ? (
              <Pressable
                style={({ pressed }) => [
                  detailStyles.photoButtonOutline,
                  pressed && detailStyles.buttonPressed,
                ]}
                onPress={() => void handleRemovePhoto()}
                accessibilityRole="button"
                accessibilityLabel="Hapus foto custom"
              >
                <Ionicons
                  name="trash-outline"
                  size={19}
                  color={colors.primaryStrong}
                />
                <Text style={detailStyles.photoButtonOutlineText}>
                  Hapus Foto
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
        {photoNote ? (
          <Text style={detailStyles.photoNote}>{photoNote}</Text>
        ) : null}

        <Text style={detailStyles.sectionTitle}>Bahan-bahan</Text>
        <Text style={detailStyles.sectionHint}>
          Ketuk bahan untuk menandai yang sudah kamu siapkan.
        </Text>
        <View style={detailStyles.listCard}>
          <View style={detailStyles.progressBlock}>
            <View style={detailStyles.progressLabelRow}>
              <Text style={detailStyles.progressLabel}>
                {checkedIngredients.length} dari {recipe.ingredients.length} bahan siap
              </Text>
              <Text style={detailStyles.progressLabel}>{ingredientPct}%</Text>
            </View>
            <View
              style={detailStyles.progressTrack}
              accessibilityRole="progressbar"
              accessibilityLabel="Bahan siap"
              accessibilityValue={{ min: 0, max: 100, now: ingredientPct }}
            >
              <View
                style={[
                  detailStyles.progressFill,
                  { width: `${ingredientPct}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
          </View>
          {recipe.ingredients.map((ingredient, index) => {
            const checked = checkedIngredients.includes(index);
            return (
              <Pressable
                key={`${ingredient.name}-${index}`}
                style={({ pressed }) => [
                  detailStyles.ingredientRow,
                  index < recipe.ingredients.length - 1 &&
                    detailStyles.rowDivider,
                  pressed && detailStyles.rowPressed,
                ]}
                onPress={() => toggleIngredient(index)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked }}
                accessibilityLabel={`Bahan ${ingredient.name}, ${ingredient.measure}, ${checked ? 'sudah disiapkan' : 'belum disiapkan'}`}
              >
                <Ionicons
                  name={checked ? 'checkmark-circle' : 'ellipse-outline'}
                  size={24}
                  color={checked ? colors.primaryStrong : colors.secondary}
                />
                <Text
                  style={[
                    detailStyles.ingredientName,
                    checked && detailStyles.textDone,
                  ]}
                >
                  {ingredient.name}
                </Text>
                <Text style={detailStyles.ingredientMeasure}>
                  {ingredient.measure}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [
            detailStyles.cookButton,
            cookingMode && detailStyles.cookButtonActive,
            pressed && detailStyles.buttonPressed,
          ]}
          onPress={() => setCookingMode((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={
            cookingMode ? 'Selesai Memasak' : 'Mulai Mode Masak'
          }
        >
          <Ionicons
            name={cookingMode ? 'checkmark' : 'flame'}
            size={19}
            color={colors.onAccent}
          />
          <Text style={detailStyles.cookButtonText}>
            {cookingMode ? 'Selesai Memasak' : 'Mulai Mode Masak'}
          </Text>
        </Pressable>

        <View style={detailStyles.sectionHeaderRow}>
          <Text style={detailStyles.sectionTitle}>Cara Membuat</Text>
          <Text style={detailStyles.progressText}>
            {doneSteps.length}/{steps.length} langkah selesai
          </Text>
        </View>
        <View
          style={[detailStyles.progressTrack, detailStyles.stepsTrack]}
          accessibilityRole="progressbar"
          accessibilityLabel="Langkah selesai"
          accessibilityValue={{ min: 0, max: 100, now: stepPct }}
        >
          <View
            style={[
              detailStyles.progressFill,
              { width: `${stepPct}%`, backgroundColor: colors.sage },
            ]}
          />
        </View>

        {cookingMode && (
          <View style={detailStyles.cookingBanner}>
            <Ionicons name="flame-outline" size={19} color={colors.sageText} />
            <Text style={detailStyles.cookingBannerText}>
              Mode masak aktif — tandai langkah yang sudah selesai.
            </Text>
          </View>
        )}

        {steps.map((step, index) => {
          const done = doneSteps.includes(index);
          return (
            <Pressable
              key={index}
              style={({ pressed }) => [
                detailStyles.stepRow,
                pressed && detailStyles.rowPressed,
              ]}
              onPress={() => toggleStep(index)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`Langkah ${index + 1}${done ? ', selesai' : ''}: ${step}`}
            >
              <View
                style={[
                  detailStyles.stepNumber,
                  done && detailStyles.stepNumberDone,
                ]}
              >
                {done ? (
                  <Ionicons name="checkmark" size={15} color={colors.onAccent} />
                ) : (
                  <Text style={detailStyles.stepNumberText}>{index + 1}</Text>
                )}
              </View>
              <Text
                style={[
                  detailStyles.stepText,
                  done && detailStyles.textDone,
                ]}
              >
                {step}
              </Text>
            </Pressable>
          );
        })}

        {recipe.youtube ? (
          <Pressable
            style={({ pressed }) => [
              detailStyles.youtubeButton,
              pressed && detailStyles.buttonPressed,
            ]}
            onPress={() => {
              if (recipe.youtube) {
                Linking.openURL(recipe.youtube);
              }
            }}
            accessibilityRole="button"
            accessibilityLabel="Tonton di YouTube"
          >
            <Ionicons name="logo-youtube" size={20} color={colors.primaryStrong} />
            <Text style={detailStyles.youtubeText}>Tonton di YouTube</Text>
          </Pressable>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            detailStyles.youtubeButton,
            pressed && detailStyles.buttonPressed,
          ]}
          onPress={() => void handleShareSms()}
          accessibilityRole="button"
          accessibilityLabel="Bagikan resep ini via SMS"
        >
          <Ionicons name="chatbox-outline" size={20} color={colors.primaryStrong} />
          <Text style={detailStyles.youtubeText}>Bagikan via SMS</Text>
        </Pressable>
        {smsNote ? (
          <Text style={detailStyles.smsNote}>{smsNote}</Text>
        ) : null}

        <Pressable
          style={({ pressed }) => [
            detailStyles.backButtonGhost,
            pressed && detailStyles.buttonPressed,
          ]}
          onPress={handleGoBack}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={18} color={colors.primaryStrong} />
          <Text style={detailStyles.backButtonGhostText}>Kembali</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const detailStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  statusContainer: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: 300,
    backgroundColor: colors.peach,
  },
  overlayBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  overlayButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  overlayPressed: {
    transform: [{ scale: 0.92 }],
  },
  content: {
    padding: spacing.xl,
  },
  title: {
    ...type.display,
    color: colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing.md,
  },
  chipPrimary: {
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipPrimaryText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.onAccent,
  },
  chipSage: {
    backgroundColor: colors.sage,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipSageText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.onAccent,
  },
  chipOutline: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  chipOutlineText: {
    fontSize: 12,
    fontFamily: fonts.bodySemi,
    color: colors.secondary,
  },
  sectionTitle: {
    ...type.section,
    color: colors.text,
    marginTop: 22,
    marginBottom: 6,
  },
  sectionHint: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginBottom: 10,
  },
  photoButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoButtonPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 8,
  },
  photoButtonPrimaryText: {
    color: colors.onAccent,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  photoButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 8,
  },
  photoButtonOutlineText: {
    color: colors.primaryStrong,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  photoPreviewCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...cardShadow,
  },
  photoPreview: {
    width: '100%',
    height: 220,
    backgroundColor: colors.peach,
  },
  photoNote: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.sageText,
    marginTop: spacing.sm,
    lineHeight: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.sageText,
  },
  progressBlock: {
    paddingTop: 14,
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.text,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  stepsTrack: {
    marginTop: 2,
    marginBottom: 14,
  },
  listCard: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    ...cardShadow,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowPressed: {
    opacity: 0.7,
  },
  ingredientName: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.text,
    marginLeft: 10,
  },
  ingredientMeasure: {
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.secondary,
    marginLeft: 10,
  },
  textDone: {
    color: colors.secondary,
    textDecorationLine: 'line-through',
    opacity: 0.65,
  },
  cookingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.sageLight,
    borderRadius: radius.md,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  cookingBannerText: {
    flex: 1,
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.sageText,
    marginLeft: 8,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  stepNumber: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 1,
  },
  stepNumberDone: {
    backgroundColor: colors.sage,
  },
  stepNumberText: {
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    color: colors.onAccent,
  },
  stepText: {
    flex: 1,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.text,
    lineHeight: 22,
  },
  cookButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 15,
    marginTop: 14,
  },
  cookButtonActive: {
    backgroundColor: colors.sage,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  buttonBusy: {
    opacity: 0.6,
  },
  cookButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    marginLeft: 8,
  },
  youtubeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 13,
    marginTop: 12,
  },
  youtubeText: {
    color: colors.primaryStrong,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
    marginLeft: 8,
  },
  smsNote: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 17,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryStrong,
    paddingVertical: 14,
    borderRadius: radius.lg,
    marginTop: 22,
    marginBottom: 30,
  },
  backButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    marginLeft: 8,
  },
  // Tombol kembali di bawah konten: outline, bukan isi kedua. Satu layar
  // satu tombol utama — di Detail itu "Mulai Mode Masak".
  backButtonGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    paddingVertical: 14,
    borderRadius: radius.lg,
    marginTop: 22,
    marginBottom: 30,
  },
  backButtonGhostText: {
    color: colors.primaryStrong,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    marginLeft: 8,
  },
}));
