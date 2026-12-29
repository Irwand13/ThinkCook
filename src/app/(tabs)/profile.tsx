import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardShadow, fonts, radius, spacing, type } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  isReminderEnabled,
  setDailyReminder,
} from '../../services/notificationService';

export default function ProfileScreen() {
  const { theme, colors, setTheme } = useTheme();
  const profileStyles = profileStylesByTheme[theme];
  const { user, signOut, updateProfile } = useAuth();
  const namaTampil =
    user?.name ??
    (user?.email
      ? user.email
          .split('@')[0]
          .replace(/[._-]+/g, ' ')
          .replace(/\b\w/g, (huruf) => huruf.toUpperCase())
      : 'Pengguna ThinkCook');
  const [reminderOn, setReminderOn] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [reminderError, setReminderError] = useState<string | null>(null);
  const [editVisible, setEditVisible] = useState(false);
  const [draftName, setDraftName] = useState(user?.name ?? '');
  const [draftBio, setDraftBio] = useState(user?.bio ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (user?.email) {
      AsyncStorage.getItem(`thinkcook:avatar:${user.email}`).then((uri) => {
        if (active) setAvatarUri(uri);
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [user?.email]);

  const openEditor = () => {
    setDraftName(user?.name ?? '');
    setDraftBio(user?.bio ?? '');
    setProfileError(null);
    setEditVisible(true);
  };

  const chooseAvatar = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]?.uri) setAvatarUri(result.assets[0].uri);
    } catch {
      setProfileError('Foto gagal dibuka. Coba pilih foto lain.');
    }
  };

  const saveProfile = async () => {
    setProfileBusy(true);
    setProfileError(null);
    try {
      await updateProfile(draftName, draftBio);
      if (user?.email && avatarUri) await AsyncStorage.setItem(`thinkcook:avatar:${user.email}`, avatarUri);
      setEditVisible(false);
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : 'Profil gagal disimpan.');
    } finally {
      setProfileBusy(false);
    }
  };

  const handleReminderToggle = async (next: boolean): Promise<void> => {
    setReminderBusy(true);
    setReminderError(null);
    try {
      const result = await setDailyReminder(next);
      if (result.ok) {
        setReminderOn(next);
      } else if (result.reason === 'permission') {
        setReminderError(
          'Izin notifikasi belum diberikan. Aktifkan di pengaturan HP.',
        );
      } else {
        setReminderError(`Pengingat gagal dijadwalkan: ${result.detail}`);
      }
    } catch {
      setReminderError('Pengingat gagal dijadwalkan. Coba lagi.');
    } finally {
      setReminderBusy(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      let aktif = true;

      isReminderEnabled().then((enabled) => {
        if (aktif) {
          setReminderOn(enabled);
        }
      });

      return () => {
        aktif = false;
      };
    }, []),
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={profileStyles.content}
      >
        <Text style={profileStyles.pageTitle}>Profil</Text>
        <Text style={profileStyles.pageSubtitle}>Akun dan pengaturanmu</Text>
        <View style={profileStyles.infoCard}>
          <View style={profileStyles.identityHead}>
            {avatarUri ? <Image source={{ uri: avatarUri }} style={profileStyles.avatarSmall} /> : <View style={profileStyles.avatarSmall}>
              <Text style={profileStyles.avatarSmallInitial}>
                {namaTampil.charAt(0).toUpperCase()}
              </Text>
            </View>}
            <Text style={profileStyles.profileName}>{namaTampil}</Text>
            {user?.bio ? <Text style={profileStyles.bio}>{user.bio}</Text> : <Text style={profileStyles.bioEmpty}>Tambahkan bio singkat tentang kamu.</Text>}
            <Pressable onPress={openEditor} style={profileStyles.editButton} accessibilityRole="button" accessibilityLabel="Edit profil">
              <Ionicons name="create-outline" size={17} color={colors.primaryStrong} />
              <Text style={profileStyles.editButtonText}>Edit Profil</Text>
            </Pressable>
          </View>
          <View style={profileStyles.row}>
            <Text style={profileStyles.rowLabel}>Nama</Text>
            <Text style={profileStyles.rowValue}>{namaTampil}</Text>
          </View>
          <View style={[profileStyles.row, profileStyles.rowDivider]}>
            <Text style={profileStyles.rowLabel}>Email</Text>
            <Text style={profileStyles.rowValue}>
              {user?.email ?? 'Selamat datang di ThinkCook!'}
            </Text>
          </View>
        </View>

        <View style={profileStyles.infoCard}>
          <View style={profileStyles.infoHeader}>
            <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
            <Text style={profileStyles.infoTitle}>Pengaturan</Text>
          </View>

          <Text style={profileStyles.description}>
            Aplikasi berbagi resep masakan.
          </Text>

          <View style={profileStyles.row}>
            <Text style={profileStyles.rowLabel}>Tentang Aplikasi</Text>
            <Text style={profileStyles.rowValue}>ThinkCook</Text>
          </View>
          <View style={[profileStyles.row, profileStyles.rowDivider]}>
            <Text style={profileStyles.rowLabel}>Sumber Data</Text>
            <Text style={profileStyles.rowValue}>TheMealDB</Text>
          </View>
          <View style={[profileStyles.row, profileStyles.rowDivider]}>
            <Text style={profileStyles.rowLabel}>Versi</Text>
            <Text style={profileStyles.rowValue}>1.0.0</Text>
          </View>
          <View style={[profileStyles.row, profileStyles.rowDivider]}>
            <View style={profileStyles.themeLabel}>
              <Ionicons
                name={theme === 'dark' ? 'moon' : 'sunny-outline'}
                size={19}
                color={colors.primaryStrong}
                accessible={false}
              />
              <Text style={profileStyles.rowLabel}>Mode Gelap</Text>
            </View>
            <Switch
              accessibilityLabel="Mode Gelap"
              value={theme === 'dark'}
              onValueChange={(enabled) => setTheme(enabled ? 'dark' : 'light')}
              trackColor={{ false: colors.secondary, true: colors.primaryStrong }}
              ios_backgroundColor={colors.secondary}
              thumbColor={colors.onAccent}
            />
          </View>
          <View style={[profileStyles.row, profileStyles.rowDivider]}>
            <View style={profileStyles.reminderTextWrap}>
              <Text style={profileStyles.rowLabel}>Pengingat masak harian</Text>
              <Text style={profileStyles.reminderSubtext}>
                Setiap hari pukul 05.00
              </Text>
            </View>
            <Switch
              value={reminderOn}
              onValueChange={(next) => void handleReminderToggle(next)}
              disabled={reminderBusy}
              trackColor={{ false: colors.border, true: colors.sage }}
              thumbColor={reminderOn ? colors.onAccent : colors.white}
              accessibilityLabel="Pengingat masak harian"
            />
          </View>
          {reminderError ? (
            <Text style={profileStyles.reminderError}>{reminderError}</Text>
          ) : null}

        </View>


        <Pressable
          style={({ pressed }) => [
            profileStyles.logoutButton,
            pressed && profileStyles.buttonPressed,
          ]}
          onPress={() => {
            void signOut().then(() => {
              router.replace('/login');
            });
          }}
          accessibilityRole="button"
          accessibilityLabel="Keluar dari akun"
        >
          <Ionicons name="log-out-outline" size={19} color={colors.primaryStrong} />
          <Text style={profileStyles.logoutText}>Keluar</Text>
        </Pressable>
      </ScrollView>
      <Modal visible={editVisible} animationType="slide" transparent onRequestClose={() => setEditVisible(false)}>
        <View style={profileStyles.modalBackdrop}>
          <View style={profileStyles.modalCard}>
            <View style={profileStyles.modalHeader}>
              <Text style={profileStyles.modalTitle}>Edit Profil</Text>
              <Pressable onPress={() => setEditVisible(false)} accessibilityRole="button" accessibilityLabel="Tutup edit profil"><Ionicons name="close" size={24} color={colors.text} /></Pressable>
            </View>
            <Pressable onPress={() => void chooseAvatar()} style={profileStyles.photoButton} accessibilityRole="button">
              {avatarUri ? <Image source={{ uri: avatarUri }} style={profileStyles.avatarLarge} /> : <View style={[profileStyles.avatarSmall, profileStyles.avatarLarge]}><Ionicons name="camera-outline" size={28} color={colors.onAccent} /></View>}
              <Text style={profileStyles.photoButtonText}>{avatarUri ? 'Ganti foto profil' : 'Tambah foto profil'}</Text>
            </Pressable>
            <Text style={profileStyles.inputLabel}>Nama</Text>
            <TextInput keyboardAppearance={theme} value={draftName} onChangeText={setDraftName} maxLength={60} style={profileStyles.input} placeholder="Nama kamu" placeholderTextColor={colors.secondary} accessibilityLabel="Nama profil" />
            <Text style={profileStyles.inputLabel}>Bio</Text>
            <TextInput keyboardAppearance={theme} value={draftBio} onChangeText={setDraftBio} maxLength={160} multiline style={[profileStyles.input, profileStyles.bioInput]} placeholder="Ceritakan sedikit tentang kamu..." placeholderTextColor={colors.secondary} accessibilityLabel="Bio profil" />
            <Text style={profileStyles.charCount}>{draftBio.length}/160</Text>
            {profileError ? <Text style={profileStyles.reminderError}>{profileError}</Text> : null}
            <Pressable onPress={() => void saveProfile()} disabled={profileBusy} style={[profileStyles.saveProfileButton, profileBusy && { opacity: 0.7 }]} accessibilityRole="button">
              {profileBusy ? <ActivityIndicator color={colors.onAccent} /> : <Text style={profileStyles.saveProfileText}>Simpan Perubahan</Text>}
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const profileStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: spacing.lg,
    paddingBottom: 112,
  },
  pageTitle: { ...type.display, color: colors.text },
  pageSubtitle: { ...type.bodySm, color: colors.secondary, marginTop: spacing.xs },
  identityHead: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  avatarSmall: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSmallInitial: {
    fontSize: 20,
    fontFamily: fonts.heading,
    color: colors.onAccent,
  },
  profileName: { fontSize: 20, fontFamily: fonts.headingSemi, color: colors.text, marginTop: 9 },
  bio: { fontSize: 13, fontFamily: fonts.body, color: colors.secondary, textAlign: 'center', marginTop: 5, lineHeight: 19 },
  bioEmpty: { fontSize: 13, fontFamily: fonts.body, color: colors.secondary, textAlign: 'center', marginTop: 5, fontStyle: 'italic' },
  editButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderColor: colors.primaryStrong, borderWidth: 1, borderRadius: radius.pill, minHeight: 40, paddingHorizontal: spacing.md, marginTop: 12 },
  editButtonText: { fontFamily: fonts.bodySemi, color: colors.primaryStrong, fontSize: 13 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.sheetScrim },
  modalCard: { backgroundColor: colors.background, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: 32 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  modalTitle: { fontFamily: fonts.heading, fontSize: 23, color: colors.text },
  photoButton: { alignItems: 'center', marginBottom: spacing.lg },
  avatarLarge: { width: 82, height: 82, borderRadius: 41 },
  photoButtonText: { color: colors.primaryStrong, fontFamily: fonts.bodySemi, marginTop: spacing.sm },
  inputLabel: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 13, marginBottom: 6 },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 48, backgroundColor: colors.card, color: colors.text, fontFamily: fonts.body, marginBottom: spacing.md },
  bioInput: { minHeight: 88, textAlignVertical: 'top', paddingTop: 12 },
  charCount: { alignSelf: 'flex-end', color: colors.secondary, fontSize: 11, fontFamily: fonts.body, marginTop: -spacing.md, marginBottom: spacing.sm },
  saveProfileButton: { minHeight: 48, borderRadius: radius.md, backgroundColor: colors.primaryStrong, alignItems: 'center', justifyContent: 'center', marginTop: spacing.sm },
  saveProfileText: { color: colors.onAccent, fontFamily: fonts.bodyBold },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    marginTop: 20,
    ...cardShadow,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontFamily: fonts.headingSemi,
    color: colors.text,
    marginLeft: 8,
  },
  description: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  themeLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.text,
  },
  rowValue: {
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    flexShrink: 1,
    textAlign: 'right',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.primaryStrong,
    borderRadius: radius.lg,
    paddingVertical: 13,
    marginTop: spacing.xl,
    minHeight: 48,
  },
  logoutText: {
    color: colors.primaryStrong,
    fontSize: 15,
    fontFamily: fonts.bodyBold,
    marginLeft: 8,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  reminderTextWrap: {
    flex: 1,
    marginRight: spacing.md,
  },
  reminderSubtext: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.secondary,
    marginTop: 2,
  },
  smallButton: {
    backgroundColor: colors.primaryStrong,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    minHeight: 44,
    justifyContent: 'center',
  },
  smallButtonText: {
    color: colors.onAccent,
    fontSize: 13,
    fontFamily: fonts.bodyBold,
  },
  tokenText: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.text,
    marginTop: 8,
    lineHeight: 17,
  },
  reminderError: {
    fontSize: 12,
    fontFamily: fonts.body,
    color: colors.primaryStrong,
    marginTop: 8,
    lineHeight: 17,
  },
}));
