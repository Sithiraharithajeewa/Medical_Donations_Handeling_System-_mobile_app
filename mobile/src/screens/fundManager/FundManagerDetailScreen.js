import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import DetailRow from '../../components/common/DetailRow';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { fundManagerService } from '../../services/fundManager.service';
import { formatCurrency, formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { isFundDonationPending } from './fundManagerHelpers';

export default function FundManagerDetailScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const donation = route.params?.donation;
  const [reviewNote, setReviewNote] = useState('');
  const actionState = useAsyncAction();
  const styles = createStyles(theme);

  function handleBackToReview() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('FundManagerReview');
  }

  if (!donation) {
    return (
      <ScreenContainer role="fundManager">
        <GlassCard role="fundManager">
          <Text style={styles.emptyText}>This fund review item could not be loaded.</Text>
        </GlassCard>
      </ScreenContainer>
    );
  }

  async function handleAction(mode) {
    await actionState
      .run(async () => {
        if (mode === 'verify') {
          await fundManagerService.verifyFund(donation.id, reviewNote.trim());
          Alert.alert('Donation verified', 'This donor payment is now accepted for hospital reporting.');
        } else {
          await fundManagerService.rejectFund(donation.id, reviewNote.trim());
          Alert.alert('Donation rejected', 'The rejection note was saved with this donor payment.');
        }
        handleBackToReview();
      })
      .catch(() => {});
  }

  return (
    <ScreenContainer role="fundManager" keyboardAware>
      <RoleHeader
        role="fundManager"
        eyebrow="Fund review detail"
        title={donation.donorName || 'Fund donation'}
        subtitle={`${formatCurrency(donation.amount)} | ${donation.hospitalName || 'Hospital support'}`}
        statusLabel={toTitleCase(donation.status)}
        statusTone={getStatusTone(donation.status)}
      />

      <ErrorBanner message={actionState.error} />

      <GlassCard role="fundManager">
        <SectionHeader
          title="Donation detail"
          description="Verify the hospital target, payment proof, and payment metadata before accepting this donation."
        />
        <View style={styles.detailList}>
          <DetailRow label="Donor" value={donation.donorName} />
          <DetailRow label="Email" value={donation.donorEmail} />
          <DetailRow label="Hospital" value={donation.hospitalName} />
          <DetailRow label="Amount" value={formatCurrency(donation.amount)} />
          <DetailRow label="Payment method" value={donation.paymentMethod} />
          <DetailRow label="Payment reference" value={donation.paymentReference || donation.transactionId || '-'} />
          <DetailRow label="Payment date" value={formatDate(donation.paymentDate)} />
          <DetailRow label="Bank / platform" value={donation.bankName || '-'} />
          <DetailRow label="Branch" value={donation.branchName || '-'} />
          <DetailRow label="Payer name" value={donation.accountHolderName || '-'} />
          <DetailRow label="Submitted" value={formatDateTime(donation.createdAt)} />
          <DetailRow label="Proof URL" value={donation.paymentSlipUrl || '-'} />
          <DetailRow label="Donor note" value={donation.remarks || '-'} />
          <DetailRow label="Review note" value={donation.reviewNote || '-'} />
        </View>
      </GlassCard>

      <GlassCard role="fundManager">
        <SectionHeader
          title="Manager review note"
          description="Add a concise verification or rejection note for finance audit clarity."
        />
        <FormInput
          label="Review note"
          value={reviewNote}
          onChangeText={setReviewNote}
          placeholder="Why this payment is being verified or rejected"
          multiline
          disabled={!isFundDonationPending(donation)}
        />
      </GlassCard>

      <View style={styles.actions}>
        <ActionButton
          role="fundManager"
          label="Verify donation"
          icon="check-bold"
          onPress={() => handleAction('verify')}
          loading={actionState.busy}
          disabled={!isFundDonationPending(donation) || actionState.busy}
        />
        <ActionButton
          role="fundManager"
          variant="secondary"
          label="Reject donation"
          icon="close-thick"
          onPress={() => handleAction('reject')}
          loading={actionState.busy}
          disabled={!isFundDonationPending(donation) || actionState.busy || reviewNote.trim().length < 5}
        />
        <ActionButton
          role="fundManager"
          variant="ghost"
          label="Back"
          icon="arrow-left"
          onPress={handleBackToReview}
        />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    detailList: {
      gap: theme.spacing.sm,
    },
    actions: {
      gap: theme.spacing.sm,
    },
    emptyText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
  });
}
