import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';

import { helioMark, indexDashboardBackground } from '../../components/common/dashboardBranding';
import ScreenContainer from '../../components/common/ScreenContainer';
import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function SplashScreen() {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  return (
    <ScreenContainer
      scroll={false}
      role="hospital"
      contentStyle={styles.content}
      backgroundImage={indexDashboardBackground}
      backgroundOverlayOpacity={0.5}
      showBackgroundOrbs={false}
    >
      <View style={styles.brandWrap}>
        <View style={styles.brandMark}>
          <Image source={helioMark} style={styles.logo} resizeMode="contain" />
        </View>
        <Text style={styles.title}>Helio</Text>
        <Text style={styles.subtitle}>
          Connected donation access for donors, hospitals, and every operational team.
        </Text>
        <ActivityIndicator size="small" color={theme.colors.brand.mint} />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    content: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 18,
    },
    brandWrap: {
      width: '100%',
      alignItems: 'center',
      gap: 16,
    },
    brandMark: {
      width: 96,
      height: 96,
      borderRadius: 34,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: alpha(theme.colors.brand.cyan, 0.12),
      borderWidth: 1,
      borderColor: alpha(theme.colors.brand.mint, 0.18),
      ...theme.shadows.glow,
    },
    logo: {
      width: 58,
      height: 58,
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
