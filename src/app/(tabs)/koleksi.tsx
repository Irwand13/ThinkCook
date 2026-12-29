import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../../components/AppHeader';
import BerbagiSection from '../../components/BerbagiSection';
import FavoritSection from '../../components/FavoritSection';
import { fonts, radius, spacing } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

type Segmen = 'favorit' | 'berbagi';

// Favorit dan Berbagi digabung satu tab, dipilih lewat segmen di atas.
// Tombol pintas dari halaman lain membuka segmen tertentu lewat
// parameter ?segmen=berbagi.
export default function KoleksiScreen() {
  const { theme, styles } = useTheme();
  const koleksiStyles = koleksiStylesByTheme[theme];
  const params = useLocalSearchParams<{ segmen?: string }>();
  // Pilihan manual hanya berlaku selama parameternya sama; pintas dari
  // halaman lain membawa parameter baru dan segmennya mengikuti.
  const [pilihan, setPilihan] = useState<{ param?: string; segmen: Segmen } | null>(
    null,
  );
  const segmen: Segmen =
    pilihan && pilihan.param === params.segmen
      ? pilihan.segmen
      : params.segmen === 'berbagi'
        ? 'berbagi'
        : 'favorit';
  const setSegmen = (next: Segmen) => setPilihan({ param: params.segmen, segmen: next });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <AppHeader greeting="Favorit dan resep berbagimu" title="Koleksi" />
      <View style={koleksiStyles.segmentWrap}>
        <Pressable
          style={[
            koleksiStyles.segment,
            segmen === 'favorit' && koleksiStyles.segmentActive,
          ]}
          onPress={() => setSegmen('favorit')}
          accessibilityRole="button"
          accessibilityLabel="Segmen Favorit"
          accessibilityState={{ selected: segmen === 'favorit' }}
        >
          <Text
            style={[
              koleksiStyles.segmentText,
              segmen === 'favorit' && koleksiStyles.segmentTextActive,
            ]}
          >
            Favorit
          </Text>
        </Pressable>
        <Pressable
          style={[
            koleksiStyles.segment,
            segmen === 'berbagi' && koleksiStyles.segmentActive,
          ]}
          onPress={() => setSegmen('berbagi')}
          accessibilityRole="button"
          accessibilityLabel="Segmen Berbagi"
          accessibilityState={{ selected: segmen === 'berbagi' }}
        >
          <Text
            style={[
              koleksiStyles.segmentText,
              segmen === 'berbagi' && koleksiStyles.segmentTextActive,
            ]}
          >
            Berbagi
          </Text>
        </Pressable>
      </View>
      {segmen === 'favorit' ? <FavoritSection /> : <BerbagiSection />}
    </SafeAreaView>
  );
}

const koleksiStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  segmentWrap: {
    flexDirection: 'row',
    marginHorizontal: spacing.xl,
    marginBottom: spacing.md,
    padding: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 9,
    borderRadius: radius.pill,
    minHeight: 40,
    justifyContent: 'center',
  },
  segmentActive: {
    backgroundColor: colors.primaryStrong,
  },
  segmentText: {
    fontSize: 14,
    fontFamily: fonts.bodySemi,
    color: colors.primaryStrong,
  },
  segmentTextActive: {
    color: colors.onAccent,
    fontFamily: fonts.bodyBold,
  },
}));
