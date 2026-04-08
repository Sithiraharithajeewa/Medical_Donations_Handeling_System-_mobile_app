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
import { bloodManagerService } from '../../services/bloodManager.service';
import { formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  getBloodAppointmentMeta,
  getBloodAppointmentSubtitle,
  getBloodAppointmentTitle,
  getWorkflowMeta,
} from './bloodManagerHelpers';

export default function BloodManagerWorkflowScreen({ navigation }) {
  const { theme } = useAppTheme();
  const matchedState = useAsyncData(bloodManagerService.getMatchedAppointments, {
    focusRefresh: true,
    initialData: [],
  });
  const scheduledState = useAsyncData(bloodManagerService.getConfirmedAppointments, {
    focusRefresh: true,
    initialData: [],
  });
  const inventoryState = useAsyncData(bloodManagerService.getInventory, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="bloodManager">
      <RoleHeader
        role="bloodManager"
        eyebrow="Blood workflow"
        title="Matched donors, schedules, and stock"
        subtitle="This keeps active donor coordination and usable blood stock visible from mobile."
        statusLabel={`${scheduledState.data?.length || 0} scheduled`}
        statusTone="info"
      />

      <ErrorBanner message={matchedState.error || scheduledState.error || inventoryState.error} />

      <SectionHeader
        title="Matched donor responses"
        description="These donors passed the first review step and are ready for scheduling."
      />
      <View style={styles.stack}>
        {(matchedState.data || []).length ? (
          (matchedState.data || []).map((item) => (
            <RequestCard
              key={`matched-${item.id}`}
              role="bloodManager"
              icon="account-check-outline"
              title={getBloodAppointmentTitle(item)}
              subtitle={getBloodAppointmentSubtitle(item)}
              summary={`Donor group ${item.donorBloodGroup || '-'} | Planned ${item.plannedUnits || 1} unit`}
              meta={getWorkflowMeta(item, 'appointment')}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'BloodManagerDetail',
                  params: { item, kind: 'appointment' },
                })
              }
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No matched donor responses"
              description="Matched donor responses will appear here once the blood manager approves compatible applications."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader
        title="Scheduled appointments"
        description="These donors already have a confirmed time slot and are moving toward completion."
      />
      <View style={styles.stack}>
        {(scheduledState.data || []).length ? (
          (scheduledState.data || []).map((item) => (
            <RequestCard
              key={`scheduled-${item.id}`}
              role="bloodManager"
              icon="calendar-check"
              title={getBloodAppointmentTitle(item)}
              subtitle={getBloodAppointmentSubtitle(item)}
              summary={`Donor group ${item.donorBloodGroup || '-'} | Planned ${item.plannedUnits || 1} unit`}
              meta={getBloodAppointmentMeta(item)}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
              onPress={() =>
                navigation.getParent()?.navigate('Requests', {
                  screen: 'BloodManagerDetail',
                  params: { item, kind: 'appointment' },
                })
              }
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No scheduled appointments"
              description="Scheduled blood donation appointments will appear here after donors are matched."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader
        title="Blood inventory"
        description="Use this compact view to see where actual blood stock is available before allocating units."
      />
      <View style={styles.stack}>
        {(inventoryState.data || []).length ? (
          (inventoryState.data || []).map((item) => (
            <RequestCard
              key={`inventory-${item.id}`}
              role="bloodManager"
              icon="database-outline"
              title={`${item.bloodGroup || 'Blood'} stock`}
              subtitle={`Available ${item.availableUnits || 0} unit(s)`}
              summary={`Reserved ${item.reservedUnits || 0} unit(s)`}
              meta={formatDateTime(item.lastUpdated || item.lastDonationAt)}
              statusLabel={toTitleCase(item.status || 'Active')}
              statusTone={getStatusTone(item.status || 'ACTIVE')}
            />
          ))
        ) : (
          <GlassCard role="bloodManager">
            <EmptyState
              title="No blood inventory yet"
              description="Inventory records will appear here after blood donations are completed or stock is seeded."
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
