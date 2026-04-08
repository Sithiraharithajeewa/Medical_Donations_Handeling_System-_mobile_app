import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import FilterChip from '../../components/form/FilterChip';
import SearchInput from '../../components/form/SearchInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { hospitalService } from '../../services/hospital.service';
import { toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  canHospitalEditRequest,
  getHospitalRequestLockMessage,
  getHospitalRequestMeta,
  getHospitalRequestStatusSummary,
  getHospitalRequestTitle,
  isHospitalRequestClosed,
} from './hospitalHelpers';

const requestFilters = ['All', 'Open', 'Urgent', 'Editable', 'Closed'];

export default function HospitalRequestsScreen({ navigation }) {
  const { theme } = useAppTheme();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const requestsState = useAsyncData(hospitalService.getMyRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const filteredRequests = useMemo(() => {
    const lowered = query.trim().toLowerCase();
    return (requestsState.data || []).filter((item) => {
      const matchesQuery =
        !lowered ||
        String(getHospitalRequestTitle(item)).toLowerCase().includes(lowered) ||
        String(item.hospitalName || '').toLowerCase().includes(lowered) ||
        String(item.status || '').toLowerCase().includes(lowered);

      const closed = isHospitalRequestClosed(item);
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Open' && !closed) ||
        (filter === 'Closed' && closed) ||
        (filter === 'Urgent' && item.isUrgent) ||
        (filter === 'Editable' && canHospitalEditRequest(item));

      return matchesQuery && matchesFilter;
    });
  }, [filter, query, requestsState.data]);

  return (
    <ScreenContainer role="hospital">
      <RoleHeader
        role="hospital"
        eyebrow="My requests"
        title="Track every hospital request"
        subtitle="Open a request to review the timeline, edit-window status, remaining quantity, and manager notes."
        statusLabel={`${filteredRequests.length} visible`}
        statusTone="info"
      />

      <ErrorBanner message={requestsState.error} />

      <GlassCard role="hospital">
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search by item, blood group, or status"
          role="hospital"
        />
        <View style={styles.filterRow}>
          {requestFilters.map((item) => (
            <FilterChip
              key={item}
              label={item}
              active={filter === item}
              onPress={() => setFilter(item)}
              role="hospital"
            />
          ))}
        </View>
        <ActionButton
          role="hospital"
          label="Create new request"
          icon="plus-circle-outline"
          onPress={() => navigation.navigate('HospitalCreateRequest')}
        />
      </GlassCard>

      <SectionHeader
        title="Request queue"
        description="Tap any request to open the timeline, remaining quantity, and hospital action state."
      />

      {requestsState.loading && !requestsState.data?.length ? (
        <LoadingState label="Loading requests..." />
      ) : null}

      <View style={styles.stack}>
        {filteredRequests.length ? (
          filteredRequests.map((item) => (
            <RequestCard
              key={item.id}
              role="hospital"
              icon={String(item.requestType || '').toUpperCase() === 'BLOOD' ? 'water-outline' : 'package-variant-closed'}
              title={getHospitalRequestTitle(item)}
              subtitle={getHospitalRequestMeta(item)}
              summary={getHospitalRequestStatusSummary(item) || item.description || getHospitalRequestLockMessage(item)}
              meta={
                canHospitalEditRequest(item)
                  ? 'Editable now from the hospital app'
                  : getHospitalRequestLockMessage(item) || item.modificationMessage || ''
              }
              urgent={Boolean(item.isUrgent)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() => navigation.navigate('HospitalRequestDetail', { request: item })}
            />
          ))
        ) : (
          <GlassCard role="hospital">
            <EmptyState
              title="No requests match this view"
              description="Try a different filter or create a new hospital request."
            />
          </GlassCard>
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    filterRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
    stack: {
      gap: theme.spacing.md,
    },
  });
}
