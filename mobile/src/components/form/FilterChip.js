import { Pressable, StyleSheet, Text } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

export default function FilterChip({
  label,
  active = false,
  onPress,
  role = 'donor',
}) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme);

  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active
            ? alpha(roleTheme.glow, isDark ? 0.16 : 0.12)
            : isDark
              ? alpha(theme.colors.utility.white, 0.05)
              : theme.colors.surface.glassSoft,
          borderColor: active ? alpha(roleTheme.glow, isDark ? 0.34 : 0.28) : theme.colors.border.default,
        },
      ]}
    >
      <Text
        style={[styles.label, { color: active ? theme.colors.text.primary : theme.colors.text.secondary }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    chip: {
      minHeight: Math.max(theme.spacing.chipHeight, theme.spacing.touchTargetMin),
      maxWidth: '100%',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderRadius: theme.radii.pill,
      borderWidth: 1,
      justifyContent: 'center',
      alignSelf: 'flex-start',
    },
    label: {
      ...theme.typography.bodySmall,
      textAlign: 'center',
      flexShrink: 1,
    },
  });
}
