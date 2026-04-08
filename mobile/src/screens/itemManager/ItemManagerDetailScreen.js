import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import ErrorBanner from '../../components/common/ErrorBanner';
import DetailRow from '../../components/common/DetailRow';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import StatusBadge from '../../components/feedback/StatusBadge';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { itemManagerService } from '../../services/itemManager.service';
import { formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import { getHospitalRequestMeta, getHospitalRequestTitle } from '../hospital/hospitalHelpers';
import {
  getItemManagerDecisionState,
  getItemManagerSubtitle,
  getItemManagerTitle,
  getMatchingInventorySummary,
  validateItemManagerAction,
} from './itemManagerHelpers';

export default function ItemManagerDetailScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const initialItem = route.params?.item;
  const kind = route.params?.kind || 'request';
  const [remarks, setRemarks] = useState('');
  const [fulfillQuantity, setFulfillQuantity] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const approveAction = useAsyncAction();
  const rejectAction = useAsyncAction();
  const fulfillAction = useAsyncAction();
  const receiveAction = useAsyncAction();
  const finalizeAction = useAsyncAction();
  const detailState = useAsyncData(
    () =>
      kind === 'request'
        ? itemManagerService.getRequestDetail(initialItem?.id)
        : itemManagerService.getItemDonationDetail(initialItem?.id),
    { initialData: initialItem, immediate: Boolean(initialItem?.id), focusRefresh: true },
  );
  const matchingInventoryState = useAsyncData(
    () => (kind === 'request' && initialItem?.id ? itemManagerService.getMatchingInventory(initialItem.id) : Promise.resolve([])),
    { initialData: [], immediate: kind === 'request' && Boolean(initialItem?.id), focusRefresh: true },
  );
  const styles = createStyles(theme);

  const item = detailState.data || initialItem;
  const decisionState = useMemo(() => getItemManagerDecisionState(item, kind), [item, kind]);
  const title = getItemManagerTitle(item, kind);
  const subtitle = getItemManagerSubtitle(item, kind);

  function handleBackToQueue() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('ItemManagerQueue');
  }

  useEffect(() => {
    if (kind === 'request' && item) {
      setFulfillQuantity(String(item.remainingUnits || item.quantity || ''));
    }
  }, [item, kind]);

  if (detailState.loading && !item) {
    return (
      <ScreenContainer role="itemManager">
        <LoadingState label="Loading queue detail..." />
      </ScreenContainer>
    );
  }

  if (!item) {
    return (
      <ScreenContainer role="itemManager">
        <GlassCard role="itemManager">
          <Text style={styles.emptyText}>This queue item is no longer available.</Text>
        </GlassCard>
      </ScreenContainer>
    );
  }

  function clearFieldError(field) {
    setFieldErrors((current) => ({ ...current, [field]: '' }));
  }

  async function refreshDetail() {
    await Promise.all([
      detailState.refresh(),
      kind === 'request' ? matchingInventoryState.refresh() : Promise.resolve(),
    ]);
  }

  async function handleApprove() {
    await approveAction
      .run(async () => {
        if (kind === 'request') {
          await itemManagerService.approveRequest(item.id, remarks.trim() ? { remarks: remarks.trim() } : {});
        } else {
          await itemManagerService.approveItemDonation(item.id, remarks.trim() ? { remarks: remarks.trim() } : {});
        }
        await refreshDetail();
        Alert.alert('Approved', kind === 'request' ? 'The hospital request is now open for fulfillment.' : 'The donor item delivery was approved.');
      })
      .catch(() => {});
  }

  async function handleReject() {
    const errors = validateItemManagerAction({ kind, action: 'reject', item, remarks });
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    await rejectAction
      .run(async () => {
        if (kind === 'request') {
          await itemManagerService.rejectRequest(item.id, remarks.trim());
        } else {
          await itemManagerService.rejectItemDonation(item.id, remarks.trim());
        }
        await refreshDetail();
        Alert.alert('Rejected', 'The decision has been recorded with the rejection note.');
      })
      .catch(() => {});
  }

  async function handleFulfill() {
    const errors = validateItemManagerAction({
      kind,
      action: 'fulfill',
      item,
      remarks,
      quantity: fulfillQuantity,
    });
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    await fulfillAction
      .run(async () => {
        await itemManagerService.fulfillFromInventory(item.id, {
          quantity: Number(fulfillQuantity),
          remarks: remarks.trim() || undefined,
        });
        await refreshDetail();
        Alert.alert('Fulfillment recorded', 'Inventory was applied to this hospital request.');
      })
      .catch(() => {});
  }

  async function handleReceive() {
    await receiveAction
      .run(async () => {
        await itemManagerService.receiveItemDonation(item.id, { remarks: remarks.trim() || undefined });
        await refreshDetail();
        Alert.alert('Donation received', 'The donor delivery is now marked as received.');
      })
      .catch(() => {});
  }

  async function handleFinalize() {
    await finalizeAction
      .run(async () => {
        await itemManagerService.finalizeItemDonation(item.id);
        await refreshDetail();
        Alert.alert('Donation finalized', 'This item donation is now complete.');
      })
      .catch(() => {});
  }

  return (
    <ScreenContainer role="itemManager" keyboardAware>
      <RoleHeader
        role="itemManager"
        eyebrow={kind === 'request' ? 'Hospital request' : 'Donation review'}
        title={title}
        subtitle={subtitle}
        statusLabel={toTitleCase(item.status || item.workflowStage)}
        statusTone={getStatusTone(item.status || item.workflowStage)}
      />

      <ErrorBanner
        message={
          detailState.error ||
          matchingInventoryState.error ||
          approveAction.error ||
          rejectAction.error ||
          fulfillAction.error ||
          receiveAction.error ||
          finalizeAction.error
        }
      />

      <GlassCard role="itemManager">
        <SectionHeader title="Decision summary" description="Keep the next correct action obvious while preserving the approval context." />
        <View style={styles.badgeRow}>
          <StatusBadge label={toTitleCase(item.status || item.workflowStage)} tone={getStatusTone(item.status || item.workflowStage)} role="itemManager" />
          {item.priority ? <StatusBadge label={toTitleCase(item.priority)} tone="warning" role="itemManager" /> : null}
          {item.isEmergencyItem || item.isUrgent ? <StatusBadge label="Urgent" tone="danger" role="itemManager" /> : null}
        </View>
        <Text style={styles.helperText}>{decisionState.helperMessage}</Text>
      </GlassCard>

      <GlassCard role="itemManager">
        <SectionHeader title="Details" description="This is the source context for the current review or fulfillment decision." />
        <View style={styles.detailList}>
          {kind === 'request' ? (
            <>
              <DetailRow label="Hospital" value={item.hospitalName} />
              <DetailRow label="Quantity requested" value={`${item.quantity || 0} ${item.unit || 'units'}`} />
              <DetailRow label="Remaining" value={`${item.remainingUnits || item.quantity || 0} ${item.unit || 'units'}`} />
              <DetailRow label="Needed by" value={formatDate(item.requiredDate)} />
              <DetailRow label="Category" value={item.itemCategory} />
              <DetailRow label="Preferred brand" value={item.preferredBrand} />
              <DetailRow label="Authorized contact" value={item.authorizedPersonName} />
              <DetailRow label="Contact phone" value={item.authorizedPersonPhone} />
              <DetailRow label="Description" value={item.description || '-'} />
              <DetailRow label="Hospital meta" value={getHospitalRequestMeta(item)} />
            </>
          ) : (
            <>
              <DetailRow label="Donor" value={item.donorName} />
              <DetailRow label="Hospital" value={item.assignedHospitalName || item.hospitalName} />
              <DetailRow label="Donation purpose" value={toTitleCase(item.donationPurpose)} />
              <DetailRow label="Quantity" value={`${item.quantity || 0} ${item.unit || 'units'}`} />
              <DetailRow label="Pickup preference" value={item.preferredDonationMethod} />
              <DetailRow label="Preferred date" value={formatDate(item.preferredDate)} />
              <DetailRow label="Created" value={formatDateTime(item.createdAt)} />
              <DetailRow label="Description" value={item.description || item.remarks || '-'} />
            </>
          )}
        </View>
      </GlassCard>

      {kind === 'request' ? (
        <GlassCard role="itemManager">
          <SectionHeader title="Matching inventory" description="Use inventory carefully and never exceed the request remainder." />
          {matchingInventoryState.loading ? (
            <Text style={styles.helperText}>Loading inventory matches...</Text>
          ) : (
            <>
              <Text style={styles.helperText}>{getMatchingInventorySummary(matchingInventoryState.data || [])}</Text>
              <View style={styles.detailList}>
                {(matchingInventoryState.data || []).slice(0, 4).map((stock, index) => (
                  <DetailRow
                    key={stock.id || index}
                    label={`${stock.itemName || `Stock option ${index + 1}`}${stock.brand ? ` • ${stock.brand}` : ''}`}
                    value={`${stock.availableQuantity || 0} ${stock.unit || 'units'} • ${stock.hospitalName || 'Central Inventory'}`}
                  />
                ))}
              </View>
            </>
          )}

          <FormInput
            label="Fulfill quantity"
            value={fulfillQuantity}
            onChangeText={(value) => {
              clearFieldError('quantity');
              setFulfillQuantity(value);
            }}
            placeholder="Enter quantity to issue from stock"
            keyboardType="number-pad"
            error={fieldErrors.quantity}
            disabled={!decisionState.canFulfill}
          />
        </GlassCard>
      ) : null}

      <GlassCard role="itemManager">
        <SectionHeader title="Manager note" description="Use one clear note for approval, rejection, receipt, or fulfillment context." />
        <FormInput
          label="Remarks"
          value={remarks}
          onChangeText={(value) => {
            clearFieldError('remarks');
            setRemarks(value);
          }}
          placeholder={kind === 'request' ? 'Reason for review or fulfillment note' : 'Verification note or rejection reason'}
          multiline
          error={fieldErrors.remarks}
        />
      </GlassCard>

      <View style={styles.actions}>
        {decisionState.canApprove ? (
          <ActionButton
            role="itemManager"
            label={kind === 'request' ? 'Approve request' : 'Approve donation'}
            icon="check-bold"
            onPress={handleApprove}
            loading={approveAction.busy}
          />
        ) : null}
        {decisionState.canReject ? (
          <ActionButton
            role="itemManager"
            variant="secondary"
            label="Reject"
            icon="close-thick"
            onPress={handleReject}
            loading={rejectAction.busy}
          />
        ) : null}
        {decisionState.canFulfill ? (
          <ActionButton
            role="itemManager"
            label="Fulfill from inventory"
            icon="warehouse"
            onPress={handleFulfill}
            loading={fulfillAction.busy}
          />
        ) : null}
        {decisionState.canReceive ? (
          <ActionButton
            role="itemManager"
            label="Mark donation received"
            icon="package-down"
            onPress={handleReceive}
            loading={receiveAction.busy}
          />
        ) : null}
        {decisionState.canFinalize ? (
          <ActionButton
            role="itemManager"
            label="Finalize donation"
            icon="check-decagram-outline"
            onPress={handleFinalize}
            loading={finalizeAction.busy}
          />
        ) : null}
        <ActionButton
          role="itemManager"
          variant="ghost"
          label="Back"
          icon="arrow-left"
          onPress={handleBackToQueue}
        />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    badgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    detailList: {
      gap: theme.spacing.sm,
    },
    helperText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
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
