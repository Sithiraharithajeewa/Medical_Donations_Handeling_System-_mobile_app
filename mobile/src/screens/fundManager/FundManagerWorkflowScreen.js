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

export default function FundManagerWorkflowScreen() {
  const { theme } = useAppTheme();
  const verifiedState = useAsyncData(() => fundManagerService.getFundsByStatus('VERIFIED'), {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="fundManager">
      <RoleHeader
        role="fundManager"
        eyebrow="Verification log"
        title="Verified fund workflow"
        subtitle="This log shows which donor payments already cleared review and are now safe for hospital reporting."
        statusLabel={`${verifiedState.data?.length || 0} verified`}
        statusTone="success"
      />

      <ErrorBanner message={verifiedState.error} />

      <SectionHeader
        title="Verified donations"
        description="These donor payments already passed proof verification and now count as accepted hospital support."
      />
      <View style={styles.stack}>
        {(verifiedState.data || []).length ? (
          (verifiedState.data || []).map((item) => (
            <RequestCard
              key={item.id}
              role="fundManager"
              icon="cash-check"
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
              title="No verified donations yet"
              description="Verified fund records will appear here once the review workflow starts clearing donor payments."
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
