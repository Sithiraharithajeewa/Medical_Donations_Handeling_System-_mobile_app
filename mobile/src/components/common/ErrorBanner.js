import { StyleSheet, Text } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function ErrorBanner({ message }) {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  if (!message) {
    return null;
  }

  return <Text style={styles.banner}>{message}</Text>;
}

function createStyles(theme) {
  return StyleSheet.create({
    banner: {
      ...theme.typography.body,
      color: theme.colors.semantic.danger,
      padding: theme.spacing.md,
      borderRadius: theme.radii.md,
      borderWidth: 1,
      borderColor: alpha(theme.colors.semantic.danger, 0.24),
      backgroundColor: alpha(theme.colors.semantic.danger, theme.mode === 'dark' ? 0.1 : 0.08),
    },
  });
}
