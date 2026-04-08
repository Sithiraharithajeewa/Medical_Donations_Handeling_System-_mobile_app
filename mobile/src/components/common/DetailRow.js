import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';

export default function DetailRow({ label, value }) {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || '-'}</Text>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    row: {
      gap: 4,
    },
    label: {
      ...theme.typography.small,
      color: theme.colors.text.muted,
    },
    value: {
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
  });
}
