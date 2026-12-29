import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, radius, spacing, type } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { getUnreadNotificationCount } from '../services/notificationService';

interface AppHeaderProps {
  greeting: string;
  title: string;
}

// Header atas semua tab: logo + nama di kiri, lonceng dan avatar di kanan,
// sapaan kecil lalu judul besar di bawahnya.
export default function AppHeader({ greeting, title }: AppHeaderProps) {
  const { theme, colors } = useTheme();
  const { user } = useAuth();
  const headerStyles = themedStyles[theme];
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const reducedMotion = useReducedMotion();
  const bellSwing = useRef(new Animated.Value(0)).current;

  const swingBell = useCallback(() => {
    if (reducedMotion) return;
    bellSwing.setValue(0);
    Animated.sequence([
      Animated.timing(bellSwing, { toValue: 1, duration: 90, useNativeDriver: true }),
      Animated.timing(bellSwing, { toValue: -1, duration: 140, useNativeDriver: true }),
      Animated.timing(bellSwing, { toValue: 0.6, duration: 120, useNativeDriver: true }),
      Animated.timing(bellSwing, { toValue: 0, duration: 110, useNativeDriver: true }),
    ]).start();
  }, [bellSwing, reducedMotion]);

  useEffect(() => {
    const timer = setTimeout(swingBell, 600);
    return () => clearTimeout(timer);
  }, [swingBell]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getUnreadNotificationCount()
        .then((count) => { if (active) setUnread(count); })
        .catch(() => {});
      if (user?.email) {
        AsyncStorage.getItem(`thinkcook:avatar:${user.email}`)
          .then((saved) => {
            if (active) setAvatarUri(saved);
          })
          .catch(() => {});
      } else {
        setAvatarUri(null);
      }
      return () => {
        active = false;
      };
    }, [user?.email]),
  );

  const initial = (user?.name || user?.email || 'T').charAt(0).toUpperCase();

  return (
    <View style={headerStyles.wrap}>
      <View style={headerStyles.topRow}>
        <View style={headerStyles.brand}>
          <Image
            source={require('../../assets/logo/icon-1024.png')}
            style={headerStyles.logo}
            accessible={false}
          />
          <Text style={headerStyles.appName}>ThinkCook</Text>
        </View>
        <View style={headerStyles.actions}>
          <Pressable
            style={({ pressed }) => [headerStyles.bell, pressed && headerStyles.pressed]}
            onPress={() => {
              swingBell();
              router.push('/notifikasi');
            }}
            accessibilityRole="button"
            accessibilityLabel={unread > 0 ? `Riwayat notifikasi, ${unread} belum dilihat` : 'Riwayat notifikasi'}
            accessibilityHint="Membuka riwayat notifikasi ThinkCook"
          >
            <Animated.View
              style={{
                transform: [
                  {
                    rotate: bellSwing.interpolate({
                      inputRange: [-1, 1],
                      outputRange: ['-14deg', '14deg'],
                    }),
                  },
                ],
              }}
            >
              <Ionicons name="notifications-outline" size={21} color={colors.text} />
            </Animated.View>
            {unread > 0 ? <View style={headerStyles.badge} /> : null}
          </Pressable>
          <Pressable
            style={({ pressed }) => [headerStyles.avatar, pressed && headerStyles.pressed]}
            onPress={() => router.push('/(tabs)/profile')}
            accessibilityRole="button"
            accessibilityLabel="Buka profil"
          >
            {avatarUri ? (
              <Image source={{ uri: avatarUri }} style={headerStyles.avatarImage} accessible={false} />
            ) : (
              <Text style={headerStyles.avatarInitial}>{initial}</Text>
            )}
          </Pressable>
        </View>
      </View>
      <Text style={headerStyles.greeting}>{greeting}</Text>
      <Text style={headerStyles.title}>{title}</Text>
    </View>
  );
}

const themedStyles = createThemedStyles((colors) =>
  StyleSheet.create({
    wrap: {
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.md,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.lg,
    },
    brand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    logo: {
      width: 34,
      height: 34,
      borderRadius: radius.sm,
    },
    appName: {
      fontFamily: fonts.heading,
      fontSize: 19,
      lineHeight: 24,
      color: colors.text,
    },
    actions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    bell: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    badge: {
      position: 'absolute',
      top: 9,
      right: 10,
      width: 9,
      height: 9,
      borderRadius: radius.pill,
      backgroundColor: colors.primaryStrong,
      borderWidth: 1.5,
      borderColor: colors.card,
    },
    avatar: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      backgroundColor: colors.primaryStrong,
    },
    avatarImage: {
      width: 44,
      height: 44,
    },
    avatarInitial: {
      fontFamily: fonts.bodyBold,
      fontSize: 17,
      color: colors.onAccent,
    },
    pressed: {
      opacity: 0.75,
    },
    greeting: {
      ...type.bodySm,
      color: colors.secondary,
      marginBottom: spacing.xs,
    },
    title: {
      ...type.display,
      color: colors.text,
    },
  }),
);
