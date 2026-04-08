import { StyleSheet, View } from 'react-native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { bloodManagerService } from '../../services/bloodManager.service';
import { formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  getBloodAppointmentMeta,
  getBloodAppointmentSubtitle,
  getBloodAppointmentTitle,
  getBloodRequestMeta,
  getBloodRequestSubtitle,
  getBloodRequestSummary,
  getBloodRequestTitle,
} from './bloodManagerHelpers';

export default function BloodManagerActivityScreen({ navigation }) {
  const { theme } = useAppTheme();
  const requestsState = useAsyncData(bloodManagerService.getAllRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const completedState = useAsyncData(bloodManagerService.getCompletedAppointments, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="bloodManager">
      <RoleHeader
        role="bloodManager"
        eyebrow="Blood activity"
        title="Completed workflow history"
        subtitle="Review recent request outcomes and completed blood donations without leaving the mobile workflow."
        statusLabel={`${completedState.data?.length || 0} completed`}
        statusTone="success"
      />

      <ErrorBanner message={requestsState.error || completedState.error} />

      <SectionHeader
        title="Recent blood requests"
        description="This history keeps request outcomes easy to review when checking follow-up or audit context."
      />
      <View style={styles.stack}>
        {(requestsState.data || []).slice(0, 8).length ? (
          (requestsState.data || []).slice(0, 8).map((item) => (
            <RequestCard
              key={`request-${item.id}`}
              role="bloodManager"
              icon="water-outline"
              title={getBloodRequestTitle(item)}
              subtitle={getBloodRequestSubtitle(item)}
              summary={getBloodRequestSummary(item)}
              meta={getBloodRequestMeta(item)}
              urgent={Boolean(item.isEmergency || item.isUrgent)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'BloodManagerDetail',
                  params: { item, kind: 'request' },
                })
              }
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No blood request history yet"
              description="Recent blood request history will appear here as hospital and donor workflows progress."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader
        title="Completed donor appointments"
        description="These donor appointments have been completed and recorded into the blood workflow."
      />
      <View style={styles.stack}>
        {(completedState.data || []).slice(0, 8).length ? (
          (completedState.data || []).slice(0, 8).map((item) => (
            <RequestCard
              key={`completed-${item.id}`}
              role="bloodManager"
              icon="check-decagram-outline"
              title={getBloodAppointmentTitle(item)}
              subtitle={getBloodAppointmentSubtitle(item)}
              summary={`Collected ${item.unitsCollected || item.bloodUnitsCollected || 0} unit(s)`}
              meta={formatDateTime(item.completedAt || item.updatedAt || item.createdAt)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'BloodManagerDetail',
                  params: { item, kind: 'appointment' },
                })
              }
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No completed donor appointments yet"
              description="Completed donor appointments will appear here after blood donations are finalized."
            />
          </GlassCard>
        )}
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
