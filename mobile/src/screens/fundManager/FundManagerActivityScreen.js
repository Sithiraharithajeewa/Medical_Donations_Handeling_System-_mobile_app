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
import { fundManagerService } from '../../services/fundManager.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  getFundDonationMeta,
  getFundDonationSubtitle,
  getFundDonationSummary,
  getFundDonationTitle,
} from './fundManagerHelpers';

export default function FundManagerActivityScreen() {
  const { theme } = useAppTheme();
  const allFundsState = useAsyncData(fundManagerService.getAllFunds, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="fundManager">
      <RoleHeader
        role="fundManager"
        eyebrow="Activity"
        title="All fund donation activity"
        subtitle="This history view gives finance audit visibility across pending, verified, and rejected donor payments."
        statusLabel={`${allFundsState.data?.length || 0} records`}
        statusTone="info"
      />

      <ErrorBanner message={allFundsState.error} />

      <SectionHeader
        title="Donation activity"
        description="Recent donor submissions across every finance review status."
      />
      <View style={styles.stack}>
        {(allFundsState.data || []).length ? (
          (allFundsState.data || []).slice(0, 12).map((item) => (
            <RequestCard
              key={item.id}
              role="fundManager"
              icon="cash"
              title={getFundDonationTitle(item)}
              subtitle={getFundDonationSubtitle(item)}
              summary={getFundDonationSummary(item)}
              meta={getFundDonationMeta(item)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
            />
          ))
        ) : (
          <GlassCard role="fundManager">
            <EmptyState
              title="No fund activity yet"
              description="Fund donation records will appear here once donors begin submitting payment proofs."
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
