import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import FilterChip from '../../components/form/FilterChip';
import SearchInput from '../../components/form/SearchInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { fundManagerService } from '../../services/fundManager.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  fundReviewFilters,
  getFundDonationMeta,
  getFundDonationSubtitle,
  getFundDonationSummary,
  getFundDonationTitle,
} from './fundManagerHelpers';

export default function FundManagerReviewScreen({ navigation }) {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState('PENDING_VERIFICATION');
  const [query, setQuery] = useState('');
  const pendingState = useAsyncData(fundManagerService.getPendingFunds, {
    focusRefresh: true,
    initialData: [],
  });
  const verifiedState = useAsyncData(() => fundManagerService.getFundsByStatus('VERIFIED'), {
    focusRefresh: true,
    initialData: [],
  });
  const rejectedState = useAsyncData(() => fundManagerService.getFundsByStatus('REJECTED'), {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const source =
    filter === 'PENDING_VERIFICATION'
      ? pendingState
      : filter === 'VERIFIED'
        ? verifiedState
        : rejectedState;

  const rows = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    return (source.data || []).filter((item) => {
      const haystack = `${item.donorName || ''} ${item.hospitalName || ''} ${item.paymentReference || ''} ${item.paymentMethod || ''} ${item.status || ''}`;
      return !lowered || haystack.toLowerCase().includes(lowered);
    });
  }, [query, source.data]);

  return (
    <ScreenContainer role="fundManager">
      <RoleHeader
        role="fundManager"
        eyebrow="Fund review"
        title="Manage finance verification decisions"
        subtitle="Review donor payment proofs, hospital targets, and final verification notes from one clean mobile queue."
        statusLabel={toTitleCase(filter)}
        statusTone={filter === 'PENDING_VERIFICATION' ? 'warning' : filter === 'VERIFIED' ? 'success' : 'danger'}
      />

      <ErrorBanner message={pendingState.error || verifiedState.error || rejectedState.error} />

      <GlassCard role="fundManager">
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search donor, hospital, or payment reference"
          role="fundManager"
        />
        <View style={styles.chipRow}>
          {fundReviewFilters.map((item) => (
            <FilterChip
              key={item.value}
              label={item.label}
              active={filter === item.value}
              onPress={() => setFilter(item.value)}
              role="fundManager"
            />
          ))}
        </View>
      </GlassCard>

      {source.loading && !rows.length ? <LoadingState label="Loading fund review queue..." /> : null}

      <View style={styles.stack}>
        {rows.length ? (
          rows.map((item) => (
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
              onPress={() => navigation.navigate('FundManagerDetail', { donation: item })}
            />
          ))
        ) : (
          <GlassCard role="fundManager">
            <EmptyState
              title="No donations in this view"
              description="Switch between pending, verified, and rejected records to review another slice of the finance workflow."
            />
          </GlassCard>
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    stack: {
      gap: theme.spacing.md,
    },
  });
}
