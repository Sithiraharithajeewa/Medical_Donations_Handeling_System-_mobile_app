import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';

export default function LoadingState({ label = 'Loading...' }) {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  return (
    <View style={styles.wrapper}>
      <ActivityIndicator size="large" color={theme.colors.brand.cyan} />
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    wrapper: {
      paddingVertical: theme.spacing.xl,
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
    },
    label: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
  });
}
