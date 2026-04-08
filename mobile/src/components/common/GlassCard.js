import { useEffect, useMemo, useRef } from 'react';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

const paddingMap = {
  none: 0,
  sm: 14,
  md: 18,
  lg: 22,
};

export default function GlassCard({
  children,
  role = 'donor',
  padding = 'md',
  style,
  glow = true,
  showHighlight = true,
}) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const entry = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(entry, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [entry]);

  return (
    <Animated.View
      style={[
        styles.shell,
        glow && styles.shadow,
        style,
        {
          opacity: entry,
          transform: [
            {
              translateY: entry.interpolate({
                inputRange: [0, 1],
                outputRange: [14, 0],
              }),
            },
            {
              scale: entry.interpolate({
                inputRange: [0, 1],
                outputRange: [0.985, 1],
              }),
            },
          ],
        },
      ]}
    >
      <BlurView
        intensity={isDark ? 8 : 10}
        tint={isDark ? 'dark' : 'light'}
        style={StyleSheet.absoluteFill}
        blurMethod={Platform.OS === 'android' ? 'none' : undefined}
      />
      <LinearGradient
        colors={styles.gradient.colors}
        style={StyleSheet.absoluteFill}
      />
      {showHighlight ? <View style={styles.highlight} /> : null}
      <View style={[styles.content, { padding: paddingMap[padding] ?? paddingMap.md }]}>{children}</View>
      {glow ? (
        <View
          pointerEvents="none"
          style={[
            styles.glowRing,
            {
              borderColor: alpha(roleTheme.glow, isDark ? 0.1 : 0.08),
            },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

function createStyles(theme, isDark) {
  const cardBackground = isDark
    ? 'rgba(20,30,40,0.75)'
    : 'rgba(255,255,255,0.92)';

  return StyleSheet.create({
    shell: {
      overflow: 'hidden',
      borderRadius: theme.radii.card,
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.14)
        : alpha(theme.colors.utility.black, 0.12),
      backgroundColor: cardBackground,
    },
    shadow: {
      ...theme.shadows.card,
      shadowOpacity: isDark ? 0.14 : 0.1,
      elevation: 3,
    },
    content: {
      gap: theme.spacing.md,
    },
    gradient: {
      colors: [cardBackground, cardBackground],
    },
    highlight: {
      position: 'absolute',
      top: 0,
      left: 14,
      right: 14,
      height: 1,
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.08)
        : alpha(theme.colors.utility.white, 0.14),
    },
    glowRing: {
      ...StyleSheet.absoluteFillObject,
      borderRadius: theme.radii.card,
      borderWidth: 1,
    },
  });
}
