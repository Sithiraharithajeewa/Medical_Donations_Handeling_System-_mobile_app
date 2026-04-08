import { View } from 'react-native';

import DashboardMetricCarousel from '../../components/cards/DashboardMetricCarousel';
import RequestCard from '../../components/cards/RequestCard';
import DashboardHero from '../../components/common/DashboardHero';
import { itemManagerDashboardBackground } from '../../components/common/dashboardBranding';
import DashboardPanel from '../../components/common/DashboardPanel';
import { createDashboardStyles } from '../../components/common/dashboardStyles';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import LoadingState from '../../components/common/LoadingState';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { itemManagerService } from '../../services/itemManager.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { getHospitalRequestMeta, getHospitalRequestTitle } from '../hospital/hospitalHelpers';

export default function ItemManagerDashboardScreen({ navigation }) {
  const { theme } = useAppTheme();
  const statsState = useAsyncData(itemManagerService.getStats, {
    focusRefresh: true,
    initialData: {},
  });
  const pendingRequestsState = useAsyncData(itemManagerService.getPendingRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const pendingDonationsState = useAsyncData(
    itemManagerService.getPendingItemDonations,
    {
      focusRefresh: true,
      initialData: [],
    }
  );
  const inventoryState = useAsyncData(itemManagerService.getInventorySummary, {
    focusRefresh: true,
    initialData: {},
  });
  const dashboardStyles = createDashboardStyles(theme);

  if (statsState.loading && !statsState.data) {
    return (
      <ScreenContainer role="itemManager">
        <LoadingState label="Loading item manager dashboard..." />
      </ScreenContainer>
    );
  }

  const previewItems = [
    ...(pendingRequestsState.data || [])
      .slice(0, 2)
      .map((item) => ({ ...item, kind: 'request' })),
    ...(pendingDonationsState.data || [])
      .slice(0, 2)
      .map((item) => ({ ...item, kind: 'donation' })),
  ];

  return (
    <ScreenContainer
      role="itemManager"
      backgroundImage={itemManagerDashboardBackground}
      showBackgroundOrbs={false}
    >
      <DashboardHero
        role="itemManager"
        eyebrow="Item manager dashboard"
        title="Queue, stock, and fulfillment"
        subtitle="Review hospital requests, donor deliveries, and stock pressure from one mobile decision view."
        statusLabel={`${statsState.data?.pendingRequests || 0} requests`}
        statusTone={statsState.data?.pendingRequests ? 'warning' : 'success'}
      />

      <ErrorBanner
        message={
          statsState.error ||
          pendingRequestsState.error ||
          pendingDonationsState.error ||
          inventoryState.error
        }
      />

      <DashboardMetricCarousel
        role="itemManager"
        variant="dashboard"
        metrics={[
          {
            icon: 'clipboard-clock-outline',
            label: 'Pending requests',
            value: statsState.data?.pendingRequests ?? 0,
            helper: 'Hospital item requests waiting for a review decision',
          },
          {
            icon: 'package-variant-closed',
            label: 'Pending donations',
            value: statsState.data?.pendingItemDonations ?? 0,
            helper: 'Donor item submissions waiting for approval',
          },
          {
            icon: 'truck-delivery-outline',
            label: 'Active donations',
            value: statsState.data?.activeItemDonations ?? 0,
            helper: 'Approved or received donor deliveries still in motion',
          },
          {
            icon: 'warehouse',
            label: 'Low stock',
            value:
              inventoryState.data?.lowStockCount ??
              inventoryState.data?.lowStockItems ??
              0,
            helper: 'Inventory records at or below the low-stock threshold',
          },
        ]}
      />

      <DashboardPanel
        role="itemManager"
        style={dashboardStyles.panelCard}
        title="Quick actions"
        description="Go straight to review or active fulfillment without digging through deeper menus."
      >
        <View style={dashboardStyles.actionGrid}>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="itemManager"
              label="Open approval queue"
              icon="clipboard-check-outline"
              onPress={() => navigation.getParent()?.navigate('Queue')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="itemManager"
              variant="secondary"
              label="Open workflow"
              icon="truck-delivery-outline"
              onPress={() => navigation.getParent()?.navigate('Workflow')}
            />
          </View>
        </View>
      </DashboardPanel>

      <SectionHeader
        title="Needs attention now"
        description="Tap a card to review the context and take the next correct action."
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {previewItems.length ? (
          previewItems.map((item) => (
            <RequestCard
              key={`${item.kind}-${item.id}`}
              role="itemManager"
              variant="dashboard"
              icon={
                item.kind === 'request'
                  ? 'hospital-box-outline'
                  : 'package-variant'
              }
              title={
                item.kind === 'request'
                  ? getHospitalRequestTitle(item)
                  : item.itemName || 'Medical item donation'
              }
              subtitle={
                item.kind === 'request'
                  ? getHospitalRequestMeta(item)
                  : `${item.quantity || 0} ${item.unit || 'units'} | ${item.donorName || 'Donor'}`
              }
              summary={item.description || item.hospitalName || item.assignedHospitalName}
              meta={
                item.kind === 'request'
                  ? item.hospitalName
                  : item.hospitalName || item.assignedHospitalName
              }
              urgent={Boolean(item.isUrgent || item.isEmergencyItem)}
              statusLabel={toTitleCase(item.status || item.workflowStage)}
              statusTone={getStatusTone(item.status || item.workflowStage)}
              onPress={() =>
                navigation.getParent()?.navigate('Queue', {
                  screen: 'ItemManagerDetail',
                  params: { item, kind: item.kind },
                })
              }
            />
          ))
        ) : (
          <DashboardPanel role="itemManager" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No pending approvals"
              description="New hospital item requests and donor item donations will appear here when action is needed."
            />
          </DashboardPanel>
        )}
      </View>
    </ScreenContainer>
  );
}
