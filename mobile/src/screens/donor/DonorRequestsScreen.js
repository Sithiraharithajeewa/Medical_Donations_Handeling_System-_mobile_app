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
import SearchInput from '../../components/form/SearchInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { formatDate, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  donorRequestFilters,
  isActionableRequest,
  isUrgentRequest,
} from './donorFormHelpers';

export default function DonorRequestsScreen({ navigation }) {
  const { theme } = useAppTheme();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const requestsState = useAsyncData(donorService.getApprovedRequests, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  const requestCards = useMemo(
    () =>
      (requestsState.data || [])
        .filter(isActionableRequest)
        .map((item) => ({
          ...item,
          kind: item.requestType,
          searchKey: `${item.hospitalName} ${item.itemName || ''} ${item.bloodGroup || ''} ${item.description || ''}`.toLowerCase(),
        })),
    [requestsState.data],
  );

  const cards = useMemo(() => {
    return requestCards.filter((item) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Blood' && item.kind === 'BLOOD') ||
        (filter === 'Item' && item.kind === 'ITEM');

      const matchesSearch =
        !search.trim() || item.searchKey.includes(search.trim().toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [filter, requestCards, search]);

  return (
    <ScreenContainer role="donor">
      <RoleHeader
        role="donor"
        eyebrow="Browse requests"
        title="Find the best way to help"
        subtitle="Review compatible blood requests and open item requests. Direct fund support stays available from the donor dashboard."
        statusLabel={`${cards.length} results`}
        statusTone="info"
      />

      <ErrorBanner message={requestsState.error} />

      <SearchInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search hospitals, blood groups, items, or support type"
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filters}>
          {donorRequestFilters.map((value) => (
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

      {requestsState.loading ? (
        <LoadingState label="Loading requests..." />
      ) : null}

      <View style={styles.stack}>
        {cards.length === 0 && !requestsState.loading ? (
          <GlassCard role="donor">
            <EmptyState
              title="No matching support options"
              description="Adjust the search or filters to see more hospital requests."
            />
          </GlassCard>
        ) : null}

        {cards.map((item) => (
          <RequestCard
            key={item.id}
            role="donor"
            icon={
              item.kind === 'BLOOD'
                ? 'water-outline'
                : 'package-variant-closed'
            }
            title={
              item.kind === 'BLOOD'
                ? `${item.bloodGroup} blood needed`
                : item.itemName || item.itemCode || 'Medical item support'
            }
            subtitle={item.hospitalName}
            summary={
              item.kind === 'BLOOD'
                ? `${item.openMatchUnits ?? item.remainingUnits ?? item.quantity ?? item.bloodUnits ?? 0} donor unit(s) still needed`
                : item.description || 'Review the request details before responding.'
            }
            meta={
              `Needed by ${formatDate(item.requiredDate)} | ${toTitleCase(item.priority)} priority`
            }
            urgent={isUrgentRequest(item)}
            statusLabel={toTitleCase(item.status)}
            statusTone={getStatusTone(item.status)}
            onPress={() => navigation.navigate('DonorRequestDetail', { item })}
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
