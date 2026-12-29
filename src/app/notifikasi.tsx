import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { fonts, radius, spacing, type } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';
import {
  getNotificationHistory,
  markNotificationHistoryRead,
  type NotificationHistoryItem,
} from '../services/notificationService';

function formatWaktu(at: number): string {
  return new Date(at).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function NotifikasiScreen() {
  const { theme, colors } = useTheme();
  const page = themedStyles[theme];
  const [items, setItems] = useState<NotificationHistoryItem[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getNotificationHistory()
        .then(async (history) => {
          if (!active) return;
          setItems(history);
          await markNotificationHistoryRead();
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  return (
    <SafeAreaView style={page.container} edges={['top']}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <View style={page.header}>
        <Pressable
          style={({ pressed }) => [page.back, pressed && page.pressed]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Kembali"
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={page.title}>Notifikasi</Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={page.content}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={page.empty}>
            <View style={page.emptyIcon}>
              <Ionicons name="notifications-outline" size={30} color={colors.secondary} />
            </View>
            <Text style={page.emptyTitle}>Belum ada notifikasi</Text>
            <Text style={page.emptyText}>
              Notifikasi simpan favorit dan pengingat masak akan muncul di sini.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={[page.card, !item.read && page.cardUnread]}>
            <View style={page.cardIcon}>
              <Ionicons
                name={item.title.includes('Pengingat') ? 'alarm-outline' : 'heart-outline'}
                size={19}
                color={colors.primaryStrong}
              />
            </View>
            <View style={page.cardBody}>
              <Text style={page.cardTitle}>{item.title}</Text>
              <Text style={page.cardText}>{item.body}</Text>
              <Text style={page.cardTime}>{formatWaktu(item.at)}</Text>
            </View>
            {!item.read ? <View style={page.dot} /> : null}
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const themedStyles = createThemedStyles((colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      paddingHorizontal: spacing.xl,
      paddingTop: spacing.md,
      paddingBottom: spacing.lg,
    },
    back: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pressed: { opacity: 0.75 },
    title: { ...type.title, color: colors.text },
    content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxxl },
    card: {
      flexDirection: 'row',
      gap: spacing.md,
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.lg,
      padding: spacing.lg,
      marginBottom: spacing.md,
    },
    cardUnread: { borderColor: colors.primary },
    cardIcon: {
      width: 40,
      height: 40,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primaryLight,
    },
    cardBody: { flex: 1 },
    cardTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
    cardText: { ...type.bodySm, color: colors.secondary, marginTop: spacing.xs },
    cardTime: { fontFamily: fonts.body, fontSize: 12, color: colors.secondary, marginTop: spacing.sm },
    dot: {
      width: 9,
      height: 9,
      borderRadius: radius.pill,
      backgroundColor: colors.primaryStrong,
      marginTop: spacing.xs,
    },
    empty: { alignItems: 'center', paddingTop: spacing.xxxl * 2, paddingHorizontal: spacing.xl },
    emptyIcon: {
      width: 72,
      height: 72,
      borderRadius: radius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.card,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.lg,
    },
    emptyTitle: { ...type.section, color: colors.text, marginBottom: spacing.sm },
    emptyText: { ...type.bodySm, color: colors.secondary, textAlign: 'center' },
  }),
);
