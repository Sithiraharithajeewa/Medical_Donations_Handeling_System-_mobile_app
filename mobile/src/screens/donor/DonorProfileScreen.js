import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import SettingsToggleRow from '../../components/form/SettingsToggleRow';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncAction } from '../../hooks/useAsyncAction';
import { useAsyncData } from '../../hooks/useAsyncData';
import { donorService } from '../../services/donor.service';
import { useAppSession } from '../../context/AppSessionContext';
import { validateDonorProfileForm } from './donorFormHelpers';

const bloodGroupOptions = [
  { label: 'Not set', value: '' },
  { label: 'A+', value: 'A+' },
  { label: 'A-', value: 'A-' },
  { label: 'B+', value: 'B+' },
  { label: 'B-', value: 'B-' },
  { label: 'AB+', value: 'AB+' },
  { label: 'AB-', value: 'AB-' },
  { label: 'O+', value: 'O+' },
  { label: 'O-', value: 'O-' },
];

export default function DonorProfileScreen() {
  const { theme } = useAppTheme();
  const { session, signOut } = useAppSession();
  const profileState = useAsyncData(donorService.getProfile, {
    focusRefresh: true,
  });
  const saveAction = useAsyncAction();
  const [form, setForm] = useState({
    fullName: '',
    phoneNumber: '',
    bloodGroup: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    isBloodDonor: false,
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const styles = createStyles(theme);

  useEffect(() => {
    if (!profileState.data) {
      return;
    }

    setForm({
      fullName: profileState.data.fullName || '',
      phoneNumber: profileState.data.phoneNumber || '',
      bloodGroup: profileState.data.bloodGroup || '',
      address: profileState.data.address || '',
      city: profileState.data.city || '',
      state: profileState.data.state || '',
      pincode: profileState.data.pincode || '',
      isBloodDonor: Boolean(profileState.data.isBloodDonor),
    });
  }, [profileState.data]);

  function updateField(key, value) {
    setFieldErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSave() {
    const errors = validateDonorProfileForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    await saveAction.run(async () => {
      await donorService.updateProfile({
        fullName: form.fullName,
        phoneNumber: form.phoneNumber,
        bloodGroup: form.bloodGroup || null,
        address: form.address,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        profileImageUrl: profileState.data?.profileImageUrl || '',
        isBloodDonor: form.isBloodDonor,
      });
      setSuccessMessage('Profile updated successfully.');
      await profileState.reload().catch(() => {});
      Alert.alert('Profile updated', 'Your donor profile details were saved successfully.');
    }).catch(() => {});
  }

  if (profileState.loading && !profileState.data) {
    return (
      <ScreenContainer role="donor">
        <LoadingState label="Loading your account..." />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer role="donor" keyboardAware>
      <RoleHeader
        role="donor"
        eyebrow="Donor account"
        title={session.displayName || 'My profile'}
        subtitle="Keep your contact details, blood group, and donation readiness up to date."
        statusLabel="Protected"
        statusTone="success"
      />

      <ErrorBanner message={profileState.error || saveAction.error} />
      {successMessage ? <Text style={styles.success}>{successMessage}</Text> : null}

      <GlassCard role="donor">
        <SectionHeader
          title="Account details"
          description="These details are used across donor bookings, donation history, and hospital coordination."
        />
        <FormInput
          label="Full name"
          value={form.fullName}
          onChangeText={(value) => updateField('fullName', value)}
          placeholder="Your full name"
          icon="account-outline"
        />
        {fieldErrors.fullName ? <Text style={styles.error}>{fieldErrors.fullName}</Text> : null}
        <FormInput
          label="Phone number"
          value={form.phoneNumber}
          onChangeText={(value) => updateField('phoneNumber', value)}
          placeholder="07xxxxxxxx"
          icon="phone-outline"
          keyboardType="phone-pad"
        />
        {fieldErrors.phoneNumber ? <Text style={styles.error}>{fieldErrors.phoneNumber}</Text> : null}
        <SelectInput
          label="Blood group"
          value={form.bloodGroup}
          onChange={(value) => updateField('bloodGroup', value)}
          options={bloodGroupOptions}
          role="donor"
        />
        {fieldErrors.bloodGroup ? <Text style={styles.error}>{fieldErrors.bloodGroup}</Text> : null}
      </GlassCard>

      <GlassCard role="donor">
        <SectionHeader
          title="Address"
          description="Hospitals and managers use this only where it helps coordination."
        />
        <FormInput
          label="Address"
          value={form.address}
          onChangeText={(value) => updateField('address', value)}
          placeholder="Street address"
          icon="map-marker-outline"
          multiline
        />
        {fieldErrors.address ? <Text style={styles.error}>{fieldErrors.address}</Text> : null}
        <FormInput
          label="City"
          value={form.city}
          onChangeText={(value) => updateField('city', value)}
          placeholder="City"
        />
        {fieldErrors.city ? <Text style={styles.error}>{fieldErrors.city}</Text> : null}
        <FormInput
          label="State"
          value={form.state}
          onChangeText={(value) => updateField('state', value)}
          placeholder="State"
        />
        {fieldErrors.state ? <Text style={styles.error}>{fieldErrors.state}</Text> : null}
        <FormInput
          label="Pincode"
          value={form.pincode}
          onChangeText={(value) => updateField('pincode', value)}
          placeholder="Postal code"
          keyboardType="number-pad"
        />
        {fieldErrors.pincode ? <Text style={styles.error}>{fieldErrors.pincode}</Text> : null}
      </GlassCard>

      <GlassCard role="donor">
        <SettingsToggleRow
          label="Available for blood donation"
          description="Turn this on when you want blood donation opportunities to stay relevant to your profile."
          value={form.isBloodDonor}
          onValueChange={(value) => {
            setFieldErrors((current) => {
              const next = { ...current };
              delete next.bloodGroup;
              return next;
            });
            setForm((current) => ({ ...current, isBloodDonor: value }));
          }}
        />
      </GlassCard>

      <View style={styles.actions}>
        <ActionButton
          role="donor"
          label="Save profile"
          icon="content-save-outline"
          onPress={handleSave}
          loading={saveAction.busy}
        />
        <ActionButton
          role="donor"
          variant="secondary"
          label="Sign out"
          icon="logout"
          onPress={() => signOut()}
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
    success: {
      ...theme.typography.body,
      color: theme.colors.semantic.success,
    },
    error: {
      ...theme.typography.small,
      color: theme.colors.semantic.danger,
    },
  });
}
