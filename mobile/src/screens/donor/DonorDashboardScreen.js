import { StyleSheet, View } from 'react-native';

import MetricCard from '../../components/cards/MetricCard';
import NotificationCard from '../../components/cards/NotificationCard';
import RequestCard from '../../components/cards/RequestCard';
import DashboardHero from '../../components/common/DashboardHero';
import { donorDashboardBackground } from '../../components/common/dashboardBranding';
import DashboardPanel from '../../components/common/DashboardPanel';
import { createDashboardStyles } from '../../components/common/dashboardStyles';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import LoadingState from '../../components/common/LoadingState';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import { useAppSession } from '../../context/AppSessionContext';
import { useNotifications } from '../../context/NotificationContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { alpha } from '../../theme';
import { formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { isActionableRequest, isUrgentRequest } from './donorFormHelpers';

export default function DonorDashboardScreen({ navigation }) {
  const { theme } = useAppTheme();
  const { session } = useAppSession();
  const { items: notifications, error: notificationsError } = useNotifications();
  const profileState = useAsyncData(donorService.getProfile, { focusRefresh: true });
  const statsState = useAsyncData(donorService.getOverviewStats, {
    focusRefresh: true,
    initialData: {},
  });
  const requestsState = useAsyncData(donorService.getApprovedRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);
  const dashboardStyles = createDashboardStyles(theme);

  const actionableRequests = (requestsState.data || []).filter(isActionableRequest);
  const urgentRequests = actionableRequests.filter(isUrgentRequest).slice(0, 3);
  const latestNotifications = (notifications || []).slice(0, 2);
  const openRequestsTab = (params) => navigation.getParent()?.navigate('Requests', params);
  const openHistoryTab = () => navigation.getParent()?.navigate('History');
  const openNotificationsTab = () => navigation.getParent()?.navigate('Notifications');
  const quickMetrics = [
    {
      icon: 'water-outline',
      label: 'Blood donations',
      value: statsState.data?.totalBlood ?? 0,
      helper: 'Completed donor blood records',
    },
    {
      icon: 'hospital-box-outline',
      label: 'Item donations',
      value: statsState.data?.totalItems ?? 0,
      helper: 'Submitted medical item donations',
    },
    {
      icon: 'cash-multiple',
      label: 'Fund support',
      value: statsState.data?.totalFunds ?? 0,
      helper: 'Fund donations linked to hospitals',
    },
    {
      icon: 'alert-circle-outline',
      label: 'Open requests',
      value: actionableRequests.length,
      helper: 'Hospital requests currently open for donor action',
    },
  ];

  if (profileState.loading && !profileState.data) {
    return (
      <ScreenContainer role="donor">
        <LoadingState label="Loading donor dashboard..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      role="donor"
      backgroundImage={donorDashboardBackground}
      showBackgroundOrbs={false}
    >
      <DashboardHero
        role="donor"
        eyebrow="Donor dashboard"
        title={`Welcome back, ${profileState.data?.fullName || session.displayName}`}
        subtitle="See urgent needs, start the right donation flow quickly, and keep your contribution status in view."
        statusLabel={`${urgentRequests.length} urgent`}
        statusTone={urgentRequests.length > 0 ? 'danger' : 'success'}
      />

      <ErrorBanner
        message={
          profileState.error ||
          statsState.error ||
          requestsState.error ||
          notificationsError
        }
      />

      <SectionHeader
        eyebrow="Overview"
        title="Your mobile impact snapshot"
        description="These cards keep your live contribution counts visible without making the dashboard feel heavy."
        variant="dashboard"
      />
      <View style={styles.metricsGrid}>
        {quickMetrics.map((metric) => (
          <View key={metric.label} style={styles.metricCell}>
            <MetricCard metric={metric} role="donor" compact variant="dashboard" />
          </View>
        ))}
      </View>

      <DashboardPanel
        role="donor"
        style={dashboardStyles.panelCard}
        title="Quick actions"
        description="Fast actions stay one tap away so you can respond without browsing deep menus."
      >
        <View style={dashboardStyles.actionGrid}>
          <View style={dashboardStyles.actionFull}>
            <ActionButton
              role="donor"
              label="Browse requests"
              icon="clipboard-text-outline"
              onPress={() => openRequestsTab()}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="donor"
              variant="secondary"
              label="Donate blood"
              icon="water-outline"
              onPress={() => navigation.navigate('DonorBloodDonation')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="donor"
              variant="secondary"
              label="Donate items"
              icon="hospital-box-outline"
              onPress={() => navigation.navigate('DonorItemDonation')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="donor"
              variant="secondary"
              label="Donate funds"
              icon="cash"
              onPress={() => navigation.navigate('DonorFundDonation')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="donor"
              variant="secondary"
              label="Donation history"
              icon="history"
              onPress={() => openHistoryTab()}
            />
          </View>
        </View>
      </DashboardPanel>

      <SectionHeader
        title="Urgent requests"
        description="These are the requests that need faster donor attention right now."
        actionLabel="See all"
        onActionPress={() => openRequestsTab()}
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {urgentRequests.length === 0 ? (
          <DashboardPanel role="donor" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No urgent requests right now"
              description="You can still browse open hospital requests or go straight into a donation flow."
            />
          </DashboardPanel>
        ) : (
          urgentRequests.map((item) => (
            <RequestCard
              key={item.id}
              role="donor"
              icon={
                item.requestType === 'BLOOD'
                  ? 'water-outline'
                  : 'package-variant-closed'
              }
              title={
                item.requestType === 'BLOOD'
                  ? `${item.bloodGroup} blood needed`
                  : item.itemName || item.itemCode
              }
              subtitle={item.hospitalName}
              summary={item.description}
              meta={`Needed by ${formatDate(item.requiredDate)} | ${toTitleCase(item.priority)} priority`}
              urgent
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              variant="dashboard"
              onPress={() =>
                openRequestsTab({ screen: 'DonorRequestDetail', params: { item } })
              }
            />
          ))
        )}
      </View>

      <SectionHeader
        title="Latest updates"
        description="Unread system messages and reminders stay close to the top on mobile."
        actionLabel="Open updates"
        onActionPress={() => openNotificationsTab()}
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {latestNotifications.length === 0 ? (
          <DashboardPanel role="donor" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No recent updates"
              description="Notifications will appear here when your donations, requests, or reviews move forward."
            />
          </DashboardPanel>
        ) : (
          latestNotifications.map((item) => (
            <NotificationCard
              key={item.id}
              role="donor"
              variant="dashboard"
              item={{
                title: toTitleCase(item.type || 'Update'),
                description: item.message,
                meta: formatDateTime(item.createdAt),
                status: item.isRead ? 'Read' : 'Unread',
                tone: item.isRead ? 'info' : 'warning',
                icon: item.isRead ? 'bell-outline' : 'bell-ring-outline',
              }}
            />
          ))
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    metricsGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    metricCell: {
      width: '48%',
    },
  });
}
