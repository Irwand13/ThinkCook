import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { fonts, radius, shadows } from '../../constants/styles';
import { createThemedStyles } from '../../constants/theme';
import { useTheme } from '../../contexts/ThemeContext';

type IoniconsName = keyof typeof Ionicons.glyphMap;

function TabIcon({
  focused,
  activeName,
  inactiveName,
}: {
  focused: boolean;
  activeName: IoniconsName;
  inactiveName: IoniconsName;
}) {
  const { theme, colors } = useTheme();
  const tabStyles = tabStylesByTheme[theme];
  return (
    <View style={[tabStyles.iconWrap, focused && tabStyles.iconWrapActive]}>
      <Ionicons
        name={focused ? activeName : inactiveName}
        size={26}
        color={focused ? colors.onAccent : colors.text}
      />
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryStrong,
        tabBarInactiveTintColor: colors.text,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: 'absolute',
          left: 20,
          right: 20,
          bottom: 16,
          height: 88,
          borderRadius: radius.xl,
          backgroundColor: colors.card,
          borderTopWidth: 0,
          paddingTop: 6,
          paddingBottom: 6,
          ...shadows.floating,
        },
        // Ikon tab dibungkus kotak 31x28 bawaan React Navigation — pill
        // 58x39 kita kejepit di dalamnya sampai glyph-nya hilang. Kotak ini
        // diperbesar supaya pill muat utuh; tinggi bar ikut naik 72 -> 88.
        tabBarIconStyle: {
          width: 62,
          height: 42,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodySemi,
          fontSize: 11,
          marginTop: 3,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarAccessibilityLabel: 'Tab Beranda',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              activeName="home"
              inactiveName="home-outline"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: 'Cari',
          tabBarAccessibilityLabel: 'Tab Cari',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              activeName="search"
              inactiveName="search-outline"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="koleksi"
        options={{
          title: 'Koleksi',
          tabBarAccessibilityLabel: 'Tab Koleksi',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              activeName="heart"
              inactiveName="heart-outline"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="hemat"
        options={{
          title: 'Anak Kos',
          tabBarAccessibilityLabel: 'Tab Menu Anak Kos',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} activeName="wallet" inactiveName="wallet-outline" />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarAccessibilityLabel: 'Tab Profil',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              focused={focused}
              activeName="person"
              inactiveName="person-outline"
            />
          ),
        }}
      />
    </Tabs>
  );
}

const tabStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  iconWrap: {
    paddingHorizontal: 16,
    paddingVertical: 5,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: colors.primaryStrong,
  },
}));
