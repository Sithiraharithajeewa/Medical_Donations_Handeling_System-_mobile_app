import { StyleSheet, Switch, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function SettingsToggleRow({
  label,
  description,
  value,
  onValueChange,
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <Switch
        onValueChange={onValueChange}
        thumbColor={value ? theme.colors.text.primary : isDark ? '#dbe4f2' : '#ffffff'}
        trackColor={{
          false: alpha(theme.colors.utility.white, isDark ? 0.18 : 0.34),
          true: alpha(theme.colors.brand.cyan, 0.42),
        }}
        value={value}
      />
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    copy: {
      flex: 1,
      gap: 4,
    },
    label: {
      ...theme.typography.bodyStrong,
      color: theme.colors.text.primary,
    },
    description: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
  });
}
