import {
  Fraunces_600SemiBold,
  Fraunces_600SemiBold_Italic,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';
import NetInfo from '@react-native-community/netinfo';
import { useFonts } from 'expo-font';
import { router, Stack, useRootNavigationState, useSegments } from 'expo-router';
import * as Linking from 'expo-linking';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, AppState, View } from 'react-native';
import OfflineBanner from '../components/OfflineBanner';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';
import { supabase } from '../lib/supabase';
import {
  handleColdStartNotification,
  registerNotificationListeners,
  setupNotifications,
} from '../services/notificationService';
import { refreshStaleCaches } from '../services/recipeService';

function AppShell() {
  const { theme, colors } = useTheme();
  const { user, loading } = useAuth();
  const [fontsLoaded] = useFonts({
    Fraunces_600SemiBold,
    Fraunces_600SemiBold_Italic,
    Fraunces_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });
  const segments = useSegments();
  const rootNav = useRootNavigationState();

  const coldStartHandled = useRef(false);

  useEffect(() => {
    setupNotifications();
    return registerNotificationListeners();
  }, []);

  useEffect(() => {
    if (!rootNav?.key || coldStartHandled.current) {
      return;
    }
    coldStartHandled.current = true;
    void handleColdStartNotification();
  }, [rootNav?.key]);

  useEffect(() => {
    if (!rootNav?.key) {
      return;
    }
    const inLogin = segments[0] === 'login';
    const inCallback = segments[0] === 'auth' || segments[0] === '+not-found';
    if (!user && !inLogin && !inCallback) {
      router.replace('/login');
    } else if (user && inLogin) {
      router.replace('/(tabs)');
    }
  }, [segments, rootNav?.key, user]);

  // Tautan balik Google tiba sebagai thinkcook:///auth/callback dan router
  // menampilkannya sebagai Unmatched Route, jadi tangkap tautannya langsung
  // di sini, tukar kodenya, lalu masuk Beranda.
  useEffect(() => {
    const tangani = async (url: string | null) => {
      if (!url || !url.includes('auth/callback')) return;
      const code = new URL(url).searchParams.get('code');
      console.warn('Tautan balik diterima, ada kode:', Boolean(code));
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        console.warn('Hasil tukar kode:', error ? error.message : 'berhasil');
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        router.replace('/(tabs)');
      }
    };
    void Linking.getInitialURL().then(tangani);
    const sub = Linking.addEventListener('url', ({ url }) => void tangani(url));
    return () => sub.remove();
  }, []);

  // Kembali ke foreground: segarkan sesi Supabase, lalu segarkan cache
  // yang sudah basi kalau sedang online.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        return;
      }
      void (async () => {
        await supabase.auth.getSession();
        const net = await NetInfo.fetch();
        if (net.isConnected) {
          await refreshStaleCaches();
        }
      })();
    });
    return () => subscription.remove();
  }, []);

  if (!fontsLoaded || loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <OfflineBanner />
      <Stack>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="notifikasi" options={{ headerShown: false }} />

        <Stack.Screen
          name="recipes/[id]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="berbagi/[id]"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="camera"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <AppShell />
      </ThemeProvider>
    </AuthProvider>
  );
}
