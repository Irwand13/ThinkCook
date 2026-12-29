import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius, spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { supabase } from '../../lib/supabase';
import { updatePassword } from '../../services/authService';

export default function AuthCallbackScreen() {
  const { theme, colors, styles } = useTheme();
  const callbackStyles = callbackStylesByTheme[theme];
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let aktif = true;
    (async () => {
      try {
        if (code) {
          // kode yang sama bisa sudah ditukar di authService saat browser
          // OAuth tertutup, jadi gagal tukar di sini belum tentu gagal masuk
          await supabase.auth.exchangeCodeForSession(code);
        }
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          throw new Error('Tautan tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.');
        }
        // masuk lewat Google selesai di sini, langsung ke Beranda;
        // tautan lupa kata sandi dari email yang menampilkan form di bawah
        if (data.session.user.app_metadata?.provider === 'google') {
          router.replace('/(tabs)');
          return;
        }
        if (aktif) setReady(true);
      } catch (err) {
        if (aktif) {
          setError(err instanceof Error ? err.message : 'Tautan tidak dapat dipakai.');
        }
      }
    })();
    return () => {
      aktif = false;
    };
  }, [code]);

  const submit = async (): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      await updatePassword(password);
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={callbackStyles.content}>
        <Text style={callbackStyles.title}>Kata sandi baru</Text>
        {!ready && !error ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : null}
        {error ? <Text style={callbackStyles.error}>{error}</Text> : null}
        {ready ? (
          <>
            <Text style={callbackStyles.caption}>
              Buat kata sandi baru untuk akun kamu, minimal 6 karakter.
            </Text>
            <TextInput
              keyboardAppearance={theme}
              style={callbackStyles.input}
              placeholder="Kata sandi baru"
              placeholderTextColor={colors.secondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => void submit()}
              accessibilityLabel="Kata sandi baru"
            />
            <Pressable
              style={[callbackStyles.submit, busy && callbackStyles.disabled]}
              onPress={() => void submit()}
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel="Simpan kata sandi baru"
            >
              <Text style={callbackStyles.submitText}>
                {busy ? 'Menyimpan...' : 'Simpan dan masuk'}
              </Text>
            </Pressable>
          </>
        ) : null}
        {error ? (
          <Pressable
            style={callbackStyles.backRow}
            onPress={() => router.replace('/login')}
            accessibilityRole="button"
            accessibilityLabel="Kembali ke halaman masuk"
          >
            <Text style={callbackStyles.backText}>Kembali ke halaman masuk</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const callbackStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  title: {
    fontSize: 26,
    fontFamily: fonts.heading,
    color: colors.text,
    marginBottom: spacing.md,
  },
  caption: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  error: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.primaryStrong,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    minHeight: 52,
    fontSize: 15,
    fontFamily: fonts.body,
    color: colors.text,
    marginBottom: spacing.lg,
  },
  submit: {
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.6 },
  submitText: {
    fontSize: 16,
    fontFamily: fonts.bodyBold,
    color: colors.onAccent,
  },
  backRow: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.primaryStrong,
  },
}));
