import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import ErrorBanner from '../../components/common/ErrorBanner';
import FilterChip from '../../components/form/FilterChip';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import { useAppSession } from '../../context/AppSessionContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { ROLE_KEYS } from '../../constants/roles';
import { validateDonorRegistrationForm } from '../../utils/validation';

const bloodGroupOptions = [
  { label: 'Not sure yet', value: '' },
  { label: 'A+', value: 'A+' },
  { label: 'A-', value: 'A-' },
  { label: 'B+', value: 'B+' },
  { label: 'B-', value: 'B-' },
  { label: 'AB+', value: 'AB+' },
  { label: 'AB-', value: 'AB-' },
  { label: 'O+', value: 'O+' },
  { label: 'O-', value: 'O-' },
];

export default function RegisterScreen({ navigation }) {
  const { theme } = useAppTheme();
  const {
    session,
    register,
    setSelectedPortal,
    authBusy,
    authError,
    clearAuthError,
  } = useAppSession();
  const portal = useMemo(() => ROLE_KEYS.DONOR, []);
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    phoneNumber: '',
    bloodGroup: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    isBloodDonor: false,
  });
  const [localError, setLocalError] = useState('');
  const styles = useMemo(() => createStyles(theme), [theme]);

  useEffect(() => {
    if (session.selectedPortal !== ROLE_KEYS.DONOR) {
      setSelectedPortal(ROLE_KEYS.DONOR);
    }
  }, [session.selectedPortal, setSelectedPortal]);

  const updateField = (field, value) => {
    clearAuthError();
    setLocalError('');
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  async function submit() {
    clearAuthError();
    setLocalError('');
    const validationError = validateDonorRegistrationForm(form);

    if (validationError) {
      setLocalError(validationError);
      return;
    }

    try {
      await register({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        bloodGroup: form.bloodGroup || null,
        address: form.address.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
        isBloodDonor: Boolean(form.isBloodDonor),
      });
    } catch {
      // Error surfaced via authError.
    }
  }

  return (
    <ScreenContainer role={portal} keyboardAware>
      <RoleHeader
        role={portal}
        eyebrow="Register"
        title="Create your donor account"
        subtitle="Set up your donor profile once, then use the app to respond faster, track donation history, and receive timely updates."
        statusLabel="Donor access"
        statusTone="warning"
      />

      <GlassCard role={portal}>
        <Text style={styles.sectionLabel}>Personal details</Text>
        <Text style={styles.supportingText}>
          Donor registration creates your mobile donor account. Hospital and manager workspaces are created separately by the admin team.
        </Text>
        <FormInput
          label="Full name"
          value={form.fullName}
          onChangeText={(value) => updateField('fullName', value)}
          placeholder="Enter your full name"
          icon="account-outline"
        />
        <FormInput
          label="Username"
          value={form.username}
          onChangeText={(value) => updateField('username', value)}
          placeholder="Choose a username"
          icon="at"
          autoCapitalize="none"
        />
        <FormInput
          label="Email"
          value={form.email}
          onChangeText={(value) => updateField('email', value)}
          placeholder="you@example.com"
          icon="email-outline"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormInput
          label="Password"
          value={form.password}
          onChangeText={(value) => updateField('password', value)}
          placeholder="Create a password"
          icon="lock-outline"
          secureTextEntry
          autoCapitalize="none"
        />
        <FormInput
          label="Phone number"
          value={form.phoneNumber}
          onChangeText={(value) => updateField('phoneNumber', value)}
          placeholder="07XXXXXXXX"
          keyboardType="phone-pad"
          icon="phone-outline"
        />
        <SelectInput
          label="Blood group"
          value={form.bloodGroup}
          onChange={(value) => updateField('bloodGroup', value)}
          options={bloodGroupOptions}
          role={portal}
          placeholder="Select if known"
        />
        <FormInput
          label="Address"
          value={form.address}
          onChangeText={(value) => updateField('address', value)}
          placeholder="Street address"
          multiline
        />
        <FormInput
          label="City"
          value={form.city}
          onChangeText={(value) => updateField('city', value)}
          placeholder="City"
        />
        <FormInput
          label="State / Province"
          value={form.state}
          onChangeText={(value) => updateField('state', value)}
          placeholder="Province"
        />
        <FormInput
          label="Postal code"
          value={form.pincode}
          onChangeText={(value) => updateField('pincode', value)}
          placeholder="Postal code"
          keyboardType="number-pad"
        />
      </GlassCard>

      <GlassCard role={portal}>
        <Text style={styles.sectionLabel}>Donation preference</Text>
        <Text style={styles.supportingText}>
          Tell us whether you also want to appear in blood donor coordination flows.
        </Text>
        <View style={styles.chipRow}>
          <FilterChip
            label="Yes, I can donate blood"
            active={form.isBloodDonor}
            onPress={() => updateField('isBloodDonor', true)}
            role={portal}
          />
          <FilterChip
            label="No, items and funds only"
            active={!form.isBloodDonor}
            onPress={() => updateField('isBloodDonor', false)}
            role={portal}
          />
        </View>
      </GlassCard>

      <ErrorBanner message={localError || authError} />

      <ActionButton
        role={portal}
        label="Create donor account"
        icon="check-bold"
        onPress={submit}
        loading={authBusy}
      />
      <ActionButton
        role={portal}
        variant="secondary"
        label="Back to sign in"
        icon="arrow-left"
        onPress={() => navigation.goBack()}
      />
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return {
    sectionLabel: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    supportingText: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
    },
  };
}
