import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

export default function GradientBackground({ children, role = 'donor', showOrbs = true }) {
  const { theme } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={theme.gradients.background.app}
        style={StyleSheet.absoluteFill}
      />
      {showOrbs ? (
        <>
          <View style={[styles.orb, styles.topLeftOrb, { backgroundColor: alpha(roleTheme.glow, 0.18) }]} />
          <View style={[styles.orb, styles.topRightOrb, { backgroundColor: alpha(roleTheme.accent, 0.14) }]} />
          <View style={[styles.orb, styles.bottomOrb, { backgroundColor: alpha(theme.colors.brand.mint, 0.1) }]} />
        </>
      ) : null}
      {children}
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background.base,
    },
    orb: {
      position: 'absolute',
      borderRadius: 999,
    },
    topLeftOrb: {
      top: -80,
      left: -40,
      width: 220,
      height: 220,
    },
    topRightOrb: {
      top: 100,
      right: -60,
      width: 240,
      height: 240,
    },
    bottomOrb: {
      bottom: -120,
      left: 40,
      width: 280,
      height: 280,
    },
  });
}
