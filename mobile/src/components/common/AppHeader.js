import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';
import Header from './Header';

export default function AppHeader({
  eyebrow,
  title,
  subtitle,
  trailingLabel,
  onTrailingPress,
  icon,
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);

  return (
    <View style={styles.wrapper}>
      <Header title="Helio" />
      <View style={styles.row}>
        <View style={styles.copy}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
        {trailingLabel ? (
          <Pressable onPress={onTrailingPress} style={styles.trailingButton}>
            {icon ? (
              <MaterialCommunityIcons
                name={icon}
                color={theme.colors.text.primary}
                size={16}
              />
            ) : null}
            <Text style={styles.trailingLabel}>{trailingLabel}</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.line} />
    </View>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    wrapper: {
      gap: theme.spacing.md,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
    },
    copy: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    eyebrow: {
      ...theme.typography.caption,
      color: bodyColor,
    },
    title: {
      ...theme.typography.hero,
      color: titleColor,
    },
    subtitle: {
      ...theme.typography.body,
      color: bodyColor,
      maxWidth: '92%',
    },
    trailingButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      borderWidth: 1,
      borderColor: isDark ? alpha(theme.colors.utility.white, 0.1) : alpha(theme.colors.utility.black, 0.08),
      backgroundColor: isDark ? 'rgba(20,30,40,0.75)' : 'rgba(255,255,255,0.85)',
      borderRadius: theme.radii.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: theme.spacing.xs,
    },
    trailingLabel: {
      ...theme.typography.small,
      color: titleColor,
    },
    line: {
      height: 1,
      width: 96,
      borderRadius: theme.radii.pill,
      backgroundColor: alpha(theme.colors.brand.mint, 0.14),
    },
  });
}
