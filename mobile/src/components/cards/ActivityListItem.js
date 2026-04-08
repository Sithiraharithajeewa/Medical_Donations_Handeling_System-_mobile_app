import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';
import StatusBadge from '../feedback/StatusBadge';

export default function ActivityListItem({ item, role = 'donor' }) {
  const { theme } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme);

  return (
    <View style={styles.row}>
      <View style={[styles.iconWrap, { backgroundColor: alpha(roleTheme.accent, 0.14) }]}>
        <MaterialCommunityIcons name={item.icon} size={18} color={roleTheme.accent} />
      </View>
      <View style={styles.copy}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{item.title}</Text>
          {item.status ? <StatusBadge label={item.status} tone={item.tone} role={role} /> : null}
        </View>
        <Text style={styles.description}>{item.description}</Text>
        <Text style={styles.meta}>{item.meta}</Text>
      </View>
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 12,
    },
    iconWrap: {
      width: 42,
      height: 42,
      borderRadius: theme.radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copy: {
      flex: 1,
      gap: 6,
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 8,
    },
    title: {
      flex: 1,
      ...theme.typography.bodyStrong,
      color: theme.colors.text.primary,
    },
    description: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    meta: {
      ...theme.typography.small,
      color: theme.colors.text.muted,
    },
  });
}
