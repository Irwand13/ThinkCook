import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { router } from 'expo-router';
import { Platform } from 'react-native';

// expo-notifications menarik modul native ExpoApplication saat diimpor.
// Di Expo Go yang versinya tidak sinkron modul itu tidak ada dan
// impornya melempar error yang menjatuhkan seluruh aplikasi, jadi
// muat secara malas dan anggap notifikasi tidak tersedia bila gagal.
// eslint-disable-next-line @typescript-eslint/no-require-imports
let Notifications: typeof import('expo-notifications') | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Notifications = require('expo-notifications');
} catch {
  Notifications = null;
}

const REMINDER_KEY = 'thinkcook:reminder';
const REMINDER_HOUR = 5;
const REMINDER_MINUTE = 0;
const CHANNEL_ID = 'daily-reminder';

export function setupNotifications(): void {
  if (Platform.OS === 'web') return;
  Notifications?.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

async function ensurePermission(): Promise<boolean> {
  if (!Notifications) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') {
    return true;
  }
  const next = await Notifications.requestPermissionsAsync();
  return next.status === 'granted';
}

export type ReminderResult =
  | { ok: true }
  | {
      ok: false;
      reason: 'permission' | 'schedule';
      detail: string;
    };

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function isReminderEnabled(): Promise<boolean> {
  const id = await AsyncStorage.getItem(REMINDER_KEY);
  return id !== null;
}

export async function setDailyReminder(
  enabled: boolean,
): Promise<ReminderResult> {
  if (!enabled) {
    try {
      const id = await AsyncStorage.getItem(REMINDER_KEY);
      if (id) {
        await Notifications?.cancelScheduledNotificationAsync(id);
        await AsyncStorage.removeItem(REMINDER_KEY);
      }
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        reason: 'schedule',
        detail: errorMessage(error),
      };
    }
  }

  if (Platform.OS === 'web') {
    return {
      ok: false,
      reason: 'schedule',
      detail: 'Pengingat hanya tersedia di aplikasi HP.',
    };
  }
  try {
    const granted = await ensurePermission();
    if (!granted) {
      return {
        ok: false,
        reason: 'permission',
        detail: 'Izin notifikasi belum diberikan.',
      };
    }
    // Pembuatan channel itu best-effort: di sebagian perangkat / Expo Go
    // pemanggilan native-nya bisa ditolak (mis. channel pernah dihapus),
    // dan pengingat tetap bisa dijadwalkan tanpa channelId — Android
    // memakai channel default. Gagal membuat channel tidak boleh
    // menggagalkan pengingat.
    let channelId: string | undefined;
    if (Platform.OS === 'android') {
      try {
        await Notifications!.setNotificationChannelAsync(CHANNEL_ID, {
          name: 'Pengingat Masak',
          importance: Notifications!.AndroidImportance.DEFAULT,
        });
        channelId = CHANNEL_ID;
      } catch {
        channelId = undefined;
      }
    }
    const id = await Notifications!.scheduleNotificationAsync({
      content: {
        title: 'Waktunya masak',
        body: 'Mau masak apa hari ini? Buka ThinkCook dan cari resep baru.',
        data: { screen: '/(tabs)' },
      },
      trigger: {
        type: Notifications!.SchedulableTriggerInputTypes.DAILY,
        hour: REMINDER_HOUR,
        minute: REMINDER_MINUTE,
        ...(channelId ? { channelId } : {}),
      },
    });
    await AsyncStorage.setItem(REMINDER_KEY, id);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      reason: 'schedule',
      detail: errorMessage(error),
    };
  }
}

// Notifikasi favorit hanya dikirim kalau izin sudah diberikan — jangan
// minta izin di tengah pengguna menyimpan favorit.
export async function notifyFavoriteAdded(title: string): Promise<void> {
  try {
    if (!Notifications || Platform.OS === 'web') return;
    const current = await Notifications.getPermissionsAsync();
    if (current.status !== 'granted') {
      return;
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Resep disimpan',
        body: `"${title}" sudah masuk daftar favoritmu.`,
        data: { screen: '/(tabs)/favorite' },
      },
      trigger: null,
    });
  } catch {
    // notifikasi gagal tidak boleh mengganggu
  }
}

export type PushTokenResult =
  | { ok: true; token: string }
  | { ok: false; detail: string };

export async function registerForPushNotificationsAsync(): Promise<PushTokenResult> {
  if (Platform.OS === 'web') {
    return { ok: false, detail: 'Token push hanya tersedia di aplikasi HP.' };
  }
  if (!Notifications) {
    return { ok: false, detail: 'Modul notifikasi tidak tersedia di build ini.' };
  }
  if (!Device.isDevice) {
    return { ok: false, detail: 'Token push hanya bisa diambil di HP fisik, bukan emulator.' };
  }
  if (Platform.OS === 'android') {
    // Best-effort: di Expo Go Android pemanggilan native ini bisa
    // ditolak NullPointerException, jangan sampai menjatuhkan aplikasi.
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'ThinkCook',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    } catch {
      return {
        ok: false,
        detail: 'Push jarak jauh tidak jalan di Expo Go. Pakai development build.',
      };
    }
  }
  const granted = await ensurePermission();
  if (!granted) {
    return { ok: false, detail: 'Izin notifikasi belum diberikan.' };
  }
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    return {
      ok: false,
      detail: 'projectId EAS belum ada. Jalankan eas init, lalu build development.',
    };
  }
  try {
    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return { ok: true, token: token.data };
  } catch (error) {
    return { ok: false, detail: errorMessage(error) };
  }
}

export async function scheduleFiveSecondNotification(): Promise<string | null> {
  if (!Notifications || Platform.OS === 'web') {
    return null;
  }
  const granted = await ensurePermission();
  if (!granted) {
    return null;
  }
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Pengingat ThinkCook',
      body: 'Sudah 5 detik. Waktunya cek resep!',
      data: { screen: '/(tabs)/favorite' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      repeats: false,
    },
  });
}

export async function completeMissionAndCancelAlert(
  notificationId: string | null,
): Promise<void> {
  if (Notifications && notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
}

export function routeToMissionScreen(data: Record<string, unknown> | undefined): void {
  const screen = typeof data?.screen === 'string' ? data.screen : '';
  const recipeId = typeof data?.recipeId === 'string' ? data.recipeId : '';
  if (recipeId) {
    router.push({ pathname: '/recipes/[id]', params: { id: recipeId } });
  } else if (screen === '/(tabs)/favorite' || screen === 'favorite') {
    router.push('/(tabs)/favorite');
  } else if (screen === '/(tabs)/search' || screen === 'search') {
    router.push('/(tabs)/search');
  } else if (screen === '/(tabs)/profile' || screen === 'profile') {
    router.push('/(tabs)/profile');
  } else {
    router.push('/(tabs)');
  }
}

const LAST_RECEIVED_KEY = 'thinkcook:last-notification';

export async function getLastReceivedNotification(): Promise<string | null> {
  const raw = await AsyncStorage.getItem(LAST_RECEIVED_KEY);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as { title?: string; body?: string };
    return [parsed.title, parsed.body].filter(Boolean).join(' — ') || null;
  } catch {
    return null;
  }
}

// Listener foreground + ketukan dari tray. Mengembalikan fungsi cleanup.
export function registerNotificationListeners(): () => void {
  if (!Notifications || Platform.OS === 'web') {
    return () => {};
  }
  const received = Notifications.addNotificationReceivedListener((event) => {
    const { title, body } = event.request.content;
    void AsyncStorage.setItem(
      LAST_RECEIVED_KEY,
      JSON.stringify({ title: title ?? '', body: body ?? '' }),
    );
  });
  const response = Notifications.addNotificationResponseReceivedListener((event) => {
    routeToMissionScreen(event.notification.request.content.data);
  });
  return () => {
    received.remove();
    response.remove();
  };
}

// Cold start: aplikasi dibuka dari ketukan notifikasi. Notifikasi lama
// yang sama tidak di-routing ulang setiap aplikasi dibuka.
export async function handleColdStartNotification(): Promise<void> {
  if (!Notifications || Platform.OS === 'web') {
    return;
  }
  const event = await Notifications.getLastNotificationResponseAsync();
  if (!event) {
    return;
  }
  const id = event.notification.request.identifier;
  const handledId = await AsyncStorage.getItem('thinkcook:handled-notification');
  if (handledId === id) {
    return;
  }
  await AsyncStorage.setItem('thinkcook:handled-notification', id);
  routeToMissionScreen(event.notification.request.content.data);
}

// Notifikasi berbasis kondisi data: muncul saat daftar favorit kosong,
// hilang sendiri saat sudah ada favorit. Identifier tetap supaya
// notifikasi yang sama tidak menumpuk dobel.
const FAVORIT_KOSONG_ID = 'thinkcook-favorit-kosong';
const KONDISI_CHANNEL_ID = 'kondisi-data';

export async function syncFavoritKosongNotification(
  jumlahFavorit: number,
): Promise<'muncul' | 'hilang' | 'gagal'> {
  if (!Notifications || Platform.OS === 'web') return 'gagal';
  try {
    if (jumlahFavorit > 0) {
      await Notifications.dismissNotificationAsync(FAVORIT_KOSONG_ID);
      return 'hilang';
    }
    const granted = await ensurePermission();
    if (!granted) return 'gagal';
    let channelId: string | undefined;
    if (Platform.OS === 'android') {
      try {
        await Notifications.setNotificationChannelAsync(KONDISI_CHANNEL_ID, {
          name: 'Kondisi Data',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
        channelId = KONDISI_CHANNEL_ID;
      } catch {
        channelId = undefined;
      }
    }
    await Notifications.scheduleNotificationAsync({
      identifier: FAVORIT_KOSONG_ID,
      content: {
        title: 'Belum ada resep favorit',
        body: 'Daftar favoritmu masih kosong. Ketuk untuk mulai menyimpan resep.',
        data: { screen: '/(tabs)/favorite' },
        ...(channelId ? { channelId } : {}),
      },
      trigger: null,
    });
    return 'muncul';
  } catch {
    return 'gagal';
  }
}
