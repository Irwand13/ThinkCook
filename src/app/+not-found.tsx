import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius, spacing } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';

// Tautan balik dari Google kadang tiba sebagai thinkcook:///auth/callback
// dan tidak dikenali router, jadi halaman ini menangkapnya dan meneruskan
// proses masuknya, bukan menampilkan layar error bawaan.
export default function NotFoundScreen() {
  const { theme, colors, styles } = useTheme();
  const notFoundStyles = notFoundStylesByTheme[theme];
  const url = Linking.useURL();

  useEffect(() => {
    let aktif = true;
    (async () => {
      if (!url || !url.includes('auth/callback')) return;
      const code = new URL(url).searchParams.get('code');
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      }
      const { data } = await supabase.auth.getSession();
      if (aktif && data.session) {
        router.replace('/(tabs)');
      }
    })();
    return () => {
      aktif = false;
    };
  }, [url]);

  const dariGoogle = Boolean(url?.includes('auth/callback'));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={notFoundStyles.content}>
        {dariGoogle ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={notFoundStyles.caption}>Menyelesaikan masuk dengan Google...</Text>
          </>
        ) : (
          <>
            <Text style={notFoundStyles.title}>Halaman tidak ditemukan</Text>
            <Pressable
              style={notFoundStyles.button}
              onPress={() => router.replace('/(tabs)')}
              accessibilityRole="button"
              accessibilityLabel="Kembali ke Beranda"
            >
              <Text style={notFoundStyles.buttonText}>Kembali ke Beranda</Text>
            </Pressable>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const notFoundStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
  },
  title: {
    fontSize: 24,
    fontFamily: fonts.heading,
    color: colors.text,
    textAlign: 'center',
  },
  caption: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    minHeight: 52,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    color: colors.onAccent,
  },
}));
