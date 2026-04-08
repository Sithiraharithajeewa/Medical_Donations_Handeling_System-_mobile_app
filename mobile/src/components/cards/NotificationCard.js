import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../feedback/StatusBadge';

export default function NotificationCard({ item, role = 'donor', variant = 'default' }) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme, isDark);
  const isDashboard = variant === 'dashboard';

  return (
    <GlassCard
      role={role}
      padding="sm"
      glow={!isDashboard}
      showHighlight={!isDashboard}
      style={isDashboard ? styles.dashboardCard : null}
    >
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconWrap,
            isDashboard && styles.dashboardIconWrap,
            { backgroundColor: alpha(roleTheme.glow, 0.16) },
          ]}
        >
          <MaterialCommunityIcons
            name={item.icon || 'bell-outline'}
            size={isDashboard ? 17 : 18}
            color={roleTheme.glow}
          />
        </View>
        {item.status ? <StatusBadge label={item.status} tone={item.tone} role={role} /> : null}
      </View>
      <Text style={styles.title}>{item.title}</Text>
      <Text numberOfLines={isDashboard ? 3 : undefined} style={styles.description}>
        {item.description}
      </Text>
      <Text style={styles.meta}>{item.meta}</Text>
    </GlassCard>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    dashboardCard: {
      borderColor: isDark ? alpha(theme.colors.utility.white, 0.12) : alpha(theme.colors.utility.black, 0.12),
      backgroundColor: isDark ? 'rgba(20,30,40,0.75)' : 'rgba(255,255,255,0.92)',
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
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
    title: {
      ...theme.typography.h3,
      color: titleColor,
    },
    description: {
      ...theme.typography.body,
      color: bodyColor,
    },
    meta: {
      ...theme.typography.small,
      color: bodyColor,
    },
  });
}
