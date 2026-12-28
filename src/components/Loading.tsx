import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { fonts } from '../constants/styles';
import { createThemedStyles } from '../constants/theme';
import { useTheme } from '../contexts/ThemeContext';

export default function Loading({ message }: { message?: string }) {
  const { theme, colors } = useTheme();
  const loadingStyles = loadingStylesByTheme[theme];
  return (
    <View style={loadingStyles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? <Text style={loadingStyles.text}>{message}</Text> : null}
    </View>
  );
}

const loadingStylesByTheme = createThemedStyles((colors) => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  text: {
    marginTop: 14,
    fontSize: 14,
    fontFamily: fonts.body,
    color: colors.secondary,
    textAlign: 'center',
  },
}));
