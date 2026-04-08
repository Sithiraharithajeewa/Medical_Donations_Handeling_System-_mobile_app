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
import { itemManagerService } from '../../services/itemManager.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { getHospitalRequestMeta, getHospitalRequestTitle } from '../hospital/hospitalHelpers';

const queueFilters = [
  { label: 'Hospital requests', value: 'request' },
  { label: 'Donor donations', value: 'donation' },
];

export default function ItemManagerQueueScreen({ navigation }) {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState('request');
  const [query, setQuery] = useState('');
  const requestsState = useAsyncData(itemManagerService.getPendingRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const donationsState = useAsyncData(itemManagerService.getPendingItemDonations, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const rows = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    const source = filter === 'request' ? requestsState.data || [] : donationsState.data || [];
    return source.filter((item) => {
      const haystack =
        filter === 'request'
          ? `${getHospitalRequestTitle(item)} ${item.hospitalName || ''} ${item.status || ''}`
          : `${item.itemName || ''} ${item.donorName || ''} ${item.hospitalName || ''} ${item.status || ''}`;
      return !lowered || haystack.toLowerCase().includes(lowered);
    });
  }, [donationsState.data, filter, query, requestsState.data]);

  return (
    <ScreenContainer role="itemManager">
      <RoleHeader
        role="itemManager"
        eyebrow="Approval queue"
        title="Review pending queue items"
        subtitle="Queue cards stay short and decision-ready so the manager can approve or reject without losing context."
        statusLabel={filter === 'request' ? 'Hospital flow' : 'Donation flow'}
        statusTone="info"
      />

      <ErrorBanner message={requestsState.error || donationsState.error} />

      <GlassCard role="itemManager">
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search queue items"
          role="itemManager"
        />
        <View style={styles.chipRow}>
          {queueFilters.map((item) => (
            <FilterChip
              key={item.value}
              label={item.label}
              active={filter === item.value}
              onPress={() => setFilter(item.value)}
              role="itemManager"
            />
          ))}
        </View>
      </GlassCard>

      {(filter === 'request' ? requestsState.loading : donationsState.loading) && !rows.length ? (
        <LoadingState label="Loading queue..." />
      ) : null}

      <View style={styles.stack}>
        {rows.length ? (
          rows.map((item) => (
            <RequestCard
              key={`${filter}-${item.id}`}
              role="itemManager"
              icon={filter === 'request' ? 'hospital-box-outline' : 'package-variant'}
              title={filter === 'request' ? getHospitalRequestTitle(item) : item.itemName || 'Medical item donation'}
              subtitle={
                filter === 'request'
                  ? getHospitalRequestMeta(item)
                  : `${item.quantity || 0} ${item.unit || 'units'} • ${item.donorName || 'Donor'}`
              }
              summary={item.description || item.hospitalName || item.assignedHospitalName}
              meta={filter === 'request' ? item.hospitalName : item.hospitalName || item.assignedHospitalName}
              urgent={Boolean(item.isUrgent || item.isEmergencyItem)}
              statusLabel={toTitleCase(item.status || item.workflowStage)}
              statusTone={getStatusTone(item.status || item.workflowStage)}
              onPress={() => navigation.navigate('ItemManagerDetail', { item, kind: filter })}
            />
          ))
        ) : (
          <GlassCard role="itemManager">
            <EmptyState
              title="No queue items right now"
              description="When the next approval needs your attention, it will appear here."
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
