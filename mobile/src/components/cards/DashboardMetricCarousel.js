import { ScrollView, StyleSheet, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import MetricCard from './MetricCard';

export default function DashboardMetricCarousel({
  metrics,
  role = 'donor',
  variant = 'default',
}) {
  const { theme } = useAppTheme();
  const styles = createStyles(theme, variant === 'dashboard');

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
    >
      {metrics.map((metric) => (
        <View key={metric.label} style={styles.item}>
          <MetricCard metric={metric} role={role} variant={variant} />
        </View>
      ))}
    </ScrollView>
  );
}

function createStyles(theme, isDashboard) {
  return StyleSheet.create({
    content: {
      paddingRight: theme.spacing.screen,
      paddingBottom: isDashboard ? 2 : 0,
    },
    item: {
      marginRight: isDashboard ? theme.spacing.sm : theme.spacing.md,
    },
  });
}
