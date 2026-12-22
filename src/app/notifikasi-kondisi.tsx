import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardShadow, colors, fonts, radius, spacing } from '../constants/styles';
import { getFavorites } from '../services/favoriteService';
import { syncFavoritKosongNotification } from '../services/notificationService';

// Halaman latihan live code: notifikasi berbasis kondisi data.
// Kondisinya daftar favorit kosong. Saat kondisi terpenuhi notifikasi
// muncul, saat sudah ada favorit notifikasi hilang sendiri.
export default function NotifikasiKondisiScreen() {
  const [jumlahFavorit, setJumlahFavorit] = useState<number | null>(null);
  const [status, setStatus] = useState('');

  const cekKondisi = useCallback(async () => {
    const favorites = await getFavorites();
    setJumlahFavorit(favorites.length);
    const hasil = await syncFavoritKosongNotification(favorites.length);
    if (hasil === 'muncul') {
      setStatus('Kondisi terpenuhi: notifikasi "Belum ada resep favorit" ditampilkan.');
    } else if (hasil === 'hilang') {
      setStatus('Kondisi tidak berlaku: notifikasi dihilangkan.');
    } else {
      setStatus('Notifikasi gagal. Cek izin notifikasi di pengaturan HP.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void cekKondisi();
    }, [cekKondisi]),
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <StatusBar style="dark" />
      <View style={styles.content}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
          <Text style={styles.backText}>Kembali</Text>
        </Pressable>

        <Text style={styles.title}>Notifikasi Kondisi Data</Text>
        <Text style={styles.description}>
          Notifikasi lokal muncul otomatis saat daftar favorit kosong, dan
          hilang sendiri saat sudah ada resep favorit. Identifier-nya tetap,
          jadi notifikasi tidak dobel. Ketuk notifikasinya untuk membuka
          halaman Favorit lewat data payload.
        </Text>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Jumlah resep favorit saat ini</Text>
          <Text style={styles.cardValue}>
            {jumlahFavorit === null ? '…' : jumlahFavorit}
          </Text>
          <Text style={styles.cardSubtext}>
            {jumlahFavorit === 0
              ? 'Kondisi terpenuhi, notifikasi tampil di tray.'
              : 'Kondisi tidak terpenuhi, tidak ada notifikasi kondisi.'}
          </Text>
        </View>

        <Pressable style={styles.button} onPress={() => void cekKondisi()}>
          <Text style={styles.buttonText}>Cek kondisi sekarang</Text>
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push('/(tabs)/favorite')}
        >
          <Text style={styles.secondaryButtonText}>Buka halaman Favorit</Text>
        </Pressable>

        {status ? <Text style={styles.status}>{status}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  backText: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.text,
    marginLeft: 6,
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
    marginBottom: spacing.lg,
    ...cardShadow,
  },
  cardLabel: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.text,
  },
  cardValue: {
    fontSize: 40,
    fontFamily: fonts.heading,
    color: colors.primary,
    marginVertical: spacing.sm,
  },
  cardSubtext: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
  },
  buttonText: {
    color: colors.white,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: colors.primaryDark,
    borderRadius: radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    minHeight: 48,
    justifyContent: 'center',
    marginTop: spacing.md,
    backgroundColor: colors.card,
  },
  secondaryButtonText: {
    color: colors.primaryDark,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
  },
  status: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 17,
    marginTop: spacing.md,
  },
});
