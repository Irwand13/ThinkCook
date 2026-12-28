import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardShadow, fonts, radius, spacing } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { UserRecipe, UserRecipeInput } from '../services/userRecipeService';

interface Props {
  visible: boolean;
  initial?: UserRecipe | null;
  onClose: () => void;
  onSubmit: (input: UserRecipeInput) => Promise<string>;
}

// Formulir yang sama untuk tambah dan edit resep pengguna.
export default function UserRecipeFormModal({ visible, initial, onClose, onSubmit }: Props) {
  const { theme, colors } = useTheme();
  const styles = stylesByTheme[theme];
  // Form di-remount lewat key dari pemanggil tiap dibuka, jadi state
  // awal langsung dari data resep yang diedit.
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [ingredients, setIngredients] = useState(initial?.ingredients ?? '');
  const [instructions, setInstructions] = useState(initial?.instructions ?? '');
  const [photo, setPhoto] = useState<string | null>(initial?.imageUrl ?? null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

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
    setBusy(true);
    try {
      const pesan = await onSubmit({
        title: title.trim(),
        category: category.trim() || 'Resep Saya',
        ingredients: ingredients.trim(),
        instructions: instructions.trim(),
        imageUrl: photo,
      });
      setStatus(pesan);
      onClose();
    } catch {
      setStatus('Resep gagal disimpan. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.modalHead}>
            <Text style={styles.title}>{initial ? 'Edit Resep' : 'Tambah Resep'}</Text>
            <Pressable onPress={onClose} accessibilityLabel="Tutup formulir">
              <Ionicons name="close" size={26} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.card}>
            <Text style={styles.label}>Judul resep</Text>
            <TextInput
              keyboardAppearance={theme}
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Contoh: Ayam Geprek Sambal Bawang"
              placeholderTextColor={colors.secondary}
            />
            <Text style={styles.label}>Kategori</Text>
            <TextInput
              keyboardAppearance={theme}
              style={styles.input}
              value={category}
              onChangeText={setCategory}
              placeholder="Contoh: Ayam"
              placeholderTextColor={colors.secondary}
            />
            <Text style={styles.label}>Bahan (satu bahan per baris)</Text>
            <TextInput
              keyboardAppearance={theme}
              style={[styles.input, styles.multiline]}
              value={ingredients}
              onChangeText={setIngredients}
              placeholder={'500 gram ayam\n5 siung bawang putih'}
              placeholderTextColor={colors.secondary}
              multiline
            />
            <Text style={styles.label}>Langkah memasak</Text>
            <TextInput
              keyboardAppearance={theme}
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
                <Ionicons name="image-outline" size={18} color={colors.primaryStrong} />
                <Text style={styles.photoButtonText}>Pilih foto dari galeri</Text>
              </Pressable>
            )}
            {status ? <Text style={styles.status}>{status}</Text> : null}
            <Pressable
              style={[styles.button, busy && { opacity: 0.7 }]}
              onPress={() => void simpan()}
              disabled={busy}
            >
              <Text style={styles.buttonText}>{initial ? 'Simpan perubahan' : 'Simpan resep'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const stylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 48,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.text,
    marginBottom: spacing.sm,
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
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  buttonText: {
    color: colors.onAccent,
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
    color: colors.primaryStrong,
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
    color: colors.primaryStrong,
    marginTop: 8,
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
}));
