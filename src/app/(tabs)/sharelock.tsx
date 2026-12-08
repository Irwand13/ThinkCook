import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardShadow, colors, fonts, radius, spacing } from '../../constants/styles';

interface Lokasi {
  latitude: number;
  longitude: number;
  alamat: string | null;
}

// Tab Sharelock: ambil lokasi perangkat dengan expo-location
// (izin dulu, baru akses), tampilkan koordinat + alamat hasil
// reverse geocode, lalu bagikan tautan Google Maps-nya.
export default function SharelockScreen() {
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function ambilLokasi() {
    setLoading(true);
    setError(null);
    try {
      const izin = await Location.requestForegroundPermissionsAsync();
      if (izin.status !== 'granted') {
        setError('Izin lokasi ditolak. Aktifkan izin lokasi untuk ThinkCook di pengaturan HP.');
        return;
      }
      const posisi = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = posisi.coords;
      const hasil = await Location.reverseGeocodeAsync({ latitude, longitude });
      const tempat = hasil[0];
      const alamat = tempat
        ? [tempat.street, tempat.district, tempat.city, tempat.region, tempat.country]
            .filter(Boolean)
            .join(', ')
        : null;
      setLokasi({ latitude, longitude, alamat });
    } catch {
      setError('Gagal mengambil lokasi. Pastikan GPS menyala lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  async function bagikanLokasi() {
    if (!lokasi) return;
    const tautan = `https://www.google.com/maps?q=${lokasi.latitude},${lokasi.longitude}`;
    await Share.share({
      message: `Lokasiku sekarang${lokasi.alamat ? ` di ${lokasi.alamat}` : ''}: ${tautan}`,
    });
  }

  return (
    <SafeAreaView style={shareStyles.safe} edges={['top']}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={shareStyles.content}>
        <Text style={shareStyles.title}>Sharelock</Text>
        <Text style={shareStyles.subtitle}>
          Bagikan lokasimu sekarang ke teman atau keluarga, misalnya buat
          janjian belanja bahan masakan.
        </Text>

        <View style={shareStyles.card}>
          <View style={shareStyles.iconWrap}>
            <Ionicons name="location" size={34} color={colors.primaryDark} />
          </View>
          {lokasi ? (
            <>
              <Text style={shareStyles.alamat}>
                {lokasi.alamat ?? 'Alamat tidak diketahui'}
              </Text>
              <Text style={shareStyles.koordinat}>
                {lokasi.latitude.toFixed(6)}, {lokasi.longitude.toFixed(6)}
              </Text>
            </>
          ) : (
            <Text style={shareStyles.kosong}>
              {loading
                ? 'Mencari lokasimu...'
                : 'Tekan tombol di bawah untuk mengambil lokasi perangkat ini.'}
            </Text>
          )}
          {error ? <Text style={shareStyles.error}>{error}</Text> : null}
        </View>

        <Pressable
          style={({ pressed }) => [
            shareStyles.tombolUtama,
            pressed && shareStyles.tombolPressed,
            loading && shareStyles.tombolDisabled,
          ]}
          onPress={() => void ambilLokasi()}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="Ambil lokasiku"
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <Ionicons name="locate-outline" size={20} color={colors.white} />
              <Text style={shareStyles.tombolUtamaText}>
                {lokasi ? 'Perbarui Lokasi' : 'Ambil Lokasiku'}
              </Text>
            </>
          )}
        </Pressable>

        {lokasi ? (
          <Pressable
            style={({ pressed }) => [
              shareStyles.tombolBagikan,
              pressed && shareStyles.tombolPressed,
            ]}
            onPress={() => void bagikanLokasi()}
            accessibilityRole="button"
            accessibilityLabel="Bagikan lokasi"
          >
            <Ionicons name="share-social-outline" size={20} color={colors.primaryDark} />
            <Text style={shareStyles.tombolBagikanText}>Bagikan Lokasi</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const shareStyles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: 120,
  },
  title: {
    fontSize: 28,
    fontFamily: fonts.heading,
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    marginTop: 6,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    marginTop: spacing.xl,
    alignItems: 'center',
    ...cardShadow,
  },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  alamat: {
    fontSize: 16,
    fontFamily: fonts.bodySemi,
    color: colors.text,
    textAlign: 'center',
    lineHeight: 22,
  },
  koordinat: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: 6,
  },
  kosong: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  error: {
    fontSize: 13,
    fontFamily: fonts.body,
    color: colors.primaryDark,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: spacing.md,
  },
  tombolUtama: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primaryDark,
    borderRadius: radius.pill,
    paddingVertical: 14,
    marginTop: spacing.xl,
    minHeight: 52,
  },
  tombolUtamaText: {
    fontSize: 15,
    fontFamily: fonts.bodyBold,
    color: colors.white,
  },
  tombolBagikan: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primaryLight,
    borderRadius: radius.pill,
    paddingVertical: 14,
    marginTop: spacing.md,
    minHeight: 52,
  },
  tombolBagikanText: {
    fontSize: 15,
    fontFamily: fonts.bodyBold,
    color: colors.primaryDark,
  },
  tombolPressed: {
    opacity: 0.85,
  },
  tombolDisabled: {
    opacity: 0.6,
  },
});
