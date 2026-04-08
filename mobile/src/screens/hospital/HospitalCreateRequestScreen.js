import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import DateInput from '../../components/form/DateInput';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import FilterChip from '../../components/form/FilterChip';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import StepIndicator from '../../components/form/StepIndicator';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { hospitalService } from '../../services/hospital.service';
import { formatDate, toTitleCase } from '../../utils/formatters';
import {
  buildHospitalRequestPayload,
  hospitalBloodGroupOptions,
  hospitalItemCategoryOptions,
  hospitalItemModeOptions,
  hospitalPriorityOptions,
  hospitalRequestTypeOptions,
  hospitalUnitOptions,
  validateHospitalRequestForm,
} from './hospitalHelpers';

const steps = ['Request type', 'Request details', 'Review'];

function getTodayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

export default function HospitalCreateRequestScreen({ navigation }) {
  const { theme } = useAppTheme();
  const hospitalState = useAsyncData(hospitalService.getHospital, { focusRefresh: true });
  const itemMasterState = useAsyncData(hospitalService.getItemMaster, {
    focusRefresh: true,
    initialData: [],
  });
  const submitAction = useAsyncAction();
  const [brandOptions, setBrandOptions] = useState([]);
  const [step, setStep] = useState(0);
  const [localError, setLocalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [form, setForm] = useState({
    requestType: 'ITEM',
    itemSelectionMode: 'catalog',
    itemMasterId: '',
    itemName: '',
    itemCategory: 'Medical Supplies',
    preferredBrand: '',
    authorizedPersonName: '',
    authorizedPersonProfession: '',
    authorizedPersonPhone: '',
    quantity: '1',
    unit: '',
    bloodGroup: 'A+',
    priority: 'MEDIUM',
    isUrgent: false,
    description: '',
    requiredDate: getTodayIsoDate(),
  });
  const styles = createStyles(theme);

  useEffect(() => {
    if (hospitalState.data?.userName && !form.authorizedPersonName) {
      setForm((current) => ({
        ...current,
        authorizedPersonName: hospitalState.data.userName,
      }));
    }

    if (hospitalState.data?.contactNumber && !form.authorizedPersonPhone) {
      setForm((current) => ({
        ...current,
        authorizedPersonPhone: hospitalState.data.contactNumber,
      }));
    }
  }, [hospitalState.data, form.authorizedPersonName, form.authorizedPersonPhone]);

  const selectedItem = useMemo(
    () => (itemMasterState.data || []).find((item) => String(item.id) === String(form.itemMasterId)),
    [form.itemMasterId, itemMasterState.data],
  );

  useEffect(() => {
    if (form.priority === 'EMERGENCY' && !form.isUrgent) {
      setForm((current) => ({ ...current, isUrgent: true }));
    }
  }, [form.isUrgent, form.priority]);

  useEffect(() => {
    async function loadBrands() {
      if (form.requestType !== 'ITEM' || form.itemSelectionMode !== 'catalog' || !form.itemMasterId) {
        setBrandOptions([]);
        return;
      }

      try {
        const brands = await hospitalService.getBrands(form.itemMasterId);
        setBrandOptions(
          (brands || []).map((item) => ({
            label: item,
            value: item,
          })),
        );
      } catch {
        setBrandOptions([]);
      }
    }

    loadBrands();
  }, [form.itemMasterId, form.itemSelectionMode, form.requestType]);

  function updateField(field, value) {
    setLocalError('');
    setFieldErrors((current) => ({ ...current, [field]: '' }));
    setForm((current) => {
      const next = {
        ...current,
        [field]: value,
      };

      if (field === 'priority' && value === 'EMERGENCY') {
        next.isUrgent = true;
      }

      if (field === 'requestType' && value === 'BLOOD') {
        next.itemSelectionMode = 'catalog';
        next.itemMasterId = '';
        next.itemName = '';
        next.unit = '';
      }

      return next;
    });
  }

  function validateCurrentStep() {
    const errors = validateHospitalRequestForm(form, selectedItem);
    setFieldErrors(errors);

    if (step === 0) {
      const stepZeroFields = ['requestType', 'priority', 'bloodGroup', 'quantity', 'requiredDate'];
      const stepZeroErrors = stepZeroFields.filter((key) => errors[key]);
      if (stepZeroErrors.length) {
        setLocalError(errors[stepZeroErrors[0]]);
        return false;
      }
    }

    if (step === 1) {
      const stepOneFields = [
        'itemSelectionMode',
        'itemMasterId',
        'itemName',
        'unit',
        'authorizedPersonName',
        'authorizedPersonProfession',
        'authorizedPersonPhone',
        'description',
      ];
      const stepOneErrors = stepOneFields.filter((key) => errors[key]);
      if (stepOneErrors.length) {
        setLocalError(errors[stepOneErrors[0]]);
        return false;
      }
    }

    return true;
  }

  function moveNext() {
    setLocalError('');
    if (!validateCurrentStep()) {
      return;
    }

    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  async function handleSubmit() {
    setLocalError('');
    const errors = validateHospitalRequestForm(form, selectedItem);
    setFieldErrors(errors);

    if (Object.values(errors).some(Boolean)) {
      setLocalError('Review the highlighted request fields before submitting.');
      return;
    }

    await submitAction
      .run(async () => {
        const payload = buildHospitalRequestPayload(form, selectedItem);
        await hospitalService.createRequest(payload);
        Alert.alert('Request submitted', 'Your hospital request is now waiting for manager review.', [
          {
            text: 'Open requests',
            onPress: () => navigation.getParent()?.navigate('Requests'),
          },
        ]);
      })
      .catch(() => {});
  }

  if (hospitalState.loading && !hospitalState.data) {
    return (
      <ScreenContainer role="hospital">
        <LoadingState label="Loading request form..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer role="hospital" keyboardAware>
      <RoleHeader
        role="hospital"
        eyebrow="Create request"
        title="Submit a hospital request"
        subtitle="Capture the exact information blood managers need for safe approval, donor visibility, and fulfillment tracking."
        statusLabel={toTitleCase(form.priority)}
        statusTone={form.priority === 'EMERGENCY' || form.isUrgent ? 'danger' : 'info'}
      />

      <StepIndicator role="hospital" steps={steps} activeStep={step} />
      <ErrorBanner message={localError || hospitalState.error || itemMasterState.error || submitAction.error} />

      {step === 0 ? (
        <GlassCard role="hospital">
          <SectionHeader title="Request type" description="Start with the request type, urgency, units, and needed-by date." />
          <SelectInput
            label="Request type"
            value={form.requestType}
            onChange={(value) => updateField('requestType', value)}
            options={hospitalRequestTypeOptions}
            role="hospital"
            error={fieldErrors.requestType}
          />
          <SelectInput
            label="Priority"
            value={form.priority}
            onChange={(value) => updateField('priority', value)}
            options={hospitalPriorityOptions}
            role="hospital"
            error={fieldErrors.priority}
          />
          {form.requestType === 'BLOOD' ? (
            <SelectInput
              label="Blood group needed"
              value={form.bloodGroup}
              onChange={(value) => updateField('bloodGroup', value)}
              options={hospitalBloodGroupOptions}
              role="hospital"
              error={fieldErrors.bloodGroup}
            />
          ) : null}
          <FormInput
            label={form.requestType === 'BLOOD' ? 'Blood units needed' : 'Requested quantity'}
            value={form.quantity}
            onChangeText={(value) => updateField('quantity', value)}
            placeholder="1"
            keyboardType="number-pad"
            error={fieldErrors.quantity}
          />
          <DateInput
            label="Needed by"
            value={form.requiredDate}
            onChange={(value) => updateField('requiredDate', value)}
            minimumDate={getTodayIsoDate()}
            error={fieldErrors.requiredDate}
          />
          <View style={styles.chipRow}>
            <FilterChip
              label="Urgent request"
              active={form.isUrgent}
              onPress={() => updateField('isUrgent', !form.isUrgent)}
              role="hospital"
            />
          </View>
        </GlassCard>
      ) : null}

      {step === 1 ? (
        <GlassCard role="hospital">
          <SectionHeader
            title="Request details"
            description={
              form.requestType === 'BLOOD'
                ? 'Add a short patient or use-case note so the blood manager understands the clinical context.'
                : 'Add the exact operational details item managers need for review.'
            }
          />
          {form.requestType === 'ITEM' ? (
            <>
              <SelectInput
                label="Item entry mode"
                value={form.itemSelectionMode}
                onChange={(value) => updateField('itemSelectionMode', value)}
                options={hospitalItemModeOptions}
                role="hospital"
                error={fieldErrors.itemSelectionMode}
              />
              {form.itemSelectionMode === 'catalog' ? (
                <SelectInput
                  label="Catalog item"
                  value={form.itemMasterId}
                  onChange={(value) => updateField('itemMasterId', value)}
                  options={(itemMasterState.data || []).map((item) => ({
                    label: `${item.name || item.itemName} (${item.code || item.unit || 'item'})`,
                    value: String(item.id),
                  }))}
                  role="hospital"
                  error={fieldErrors.itemMasterId}
                />
              ) : (
                <>
                  <FormInput
                    label="Item name"
                    value={form.itemName}
                    onChangeText={(value) => updateField('itemName', value)}
                    placeholder="Enter the medical item name"
                    error={fieldErrors.itemName}
                  />
                  <SelectInput
                    label="Category"
                    value={form.itemCategory}
                    onChange={(value) => updateField('itemCategory', value)}
                    options={hospitalItemCategoryOptions}
                    role="hospital"
                  />
                  <SelectInput
                    label="Quantity unit"
                    value={form.unit}
                    onChange={(value) => updateField('unit', value)}
                    options={hospitalUnitOptions}
                    role="hospital"
                    error={fieldErrors.unit}
                  />
                </>
              )}
              {brandOptions.length ? (
                <SelectInput
                  label="Preferred brand"
                  value={form.preferredBrand}
                  onChange={(value) => updateField('preferredBrand', value)}
                  options={brandOptions}
                  role="hospital"
                  placeholder="Optional"
                />
              ) : (
                <FormInput
                  label="Preferred brand"
                  value={form.preferredBrand}
                  onChangeText={(value) => updateField('preferredBrand', value)}
                  placeholder="Optional brand note"
                />
              )}
              <FormInput
                label="Authorized contact name"
                value={form.authorizedPersonName}
                onChangeText={(value) => updateField('authorizedPersonName', value)}
                placeholder="Staff member handling this request"
                error={fieldErrors.authorizedPersonName}
              />
              <FormInput
                label="Profession / role"
                value={form.authorizedPersonProfession}
                onChangeText={(value) => updateField('authorizedPersonProfession', value)}
                placeholder="Doctor / nurse / procurement officer"
                error={fieldErrors.authorizedPersonProfession}
              />
              <FormInput
                label="Contact phone"
                value={form.authorizedPersonPhone}
                onChangeText={(value) => updateField('authorizedPersonPhone', value)}
                placeholder="Phone number"
                keyboardType="phone-pad"
                error={fieldErrors.authorizedPersonPhone}
              />
            </>
          ) : (
            <View style={styles.inlineHelper}>
              <Text style={styles.helperText}>
                Blood requests focus on the needed blood group, units, urgency, required date, and a clear clinical note.
              </Text>
            </View>
          )}
          <FormInput
            label={form.requestType === 'BLOOD' ? 'Patient or use-case note' : 'Description'}
            value={form.description}
            onChangeText={(value) => updateField('description', value)}
            placeholder={
              form.requestType === 'BLOOD'
                ? 'Explain the surgery, patient case, or reason for urgency'
                : 'Add a short note for the managers'
            }
            multiline
            error={fieldErrors.description}
          />
        </GlassCard>
      ) : null}

      {step === 2 ? (
        <GlassCard role="hospital">
          <SectionHeader title="Review" description="This summary matches the exact request payload that will be sent to the backend." />
          <View style={styles.reviewList}>
            <Text style={styles.reviewText}>Type: {toTitleCase(form.requestType)}</Text>
            <Text style={styles.reviewText}>Priority: {toTitleCase(form.priority)}</Text>
            <Text style={styles.reviewText}>Urgent: {form.isUrgent || form.priority === 'EMERGENCY' ? 'Yes' : 'No'}</Text>
            <Text style={styles.reviewText}>Needed by: {formatDate(form.requiredDate)}</Text>
            <Text style={styles.reviewText}>Quantity: {form.quantity}</Text>
            {form.requestType === 'BLOOD' ? (
              <Text style={styles.reviewText}>Blood group: {form.bloodGroup}</Text>
            ) : (
              <>
                <Text style={styles.reviewText}>
                  Item: {selectedItem?.name || form.itemName || 'Catalog item'}
                </Text>
                <Text style={styles.reviewText}>
                  Contact: {form.authorizedPersonName || '-'} | {form.authorizedPersonPhone || '-'}
                </Text>
              </>
            )}
            <Text style={styles.reviewText}>
              Description: {form.description || 'No extra note'}
            </Text>
          </View>
        </GlassCard>
      ) : null}

      <View style={styles.actions}>
        {step > 0 ? (
          <ActionButton
            role="hospital"
            variant="secondary"
            label="Back"
            icon="arrow-left"
            onPress={() => setStep((current) => Math.max(current - 1, 0))}
          />
        ) : null}
        {step < steps.length - 1 ? (
          <ActionButton
            role="hospital"
            label="Continue"
            icon="arrow-right"
            onPress={moveNext}
          />
        ) : (
          <ActionButton
            role="hospital"
            label="Submit request"
            icon="check-bold"
            onPress={handleSubmit}
            loading={submitAction.busy}
            disabled={submitAction.busy}
          />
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
    actions: {
      gap: theme.spacing.sm,
    },
    helperText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    inlineHelper: {
      paddingHorizontal: 2,
    },
    reviewList: {
      gap: theme.spacing.sm,
    },
    reviewText: {
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
  });
}
