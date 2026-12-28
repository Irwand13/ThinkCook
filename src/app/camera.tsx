import { Ionicons } from '@expo/vector-icons';
import {
  CameraType,
  CameraView,
  useCameraPermissions,
} from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cardShadow, fonts, radius, spacing } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { saveRecipePhoto } from '../services/recipePhotoService';

export default function CameraScreen() {
  const { theme, colors } = useTheme();
  const cameraStyles = cameraStylesByTheme[theme];
  const { recipeId } = useLocalSearchParams<{ recipeId: string }>();
  const insets = useSafeAreaInsets();
  const cameraRef = useRef<CameraView>(null);

  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleGoBack = (): void => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const toggleFacing = (): void => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const takePicture = async (): Promise<void> => {
    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 0.8,
      });
      if (photo) {
        setCapturedUri(photo.uri);
      }
    } catch {
      Alert.alert('Gagal memotret', 'Coba lagi ya.');
    }
  };

  const savePicture = async (): Promise<void> => {
    if (!capturedUri || !recipeId) {
      return;
    }
    setSaving(true);
    try {
      await saveRecipePhoto(Number(recipeId), capturedUri);
      router.back();
    } catch {
      Alert.alert('Gagal menyimpan foto', 'Coba lagi ya.');
    } finally {
      setSaving(false);
    }
  };

  if (!recipeId) {
    return (
      <View style={cameraStyles.statusContainer}>
        <Text style={cameraStyles.message}>Resep tidak ditemukan.</Text>
        <Pressable
          style={cameraStyles.primaryButton}
          onPress={handleGoBack}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Text style={cameraStyles.primaryButtonText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  if (!permission) {
    return <View style={cameraStyles.container} />;
  }

  if (!permission.granted) {
    return (
      <View style={cameraStyles.statusContainer}>
        <Text style={cameraStyles.message}>
          ThinkCook butuh izin kamera untuk memotret masakanmu.
        </Text>
        <Pressable
          style={cameraStyles.primaryButton}
          onPress={requestPermission}
          accessibilityRole="button"
          accessibilityLabel="Izinkan kamera"
        >
          <Text style={cameraStyles.primaryButtonText}>Izinkan Kamera</Text>
        </Pressable>
      </View>
    );
  }

  // Preview hasil jepretan: simpan atau ulangi.
  if (capturedUri) {
    return (
      <View style={cameraStyles.container}>
        <Image
          source={{ uri: capturedUri }}
          style={cameraStyles.preview}
          accessible={false}
        />
        <View style={cameraStyles.previewActions}>
          <Pressable
            style={[cameraStyles.primaryButton, saving && cameraStyles.buttonBusy]}
            onPress={() => void savePicture()}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel="Simpan foto"
          >
            <Text style={cameraStyles.primaryButtonText}>
              {saving ? 'Menyimpan...' : 'Simpan Foto'}
            </Text>
          </Pressable>
          <Pressable
            style={cameraStyles.ghostButton}
            onPress={() => setCapturedUri(null)}
            accessibilityRole="button"
            accessibilityLabel="Foto ulang"
          >
            <Text style={cameraStyles.ghostButtonText}>Foto Ulang</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={cameraStyles.container}>
      <CameraView
        ref={cameraRef}
        style={cameraStyles.camera}
        facing={facing}
      />
      <View
        style={[cameraStyles.topBar, { top: insets.top + 12 }]}
      >
        <Pressable
          style={cameraStyles.roundButton}
          onPress={handleGoBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Pressable
          style={cameraStyles.roundButton}
          onPress={toggleFacing}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Ganti kamera depan atau belakang"
        >
          <Ionicons
            name="camera-reverse-outline"
            size={22}
            color={colors.text}
          />
        </Pressable>
      </View>
      <View style={cameraStyles.shutterRow}>
        <Pressable
          style={cameraStyles.shutterButton}
          onPress={() => void takePicture()}
          accessibilityRole="button"
          accessibilityLabel="Ambil foto"
        >
          <View style={cameraStyles.shutterInner} />
        </Pressable>
      </View>
    </View>
  );
}

const cameraStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  statusContainer: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  message: {
    fontSize: 16,
    fontFamily: fonts.body,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 23,
  },
  camera: {
    flex: 1,
  },
  preview: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.photoBackdrop,
  },
  previewActions: {
    padding: spacing.xl,
    gap: 12,
  },
  topBar: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  roundButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  shutterRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 48,
    alignItems: 'center',
  },
  shutterButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primaryStrong,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 15,
  },
  buttonBusy: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: colors.onAccent,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
  ghostButton: {
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 14,
  },
  ghostButtonText: {
    color: colors.primaryStrong,
    fontSize: 16,
    fontFamily: fonts.bodyBold,
  },
}));
