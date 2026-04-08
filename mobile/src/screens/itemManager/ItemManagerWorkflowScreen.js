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
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { getHospitalRequestMeta, getHospitalRequestTitle } from '../hospital/hospitalHelpers';

export default function ItemManagerWorkflowScreen({ navigation }) {
  const { theme } = useAppTheme();
  const activeRequestsState = useAsyncData(itemManagerService.getActiveFulfillmentRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const activeDonationsState = useAsyncData(itemManagerService.getActiveItemDonations, {
    focusRefresh: true,
    initialData: [],
  });
  const inventoryState = useAsyncData(itemManagerService.getInventorySummary, {
    focusRefresh: true,
    initialData: {},
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="itemManager">
      <RoleHeader
        role="itemManager"
        eyebrow="Workflow"
        title="Active fulfillment and inventory watch"
        subtitle="Stay focused on open request fulfillment, approved donor deliveries, and stock pressure."
        statusLabel={`${activeRequestsState.data?.length || 0} requests`}
        statusTone="info"
      />

      <ErrorBanner message={activeRequestsState.error || activeDonationsState.error || inventoryState.error} />

      <GlassCard role="itemManager">
        <SectionHeader title="Inventory watch" description="High-signal counts only, so the screen stays useful on the move." />
        <View style={styles.inventoryList}>
          <RequestCard
            role="itemManager"
            icon="warehouse"
            title="Inventory summary"
            subtitle={`${inventoryState.data?.totalSuppliesRecords ?? 0} supplies | ${inventoryState.data?.totalEquipmentRecords ?? 0} equipment`}
            summary={`Low stock: ${inventoryState.data?.lowStockCount ?? 0}`}
            meta={`Expiring soon: ${inventoryState.data?.expiringSoonCount ?? 0}`}
            statusLabel="Watch"
            statusTone="warning"
          />
        </View>
      </GlassCard>

      <SectionHeader title="Active fulfillment requests" description="These hospital requests already moved beyond the initial decision stage." />
      <View style={styles.stack}>
        {(activeRequestsState.data || []).length ? (
          (activeRequestsState.data || []).map((item) => (
            <RequestCard
              key={`request-${item.id}`}
              role="itemManager"
              icon="truck-delivery-outline"
              title={getHospitalRequestTitle(item)}
              subtitle={getHospitalRequestMeta(item)}
              summary={item.fulfillmentSourceSummary || item.description}
              meta={item.hospitalName}
              urgent={Boolean(item.isUrgent)}
              statusLabel={toTitleCase(item.status || item.fulfillmentStatus)}
              statusTone={getStatusTone(item.status || item.fulfillmentStatus)}
              onPress={() => navigation.navigate('ItemManagerDetail', { item, kind: 'request' })}
            />
          ))
        ) : (
          <GlassCard role="itemManager">
            <EmptyState
              title="No active fulfillment requests"
              description="Open or partial hospital item requests will appear here."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader title="Active donor deliveries" description="These are approved item donations still waiting for receipt confirmation or final verification." />
      <View style={styles.stack}>
        {(activeDonationsState.data || []).length ? (
          (activeDonationsState.data || []).map((item) => (
            <RequestCard
              key={`donation-${item.id}`}
              role="itemManager"
              icon="package-variant"
              title={item.itemName || 'Medical item donation'}
              subtitle={`${item.quantity || 0} ${item.unit || 'units'} | ${item.donorName || 'Donor'}`}
              summary={item.assignedHospitalName || item.hospitalName || item.remarks}
              meta={item.pickupScheduleNote || item.storageLocation || '-'}
              urgent={Boolean(item.isEmergencyItem)}
              statusLabel={toTitleCase(item.status || item.workflowStage)}
              statusTone={getStatusTone(item.status || item.workflowStage)}
              onPress={() => navigation.navigate('ItemManagerDetail', { item, kind: 'donation' })}
            />
          ))
        ) : (
          <GlassCard role="itemManager">
            <EmptyState
              title="No active donor deliveries"
              description="Approved donor item deliveries in motion will appear here."
            />
          </GlassCard>
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    inventoryList: {
      gap: theme.spacing.sm,
    },
    stack: {
      gap: theme.spacing.md,
    },
  });
}
