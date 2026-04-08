import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function SectionHeader({
  eyebrow,
  title,
  description,
  actionLabel,
  onActionPress,
  variant = 'default',
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark, variant === 'dashboard');

  return (
    <View style={styles.wrapper}>
      <View style={styles.copy}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {description ? <Text style={styles.description}>{description}</Text> : null}
      </View>
      {actionLabel ? (
        <Pressable onPress={onActionPress} style={styles.action}>
          <Text style={styles.actionLabel}>{actionLabel}</Text>
          <MaterialCommunityIcons name="chevron-right" size={16} color={theme.colors.text.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

function createStyles(theme, isDark, isDashboard) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    wrapper: {
      gap: isDashboard ? theme.spacing.xs : theme.spacing.sm,
    },
    copy: {
      gap: 6,
    },
    eyebrow: {
      ...theme.typography.caption,
      color: bodyColor,
    },
    title: {
      ...theme.typography.h2,
      color: titleColor,
    },
    description: {
      ...theme.typography.body,
      color: bodyColor,
    },
    action: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: isDashboard ? 10 : 12,
      paddingVertical: isDashboard ? 6 : 8,
      borderRadius: theme.radii.pill,
      backgroundColor: isDark
        ? 'rgba(20,30,40,0.75)'
        : 'rgba(255,255,255,0.85)',
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.1)
        : alpha(theme.colors.utility.black, 0.08),
    },
    actionLabel: {
      ...theme.typography.small,
      color: titleColor,
    },
  });
}
