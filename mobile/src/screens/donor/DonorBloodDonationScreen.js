import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import DateInput from '../../components/form/DateInput';
import FilterChip from '../../components/form/FilterChip';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import SettingsToggleRow from '../../components/form/SettingsToggleRow';
import StepIndicator from '../../components/form/StepIndicator';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { donorService } from '../../services/donor.service';
import { formatDate } from '../../utils/formatters';
import {
  currentHealthOptions,
  donationTypeOptions,
  eligibilityChecks,
  genderOptions,
  infectiousOptions,
  recentOptions,
  timeSlotOptions,
  toggleSelection,
  validateBloodStep,
} from './donorFormHelpers';

const bloodSteps = ['Booking', 'Personal', 'Screening', 'Eligibility'];

function shiftYears(baseDate, years) {
  const next = new Date(baseDate);
  next.setFullYear(next.getFullYear() + years);
  return next;
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DonorBloodDonationScreen({ navigation, route }) {
  const { theme } = useAppTheme();
  const request = route.params?.request || null;
  const requestId = request?.id || route.params?.requestId || null;
  const submitAction = useAsyncAction();
  const [booting, setBooting] = useState(true);
  const [bootError, setBootError] = useState('');
  const [step, setStep] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmations, setConfirmations] = useState(
    eligibilityChecks.map(() => false),
  );
  const [requestSummary, setRequestSummary] = useState(null);
  const [bloodEligibility, setBloodEligibility] = useState(null);
  const today = new Date();
  const appointmentMinDate = toIsoDate(today);
  const dobMaxDate = toIsoDate(today);
  const dobMinDate = toIsoDate(shiftYears(today, -100));
  const [form, setForm] = useState({
    hospitalRequestId: requestId,
    donationType: 'REGULAR',
    appointmentDate: '',
    timeSlot: 'MORNING',
    contactNumber: '',
    fullName: '',
    nic: '',
    dob: '',
    gender: 'Male',
    weightKg: '',
    recentActivities: [],
    currentHealth: [],
    infectiousHistory: [],
    eligibilityConfirmed: false,
  });
  const styles = createStyles(theme);

  useEffect(() => {
    async function loadPrefill() {
      try {
        const data = await donorService.getAppointmentBookInfo(requestId || undefined);
        setRequestSummary(data?.emergencyRequest || data?.request || request || null);
        setBloodEligibility(data?.bloodEligibility || null);
        setForm((current) => ({
          ...current,
          hospitalRequestId: data?.emergencyRequest?.id || requestId || null,
          donationType: data?.emergencyRequest ? 'EMERGENCY' : current.donationType,
          contactNumber: data?.donor?.phoneNumber || current.contactNumber,
          fullName: data?.donor?.fullName || current.fullName,
        }));
      } catch (error) {
        setBootError(error.message || 'Unable to load the donation form.');
      } finally {
        setBooting(false);
      }
    }

    loadPrefill();
  }, [request, requestId]);

  function updateField(key, value) {
    setFieldErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
    setForm((current) => ({ ...current, [key]: value }));
  }

  function toggleFieldList(key, value) {
    updateField(key, toggleSelection(form[key], value));
  }

  function nextStep() {
    const errors = validateBloodStep(step, form, confirmations);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }
    setStep((current) => Math.min(current + 1, bloodSteps.length - 1));
  }

  async function submit() {
    const errors = validateBloodStep(step, form, confirmations);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await submitAction.run(async () => {
      await donorService.createAppointment({
        ...form,
        hospitalRequestId: form.hospitalRequestId || null,
        weightKg: Number(form.weightKg),
      });
      Alert.alert(
        'Booking submitted',
        'Your blood donation booking was submitted for review. You can track the status in your donation history.',
      );
      navigation.getParent()?.navigate('History', {
        screen: 'DonorHistory',
      });
    }).catch(() => {});
  }

  if (booting) {
    return (
      <ScreenContainer role="donor">
        <LoadingState label="Preparing blood donation flow..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer role="donor" keyboardAware>
      <RoleHeader
        role="donor"
        eyebrow="Blood donation"
        title="Book your blood donation"
        subtitle="Move step by step through scheduling, personal details, screening, and final eligibility confirmation."
        statusLabel={requestSummary ? 'Linked request' : 'General booking'}
        statusTone={requestSummary ? 'warning' : 'success'}
      />

      <ErrorBanner message={bootError || submitAction.error} />

      <GlassCard role="donor">
        <StepIndicator steps={bloodSteps} activeStep={step} role="donor" />
      </GlassCard>

      {requestSummary ? (
        <GlassCard role="donor">
          <SectionHeader
            title="Hospital request context"
            description="This booking is linked to a live hospital need so the blood team can route you correctly."
          />
          <Text style={styles.contextText}>
            {requestSummary.hospitalName} needs {requestSummary.bloodGroup || 'matching'} blood by {formatDate(requestSummary.requiredDate)}.
          </Text>
          {bloodEligibility ? (
            <Text style={styles.contextText}>
              Your donor profile: blood group {bloodEligibility.hasBloodGroup ? 'ready' : 'missing'} |
              {' '}blood donor mode {bloodEligibility.isBloodDonor ? 'enabled' : 'disabled'} |
              {' '}compatibility {bloodEligibility.compatible ? 'confirmed' : 'not available'}
            </Text>
          ) : null}
        </GlassCard>
      ) : null}

      {bloodEligibility && (!bloodEligibility.hasBloodGroup || !bloodEligibility.isBloodDonor || bloodEligibility.compatible === false || bloodEligibility.canRespond === false) ? (
        <GlassCard role="donor">
          <SectionHeader
            title="Booking currently blocked"
            description="Blood responses require a complete donor blood profile and a compatible blood group."
          />
          {!bloodEligibility.hasBloodGroup ? (
            <Text style={styles.errorText}>Add your blood group in your donor profile before continuing.</Text>
          ) : null}
          {!bloodEligibility.isBloodDonor ? (
            <Text style={styles.errorText}>Turn on blood donor availability in your donor profile before continuing.</Text>
          ) : null}
          {bloodEligibility.compatible === false ? (
            <Text style={styles.errorText}>Your current blood group is not compatible with this hospital request.</Text>
          ) : null}
          {bloodEligibility.canRespond === false && bloodEligibility.reason ? (
            <Text style={styles.errorText}>{bloodEligibility.reason}</Text>
          ) : null}
        </GlassCard>
      ) : null}

      {step === 0 ? (
        <GlassCard role="donor">
          <SectionHeader title="Booking details" description="Choose your preferred appointment slot first." />
          {!requestSummary ? (
            <SelectInput
              label="Donation type"
              value={form.donationType}
              onChange={(value) => updateField('donationType', value)}
              options={donationTypeOptions}
              role="donor"
            />
          ) : null}
          <DateInput
            label="Appointment date"
            value={form.appointmentDate}
            onChange={(value) => updateField('appointmentDate', value)}
            placeholder="YYYY-MM-DD"
            minimumDate={appointmentMinDate}
          />
          {fieldErrors.appointmentDate ? <Text style={styles.errorText}>{fieldErrors.appointmentDate}</Text> : null}
          <SelectInput
            label="Time slot"
            value={form.timeSlot}
            onChange={(value) => updateField('timeSlot', value)}
            options={timeSlotOptions}
            role="donor"
          />
          {fieldErrors.timeSlot ? <Text style={styles.errorText}>{fieldErrors.timeSlot}</Text> : null}
          <FormInput
            label="Contact number"
            value={form.contactNumber}
            onChangeText={(value) => updateField('contactNumber', value)}
            placeholder="07xxxxxxxx"
            icon="phone-outline"
            keyboardType="phone-pad"
          />
          {fieldErrors.contactNumber ? <Text style={styles.errorText}>{fieldErrors.contactNumber}</Text> : null}
        </GlassCard>
      ) : null}

      {step === 1 ? (
        <GlassCard role="donor">
          <SectionHeader title="Personal details" description="These are reviewed by the blood team before confirmation." />
          <FormInput label="Full name" value={form.fullName} onChangeText={(value) => updateField('fullName', value)} placeholder="Your full name" icon="account-outline" />
          {fieldErrors.fullName ? <Text style={styles.errorText}>{fieldErrors.fullName}</Text> : null}
          <FormInput label="NIC" value={form.nic} onChangeText={(value) => updateField('nic', value)} placeholder="National ID number" icon="card-account-details-outline" />
          {fieldErrors.nic ? <Text style={styles.errorText}>{fieldErrors.nic}</Text> : null}
          <DateInput
            label="Date of birth"
            value={form.dob}
            onChange={(value) => updateField('dob', value)}
            placeholder="YYYY-MM-DD"
            minimumDate={dobMinDate}
            maximumDate={dobMaxDate}
          />
          {fieldErrors.dob ? <Text style={styles.errorText}>{fieldErrors.dob}</Text> : null}
          <SelectInput label="Gender" value={form.gender} onChange={(value) => updateField('gender', value)} options={genderOptions} role="donor" />
          {fieldErrors.gender ? <Text style={styles.errorText}>{fieldErrors.gender}</Text> : null}
          <FormInput label="Weight (kg)" value={form.weightKg} onChangeText={(value) => updateField('weightKg', value)} placeholder="50" icon="scale-bathroom" keyboardType="number-pad" />
          {fieldErrors.weightKg ? <Text style={styles.errorText}>{fieldErrors.weightKg}</Text> : null}
        </GlassCard>
      ) : null}

      {step === 2 ? (
        <GlassCard role="donor">
          <SectionHeader title="Screening questions" description="Choose all items that apply to you right now." />
          <Text style={styles.groupTitle}>Recent activities</Text>
          <View style={styles.chipGroup}>
            {recentOptions.map((option) => (
              <FilterChip
                key={option}
                label={option}
                active={form.recentActivities.includes(option)}
                onPress={() => toggleFieldList('recentActivities', option)}
                role="donor"
              />
            ))}
          </View>

          <Text style={styles.groupTitle}>Current health</Text>
          <View style={styles.chipGroup}>
            {currentHealthOptions.map((option) => (
              <FilterChip
                key={option}
                label={option}
                active={form.currentHealth.includes(option)}
                onPress={() => toggleFieldList('currentHealth', option)}
                role="donor"
              />
            ))}
          </View>

          <Text style={styles.groupTitle}>Infectious history</Text>
          <View style={styles.chipGroup}>
            {infectiousOptions.map((option) => (
              <FilterChip
                key={option}
                label={option}
                active={form.infectiousHistory.includes(option)}
                onPress={() => toggleFieldList('infectiousHistory', option)}
                role="donor"
              />
            ))}
          </View>
        </GlassCard>
      ) : null}

      {step === 3 ? (
        <GlassCard role="donor">
          <SectionHeader title="Eligibility confirmation" description="Review every statement before you submit the booking." />
          <View style={styles.checklist}>
            {eligibilityChecks.map((label, index) => (
              <SettingsToggleRow
                key={label}
                label={label}
                description="Required for final submission"
                value={confirmations[index]}
                onValueChange={(value) =>
                  setConfirmations((current) =>
                    current.map((item, itemIndex) => (itemIndex === index ? value : item)),
                  )
                }
              />
            ))}
            <SettingsToggleRow
              label="I confirm the information above is accurate"
              description="This final declaration is required."
              value={form.eligibilityConfirmed}
              onValueChange={(value) => updateField('eligibilityConfirmed', value)}
            />
          </View>
          {fieldErrors.confirmations ? <Text style={styles.errorText}>{fieldErrors.confirmations}</Text> : null}
          {fieldErrors.eligibilityConfirmed ? <Text style={styles.errorText}>{fieldErrors.eligibilityConfirmed}</Text> : null}
        </GlassCard>
      ) : null}

      <View style={styles.actions}>
        {step > 0 ? (
          <ActionButton
            role="donor"
            variant="secondary"
            label="Back"
            icon="arrow-left"
            onPress={() => setStep((current) => Math.max(current - 1, 0))}
          />
        ) : null}
        {step < bloodSteps.length - 1 ? (
          <ActionButton role="donor" label="Continue" icon="arrow-right" onPress={nextStep} />
        ) : (
          <ActionButton
            role="donor"
            label="Submit booking"
            icon="check-bold"
            onPress={submit}
            loading={submitAction.busy}
            disabled={
              submitAction.busy ||
              (Boolean(bloodEligibility) &&
                (!bloodEligibility.hasBloodGroup ||
                  !bloodEligibility.isBloodDonor ||
                  bloodEligibility.compatible === false ||
                  bloodEligibility.canRespond === false))
            }
          />
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.danger,
    },
    contextText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    chipGroup: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      columnGap: 10,
      rowGap: 10,
    },
    groupTitle: {
      ...theme.typography.bodyStrong,
      color: theme.colors.text.primary,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.md,
    },
    checklist: {
      gap: theme.spacing.md,
    },
    actions: {
      gap: theme.spacing.sm,
    },
  });
}
