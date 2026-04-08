import { View } from 'react-native';

import DashboardMetricCarousel from '../../components/cards/DashboardMetricCarousel';
import RequestCard from '../../components/cards/RequestCard';
import DashboardHero from '../../components/common/DashboardHero';
import { indexDashboardBackground } from '../../components/common/dashboardBranding';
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
import { hospitalService } from '../../services/hospital.service';
import { formatCurrency, formatDate, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  canHospitalEditRequest,
  getHospitalRequestMeta,
  getHospitalRequestTitle,
  isHospitalRequestClosed,
} from './hospitalHelpers';

export default function HospitalDashboardScreen({ navigation }) {
  const { theme } = useAppTheme();
  const hospitalState = useAsyncData(hospitalService.getHospital, { focusRefresh: true });
  const requestsState = useAsyncData(hospitalService.getMyRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const urgentState = useAsyncData(hospitalService.getUrgentRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const fundsState = useAsyncData(hospitalService.getReceivedFunds, {
    focusRefresh: true,
    initialData: [],
  });
  const bookingsState = useAsyncData(hospitalService.getUpcomingBookings, {
    focusRefresh: true,
    initialData: [],
  });
  const dashboardStyles = createDashboardStyles(theme);

  const requests = requestsState.data || [];
  const activeRequests = requests.filter((item) => !isHospitalRequestClosed(item));
  const editableRequests = requests.filter((item) => canHospitalEditRequest(item));
  const totalFunds = (fundsState.data || []).reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  if (hospitalState.loading && !hospitalState.data) {
    return (
      <ScreenContainer role="hospital">
        <LoadingState label="Loading hospital dashboard..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      role="hospital"
      backgroundImage={indexDashboardBackground}
      showBackgroundOrbs={false}
    >
      <DashboardHero
        role="hospital"
        eyebrow="Hospital dashboard"
        title={
          hospitalState.data?.hospitalName ||
          hospitalState.data?.name ||
          'Hospital workspace'
        }
        subtitle="Create urgent requests quickly, follow donor movement clearly, and keep track of what is still editable from mobile."
        statusLabel={`${urgentState.data?.length || 0} urgent`}
        statusTone={urgentState.data?.length ? 'danger' : 'success'}
      />

      <ErrorBanner
        message={
          hospitalState.error ||
          requestsState.error ||
          urgentState.error ||
          fundsState.error ||
          bookingsState.error
        }
      />

      <DashboardMetricCarousel
        role="hospital"
        variant="dashboard"
        metrics={[
          {
            icon: 'clipboard-pulse-outline',
            label: 'Active requests',
            value: activeRequests.length,
            helper: 'Requests still moving through review, donor response, or fulfillment',
          },
          {
            icon: 'alert-circle-outline',
            label: 'Urgent requests',
            value: urgentState.data?.length || 0,
            helper: 'Emergency and high-priority requests needing fast follow-up',
          },
          {
            icon: 'file-document-edit-outline',
            label: 'Editable now',
            value: editableRequests.length,
            helper: 'Pending requests still inside the hospital edit window',
          },
          {
            icon: 'cash-check',
            label: 'Funds received',
            value: formatCurrency(totalFunds),
            helper: 'Verified hospital fund support so far',
          },
          {
            icon: 'calendar-heart',
            label: 'Upcoming bookings',
            value: bookingsState.data?.length || 0,
            helper: 'Donor bookings that still need coordination',
          },
        ]}
      />

      <DashboardPanel
        role="hospital"
        style={dashboardStyles.panelCard}
        title="Quick actions"
        description="Use mobile for urgent creation, follow-up, and quick request corrections before the edit window closes."
      >
        <View style={dashboardStyles.actionGrid}>
          <View style={dashboardStyles.actionFull}>
            <ActionButton
              role="hospital"
              label="Create urgent request"
              icon="plus-circle-outline"
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'HospitalCreateRequest',
                })
              }
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="hospital"
              variant="secondary"
              label="Open my requests"
              icon="clipboard-text-outline"
              onPress={() => navigation.getParent()?.navigate('Requests')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="hospital"
              variant="secondary"
              label="View updates"
              icon="bell-outline"
              onPress={() => navigation.getParent()?.navigate('Updates')}
            />
          </View>
        </View>
      </DashboardPanel>

      <SectionHeader
        title="Urgent request preview"
        description="These need the fastest hospital attention."
        actionLabel="View all"
        onActionPress={() => navigation.getParent()?.navigate('Requests')}
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {(urgentState.data || []).slice(0, 3).length ? (
          (urgentState.data || []).slice(0, 3).map((item) => (
            <RequestCard
              key={item.id}
              role="hospital"
              variant="dashboard"
              icon={
                String(item.requestType || '').toUpperCase() === 'BLOOD'
                  ? 'water-outline'
                  : 'package-variant-closed'
              }
              title={getHospitalRequestTitle(item)}
              subtitle={item.hospitalName}
              summary={item.description}
              meta={getHospitalRequestMeta(item)}
              urgent
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'HospitalRequestDetail',
                  params: { request: item },
                })
              }
            />
          ))
        ) : (
          <DashboardPanel role="hospital" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No urgent requests right now"
              description="Create a new request when something changes, or track your active records from the requests tab."
            />
          </DashboardPanel>
        )}
      </View>

      <SectionHeader
        title="Upcoming donor bookings"
        description="These are the next hospital-side follow-ups already in motion."
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {(bookingsState.data || []).slice(0, 2).length ? (
          (bookingsState.data || []).slice(0, 2).map((item) => (
            <RequestCard
              key={item.id}
              role="hospital"
              variant="dashboard"
              icon="calendar-heart"
              title={item.fullName || item.donorName || 'Donor booking'}
              subtitle={item.hospitalName || hospitalState.data?.hospitalName}
              summary={item.notes || item.status}
              meta={`${formatDate(item.appointmentDate || item.donationDate)} | ${item.timeSlot || item.donationTime || '-'}`}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
            />
          ))
        ) : (
          <DashboardPanel role="hospital" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No upcoming donor bookings"
              description="Pending or confirmed donor bookings will appear here once blood support is in motion."
            />
          </DashboardPanel>
        )}
      </View>
    </ScreenContainer>
  );
}
