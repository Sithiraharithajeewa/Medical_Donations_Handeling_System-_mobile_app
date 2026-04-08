import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

export default function StatusBadge({ label, tone = 'neutral', role = 'donor' }) {
  const { theme } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const toneMap = {
    success: theme.colors.semantic.success,
    warning: theme.colors.semantic.warning,
    danger: theme.colors.semantic.danger,
    info: theme.colors.semantic.info,
    neutral: theme.colors.text.secondary,
  };
  const color = toneMap[tone] || roleTheme.accent;
  const styles = createStyles(theme);

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: alpha(color, 0.14), borderColor: alpha(color, 0.26) },
      ]}
    >
      <Text style={[styles.label, { color }]}>{label}</Text>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    badge: {
      alignSelf: 'flex-start',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: theme.radii.pill,
      borderWidth: 1,
    },
    label: {
      ...theme.typography.badge,
    },
  });
}
