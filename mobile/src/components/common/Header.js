import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';
import { helioMark } from './dashboardBranding';

export default function Header({ title = 'Helio' }) {
  const { theme, isDark, resolvedThemeMode, toggleTheme } = useAppTheme();
  const styles = createStyles(theme, isDark);

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <View style={styles.logoContainer}>
          <Image source={helioMark} style={styles.logo} resizeMode="contain" />
        </View>
      </View>

      <View style={styles.center}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={[styles.side, styles.sideRight]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            resolvedThemeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          hitSlop={10}
          onPress={toggleTheme}
          style={({ pressed }) => [styles.themeToggle, pressed && styles.themeTogglePressed]}
        >
          <MaterialCommunityIcons
            name={resolvedThemeMode === 'dark' ? 'weather-sunny' : 'moon-waning-crescent'}
            size={18}
            color={theme.colors.text.primary}
          />
        </Pressable>
      </View>
    </View>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    row: {
      minHeight: 64,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    side: {
      width: 68,
      alignItems: 'flex-start',
      justifyContent: 'center',
    },
    sideRight: {
      alignItems: 'flex-end',
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.xs,
    },
    logoContainer: {
      width: 60,
      height: 60,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark
        ? 'rgba(20,30,40,0.75)'
        : 'rgba(255,255,255,0.88)',
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.14)
        : alpha(theme.colors.utility.black, 0.06),
    },
    logo: {
      width: 44,
      height: 44,
    },
    title: {
      ...theme.typography.bodyStrong,
      color: theme.colors.text.primary,
      letterSpacing: 0.4,
    },
    themeToggle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark
        ? 'rgba(20,30,40,0.75)'
        : 'rgba(255,255,255,0.88)',
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.14)
        : alpha(theme.colors.utility.black, 0.06),
    },
    themeTogglePressed: {
      opacity: 0.84,
      transform: [{ scale: 0.96 }],
    },
  });
}
