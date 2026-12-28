import AsyncStorage from '@react-native-async-storage/async-storage';
import { DarkTheme, DefaultTheme, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Appearance, Platform } from 'react-native';
import { sharedStyles } from '../constants/styles';
import { palettes, type ThemeMode } from '../constants/theme';

const STORAGE_KEY = 'thinkcook:theme';

interface ThemeContextValue {
  theme: ThemeMode;
  colors: typeof palettes.light;
  styles: typeof sharedStyles.light;
  setTheme: (theme: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setCurrentTheme] = useState<ThemeMode | null>(null);
  const pendingWrite = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    // Tunggu preferensi lokal sebelum menampilkan layar pertama.
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (active) setCurrentTheme(saved === 'dark' ? 'dark' : 'light');
      })
      .catch(() => {
        if (active) setCurrentTheme('light');
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!theme) return;
    if (Platform.OS === 'web') {
      document.documentElement.style.colorScheme = theme;
    } else {
      Appearance.setColorScheme(theme);
    }
  }, [theme]);

  function setTheme(next: ThemeMode) {
    setCurrentTheme(next);
    // Urutkan penyimpanan agar pilihan terakhir menang saat sakelar ditekan cepat.
    pendingWrite.current = pendingWrite.current
      .then(() => AsyncStorage.setItem(STORAGE_KEY, next))
      .catch(() => {
        console.warn('Preferensi tema ThinkCook gagal disimpan.');
      });
  }

  if (!theme) return null;

  const colors = palettes[theme];
  const base = theme === 'dark' ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.card,
      text: colors.text,
      border: colors.border,
      primary: colors.primaryStrong,
      notification: colors.primary,
    },
  };

  return (
    <ThemeContext.Provider value={{ theme, colors, styles: sharedStyles[theme], setTheme }}>
      <NavigationThemeProvider value={navigationTheme}>{children}</NavigationThemeProvider>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme harus dipakai di dalam ThemeProvider.');
  return context;
}
