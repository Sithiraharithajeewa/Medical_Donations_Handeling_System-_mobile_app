import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../feedback/StatusBadge';

export default function MetricCard({
  role = 'donor',
  metric,
  compact = false,
  variant = 'default',
}) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme, isDark);
  const isDashboard = variant === 'dashboard';

  return (
    <GlassCard
      role={role}
      glow={!isDashboard}
      showHighlight={!isDashboard}
      padding={isDashboard ? 'sm' : 'md'}
      style={[
        styles.card,
        compact && styles.compactCard,
        isDashboard && styles.dashboardCard,
      ]}
    >
      <View style={styles.header}>
        <View
          style={[
            styles.iconWrap,
            isDashboard && styles.dashboardIconWrap,
            { backgroundColor: alpha(roleTheme.glow, 0.14) },
          ]}
        >
          <MaterialCommunityIcons
            name={metric.icon}
            size={isDashboard ? 17 : 18}
            color={roleTheme.glow}
          />
        </View>
        {metric.badge ? (
          <StatusBadge label={metric.badge} tone={metric.tone} role={role} />
        ) : null}
      </View>
      <Text numberOfLines={1} style={[styles.value, isDashboard && styles.dashboardValue]}>
        {metric.value}
      </Text>
      <Text style={styles.label}>{metric.label}</Text>
      <Text numberOfLines={2} style={styles.helper}>
        {metric.helper}
      </Text>
    </GlassCard>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    card: {
      width: 220,
    },
    compactCard: {
      width: '100%',
    },
    dashboardCard: {
      borderColor: isDark ? alpha(theme.colors.utility.white, 0.12) : alpha(theme.colors.utility.black, 0.12),
      backgroundColor: isDark ? 'rgba(20,30,40,0.75)' : 'rgba(255,255,255,0.92)',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: theme.radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dashboardIconWrap: {
      width: 36,
      height: 36,
      borderRadius: theme.radii.sm,
    },
    value: {
      ...theme.typography.h1,
      color: titleColor,
    },
    dashboardValue: {
      ...theme.typography.h2,
    },
    label: {
      ...theme.typography.small,
      color: bodyColor,
    },
    helper: {
      ...theme.typography.body,
      color: bodyColor,
    },
  });
}
