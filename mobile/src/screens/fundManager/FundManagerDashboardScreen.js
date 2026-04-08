import { View } from 'react-native';

import DashboardMetricCarousel from '../../components/cards/DashboardMetricCarousel';
import RequestCard from '../../components/cards/RequestCard';
import DashboardHero from '../../components/common/DashboardHero';
import { fundManagerDashboardBackground } from '../../components/common/dashboardBranding';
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
import { fundManagerService } from '../../services/fundManager.service';
import { formatCurrency, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  getFundDonationSubtitle,
  getFundDonationSummary,
  getFundDonationTitle,
} from './fundManagerHelpers';

export default function FundManagerDashboardScreen({ navigation }) {
  const { theme } = useAppTheme();
  const statsState = useAsyncData(fundManagerService.getStats, {
    focusRefresh: true,
    initialData: {},
  });
  const pendingState = useAsyncData(fundManagerService.getPendingFunds, {
    focusRefresh: true,
    initialData: [],
  });
  const dashboardStyles = createDashboardStyles(theme);

  if (statsState.loading && !statsState.data) {
    return (
      <ScreenContainer role="fundManager">
        <LoadingState label="Loading fund manager dashboard..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      role="fundManager"
      backgroundImage={fundManagerDashboardBackground}
      showBackgroundOrbs={false}
    >
      <DashboardHero
        role="fundManager"
        eyebrow="Fund manager dashboard"
        title="Review and verify hospital support"
        subtitle="Use this mobile dashboard to keep pending payment proof checks, verified totals, and hospital finance follow-up in one place."
        statusLabel={`${statsState.data?.totalPending || 0} pending`}
        statusTone={statsState.data?.totalPending ? 'warning' : 'success'}
      />

      <ErrorBanner message={statsState.error || pendingState.error} />

      <DashboardMetricCarousel
        role="fundManager"
        variant="dashboard"
        metrics={[
          {
            icon: 'cash-clock',
            label: 'Pending review',
            value: statsState.data?.totalPending ?? 0,
            helper: 'Fund submissions waiting for proof verification',
          },
          {
            icon: 'cash-check',
            label: 'Verified records',
            value: statsState.data?.totalVerified ?? 0,
            helper: 'Accepted donor fund submissions',
          },
          {
            icon: 'currency-lkr',
            label: 'Pending amount',
            value: formatCurrency(statsState.data?.totalPendingAmount),
            helper: 'Value still waiting for manager review',
          },
          {
            icon: 'currency-lkr',
            label: 'Verified amount',
            value: formatCurrency(statsState.data?.totalVerifiedAmount),
            helper: 'Verified hospital support so far',
          },
          {
            icon: 'hospital-box-outline',
            label: 'Active hospitals',
            value: statsState.data?.activeHospitals ?? 0,
            helper: 'Hospitals currently available for direct support',
          },
        ]}
      />

      <DashboardPanel
        role="fundManager"
        style={dashboardStyles.panelCard}
        title="Quick actions"
        description="Open the review queue to verify payments, or jump straight to processed finance history."
      >
        <View style={dashboardStyles.actionGrid}>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="fundManager"
              label="Open review queue"
              icon="clipboard-check-outline"
              onPress={() => navigation.getParent()?.navigate('Review')}
            />
          </View>
          <View style={dashboardStyles.actionHalf}>
            <ActionButton
              role="fundManager"
              variant="secondary"
              label="Open verification log"
              icon="history"
              onPress={() => navigation.getParent()?.navigate('Workflow')}
            />
          </View>
        </View>
      </DashboardPanel>

      <SectionHeader
        title="Pending verification preview"
        description="These donor payments are waiting for a final fund-manager decision."
        variant="dashboard"
      />
      <View style={dashboardStyles.stack}>
        {(pendingState.data || []).slice(0, 4).length ? (
          (pendingState.data || []).slice(0, 4).map((item) => (
            <RequestCard
              key={item.id}
              role="fundManager"
              variant="dashboard"
              icon="cash"
              title={getFundDonationTitle(item)}
              subtitle={getFundDonationSubtitle(item)}
              summary={getFundDonationSummary(item)}
              meta={item.paymentReference || '-'}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Review', {
                  screen: 'FundManagerDetail',
                  params: { donation: item },
                })
              }
            />
          ))
        ) : (
          <DashboardPanel role="fundManager" style={dashboardStyles.panelCard}>
            <EmptyState
              title="No pending payment reviews"
              description="New donor fund submissions will appear here when proof is uploaded for verification."
            />
          </DashboardPanel>
        )}
      </View>
    </ScreenContainer>
  );
}
