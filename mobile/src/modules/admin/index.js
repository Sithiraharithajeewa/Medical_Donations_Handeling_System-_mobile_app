import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import AdminDashboardScreen from '../../screens/admin/AdminDashboardScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const AdminHomeStack = createModuleStack([
  { name: 'AdminDashboard', component: AdminDashboardScreen },
]);

const AdminProfileStack = createModuleStack([
  {
    name: 'AdminProfile',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.ADMIN },
  },
]);

export const adminModule = {
  role: ROLE_KEYS.ADMIN,
  label: 'Admin Portal',
  mobilePriority: 'supervision, alerts, and executive visibility',
  tabs: [
    { name: 'Home', label: 'Dashboard', icon: 'view-dashboard-outline', component: AdminHomeStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: AdminProfileStack },
  ],
};
