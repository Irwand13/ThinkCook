import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardShadow, colors, fonts, radius, spacing } from '../../constants/styles';
import {
  addUserRecipe,
  getUserRecipes,
  removeUserRecipe,
  UserRecipe,
} from '../../services/userRecipeService';

// Tab Berbagi: user menulis resepnya sendiri, tersimpan di perangkat,
// lalu bisa dibagikan ke aplikasi lain lewat share sheet bawaan HP.
export default function BerbagiScreen() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [recipes, setRecipes] = useState<UserRecipe[]>([]);
  const [photo, setPhoto] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [status, setStatus] = useState('');
  const [, setOnline] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void getUserRecipes().then((r) => { setRecipes(r.recipes); setOnline(r.online); });
    }, []),
  );

  const pilihFoto = async () => {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) {
      setStatus('Izin galeri belum diberikan.');
      return;
    }
    const hasil = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.3,
      base64: true,
    });
    const aset = hasil.assets?.[0];
    if (!hasil.canceled && aset?.base64) {
      setPhoto(`data:image/jpeg;base64,${aset.base64}`);
    }
  };

  const simpan = async () => {
    if (!title.trim() || !ingredients.trim() || !instructions.trim()) {
      setStatus('Judul, bahan, dan langkah wajib diisi.');
      return;
    }
    const result = await addUserRecipe({
      title: title.trim(),
      category: category.trim() || 'Resep Saya',
      ingredients: ingredients.trim(),
      instructions: instructions.trim(),
      imageUrl: photo,
    });
    setRecipes(result.recipes);
    setOnline(result.online);
    setTitle('');
    setCategory('');
    setIngredients('');
    setInstructions('');
    setPhoto(null);
    setStatus(result.online ? 'Resepmu sudah terbit.' : 'Resep tersimpan di HP ini. Nanti terbit sendiri kalau sudah ada internet.');
    setFormOpen(false);
  };

  const bagikan = async (recipe: UserRecipe) => {
    await Share.share({
      title: recipe.title,
      message:
        `${recipe.title} (${recipe.category})\n\n` +
        `Bahan:\n${recipe.ingredients}\n\n` +
        `Langkah:\n${recipe.instructions}\n\n` +
        'Dibagikan dari ThinkCook',
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <StatusBar style="dark" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Berbagi Resep</Text>
        <Text style={styles.description}>
          Tulis resep andalanmu, simpan, lalu bagikan ke teman lewat aplikasi
          lain.
        </Text>

        <Pressable style={styles.addButton} onPress={() => setFormOpen(true)}>
          <Ionicons name="add" size={20} color={colors.white} />
          <Text style={styles.addButtonText}>Tambah Resep</Text>
        </Pressable>
        {status ? <Text style={styles.status}>{status}</Text> : null}

        <Text style={styles.sectionTitle}>Resep dari pengguna ({recipes.length})</Text>
        {recipes.length === 0 ? (
          <Text style={styles.description}>
            Belum ada resep dari pengguna. Isi formulir di atas untuk mulai berbagi.
          </Text>
        ) : (
          recipes.map((recipe) => (
            <View key={recipe.id} style={styles.recipeCard}>
              {recipe.imageUrl ? (
                <Image source={{ uri: recipe.imageUrl }} style={styles.recipePhoto} />
              ) : null}
              <Text style={styles.recipeTitle}>{recipe.title}</Text>
              <Text style={styles.recipeMeta}>{recipe.category} · oleh {recipe.authorName}{recipe.mine ? ' (kamu)' : ''}</Text>
              <Text style={styles.recipeBody} numberOfLines={5}>
                {recipe.ingredients}
              </Text>
              <View style={styles.recipeActions}>
                <Pressable
                  style={styles.shareButton}
                  onPress={() => void bagikan(recipe)}
                >
                  <Ionicons name="share-social-outline" size={16} color={colors.white} />
                  <Text style={styles.shareButtonText}>Bagikan</Text>
                </Pressable>
                {recipe.mine ? (
                <Pressable
                  style={styles.deleteButton}
                  onPress={() => void removeUserRecipe(recipe.id).then((r) => setRecipes(r.recipes))}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.primaryDark} />
                  <Text style={styles.deleteButtonText}>Hapus</Text>
                </Pressable>
                ) : null}
              </View>
            </View>
          ))
        )}
      </ScrollView>
      <Modal visible={formOpen} animationType="slide" onRequestClose={() => setFormOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.modalHead}>
              <Text style={styles.title}>Tambah Resep</Text>
              <Pressable onPress={() => setFormOpen(false)} accessibilityLabel="Tutup formulir">
                <Ionicons name="close" size={26} color={colors.text} />
              </Pressable>
            </View>
        <View style={styles.card}>
          <Text style={styles.label}>Judul resep</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Contoh: Ayam Geprek Sambal Bawang"
            placeholderTextColor={colors.secondary}
          />
          <Text style={styles.label}>Kategori</Text>
          <TextInput
            style={styles.input}
            value={category}
            onChangeText={setCategory}
            placeholder="Contoh: Ayam"
            placeholderTextColor={colors.secondary}
          />
          <Text style={styles.label}>Bahan (satu bahan per baris)</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={ingredients}
            onChangeText={setIngredients}
            placeholder={'500 gram ayam\n5 siung bawang putih'}
            placeholderTextColor={colors.secondary}
            multiline
          />
          <Text style={styles.label}>Langkah memasak</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={instructions}
            onChangeText={setInstructions}
            placeholder="1. Marinasi ayam..."
            placeholderTextColor={colors.secondary}
            multiline
          />
          <Text style={styles.label}>Foto masakan</Text>
          {photo ? (
            <View>
              <Image source={{ uri: photo }} style={styles.photoPreview} />
              <Pressable onPress={() => setPhoto(null)}>
                <Text style={styles.removePhoto}>Hapus foto</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable style={styles.photoButton} onPress={() => void pilihFoto()}>
              <Ionicons name="image-outline" size={18} color={colors.primaryDark} />
              <Text style={styles.photoButtonText}>Pilih foto dari galeri</Text>
            </Pressable>
          )}
          <Pressable style={styles.button} onPress={() => void simpan()}>
            <Text style={styles.buttonText}>Simpan resep</Text>
          </Pressable>
        </View>

          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 112,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  description: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    ...cardShadow,
  },
  label: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.text,
    marginBottom: 6,
    marginTop: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.text,
    backgroundColor: colors.background,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    paddingVertical: 14,
    backgroundColor: colors.background,
  },
  photoButtonText: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.primaryDark,
    marginLeft: 8,
  },
  photoPreview: {
    width: '100%',
    height: 180,
    borderRadius: radius.md,
  },
  removePhoto: {
    fontSize: 13,
    fontFamily: fonts.bodySemi,
    color: colors.primaryDark,
    marginTop: 8,
  },
  recipePhoto: {
    width: '100%',
    height: 240,
    borderRadius: radius.md,
    marginBottom: spacing.md,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 14,
    minHeight: 52,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    marginTop: spacing.md,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginRight: spacing.md,
  },
  shareButtonText: {
    color: colors.white,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.primaryDark,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  deleteButtonText: {
    color: colors.primaryDark,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
    marginLeft: 6,
  },
});
