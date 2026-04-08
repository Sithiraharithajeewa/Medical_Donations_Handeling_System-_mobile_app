import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import ProfileSummaryCard from '../../components/cards/ProfileSummaryCard';
import FilterChip from '../../components/form/FilterChip';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import StatusBadge from '../../components/feedback/StatusBadge';
import ActionButton from '../../components/form/ActionButton';
import SettingsToggleRow from '../../components/form/SettingsToggleRow';
import { getRoleMeta } from '../../constants/roles';
import { useAppSession } from '../../context/AppSessionContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { portalContent } from '../../data/portalContent';

export default function ProfileSettingsScreen({ roleKey: roleProp, route }) {
  const { signOut, session } = useAppSession();
  const { theme, themePreference, setThemePreference } = useAppTheme();
  const roleKey = roleProp || route?.params?.roleKey || session.role;
  const content = portalContent[roleKey];
  const { profile } = content;
  const roleMeta = getRoleMeta(roleKey);
  const initialToggles = useMemo(
    () =>
      Object.fromEntries(
        profile.settings.map((setting) => [setting.label, setting.defaultValue]),
      ),
    [profile.settings],
  );
  const [toggles, setToggles] = useState(initialToggles);
  const styles = createStyles(theme);

  return (
    <ScreenContainer role={roleKey}>
      <RoleHeader
        role={roleKey}
        eyebrow={content.portalLabel}
        title="Profile and settings"
        subtitle="Review your account details, control notifications, and keep your app experience comfortable on this device."
        statusLabel="Signed in"
        statusTone="success"
      />

      <ProfileSummaryCard
        role={roleKey}
        profile={{
          avatarIcon: profile.avatarIcon,
          name: session.displayName || profile.name,
          roleLine: `${roleMeta.label} access`,
          detail:
            session.email ||
            session.username ||
            profile.detail,
        }}
      />

      <GlassCard role={roleKey}>
        <SectionHeader
          title="Account details"
          description="This page stays focused on your active account and the preferences you may need most often."
        />
        <View style={styles.summaryList}>
          {[
            { label: 'Portal', value: roleMeta.shortLabel },
            { label: 'Username', value: session.username || '-' },
            { label: 'Email', value: session.email || '-' },
            { label: 'Department', value: session.department || 'Not assigned' },
            { label: 'Designation', value: session.designation || 'Not assigned' },
          ].map((item) => (
            <View key={item.label} style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{item.label}</Text>
              <StatusBadge label={item.value} role={roleKey} tone="info" />
            </View>
          ))}
        </View>
      </GlassCard>

      <GlassCard role={roleKey}>
        <SectionHeader
          title="Preferences"
          description="These preferences help keep the app easy to use without adding extra setup steps."
        />
        <View style={styles.appearanceBlock}>
          <Text style={styles.summaryLabel}>Appearance</Text>
          <Text style={styles.appearanceText}>
            Choose how the app should look on this device. System uses your phone setting.
          </Text>
          <View style={styles.appearanceChips}>
            {[
              { label: 'System', value: 'system' },
              { label: 'Light', value: 'light' },
              { label: 'Dark', value: 'dark' },
            ].map((option) => (
              <FilterChip
                key={option.value}
                label={option.label}
                active={themePreference === option.value}
                onPress={() => setThemePreference(option.value)}
                role={roleKey}
              />
            ))}
          </View>
        </View>
        <View style={styles.toggleStack}>
          {profile.settings.map((setting) => (
            <SettingsToggleRow
              key={setting.label}
              label={setting.label}
              description={setting.description}
              value={toggles[setting.label]}
              onValueChange={(value) =>
                setToggles((current) => ({
                  ...current,
                  [setting.label]: value,
                }))
              }
            />
          ))}
        </View>
      </GlassCard>

      <ActionButton
        role={roleKey}
        variant="secondary"
        icon="logout"
        label="Sign out"
        onPress={signOut}
      />
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    summaryList: {
      gap: 12,
    },
    summaryRow: {
      gap: 8,
    },
    summaryLabel: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    appearanceBlock: {
      gap: 10,
    },
    appearanceText: {
      ...theme.typography.bodySmall,
      color: theme.colors.text.secondary,
    },
    appearanceChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    toggleStack: {
      gap: 14,
    },
  });
}
