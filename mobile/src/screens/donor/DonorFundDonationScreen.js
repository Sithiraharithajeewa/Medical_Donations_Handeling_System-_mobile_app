import { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';

import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import DateInput from '../../components/form/DateInput';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { uploadService } from '../../services/upload.service';
import {
  getFundPaymentConfig,
  paymentMethodOptions,
  validateFundDonationForm,
} from './donorFormHelpers';

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DonorFundDonationScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const hospitalPrefill = route.params?.hospital || null;
  const hospitalsState = useAsyncData(donorService.getHospitals, {
    focusRefresh: true,
    initialData: [],
  });
  const submitAction = useAsyncAction();
  const uploadAction = useAsyncAction();
  const [uploadedProof, setUploadedProof] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const paymentMaxDate = toIsoDate(new Date());
  const [form, setForm] = useState({
    amount: '',
    hospitalName: hospitalPrefill?.hospitalName || hospitalPrefill?.name || '',
    paymentMethod: 'BANK_TRANSFER',
    paymentReference: '',
    paymentDate: '',
    bankName: '',
    accountHolderName: '',
    branchName: '',
    remarks: '',
    paymentSlipUrl: '',
  });
  const styles = createStyles(theme);

  const hospitalOptions = useMemo(
    () =>
      (hospitalsState.data || []).map((hospital) => ({
        label: hospital.name || hospital.hospitalName,
        value: hospital.name || hospital.hospitalName,
      })),
    [hospitalsState.data],
  );

  const selectedHospital = (hospitalsState.data || []).find(
    (hospital) => (hospital.name || hospital.hospitalName) === form.hospitalName,
  );
  const paymentConfig = getFundPaymentConfig(form.paymentMethod);

  function clearFieldError(key) {
    setFieldErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function updateField(key, value) {
    clearFieldError(key);
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleProofUpload() {
    const result = await DocumentPicker.getDocumentAsync({
      multiple: false,
      type: ['image/*', 'application/pdf'],
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];
    await uploadAction
      .run(async () => {
        const uploaded = await uploadService.uploadPaymentSlip(asset);
        const file = uploaded?.url
          ? { url: uploaded.url, filename: uploaded.filename || asset.name }
          : { url: uploaded?.data?.url, filename: uploaded?.data?.filename || asset.name };
        setUploadedProof(file);
        setForm((current) => ({ ...current, paymentSlipUrl: file.url }));
        clearFieldError('paymentSlipUrl');
      })
      .catch(() => {});
  }

  async function handleSubmit() {
    const errors = validateFundDonationForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await submitAction
      .run(async () => {
        const remarks = [
          `Payment date: ${form.paymentDate || '-'}`,
          `Method: ${paymentConfig.methodLabel}`,
          `Bank/platform: ${form.bankName || '-'}`,
          form.accountHolderName ? `Payer name: ${form.accountHolderName}` : '',
          form.branchName ? `Branch: ${form.branchName}` : '',
          form.remarks ? `Donor note: ${form.remarks.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n');

        await donorService.donateFund({
          amount: Number(form.amount),
          paymentMethod: form.paymentMethod,
          paymentReference: form.paymentReference.trim(),
          paymentDate: form.paymentDate,
          bankName: form.bankName.trim(),
          branchName: form.branchName.trim(),
          accountHolderName: form.accountHolderName.trim(),
          paymentSlipUrl: form.paymentSlipUrl,
          remarks,
          hospitalName: form.hospitalName,
        });

        Alert.alert(
          'Fund donation submitted',
          'Your payment proof was submitted for review. You can track verification from your donation history.',
        );
        navigation.getParent()?.navigate('History', {
          screen: 'DonorHistory',
        });
      })
      .catch(() => {});
  }

  return (
    <ScreenContainer role="donor" keyboardAware>
      <RoleHeader
        role="donor"
        eyebrow="Fund support"
        title="Send a hospital fund donation"
        subtitle="This mobile flow keeps the payment proof and hospital selection simple while still using the real backend review workflow."
        statusLabel="Manager reviewed"
        statusTone="warning"
      />

      <ErrorBanner message={hospitalsState.error || uploadAction.error || submitAction.error} />

      {hospitalsState.loading && !hospitalsState.data?.length ? (
        <LoadingState label="Loading hospitals..." />
      ) : null}

      <GlassCard role="donor">
        <SectionHeader
          title="Donation details"
          description="Choose the hospital and payment method first, then enter the matching payment evidence."
        />
        <FormInput
          label="Amount"
          value={form.amount}
          onChangeText={(value) => updateField('amount', value)}
          placeholder="2500"
          keyboardType="numeric"
          icon="cash"
        />
        {fieldErrors.amount ? <Text style={styles.errorText}>{fieldErrors.amount}</Text> : null}
        {hospitalPrefill ? (
          <Text style={styles.infoText}>Supporting hospital: {form.hospitalName}</Text>
        ) : (
          <SelectInput
            label="Hospital"
            value={form.hospitalName}
            onChange={(value) => updateField('hospitalName', value)}
            options={hospitalOptions}
            role="donor"
          />
        )}
        {fieldErrors.hospitalName ? (
          <Text style={styles.errorText}>{fieldErrors.hospitalName}</Text>
        ) : null}
        <SelectInput
          label="Payment method"
          value={form.paymentMethod}
          onChange={(value) => updateField('paymentMethod', value)}
          options={paymentMethodOptions}
          role="donor"
        />
        {fieldErrors.paymentMethod ? (
          <Text style={styles.errorText}>{fieldErrors.paymentMethod}</Text>
        ) : null}
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Payment proof"
          description="Only the fields relevant to your payment method are shown. The fund manager will review this proof before the donation is accepted."
        />
        <FormInput
          label={paymentConfig.referenceLabel}
          value={form.paymentReference}
          onChangeText={(value) => updateField('paymentReference', value)}
          placeholder={paymentConfig.referenceLabel}
          icon="identifier"
        />
        {fieldErrors.paymentReference ? (
          <Text style={styles.errorText}>{fieldErrors.paymentReference}</Text>
        ) : null}
        <DateInput
          label="Payment date"
          value={form.paymentDate}
          onChange={(value) => updateField('paymentDate', value)}
          placeholder="YYYY-MM-DD"
          maximumDate={paymentMaxDate}
        />
        {fieldErrors.paymentDate ? (
          <Text style={styles.errorText}>{fieldErrors.paymentDate}</Text>
        ) : null}
        <FormInput
          label={paymentConfig.platformLabel}
          value={form.bankName}
          onChangeText={(value) => updateField('bankName', value)}
          placeholder={paymentConfig.platformLabel}
        />
        {fieldErrors.bankName ? <Text style={styles.errorText}>{fieldErrors.bankName}</Text> : null}
        {paymentConfig.requiresAccountHolder ? (
          <>
            <FormInput
              label={paymentConfig.accountHolderLabel}
              value={form.accountHolderName}
              onChangeText={(value) => updateField('accountHolderName', value)}
              placeholder={paymentConfig.accountHolderLabel}
            />
            {fieldErrors.accountHolderName ? (
              <Text style={styles.errorText}>{fieldErrors.accountHolderName}</Text>
            ) : null}
          </>
        ) : null}
        {paymentConfig.requiresBranch ? (
          <>
            <FormInput
              label={paymentConfig.branchLabel}
              value={form.branchName}
              onChangeText={(value) => updateField('branchName', value)}
              placeholder={paymentConfig.branchLabel}
            />
            {fieldErrors.branchName ? (
              <Text style={styles.errorText}>{fieldErrors.branchName}</Text>
            ) : null}
          </>
        ) : null}
        <ActionButton
          role="donor"
          variant="secondary"
          label={uploadedProof ? 'Replace payment proof' : paymentConfig.proofLabel}
          icon="file-upload-outline"
          onPress={handleProofUpload}
          loading={uploadAction.busy}
        />
        <Text style={styles.infoText}>{paymentConfig.proofHint}</Text>
        {uploadedProof ? (
          <Text style={styles.uploadText}>Uploaded: {uploadedProof.filename}</Text>
        ) : null}
        {fieldErrors.paymentSlipUrl ? (
          <Text style={styles.errorText}>{fieldErrors.paymentSlipUrl}</Text>
        ) : null}
      </GlassCard>

      {selectedHospital ? (
        <GlassCard role="donor">
        <SectionHeader
          title="Hospital bank details"
          description="Use these hospital account details for the payment, then upload the completed proof."
        />
          <Text style={styles.bankText}>Bank: {selectedHospital.bankName || '-'}</Text>
          <Text style={styles.bankText}>
            Account name: {selectedHospital.accountHolderName || selectedHospital.bocAccountName || '-'}
          </Text>
          <Text style={styles.bankText}>
            Account number: {selectedHospital.accountNumber || selectedHospital.bocAccountNumber || '-'}
          </Text>
          <Text style={styles.bankText}>
            Branch: {selectedHospital.branchName || selectedHospital.bocBranchName || '-'}
          </Text>
        </GlassCard>
      ) : null}

      <GlassCard role="donor">
        <SectionHeader
          title="Additional note"
          description="Optional donor context for the fund manager."
        />
        <FormInput
          label="Remarks"
          value={form.remarks}
          onChangeText={(value) => updateField('remarks', value)}
          placeholder="Any helpful note about this payment"
          multiline
        />
        {fieldErrors.remarks ? <Text style={styles.errorText}>{fieldErrors.remarks}</Text> : null}
      </GlassCard>

      <View style={styles.actions}>
        <ActionButton
          role="donor"
          label="Submit fund donation"
          icon="check-bold"
          onPress={handleSubmit}
          loading={submitAction.busy}
        />
        <ActionButton
          role="donor"
          variant="secondary"
          label="Back"
          icon="arrow-left"
          onPress={() => navigation.goBack()}
        />
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    actions: {
      gap: theme.spacing.sm,
    },
    uploadText: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    bankText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    infoText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.danger,
    },
  });
}
