import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import StatusBadge from '../feedback/StatusBadge';
import Header from './Header';

export default function DashboardHero({
  eyebrow,
  title,
  subtitle,
  statusLabel,
  statusTone = 'info',
  role = 'donor',
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);

  return (
    <View style={styles.wrapper}>
      <Header title="Helio" />

      <View style={styles.copyBlock}>
        {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>

      {statusLabel ? (
        <View style={styles.statusRow}>
          <StatusBadge label={statusLabel} tone={statusTone} role={role} />
        </View>
      ) : null}
    </View>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    wrapper: {
      gap: 16,
    },
    copyBlock: {
      gap: 6,
    },
    eyebrow: {
      ...theme.typography.caption,
      color: bodyColor,
    },
    title: {
      ...theme.typography.hero,
      color: titleColor,
    },
    subtitle: {
      ...theme.typography.body,
      color: bodyColor,
      maxWidth: '94%',
    },
    statusRow: {
      alignItems: 'flex-start',
    },
  });
}
