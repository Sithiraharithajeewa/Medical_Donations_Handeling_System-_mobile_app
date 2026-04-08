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
import { itemManagerService } from '../../services/itemManager.service';
import { formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { getHospitalRequestMeta, getHospitalRequestTitle } from '../hospital/hospitalHelpers';

export default function ItemManagerActivityScreen() {
  const { theme } = useAppTheme();
  const completedRequestsState = useAsyncData(itemManagerService.getCompletedFulfillmentRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const completedDonationsState = useAsyncData(itemManagerService.getCompletedItemDonations, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="itemManager">
      <RoleHeader
        role="itemManager"
        eyebrow="Activity"
        title="Completed item workflow"
        subtitle="Use this history view to confirm what has already been fulfilled, received, rejected, or finalized."
        statusLabel={`${completedDonationsState.data?.length || 0} donations`}
        statusTone="success"
      />

      <ErrorBanner message={completedRequestsState.error || completedDonationsState.error} />

      <SectionHeader title="Fulfilled hospital requests" description="Recent completed or closed request outcomes." />
      <View style={styles.stack}>
        {(completedRequestsState.data || []).length ? (
          (completedRequestsState.data || []).slice(0, 8).map((item) => (
            <RequestCard
              key={`request-${item.id}`}
              role="itemManager"
              icon="check-decagram-outline"
              title={getHospitalRequestTitle(item)}
              subtitle={getHospitalRequestMeta(item)}
              summary={item.fulfillmentSourceSummary || item.description}
              meta={formatDateTime(item.completedAt || item.closedAt || item.updatedAt || item.createdAt)}
              statusLabel={toTitleCase(item.status || item.fulfillmentStatus)}
              statusTone={getStatusTone(item.status || item.fulfillmentStatus)}
            />
          ))
        ) : (
          <GlassCard role="itemManager">
            <EmptyState
              title="No completed hospital requests yet"
              description="Completed request history will appear here as the item workflow progresses."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader title="Finalized donor donations" description="Recently completed donor-side item contribution records." />
      <View style={styles.stack}>
        {(completedDonationsState.data || []).length ? (
          (completedDonationsState.data || []).slice(0, 8).map((item) => (
            <RequestCard
              key={`donation-${item.id}`}
              role="itemManager"
              icon="package-check"
              title={item.itemName || 'Medical item donation'}
              subtitle={`${item.quantity || 0} ${item.unit || 'units'} • ${item.donorName || 'Donor'}`}
              summary={item.assignedHospitalName || item.hospitalName || item.finalVerificationRemarks}
              meta={formatDateTime(item.finalizedAt || item.receivedAt || item.updatedAt || item.createdAt)}
              statusLabel={toTitleCase(item.status || item.workflowStage)}
              statusTone={getStatusTone(item.status || item.workflowStage)}
            />
          ))
        ) : (
          <GlassCard role="itemManager">
            <EmptyState
              title="No finalized donations yet"
              description="Completed donor item donation records will appear here."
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
