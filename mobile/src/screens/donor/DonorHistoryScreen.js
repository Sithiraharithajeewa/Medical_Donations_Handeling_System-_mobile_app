import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import FilterChip from '../../components/form/FilterChip';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { formatCurrency, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';

const historyFilters = ['All', 'Blood', 'Items', 'Funds'];

export default function DonorHistoryScreen() {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState('All');
  const bloodState = useAsyncData(donorService.getBloodHistory, {
    focusRefresh: true,
    initialData: [],
  });
  const itemState = useAsyncData(donorService.getItemHistory, {
    focusRefresh: true,
    initialData: [],
  });
  const fundState = useAsyncData(donorService.getFundHistory, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const rows = useMemo(() => {
    const bloodRows = (bloodState.data || []).map((item) => ({
      id: `blood-${item.id}`,
      type: 'Blood',
      icon: 'water-outline',
      title: item.hospitalName || 'Blood donation booking',
      subtitle: item.requestedBloodGroup ? `${item.requestedBloodGroup} request` : item.donorBloodGroup || 'Blood donation',
      summary: item.notes || `${item.status || 'Applied'} blood workflow record`,
      meta: formatDateTime(item.createdAt || item.completedAt),
      status: item.status,
      sortAt: new Date(item.createdAt || item.completedAt || 0).getTime() || 0,
    }));
    const itemRows = (itemState.data || []).map((item) => ({
      id: `item-${item.id}`,
      type: 'Items',
      icon: 'package-variant-closed',
      title: item.itemName || 'Medical item donation',
      subtitle: item.hospitalName || item.assignedHospitalName || 'Hospital support',
      summary: item.workflowStage || item.description || 'Item donation record',
      meta: formatDateTime(item.createdAt),
      status: item.status,
      sortAt: new Date(item.createdAt || 0).getTime() || 0,
    }));
    const fundRows = (fundState.data || []).map((item) => ({
      id: `fund-${item.id}`,
      type: 'Funds',
      icon: 'cash',
      title: item.hospitalName || 'Fund donation',
      subtitle: formatCurrency(item.amount),
      summary: item.paymentReference || item.transactionId || 'Payment reference saved',
      meta: formatDateTime(item.createdAt),
      status: item.status,
      sortAt: new Date(item.createdAt || 0).getTime() || 0,
    }));

    return [...bloodRows, ...itemRows, ...fundRows]
      .filter((item) => filter === 'All' || item.type === filter)
      .sort((left, right) => right.sortAt - left.sortAt);
  }, [bloodState.data, filter, fundState.data, itemState.data]);

  return (
    <ScreenContainer role="donor">
      <RoleHeader
        role="donor"
        eyebrow="Donation history"
        title="Your contribution record"
        subtitle="Track every blood, item, and fund action from one place."
        statusLabel={`${rows.length} records`}
        statusTone="info"
      />

      <ErrorBanner message={bloodState.error || itemState.error || fundState.error} />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filters}>
          {historyFilters.map((value) => (
            <FilterChip
              key={value}
              label={value}
              active={filter === value}
              onPress={() => setFilter(value)}
              role="donor"
            />
          ))}
        </View>
      </ScrollView>

      {bloodState.loading || itemState.loading || fundState.loading ? (
        <LoadingState label="Loading donation history..." />
      ) : null}

      <View style={styles.stack}>
        {rows.length === 0 && !bloodState.loading && !itemState.loading && !fundState.loading ? (
          <GlassCard role="donor">
            <EmptyState
              title="No history for this filter"
              description="Once you submit blood, item, or fund support, it will appear here."
            />
          </GlassCard>
        ) : null}

        {rows.map((item) => (
          <RequestCard
            key={item.id}
            role="donor"
            icon={item.icon}
            title={item.title}
            subtitle={item.subtitle}
            summary={item.summary}
            meta={item.meta}
            statusLabel={toTitleCase(item.status)}
            statusTone={getStatusTone(item.status)}
          />
        ))}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    filters: {
      flexDirection: 'row',
      gap: 10,
      paddingRight: theme.spacing.screen,
    },
    stack: {
      gap: theme.spacing.md,
    },
  });
}
