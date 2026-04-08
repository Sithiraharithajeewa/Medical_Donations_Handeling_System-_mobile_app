import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';
import GlassCard from '../common/GlassCard';

export default function ProfileSummaryCard({ role = 'donor', profile }) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme, isDark);

  return (
    <GlassCard role={role}>
      <View style={styles.row}>
        <View style={[styles.avatar, { backgroundColor: alpha(roleTheme.accent, 0.16) }]}>
          <MaterialCommunityIcons
            name={profile.avatarIcon || 'account-circle-outline'}
            size={34}
            color={roleTheme.accent}
          />
        </View>
        <View style={styles.copy}>
          <Text style={styles.name}>{profile.name}</Text>
          <Text style={styles.roleLine}>{profile.roleLine}</Text>
          <Text style={styles.detail}>{profile.detail}</Text>
        </View>
      </View>
    </GlassCard>
  );
}

function createStyles(theme, isDark) {
  const titleColor = isDark ? '#FFFFFF' : '#1A1A1A';
  const bodyColor = isDark ? '#B0C4D4' : '#444444';

  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      gap: 14,
      alignItems: 'center',
    },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    copy: {
      flex: 1,
      gap: 4,
    },
    name: {
      ...theme.typography.h3,
      color: titleColor,
    },
    roleLine: {
      ...theme.typography.small,
      color: bodyColor,
    },
    detail: {
      ...theme.typography.body,
      color: bodyColor,
    },
  });
}
