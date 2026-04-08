import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import DetailRow from '../../components/common/DetailRow';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import StatusBadge from '../../components/feedback/StatusBadge';
import ActionButton from '../../components/form/ActionButton';
import DateInput from '../../components/form/DateInput';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { bloodManagerService } from '../../services/bloodManager.service';
import { formatDate, formatDateTime, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  bloodWorkflowSlots,
  getAppointmentActionState,
  getBloodAppointmentSubtitle,
  getBloodAppointmentTitle,
  getBloodRequestMeta,
  getBloodRequestSubtitle,
  getBloodRequestTitle,
  getRequestActionState,
  validateBloodManagerAppointmentAction,
  validateBloodManagerRequestAction,
} from './bloodManagerHelpers';

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function BloodManagerDetailScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const seedItem = route.params?.item;
  const kind = route.params?.kind || 'request';
  const detailState = useAsyncData(
    () =>
      kind === 'request'
        ? bloodManagerService.getRequestDetail(seedItem?.id)
        : bloodManagerService.getAppointmentDetail(seedItem?.id),
    { immediate: Boolean(seedItem?.id), focusRefresh: true },
  );
  const actionState = useAsyncAction();
  const [form, setForm] = useState({
    units: '1',
    remarks: '',
    appointmentDate: getTodayIsoDate(),
    timeSlot: 'MORNING',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const styles = createStyles(theme);
  const item = detailState.data || seedItem || null;

  useEffect(() => {
    if (!item) {
      return;
    }

    setForm({
      units: String(item.plannedUnits || item.openMatchUnits || item.remainingUnits || 1),
      remarks: '',
      appointmentDate: item.appointmentDate ? String(item.appointmentDate).slice(0, 10) : getTodayIsoDate(),
      timeSlot: item.timeSlot || 'MORNING',
    });
  }, [item]);

  const requestActionState = useMemo(
    () => (kind === 'request' ? getRequestActionState(item) : null),
    [item, kind],
  );
  const appointmentActionState = useMemo(
    () => (kind === 'appointment' ? getAppointmentActionState(item) : null),
    [item, kind],
  );

  function handleBackToRequests() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.getParent()?.navigate('Requests', {
      screen: 'BloodManagerRequests',
    });
  }

  if (detailState.loading && !item) {
    return (
      <ScreenContainer role="bloodManager">
        <LoadingState label="Loading blood workflow detail..." />
      </ScreenContainer>
    );
  }

  if (!item) {
    return (
      <ScreenContainer role="bloodManager">
        <GlassCard role="bloodManager">
          <Text style={styles.emptyText}>This blood workflow item is no longer available.</Text>
        </GlassCard>
      </ScreenContainer>
    );
  }

  function updateField(field, value) {
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function runAction(mode) {
    const errors =
      kind === 'request'
        ? validateBloodManagerRequestAction(mode, form, requestActionState)
        : validateBloodManagerAppointmentAction(mode, form, item);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await actionState
      .run(async () => {
        if (kind === 'request') {
          if (mode === 'approve') {
            await bloodManagerService.approveRequest(item.id);
          } else if (mode === 'publish') {
            await bloodManagerService.publishRequest(item.id);
          } else if (mode === 'reject') {
            await bloodManagerService.rejectRequest(item.id, form.remarks.trim());
          } else if (mode === 'inventory') {
            await bloodManagerService.allocateInventoryToRequest(item.id, Number(form.units || 0));
          }
        } else {
          if (mode === 'match') {
            await bloodManagerService.matchAppointment(item.id, form.remarks.trim());
          } else if (mode === 'schedule') {
            await bloodManagerService.scheduleAppointment(item.id, {
              appointmentDate: form.appointmentDate,
              timeSlot: form.timeSlot,
              remarks: form.remarks.trim(),
            });
          } else if (mode === 'reject') {
            await bloodManagerService.rejectAppointment(item.id, form.remarks.trim());
          } else if (mode === 'complete') {
            await bloodManagerService.completeAppointment(item.id, {
              unitsCollected: Number(form.units || 0),
              remarks: form.remarks.trim(),
            });
          }
        }

        await detailState.refresh();
        Alert.alert('Workflow updated', 'The latest blood workflow action was saved successfully.');
        handleBackToRequests();
      })
      .catch(() => {});
  }

  return (
    <ScreenContainer role="bloodManager" keyboardAware>
      <RoleHeader
        role="bloodManager"
        eyebrow={kind === 'request' ? 'Blood request review' : 'Donor response detail'}
        title={kind === 'request' ? getBloodRequestTitle(item) : getBloodAppointmentTitle(item)}
        subtitle={kind === 'request' ? getBloodRequestSubtitle(item) : getBloodAppointmentSubtitle(item)}
        statusLabel={toTitleCase(item.status)}
        statusTone={getStatusTone(item.status)}
      />

      <ErrorBanner message={detailState.error || actionState.error} />

      <GlassCard role="bloodManager">
        <SectionHeader
          title="Case summary"
          description="This keeps urgency, progress, and the current workflow stage visible before you act."
        />
        <View style={styles.badgeRow}>
          <StatusBadge label={toTitleCase(item.status)} tone={getStatusTone(item.status)} role="bloodManager" />
          {kind === 'request' && item.priority ? (
            <StatusBadge
              label={toTitleCase(item.priority)}
              tone={item.priority === 'EMERGENCY' ? 'danger' : 'warning'}
              role="bloodManager"
            />
          ) : null}
          {item.fulfillmentStatus ? (
            <StatusBadge label={toTitleCase(item.fulfillmentStatus)} tone="info" role="bloodManager" />
          ) : null}
        </View>
        <View style={styles.detailList}>
          {kind === 'request' ? (
            <>
              <DetailRow label="Hospital" value={item.hospitalName} />
              <DetailRow label="Blood group" value={item.bloodGroup || item.requestedBloodGroup} />
              <DetailRow label="Requested units" value={String(item.quantity || item.bloodUnits || 0)} />
              <DetailRow label="Completed units" value={String(item.fulfilledUnits || 0)} />
              <DetailRow label="Matched units" value={String(item.matchedUnits || 0)} />
              <DetailRow label="Open donor units" value={String(item.openMatchUnits || item.remainingUnits || 0)} />
              <DetailRow label="Inventory available" value={String(item.availableInInventory || 0)} />
              <DetailRow label="Needed by" value={formatDate(item.requiredDate)} />
              <DetailRow label="Request note" value={item.description || item.remarks || '-'} />
              <DetailRow label="Workflow" value={getBloodRequestMeta(item)} />
            </>
          ) : (
            <>
              <DetailRow label="Donor" value={item.fullName || item.donorName} />
              <DetailRow label="Hospital" value={item.hospitalName} />
              <DetailRow label="Requested group" value={item.requestedBloodGroup} />
              <DetailRow label="Donor group" value={item.donorBloodGroup} />
              <DetailRow label="Preferred date" value={formatDate(item.appointmentDate)} />
              <DetailRow label="Time slot" value={item.timeSlot || '-'} />
              <DetailRow label="Planned units" value={String(item.plannedUnits || 1)} />
              <DetailRow label="Weight" value={item.weightKg ? `${item.weightKg} kg` : '-'} />
              <DetailRow label="Contact" value={item.contactNumber || '-'} />
              <DetailRow label="Updated" value={formatDateTime(item.updatedAt)} />
            </>
          )}
        </View>
      </GlassCard>

      <GlassCard role="bloodManager">
        <SectionHeader
          title="Action inputs"
          description={
            kind === 'request'
              ? 'Only the fields required for the current blood-request action are editable here.'
              : 'Use these fields for scheduling, rejection notes, and completion recording.'
          }
        />
        {kind === 'request' ? (
          <FormInput
            label="Inventory units"
            value={form.units}
            onChangeText={(value) => updateField('units', value)}
            keyboardType="number-pad"
            placeholder="1"
            error={fieldErrors.units}
          />
        ) : (
          <>
            <DateInput
              label="Appointment date"
              value={form.appointmentDate}
              onChange={(value) => updateField('appointmentDate', value)}
              minimumDate={getTodayIsoDate()}
              error={fieldErrors.appointmentDate}
            />
            <SelectInput
              label="Time slot"
              value={form.timeSlot}
              onChange={(value) => updateField('timeSlot', value)}
              options={bloodWorkflowSlots}
              role="bloodManager"
              error={fieldErrors.timeSlot}
            />
            <FormInput
              label="Collected units"
              value={form.units}
              onChangeText={(value) => updateField('units', value)}
              keyboardType="number-pad"
              placeholder="1"
              error={fieldErrors.units}
            />
          </>
        )}
        <FormInput
          label="Remarks"
          value={form.remarks}
          onChangeText={(value) => updateField('remarks', value)}
          placeholder="Add a scheduling note or rejection reason"
          multiline
          error={fieldErrors.remarks}
        />
      </GlassCard>

      <View style={styles.actions}>
        {kind === 'request' ? (
          <>
            {requestActionState.canApprove ? (
              <ActionButton
                role="bloodManager"
                label="Approve request"
                icon="check-bold"
                onPress={() => runAction('approve')}
                loading={actionState.busy}
              />
            ) : null}
            {requestActionState.canPublish ? (
              <ActionButton
                role="bloodManager"
                label="Publish to donors"
                icon="broadcast"
                onPress={() => runAction('publish')}
                loading={actionState.busy}
              />
            ) : null}
            {requestActionState.canAllocateInventory ? (
              <ActionButton
                role="bloodManager"
                variant="secondary"
                label="Allocate inventory"
                icon="database-plus-outline"
                onPress={() => runAction('inventory')}
                loading={actionState.busy}
              />
            ) : null}
            {requestActionState.canReject ? (
              <ActionButton
                role="bloodManager"
                variant="secondary"
                label="Reject request"
                icon="close-thick"
                onPress={() => runAction('reject')}
                loading={actionState.busy}
              />
            ) : null}
          </>
        ) : (
          <>
            {appointmentActionState.canMatch ? (
              <ActionButton
                role="bloodManager"
                label="Match donor"
                icon="account-check-outline"
                onPress={() => runAction('match')}
                loading={actionState.busy}
              />
            ) : null}
            {appointmentActionState.canSchedule ? (
              <ActionButton
                role="bloodManager"
                label="Schedule appointment"
                icon="calendar-check"
                onPress={() => runAction('schedule')}
                loading={actionState.busy}
              />
            ) : null}
            {appointmentActionState.canComplete ? (
              <ActionButton
                role="bloodManager"
                variant="secondary"
                label="Complete donation"
                icon="check-decagram-outline"
                onPress={() => runAction('complete')}
                loading={actionState.busy}
              />
            ) : null}
            {appointmentActionState.canReject ? (
              <ActionButton
                role="bloodManager"
                variant="secondary"
                label="Reject response"
                icon="close-thick"
                onPress={() => runAction('reject')}
                loading={actionState.busy}
              />
            ) : null}
          </>
        )}
        <ActionButton
          role="bloodManager"
          variant="ghost"
          label="Back"
          icon="arrow-left"
          onPress={handleBackToRequests}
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
    actions: {
      gap: theme.spacing.sm,
    },
    emptyText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
  });
}
