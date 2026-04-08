import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { helioMark } from '../components/common/dashboardBranding';
import { alpha, darkTheme } from '../theme';

export default function AppLoadingScreen() {
  const theme = darkTheme;
  const styles = createStyles(theme);

  return (
    <View style={styles.loadingScreen}>
      <View style={styles.brandMark}>
        <Image source={helioMark} style={styles.logo} resizeMode="contain" />
      </View>
      <Text style={styles.title}>Helio</Text>
      <Text style={styles.subtitle}>
        Secure donation coordination for hospitals, donors, and operational teams.
      </Text>
      <ActivityIndicator size="small" color={theme.colors.brand.mint} />
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    loadingScreen: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.background.base,
      paddingHorizontal: 28,
      gap: 14,
    },
    brandMark: {
      width: 88,
      height: 88,
      borderRadius: 28,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: alpha(theme.colors.brand.cyan, 0.12),
      borderWidth: 1,
      borderColor: alpha(theme.colors.brand.mint, 0.2),
      shadowColor: theme.colors.brand.cyan,
      shadowOpacity: 0.18,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 8,
    },
    logo: {
      width: 52,
      height: 52,
    },
    title: {
      ...theme.typography.h1,
      color: theme.colors.text.primary,
      textAlign: 'center',
    },
    subtitle: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
      textAlign: 'center',
      maxWidth: 280,
    },
  });
}
