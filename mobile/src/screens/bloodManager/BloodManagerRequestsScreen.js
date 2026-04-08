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
import { bloodManagerService } from '../../services/bloodManager.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  bloodQueueFilters,
  getBloodAppointmentMeta,
  getBloodAppointmentSubtitle,
  getBloodAppointmentTitle,
  getBloodRequestMeta,
  getBloodRequestSubtitle,
  getBloodRequestSummary,
  getBloodRequestTitle,
} from './bloodManagerHelpers';

export default function BloodManagerRequestsScreen({ navigation }) {
  const { theme } = useAppTheme();
  const [filter, setFilter] = useState('request');
  const [query, setQuery] = useState('');
  const requestsState = useAsyncData(bloodManagerService.getPendingRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const appointmentsState = useAsyncData(bloodManagerService.getPendingAppointments, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const rows = useMemo(() => {
    const source = filter === 'request' ? requestsState.data || [] : appointmentsState.data || [];
    const lowered = query.trim().toLowerCase();

    return source.filter((item) => {
      const haystack =
        filter === 'request'
          ? `${item.hospitalName || ''} ${item.bloodGroup || ''} ${item.priority || ''} ${item.description || ''}`
          : `${item.fullName || item.donorName || ''} ${item.hospitalName || ''} ${item.donorBloodGroup || ''} ${item.requestedBloodGroup || ''}`;
      return !lowered || haystack.toLowerCase().includes(lowered);
    });
  }, [appointmentsState.data, filter, query, requestsState.data]);

  const isLoading = filter === 'request' ? requestsState.loading : appointmentsState.loading;

  return (
    <ScreenContainer role="bloodManager">
      <RoleHeader
        role="bloodManager"
        eyebrow="Blood review queue"
        title="Hospital requests and donor responses"
        subtitle="Use this queue for first-step approvals, rejections, and donor response decisions."
        statusLabel={filter === 'request' ? 'Hospital review' : 'Donor review'}
        statusTone="info"
      />

      <ErrorBanner message={requestsState.error || appointmentsState.error} />

      <GlassCard role="bloodManager">
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search hospitals, blood groups, donors, or urgency"
          role="bloodManager"
        />
        <View style={styles.chipRow}>
          {bloodQueueFilters.map((item) => (
            <FilterChip
              key={item.value}
              label={item.label}
              active={filter === item.value}
              onPress={() => setFilter(item.value)}
              role="bloodManager"
            />
          ))}
        </View>
      </GlassCard>

      {isLoading && !rows.length ? <LoadingState label="Loading blood review queue..." /> : null}

      <View style={styles.stack}>
        {rows.length ? (
          rows.map((item) => (
            <RequestCard
              key={`${filter}-${item.id}`}
              role="bloodManager"
              icon={filter === 'request' ? 'water-alert-outline' : 'account-heart-outline'}
              title={filter === 'request' ? getBloodRequestTitle(item) : getBloodAppointmentTitle(item)}
              subtitle={filter === 'request' ? getBloodRequestSubtitle(item) : getBloodAppointmentSubtitle(item)}
              summary={
                filter === 'request'
                  ? getBloodRequestSummary(item)
                  : `Donor group ${item.donorBloodGroup || '-'} | Planned ${item.plannedUnits || 1} unit`
              }
              meta={filter === 'request' ? getBloodRequestMeta(item) : getBloodAppointmentMeta(item)}
              urgent={filter === 'request' && Boolean(item.isEmergency || item.isUrgent)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() => navigation.navigate('BloodManagerDetail', { item, kind: filter })}
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No cases in this queue"
              description="Pending hospital reviews and donor blood responses will appear here when action is needed."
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
