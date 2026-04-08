import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import DateInput from '../../components/form/DateInput';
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
import SelectInput from '../../components/form/SelectInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { hospitalService } from '../../services/hospital.service';
import { formatDate, toTitleCase } from '../../utils/formatters';
import { getStatusTone } from '../../utils/statusTone';
import {
  buildHospitalRequestUpdatePayload,
  canHospitalCancelRequest,
  canHospitalEditRequest,
  getHospitalRequestLockMessage,
  getHospitalRequestMeta,
  getHospitalRequestProgress,
  getHospitalRequestRemaining,
  getHospitalRequestStatusSummary,
  getHospitalRequestTimeline,
  getHospitalRequestTitle,
  hospitalPriorityOptions,
  validateHospitalRequestUpdateForm,
} from './hospitalHelpers';

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function HospitalRequestDetailScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const requestId = route.params?.request?.id;
  const requestState = useAsyncData(
    () => hospitalService.getRequestDetail(requestId),
    { immediate: Boolean(requestId), focusRefresh: true },
  );
  const [remarks, setRemarks] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [editForm, setEditForm] = useState({
    quantity: '',
    priority: 'MEDIUM',
    isUrgent: false,
    requiredDate: getTodayIsoDate(),
    description: '',
  });
  const saveRemarksAction = useAsyncAction();
  const updateAction = useAsyncAction();
  const cancelAction = useAsyncAction();
  const styles = createStyles(theme);
  const request = requestState.data || route.params?.request || null;

  useEffect(() => {
    if (!request) {
      return;
    }

    setEditForm({
      quantity: String(request.quantity || 0),
      priority: request.priority || 'MEDIUM',
      isUrgent: Boolean(request.isUrgent),
      requiredDate: request.requiredDate ? String(request.requiredDate).slice(0, 10) : getTodayIsoDate(),
      description: request.description || '',
    });
  }, [request]);

  const canEdit = useMemo(() => canHospitalEditRequest(request), [request]);
  const canCancel = useMemo(() => canHospitalCancelRequest(request), [request]);
  const progress = getHospitalRequestProgress(request);

  function handleBackToRequests() {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.navigate('HospitalRequests');
  }

  if (requestState.loading && !request) {
    return (
      <ScreenContainer role="hospital">
        <LoadingState label="Loading request detail..." />
      </ScreenContainer>
    );
  }

  if (!request) {
    return (
      <ScreenContainer role="hospital">
        <GlassCard role="hospital">
          <Text style={styles.emptyText}>This request could not be loaded.</Text>
        </GlassCard>
      </ScreenContainer>
    );
  }

  function updateField(field, value) {
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setEditForm((current) => {
      const next = { ...current, [field]: value };
      if (field === 'priority' && value === 'EMERGENCY') {
        next.isUrgent = true;
      }
      return next;
    });
  }

  async function handleAddRemark() {
    await saveRemarksAction
      .run(async () => {
        await hospitalService.addRemarks(request.id, remarks.trim());
        setRemarks('');
        await requestState.refresh();
        Alert.alert('Remark saved', 'Your note is now attached to this request.');
      })
      .catch(() => {});
  }

  async function handleUpdateRequest() {
    const errors = validateHospitalRequestUpdateForm(editForm, request);
    setFieldErrors(errors);
    if (Object.values(errors).some(Boolean)) {
      return;
    }

    await updateAction
      .run(async () => {
        const payload = buildHospitalRequestUpdatePayload(editForm);
        await hospitalService.updateRequest(request.id, payload);
        await requestState.refresh();
        Alert.alert('Request updated', 'Your hospital request changes were saved.');
      })
      .catch(() => {});
  }

  async function handleCancel() {
    const note = remarks.trim();
    if (note.length < 5) {
      setFieldErrors({ remarks: 'Add a short cancellation reason for the managers.' });
      return;
    }

    await cancelAction
      .run(async () => {
        await hospitalService.cancelRequest(request.id, note);
        await requestState.refresh();
        Alert.alert('Request cancelled', 'This request is now closed for further donor or manager action.');
      })
      .catch(() => {});
  }

  return (
    <ScreenContainer role="hospital" keyboardAware>
      <RoleHeader
        role="hospital"
        eyebrow="Request detail"
        title={getHospitalRequestTitle(request)}
        subtitle={getHospitalRequestMeta(request)}
        statusLabel={toTitleCase(request.status)}
        statusTone={getStatusTone(request.status)}
      />

      <ErrorBanner message={requestState.error || saveRemarksAction.error || updateAction.error || cancelAction.error} />

      <GlassCard role="hospital">
        <SectionHeader title="Status overview" description="Use this to see exactly how much of the request is still open." />
        <View style={styles.badgeRow}>
          <StatusBadge label={toTitleCase(request.priority)} tone={request.priority === 'EMERGENCY' ? 'danger' : 'warning'} role="hospital" />
          {request.isUrgent ? <StatusBadge label="Urgent" tone="danger" role="hospital" /> : null}
          {request.fulfillmentStatus ? (
            <StatusBadge label={toTitleCase(request.fulfillmentStatus)} tone="info" role="hospital" />
          ) : null}
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <Text style={styles.progressText}>{progress}% fulfilled</Text>
        <Text style={styles.metaText}>{getHospitalRequestStatusSummary(request)}</Text>
      </GlassCard>

      <GlassCard role="hospital">
        <SectionHeader title="Request details" description="These are the live fields currently driving manager review and fulfillment." />
        <View style={styles.detailList}>
          <DetailRow label="Type" value={toTitleCase(request.requestType)} />
          <DetailRow label="Hospital" value={request.hospitalName} />
          <DetailRow label="Quantity requested" value={`${request.quantity || request.bloodUnits || 0} ${request.unit || 'units'}`.trim()} />
          <DetailRow label="Fulfilled" value={`${request.fulfilledUnits || 0} ${request.unit || 'units'}`.trim()} />
          <DetailRow label="Matched donors" value={`${request.matchedUnits || 0} unit(s)`} />
          <DetailRow label="Remaining" value={`${getHospitalRequestRemaining(request)} ${request.unit || 'units'}`.trim()} />
          <DetailRow label="Blood group" value={request.bloodGroup} />
          <DetailRow label="Item name" value={request.itemName || request.itemCode} />
          <DetailRow label="Needed by" value={formatDate(request.requiredDate)} />
          <DetailRow label="Authorized contact" value={request.authorizedPersonName} />
          <DetailRow label="Contact phone" value={request.authorizedPersonPhone} />
          <DetailRow label="Remarks" value={request.remarks || '-'} />
          <DetailRow
            label={String(request.requestType || '').toUpperCase() === 'BLOOD' ? 'Clinical note' : 'Description'}
            value={request.description || '-'}
          />
        </View>
      </GlassCard>

      <GlassCard role="hospital">
        <SectionHeader title="Timeline" description="This keeps the main request milestones visible without opening a dense workflow table." />
        <View style={styles.detailList}>
          {getHospitalRequestTimeline(request).map((item) => (
            <DetailRow key={item.label} label={item.label} value={item.value} />
          ))}
        </View>
      </GlassCard>

      <GlassCard role="hospital">
        <SectionHeader title="Edit window" description="Hospitals can only change requests while they are still pending and inside the edit window." />
        <Text style={styles.helperText}>
          {canEdit ? 'This request is still editable right now.' : getHospitalRequestLockMessage(request)}
        </Text>
        <FormInput
          label="Requested quantity"
          value={editForm.quantity}
          onChangeText={(value) => updateField('quantity', value)}
          keyboardType="number-pad"
          error={fieldErrors.quantity}
          disabled={!canEdit}
        />
        <SelectInput
          label="Priority"
          value={editForm.priority}
          onChange={(value) => updateField('priority', value)}
          options={hospitalPriorityOptions}
          role="hospital"
          error={fieldErrors.priority}
          disabled={!canEdit}
        />
        <DateInput
          label="Needed by"
          value={editForm.requiredDate}
          onChange={(value) => updateField('requiredDate', value)}
          minimumDate={getTodayIsoDate()}
          error={fieldErrors.requiredDate}
          disabled={!canEdit}
        />
        <FormInput
          label="Description"
          value={editForm.description}
          onChangeText={(value) => updateField('description', value)}
          placeholder="Update the manager note if the situation changed"
          multiline
          error={fieldErrors.description}
          disabled={!canEdit}
        />
        <ActionButton
          role="hospital"
          label="Save request changes"
          icon="content-save-outline"
          onPress={handleUpdateRequest}
          loading={updateAction.busy}
          disabled={!canEdit || updateAction.busy}
        />
      </GlassCard>

      <GlassCard role="hospital">
        <SectionHeader title="Manager note" description="Use remarks for updates, delays, or a cancellation reason." />
        <FormInput
          label="Remarks"
          value={remarks}
          onChangeText={(value) => {
            setFieldErrors((current) => ({ ...current, remarks: '' }));
            setRemarks(value);
          }}
          placeholder="Add a quick note or cancellation reason"
          multiline
          error={fieldErrors.remarks}
        />
        <View style={styles.actions}>
          <ActionButton
            role="hospital"
            variant="secondary"
            label="Save remark"
            icon="message-text-outline"
            onPress={handleAddRemark}
            loading={saveRemarksAction.busy}
            disabled={!remarks.trim()}
          />
          <ActionButton
            role="hospital"
            label="Cancel request"
            icon="close-circle-outline"
            onPress={handleCancel}
            loading={cancelAction.busy}
            disabled={!canCancel || cancelAction.busy}
          />
        </View>
      </GlassCard>

      <ActionButton
        role="hospital"
        variant="ghost"
        label="Back to requests"
        icon="arrow-left"
        onPress={handleBackToRequests}
      />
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
    progressTrack: {
      height: 10,
      borderRadius: 999,
      backgroundColor: theme.colors.surface.border,
      overflow: 'hidden',
    },
    progressFill: {
      height: '100%',
      borderRadius: 999,
      backgroundColor: theme.colors.brand.cyan,
    },
    progressText: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    metaText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    detailList: {
      gap: theme.spacing.sm,
    },
    actions: {
      gap: theme.spacing.sm,
    },
    helperText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    emptyText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
  });
}
