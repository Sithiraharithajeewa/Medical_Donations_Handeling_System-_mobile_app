import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';
import GlassCard from '../common/GlassCard';
import StatusBadge from '../feedback/StatusBadge';

export default function RequestCard({
  role = 'donor',
  icon = 'clipboard-text-outline',
  title,
  subtitle,
  summary,
  meta,
  statusLabel,
  statusTone = 'info',
  urgent = false,
  onPress,
  footer,
  variant = 'default',
}) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme, isDark);
  const isDashboard = variant === 'dashboard';

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [pressed && onPress ? styles.pressed : null]}
    >
      <GlassCard
        role={role}
        glow={!isDashboard}
        showHighlight={!isDashboard}
        padding={isDashboard ? 'sm' : 'md'}
        style={[styles.card, isDashboard && styles.dashboardCard]}
      >
        <View style={styles.header}>
          <View
            style={[
              styles.iconWrap,
              isDashboard && styles.dashboardIconWrap,
              { backgroundColor: alpha(roleTheme.accent, 0.14) },
            ]}
          >
            <MaterialCommunityIcons
              name={icon}
              size={isDashboard ? 17 : 18}
              color={roleTheme.accent}
            />
          </View>
          <View style={styles.badges}>
            {urgent ? <StatusBadge label="Urgent" tone="danger" role={role} /> : null}
            {statusLabel ? <StatusBadge label={statusLabel} tone={statusTone} role={role} /> : null}
          </View>
        </View>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        {summary ? (
          <Text numberOfLines={isDashboard ? 2 : undefined} style={styles.summary}>
            {summary}
          </Text>
        ) : null}
        {meta ? (
          <Text numberOfLines={isDashboard ? 2 : undefined} style={styles.meta}>
            {meta}
          </Text>
        ) : null}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </GlassCard>
    </Pressable>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    card: {
      gap: theme.spacing.sm,
    },
    dashboardCard: {
      borderColor: isDark ? alpha(theme.colors.utility.white, 0.12) : alpha(theme.colors.utility.black, 0.12),
      backgroundColor: isDark ? 'rgba(20,30,40,0.75)' : 'rgba(255,255,255,0.92)',
    },
    pressed: {
      opacity: 0.96,
      transform: [{ scale: 0.992 }],
    },
    header: {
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
    badges: {
      flexDirection: 'row',
      gap: 8,
      flexWrap: 'wrap',
      justifyContent: 'flex-end',
    },
    title: {
      ...theme.typography.h3,
      color: titleColor,
    },
    subtitle: {
      ...theme.typography.small,
      color: bodyColor,
    },
    summary: {
      ...theme.typography.body,
      color: bodyColor,
    },
    meta: {
      ...theme.typography.small,
      color: bodyColor,
    },
    footer: {
      marginTop: 4,
    },
  });
}
