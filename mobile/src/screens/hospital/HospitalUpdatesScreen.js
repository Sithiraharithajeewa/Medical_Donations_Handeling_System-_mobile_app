import { StyleSheet, View } from 'react-native';

import RequestCard from '../../components/cards/RequestCard';
import EmptyState from '../../components/common/EmptyState';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { hospitalService } from '../../services/hospital.service';
import { formatCurrency, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';

export default function HospitalUpdatesScreen() {
  const { theme } = useAppTheme();
  const bookingsState = useAsyncData(hospitalService.getUpcomingBookings, {
    focusRefresh: true,
    initialData: [],
  });
  const fundsState = useAsyncData(hospitalService.getReceivedFunds, {
    focusRefresh: true,
    initialData: [],
  });
  const styles = createStyles(theme);

  return (
    <ScreenContainer role="hospital">
      <RoleHeader
        role="hospital"
        eyebrow="Hospital updates"
        title="Bookings and funding updates"
        subtitle="This view keeps operational updates visible when staff need a quick mobile status check."
        statusLabel={`${bookingsState.data?.length || 0} bookings`}
        statusTone="info"
      />

      <ErrorBanner message={bookingsState.error || fundsState.error} />

      <SectionHeader
        title="Upcoming donor bookings"
        description="Only matched or scheduled donor bookings appear here, so hospitals are not misled by raw donor applications."
      />
      {bookingsState.loading && !bookingsState.data?.length ? (
        <LoadingState label="Loading bookings..." />
      ) : null}
      <View style={styles.stack}>
        {(bookingsState.data || []).length ? (
          (bookingsState.data || []).map((item) => (
            <RequestCard
              key={item.id}
              role="hospital"
              icon="calendar-heart"
              title={item.fullName || item.donorName || 'Donor booking'}
              subtitle={item.hospitalName || 'Hospital booking'}
              summary={item.remarks || toTitleCase(item.status)}
              meta={`${formatDateTime(item.appointmentDate || item.donationDate)} | ${item.timeSlot || item.donationTime || '-'}`}
              statusLabel={toTitleCase(item.status)}
              statusTone={getStatusTone(item.status)}
            />
          ))
        ) : (
          <GlassCard role="hospital">
            <EmptyState
              title="No upcoming donor bookings"
              description="Matched and scheduled blood booking updates will appear here once the blood manager moves a donor forward."
            />
          </GlassCard>
        )}
      </View>

      <SectionHeader
        title="Received fund records"
        description="Verified fund support is surfaced here so hospital staff can monitor what is already available."
      />
      <View style={styles.stack}>
        {(fundsState.data || []).length ? (
          (fundsState.data || []).map((item) => (
            <RequestCard
              key={item.id}
              role="hospital"
              icon="cash-check"
              title={item.donorName || 'Fund donation'}
              subtitle={item.hospitalName || 'Hospital support'}
              summary={item.remarks || item.paymentMethod}
              meta={`${formatCurrency(item.amount)} | ${formatDateTime(item.verifiedAt || item.createdAt)}`}
              statusLabel={toTitleCase(item.status || 'Verified')}
              statusTone={getStatusTone(item.status || 'VERIFIED')}
            />
          ))
        ) : (
          <GlassCard role="hospital">
            <EmptyState
              title="No verified fund records yet"
              description="Verified fund donations will appear here when the fund manager completes review."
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
