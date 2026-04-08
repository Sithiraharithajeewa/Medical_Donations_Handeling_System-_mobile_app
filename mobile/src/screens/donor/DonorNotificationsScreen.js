import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import { useNotifications } from '../../context/NotificationContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';

export default function DonorNotificationsScreen() {
  const { theme } = useAppTheme();
  const { items, busy, error, refresh, markAsRead } = useNotifications();
  const styles = createStyles(theme);

  useFocusEffect(
    useCallback(() => {
      refresh();
      return undefined;
    }, [refresh]),
  );

  async function handleMarkRead(item) {
    if (item.isRead) {
      return;
    }

    await markAsRead(item.id).catch(() => {});
  }

  return (
    <ScreenContainer role="donor">
      <RoleHeader
        role="donor"
        eyebrow="Donor updates"
        title="Notifications"
        subtitle="Stay close to approvals, reminders, and urgent hospital signals while you are on the move."
        statusLabel={`${(items || []).length} updates`}
        statusTone="info"
      />

      <ErrorBanner message={error} />

      {busy ? <LoadingState label="Loading notifications..." /> : null}

      <View style={styles.stack}>
        {(items || []).length === 0 && !busy ? (
          <GlassCard role="donor">
            <EmptyState
              icon="bell-outline"
              title="No notifications yet"
              description="When requests change or your donations move forward, updates will appear here."
            />
          </GlassCard>
        ) : null}

        {(items || []).map((item) => (
          <Pressable key={item.id} onPress={() => handleMarkRead(item)}>
            <RequestCard
              role="donor"
              icon={item.isRead ? 'bell-outline' : 'bell-ring-outline'}
              title={toTitleCase(item.type || 'Update')}
              subtitle={item.isRead ? 'Read update' : 'Unread update'}
              summary={item.message}
              meta={formatDateTime(item.createdAt)}
              statusLabel={item.isRead ? 'Read' : 'Unread'}
              statusTone={item.isRead ? 'info' : getStatusTone(item.type)}
            />
          </Pressable>
        ))}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    stack: {
      gap: theme.spacing.md,
    },
  });
}
