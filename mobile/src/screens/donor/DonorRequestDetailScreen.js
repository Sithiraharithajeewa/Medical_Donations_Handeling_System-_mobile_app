import { StyleSheet, Text, View } from 'react-native';

import DetailRow from '../../components/common/DetailRow';
import EmptyState from '../../components/common/EmptyState';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import { useAppTheme } from '../../context/AppThemeContext';
import { formatDate, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  getDonorRequestAction,
  getRequestKindLabel,
} from './donorFormHelpers';

export default function DonorRequestDetailScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const item = route.params?.item;
  const styles = createStyles(theme);

  if (!item) {
    return (
      <ScreenContainer role="donor">
        <GlassCard role="donor">
          <EmptyState
            title="No request selected"
            description="Go back to the request list and choose a request to review."
          />
        </GlassCard>
      </ScreenContainer>
    );
  }

  const title = item.itemName || `${item.bloodGroup || ''} blood support`;
  const action = getDonorRequestAction(item);
  const requestType = String(item.requestType || item.kind || '').toUpperCase();

  function handlePrimaryAction() {
    if (!action.enabled) {
      return;
    }

    const parent = navigation.getParent();
    if (!parent) {
      return;
    }

    parent.navigate('Dashboard', {
      screen: requestType === 'BLOOD' ? 'DonorBloodDonation' : 'DonorItemDonation',
      params: { request: item },
    });
  }

  function handleBackToRequests() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.getParent()?.navigate('Requests', {
      screen: 'DonorRequests',
    });
  }

  return (
    <ScreenContainer role="donor">
      <RoleHeader
        role="donor"
        eyebrow="Request detail"
        title={title}
        subtitle={
          item.description ||
          'Review the request carefully before you continue to donate or respond.'
        }
        statusLabel={toTitleCase(item.status)}
        statusTone={getStatusTone(item.status)}
      />

      <GlassCard role="donor">
        <SectionHeader
          title="Summary"
          description="This keeps the most important donation context visible without forcing a desktop-style detail panel."
        />
        <View style={styles.grid}>
          <DetailRow label="Request type" value={getRequestKindLabel(item)} />
          <DetailRow label="Hospital" value={item.hospitalName} />
          <DetailRow label="Priority" value={toTitleCase(item.priority)} />
          <DetailRow label="Urgency" value={item.isUrgent ? 'Urgent' : 'Standard'} />
          {item.requestType === 'BLOOD' ? (
            <DetailRow label="Blood group" value={item.bloodGroup} />
          ) : null}
          {item.requestType === 'ITEM' ? (
            <DetailRow label="Item" value={item.itemName || item.itemCode} />
          ) : null}
          <DetailRow
            label="Quantity"
            value={`${
              item.requestType === 'BLOOD'
                ? item.openMatchUnits || item.remainingUnits || item.quantity || item.bloodUnits || 0
                : item.remainingUnits || item.quantity || item.bloodUnits || 0
            } ${item.unit || 'units'}`.trim()}
          />
          <DetailRow label="Needed by" value={formatDate(item.requiredDate)} />
        </View>
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Operational context"
          description="These fields help you understand how close the hospital is to fulfillment."
        />
        <View style={styles.grid}>
          <DetailRow label="Status" value={toTitleCase(item.status)} />
          <DetailRow label="Fulfilled units" value={String(item.fulfilledUnits || 0)} />
          <DetailRow label="Matched units" value={String(item.matchedUnits || 0)} />
          <DetailRow label="Remaining units" value={String(item.remainingUnits || 0)} />
          {item.requestType === 'BLOOD' ? (
            <DetailRow label="Open donor units" value={String(item.openMatchUnits || item.remainingUnits || 0)} />
          ) : null}
          <DetailRow label="Inventory available" value={String(item.availableInInventory || 0)} />
          <DetailRow label="Fulfillment" value={item.fulfillmentStatus || '-'} />
        </View>
      </GlassCard>

      {!action.enabled ? (
        <GlassCard role="donor">
          <SectionHeader
            title="Availability"
            description="This keeps donor actions realistic when the request is not open yet or already covered."
          />
          <Text style={styles.infoText}>{action.reason}</Text>
        </GlassCard>
      ) : null}

      <View style={styles.actions}>
        <ActionButton
          role="donor"
          label={action.label}
          icon="arrow-right"
          onPress={handlePrimaryAction}
          disabled={!action.enabled}
        />
        <ActionButton
          role="donor"
          variant="secondary"
          label="Back to requests"
          icon="arrow-left"
          onPress={handleBackToRequests}
        />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    grid: {
      gap: theme.spacing.md,
    },
    actions: {
      gap: theme.spacing.sm,
    },
    infoText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
  });
}
