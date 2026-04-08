import { useMemo, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import DashboardMetricCarousel from '../../components/cards/DashboardMetricCarousel';
import { indexDashboardBackground } from '../../components/common/dashboardBranding';
import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import LoadingState from '../../components/common/LoadingState';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import SectionHeader from '../../components/common/SectionHeader';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import SelectInput from '../../components/form/SelectInput';
import { ROLE_KEYS } from '../../constants/roles';
import { useAppTheme } from '../../context/AppThemeContext';
import { useAsyncData } from '../../hooks/useAsyncData';
import { adminService } from '../../services/admin.service';
import { alpha } from '../../theme';
import {
  formatWorkspaceRoles,
  getAccountStatusActionLabel,
  getHospitalStatusActionLabel,
  validateHospitalAdminForm,
  validateWorkspaceAccountForm,
  workspaceRoleOptions,
} from './adminHelpers';

const initialHospitalForm = Object.freeze({
  name: '',
  email: '',
  phoneNumber: '',
  address: '',
  city: '',
  bankName: '',
  accountName: '',
  accountNumber: '',
  branchName: '',
});

const initialWorkspaceForm = Object.freeze({
  role: ROLE_KEYS.HOSPITAL,
  hospitalId: '',
  fullName: '',
  username: '',
  email: '',
  password: '',
  phoneNumber: '',
  department: '',
  designation: '',
});

export default function AdminDashboardScreen() {
  const { theme } = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const statsState = useAsyncData(adminService.getStats, { focusRefresh: true, initialData: {} });
  const hospitalsState = useAsyncData(adminService.getHospitals, { focusRefresh: true, initialData: [] });
  const usersState = useAsyncData(adminService.getUsers, { focusRefresh: true, initialData: [] });

  const [hospitalForm, setHospitalForm] = useState(initialHospitalForm);
  const [workspaceForm, setWorkspaceForm] = useState(initialWorkspaceForm);
  const [hospitalBusy, setHospitalBusy] = useState(false);
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [hospitalError, setHospitalError] = useState('');
  const [workspaceError, setWorkspaceError] = useState('');
  const [actionError, setActionError] = useState('');
  const [hospitalSuccess, setHospitalSuccess] = useState('');
  const [workspaceSuccess, setWorkspaceSuccess] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [busyKey, setBusyKey] = useState('');

  const hospitalOptions = useMemo(
    () => (hospitalsState.data || []).map((hospital) => ({
      label: hospital.hospitalName || hospital.name,
      value: hospital.id,
    })),
    [hospitalsState.data],
  );

  const donorUsers = useMemo(
    () => (usersState.data || [])
      .filter((user) => (user.roles || []).includes('ROLE_DONOR'))
      .slice(0, 8),
    [usersState.data],
  );

  const workspaceUsers = useMemo(
    () => (usersState.data || [])
      .filter((user) => !(user.roles || []).includes('ROLE_DONOR') && !(user.roles || []).includes('ROLE_ADMIN'))
      .slice(0, 8),
    [usersState.data],
  );

  const hospitals = useMemo(
    () => (hospitalsState.data || []).slice(0, 8),
    [hospitalsState.data],
  );

  const refreshControlData = async () => {
    await Promise.allSettled([statsState.reload(), hospitalsState.reload(), usersState.reload()]);
  };

  if (
    statsState.loading &&
    !Object.keys(statsState.data || {}).length &&
    hospitalsState.loading &&
    !(hospitalsState.data || []).length &&
    usersState.loading &&
    !(usersState.data || []).length
  ) {
    return (
      <ScreenContainer role="admin">
        <LoadingState label="Loading control overview..." />
      </ScreenContainer>
    );
  }

  async function handleCreateHospital() {
    setHospitalError('');
    setHospitalSuccess('');
    setActionError('');
    setActionSuccess('');

    const validationError = validateHospitalAdminForm(hospitalForm);

    if (validationError) {
      setHospitalError(validationError);
      return;
    }

    setHospitalBusy(true);

    try {
      const createdHospital = await adminService.createHospital(hospitalForm);
      setHospitalSuccess(`${createdHospital.hospitalName || createdHospital.name} is ready for portal assignment.`);
      setHospitalForm(initialHospitalForm);
      await refreshControlData();
    } catch (error) {
      setHospitalError(error.message || 'Unable to create hospital.');
    } finally {
      setHospitalBusy(false);
    }
  }

  async function handleCreateWorkspaceUser() {
    setWorkspaceError('');
    setWorkspaceSuccess('');
    setActionError('');
    setActionSuccess('');

    const validationError = validateWorkspaceAccountForm(workspaceForm);

    if (validationError) {
      setWorkspaceError(validationError);
      return;
    }

    setWorkspaceBusy(true);

    try {
      const createdUser = await adminService.createWorkspaceUser(workspaceForm);
      setWorkspaceSuccess(`${createdUser.fullName} can now sign in to the selected workspace.`);
      setWorkspaceForm({
        ...initialWorkspaceForm,
        role: workspaceForm.role,
      });
      await refreshControlData();
    } catch (error) {
      setWorkspaceError(error.message || 'Unable to create workspace account.');
    } finally {
      setWorkspaceBusy(false);
    }
  }

  async function runUserStatusAction(user, nextStatus) {
    const busyId = `user-status-${user.id}`;
    setBusyKey(busyId);
    setActionError('');
    setActionSuccess('');

    try {
      await adminService.updateUserStatus(user.id, nextStatus);
      setActionSuccess(`${user.fullName} is now ${nextStatus === 'ACTIVE' ? 'active' : 'inactive'}.`);
      await refreshControlData();
    } catch (error) {
      setActionError(error.message || 'Unable to update account status.');
    } finally {
      setBusyKey('');
    }
  }

  async function runDeleteUser(user) {
    const busyId = `user-delete-${user.id}`;
    setBusyKey(busyId);
    setActionError('');
    setActionSuccess('');

    try {
      await adminService.deleteUser(user.id);
      setActionSuccess(`${user.fullName} was permanently deleted.`);
      await refreshControlData();
    } catch (error) {
      setActionError(error.message || 'Unable to permanently delete this account.');
    } finally {
      setBusyKey('');
    }
  }

  async function runHospitalStatusAction(hospital, nextStatus) {
    const busyId = `hospital-status-${hospital.id}`;
    setBusyKey(busyId);
    setActionError('');
    setActionSuccess('');

    try {
      await adminService.updateHospitalStatus(hospital.id, nextStatus);
      setActionSuccess(`${hospital.hospitalName || hospital.name} is now ${nextStatus === 'ACTIVE' ? 'active' : 'inactive'}.`);
      await refreshControlData();
    } catch (error) {
      setActionError(error.message || 'Unable to update hospital status.');
    } finally {
      setBusyKey('');
    }
  }

  async function runDeleteHospital(hospital) {
    const busyId = `hospital-delete-${hospital.id}`;
    setBusyKey(busyId);
    setActionError('');
    setActionSuccess('');

    try {
      await adminService.deleteHospital(hospital.id);
      setActionSuccess(`${hospital.hospitalName || hospital.name} was permanently deleted.`);
      await refreshControlData();
    } catch (error) {
      setActionError(error.message || 'Unable to permanently delete this hospital.');
    } finally {
      setBusyKey('');
    }
  }

  function confirmUserStatusAction(user) {
    const nextStatus = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
    const actionLabel = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    Alert.alert(
      `${actionLabel} account`,
      `Do you want to ${actionLabel.toLowerCase()} ${user.fullName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: actionLabel, onPress: () => runUserStatusAction(user, nextStatus) },
      ],
    );
  }

  function confirmDeleteUser(user) {
    Alert.alert(
      'Delete account permanently',
      `Do you want to permanently delete ${user.fullName}? This is only allowed when no linked operational records exist.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => runDeleteUser(user) },
      ],
    );
  }

  function confirmHospitalStatusAction(hospital) {
    const nextStatus = hospital.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const actionLabel = nextStatus === 'ACTIVE' ? 'Activate' : 'Deactivate';

    Alert.alert(
      `${actionLabel} hospital`,
      `Do you want to ${actionLabel.toLowerCase()} ${hospital.hospitalName || hospital.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: actionLabel, onPress: () => runHospitalStatusAction(hospital, nextStatus) },
      ],
    );
  }

  function confirmDeleteHospital(hospital) {
    Alert.alert(
      'Delete hospital permanently',
      `Do you want to permanently delete ${hospital.hospitalName || hospital.name}? This is only allowed when no linked accounts or operational records exist.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => runDeleteHospital(hospital) },
      ],
    );
  }

  return (
    <ScreenContainer
      role="admin"
      keyboardAware
      backgroundImage={indexDashboardBackground}
      showBackgroundOrbs={false}
    >
      <RoleHeader
        role="admin"
        eyebrow="Admin Portal"
        title="Provision and manage platform accounts."
        subtitle="Create hospitals, issue workspace credentials, and control activation or permanent deletion for current donor, manager, and hospital records."
        statusLabel={`${statsState.data?.totalUsers || 0} accounts`}
        statusTone="info"
      />

      <ErrorBanner message={statsState.error || hospitalsState.error || usersState.error || hospitalError || workspaceError || actionError} />
      {hospitalSuccess ? <Text style={styles.successBanner}>{hospitalSuccess}</Text> : null}
      {workspaceSuccess ? <Text style={styles.successBanner}>{workspaceSuccess}</Text> : null}
      {actionSuccess ? <Text style={styles.successBanner}>{actionSuccess}</Text> : null}

      <DashboardMetricCarousel
        role="admin"
        metrics={[
          { icon: 'hospital-building', label: 'Hospitals', value: statsState.data?.totalHospitals ?? 0, helper: 'Active partner institutions' },
          { icon: 'office-building-cog-outline', label: 'Hospital logins', value: statsState.data?.totalHospitalUsers ?? 0, helper: 'Hospital portal accounts issued' },
          { icon: 'account-tie-outline', label: 'Manager logins', value: statsState.data?.totalManagers ?? 0, helper: 'Item, blood, and fund manager accounts' },
          { icon: 'heart-outline', label: 'Donors', value: statsState.data?.totalDonors ?? 0, helper: 'Registered donor accounts' },
        ]}
      />

      <GlassCard role="admin">
        <SectionHeader
          title="Add hospital"
          description="Create the institution record first so hospital credentials and direct support can be linked correctly."
        />
        <View style={styles.stack}>
          <FormInput label="Hospital name" value={hospitalForm.name} onChangeText={(value) => setHospitalForm((current) => ({ ...current, name: value }))} placeholder="Enter hospital name" />
          <FormInput label="Hospital email" value={hospitalForm.email} onChangeText={(value) => setHospitalForm((current) => ({ ...current, email: value }))} placeholder="hospital@example.com" keyboardType="email-address" autoCapitalize="none" />
          <FormInput label="Phone number" value={hospitalForm.phoneNumber} onChangeText={(value) => setHospitalForm((current) => ({ ...current, phoneNumber: value }))} placeholder="07XXXXXXXX" keyboardType="phone-pad" />
          <FormInput label="Address" value={hospitalForm.address} onChangeText={(value) => setHospitalForm((current) => ({ ...current, address: value }))} placeholder="Street address" multiline />
          <FormInput label="City" value={hospitalForm.city} onChangeText={(value) => setHospitalForm((current) => ({ ...current, city: value }))} placeholder="City" />
          <FormInput label="Bank name" value={hospitalForm.bankName} onChangeText={(value) => setHospitalForm((current) => ({ ...current, bankName: value }))} placeholder="Bank name" />
          <FormInput label="Account name" value={hospitalForm.accountName} onChangeText={(value) => setHospitalForm((current) => ({ ...current, accountName: value }))} placeholder="Account holder name" />
          <FormInput label="Account number" value={hospitalForm.accountNumber} onChangeText={(value) => setHospitalForm((current) => ({ ...current, accountNumber: value }))} placeholder="Account number" keyboardType="number-pad" />
          <FormInput label="Branch name" value={hospitalForm.branchName} onChangeText={(value) => setHospitalForm((current) => ({ ...current, branchName: value }))} placeholder="Branch name" />
          <ActionButton role="admin" label="Create hospital" icon="hospital-building" onPress={handleCreateHospital} loading={hospitalBusy} />
        </View>
      </GlassCard>

      <GlassCard role="admin">
        <SectionHeader
          title="Issue workspace credentials"
          description="Create hospital, item manager, blood manager, and fund manager accounts with the login details you want to hand over."
        />
        <View style={styles.stack}>
          <SelectInput label="Workspace" value={workspaceForm.role} onChange={(value) => setWorkspaceForm((current) => ({ ...current, role: value, hospitalId: value === ROLE_KEYS.HOSPITAL ? current.hospitalId : '' }))} options={workspaceRoleOptions} role="admin" />
          {workspaceForm.role === ROLE_KEYS.HOSPITAL ? (
            <SelectInput
              label="Assigned hospital"
              value={workspaceForm.hospitalId}
              onChange={(value) => setWorkspaceForm((current) => ({ ...current, hospitalId: value }))}
              options={hospitalOptions}
              placeholder={hospitalOptions.length ? 'Select hospital' : 'Create a hospital first'}
              role="admin"
              disabled={!hospitalOptions.length}
            />
          ) : null}
          <FormInput label="Full name" value={workspaceForm.fullName} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, fullName: value }))} placeholder="Enter full name" />
          <FormInput label="Username" value={workspaceForm.username} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, username: value }))} placeholder="Choose username" autoCapitalize="none" />
          <FormInput label="Email" value={workspaceForm.email} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, email: value }))} placeholder="user@example.com" keyboardType="email-address" autoCapitalize="none" />
          <FormInput label="Password" value={workspaceForm.password} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, password: value }))} placeholder="Set a password" secureTextEntry autoCapitalize="none" />
          <FormInput label="Phone number" value={workspaceForm.phoneNumber} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, phoneNumber: value }))} placeholder="07XXXXXXXX" keyboardType="phone-pad" />
          <FormInput label="Department" value={workspaceForm.department} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, department: value }))} placeholder="Department" />
          <FormInput label="Designation" value={workspaceForm.designation} onChangeText={(value) => setWorkspaceForm((current) => ({ ...current, designation: value }))} placeholder="Designation" />
          <ActionButton role="admin" label="Create workspace login" icon="account-plus-outline" onPress={handleCreateWorkspaceUser} loading={workspaceBusy} />
        </View>
      </GlassCard>

      <SectionHeader title="Donor accounts" description="Activate, deactivate, or permanently delete donor accounts. Permanent deletion is blocked when donation history exists." />
      <View style={styles.stack}>
        {donorUsers.length ? donorUsers.map((user) => (
          <GlassCard key={user.id} role="admin">
            <Text style={styles.itemTitle}>{user.fullName}</Text>
            <Text style={styles.itemMeta}>{user.username} | {user.email}</Text>
            <Text style={styles.itemMeta}>{formatWorkspaceRoles(user.roles || []) || 'Donor'} | Status: {user.status}</Text>
            <View style={styles.actionRow}>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="secondary"
                  label={getAccountStatusActionLabel(user.status)}
                  icon={user.status === 'ACTIVE' ? 'account-off-outline' : 'account-check-outline'}
                  onPress={() => confirmUserStatusAction(user)}
                  loading={busyKey === `user-status-${user.id}`}
                />
              </View>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="ghost"
                  label="Delete permanently"
                  icon="delete-outline"
                  onPress={() => confirmDeleteUser(user)}
                  loading={busyKey === `user-delete-${user.id}`}
                />
              </View>
            </View>
          </GlassCard>
        )) : (
          <GlassCard role="admin">
            <Text style={styles.emptyText}>No donor accounts available.</Text>
          </GlassCard>
        )}
      </View>

      <SectionHeader title="Hospital and manager logins" description="These workspace accounts can sign in directly. You can activate, deactivate, or permanently delete them here." />
      <View style={styles.stack}>
        {workspaceUsers.length ? workspaceUsers.map((user) => (
          <GlassCard key={user.id} role="admin">
            <Text style={styles.itemTitle}>{user.fullName}</Text>
            <Text style={styles.itemMeta}>{user.username} | {user.email}</Text>
            <Text style={styles.itemMeta}>
              {formatWorkspaceRoles(user.roles || []) || 'Workspace access'}
              {user.hospitalId ? ' | Linked hospital account' : ''}
              {' | '}Status: {user.status}
            </Text>
            <View style={styles.actionRow}>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="secondary"
                  label={getAccountStatusActionLabel(user.status)}
                  icon={user.status === 'ACTIVE' ? 'account-off-outline' : 'account-check-outline'}
                  onPress={() => confirmUserStatusAction(user)}
                  loading={busyKey === `user-status-${user.id}`}
                />
              </View>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="ghost"
                  label="Delete permanently"
                  icon="delete-outline"
                  onPress={() => confirmDeleteUser(user)}
                  loading={busyKey === `user-delete-${user.id}`}
                />
              </View>
            </View>
          </GlassCard>
        )) : (
          <GlassCard role="admin">
            <Text style={styles.emptyText}>No hospital or manager credentials have been created yet.</Text>
          </GlassCard>
        )}
      </View>

      <SectionHeader title="Hospital records" description="Hospitals can be activated, deactivated, or permanently deleted when they no longer have linked accounts or operational data." />
      <View style={styles.stack}>
        {hospitals.length ? hospitals.map((hospital) => (
          <GlassCard key={hospital.id} role="admin">
            <Text style={styles.itemTitle}>{hospital.hospitalName || hospital.name}</Text>
            <Text style={styles.itemMeta}>{hospital.email || 'No email'} | {hospital.phoneNumber || 'No phone number'}</Text>
            <Text style={styles.itemMeta}>{hospital.city || 'No city'} | Status: {hospital.status}</Text>
            <View style={styles.actionRow}>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="secondary"
                  label={getHospitalStatusActionLabel(hospital.status)}
                  icon={hospital.status === 'ACTIVE' ? 'hospital-box-outline' : 'hospital-building'}
                  onPress={() => confirmHospitalStatusAction(hospital)}
                  loading={busyKey === `hospital-status-${hospital.id}`}
                />
              </View>
              <View style={styles.actionCell}>
                <ActionButton
                  role="admin"
                  variant="ghost"
                  label="Delete permanently"
                  icon="delete-outline"
                  onPress={() => confirmDeleteHospital(hospital)}
                  loading={busyKey === `hospital-delete-${hospital.id}`}
                />
              </View>
            </View>
          </GlassCard>
        )) : (
          <GlassCard role="admin">
            <Text style={styles.emptyText}>No hospitals available.</Text>
          </GlassCard>
        )}
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    stack: {
      gap: theme.spacing.md,
    },
    successBanner: {
      ...theme.typography.small,
      color: theme.colors.semantic.success,
    },
    itemTitle: {
      ...theme.typography.h3,
      color: theme.colors.text.primary,
    },
    itemMeta: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
    },
    emptyText: {
      ...theme.typography.body,
      color: alpha(theme.colors.text.secondary, 0.92),
    },
    actionRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      flexWrap: 'wrap',
    },
    actionCell: {
      flex: 1,
      minWidth: 150,
    },
  });
}
