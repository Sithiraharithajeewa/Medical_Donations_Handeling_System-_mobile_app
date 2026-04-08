import { View } from 'react-native';

import DashboardMetricCarousel from '../../components/cards/DashboardMetricCarousel';
import RequestCard from '../../components/cards/RequestCard';
import DashboardHero from '../../components/common/DashboardHero';
import { bloodManagerDashboardBackground } from '../../components/common/dashboardBranding';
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
import { bloodManagerService } from '../../services/bloodManager.service';
import { toTitleCase } from '../../utils/formatters';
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

export default function BloodManagerDashboardScreen({ navigation }) {
  const { theme } = useAppTheme();
  const statsState = useAsyncData(bloodManagerService.getOverviewStats, {
    focusRefresh: true,
    initialData: {},
  });
  const requestsState = useAsyncData(bloodManagerService.getPendingRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const applicationsState = useAsyncData(
    bloodManagerService.getPendingAppointments,
    {
      focusRefresh: true,
      initialData: [],
    }
  );
  const dashboardStyles = createDashboardStyles(theme);

  if (statsState.loading && !statsState.data) {
    return (
      <ScreenContainer role="bloodManager">
        <LoadingState label="Loading blood manager dashboard..." />
      </ScreenContainer>
    );
  }

  const urgentCount = Number(statsState.data?.urgentPendingReview || 0);

  return (
    <ScreenContainer
      role="bloodManager"
      backgroundImage={bloodManagerDashboardBackground}
      showBackgroundOrbs={false}
    >
      <DashboardHero
        role="bloodManager"
        eyebrow="Blood manager dashboard"
        title="Blood request review and donor coordination"
        subtitle="Approve hospital needs, publish safe donor-visible cases, and keep appointments moving toward completion."
        statusLabel={`${urgentCount} emergency`}
        statusTone={urgentCount > 0 ? 'danger' : 'success'}
      />

      <ErrorBanner
        message={statsState.error || requestsState.error || applicationsState.error}
      />

      <DashboardMetricCarousel
        role="bloodManager"
        variant="dashboard"
        metrics={[
          {
            icon: 'clipboard-pulse-outline',
            label: 'Pending review',
            value: statsState.data?.pendingReview ?? 0,
            helper: 'Hospital blood requests still waiting for blood-bank approval',
          },
          {
            icon: 'alert-circle-outline',
            label: 'Emergency cases',
            value: statsState.data?.urgentPendingReview ?? 0,
            helper: 'Emergency requests that should stay at the top of review',
          },
          {
            icon: 'account-search-outline',
            label: 'Donor responses',
            value: statsState.data?.pendingAppointments ?? 0,
            helper: 'New donor responses waiting for matching review',
          },
          {
            icon: 'calendar-heart',
            label: 'Scheduled visits',
            value: statsState.data?.scheduledAppointments ?? 0,
            helper: 'Appointments already confirmed with donors',
          },
          {
            icon: 'database-outline',
            label: 'Blood stock groups',
            value: statsState.data?.inventoryRecords ?? 0,
            helper: 'Inventory groups currently holding available blood units',
          },
        ]}
      />

      <DashboardPanel
        role="bloodManager"
        style={dashboardStyles.panelCard}
        title="Quick actions"
        description="Use mobile for the urgent review queue, donor response decisions, and active scheduling work."
      >
        <View style={dashboardStyles.actionGrid}>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="bloodManager"
              label="Open review queue"
              icon="clipboard-clock-outline"
              onPress={() => navigation.getParent()?.navigate('Requests')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="bloodManager"
              variant="secondary"
              label="Open workflow"
              icon="calendar-heart"
              onPress={() => navigation.getParent()?.navigate('Workflow')}
            />
          </View>
        </View>
      </DashboardPanel>

      <SectionHeader
        title="Pending hospital requests"
        description="These are the blood requests that still need a blood-manager decision."
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {(requestsState.data || []).slice(0, 3).length ? (
          (requestsState.data || []).slice(0, 3).map((item) => (
            <RequestCard
              key={`request-${item.id}`}
              role="bloodManager"
              variant="dashboard"
              icon="water-alert-outline"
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
          <DashboardPanel role="bloodManager" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No blood requests awaiting review"
              description="New hospital blood requests will appear here as soon as they enter the review queue."
            />
          </DashboardPanel>
        )}
      </View>

      <SectionHeader
        title="New donor responses"
        description="These donors have responded to open blood requests and are waiting for compatibility review."
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {(applicationsState.data || []).slice(0, 3).length ? (
          (applicationsState.data || []).slice(0, 3).map((item) => (
            <RequestCard
              key={`appointment-${item.id}`}
              role="bloodManager"
              variant="dashboard"
              icon="account-heart-outline"
              title={getBloodAppointmentTitle(item)}
              subtitle={getBloodAppointmentSubtitle(item)}
              summary={`Donor group ${item.donorBloodGroup || '-'} | Planned ${item.plannedUnits || 1} unit`}
              meta={getBloodAppointmentMeta(item)}
              urgent={false}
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
          <DashboardPanel role="bloodManager" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No donor responses waiting"
              description="Donor blood responses will appear here once hospitals publish compatible requests."
            />
          </DashboardPanel>
        )}
      </View>
    </ScreenContainer>
  );
}
