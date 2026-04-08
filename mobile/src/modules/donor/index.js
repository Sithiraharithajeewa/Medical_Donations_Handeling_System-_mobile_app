import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import DonorBloodDonationScreen from '../../screens/donor/DonorBloodDonationScreen';
import DonorDashboardScreen from '../../screens/donor/DonorDashboardScreen';
import DonorFundDonationScreen from '../../screens/donor/DonorFundDonationScreen';
import DonorHistoryScreen from '../../screens/donor/DonorHistoryScreen';
import DonorItemDonationScreen from '../../screens/donor/DonorItemDonationScreen';
import DonorNotificationsScreen from '../../screens/donor/DonorNotificationsScreen';
import DonorProfileScreen from '../../screens/donor/DonorProfileScreen';
import DonorRequestDetailScreen from '../../screens/donor/DonorRequestDetailScreen';
import DonorRequestsScreen from '../../screens/donor/DonorRequestsScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const DonorDashboardStack = createModuleStack([
  { name: 'DonorDashboard', component: DonorDashboardScreen },
  { name: 'DonorBloodDonation', component: DonorBloodDonationScreen },
  { name: 'DonorItemDonation', component: DonorItemDonationScreen },
  { name: 'DonorFundDonation', component: DonorFundDonationScreen },
]);

const DonorRequestsStack = createModuleStack([
  { name: 'DonorRequests', component: DonorRequestsScreen },
  { name: 'DonorRequestDetail', component: DonorRequestDetailScreen },
]);

const DonorHistoryStack = createModuleStack([
  { name: 'DonorHistory', component: DonorHistoryScreen },
]);

const DonorNotificationsStack = createModuleStack([
  { name: 'DonorNotifications', component: DonorNotificationsScreen },
]);

const DonorProfileStack = createModuleStack([
  { name: 'DonorProfile', component: DonorProfileScreen },
  {
    name: 'DonorSettings',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.DONOR },
  },
]);

export const donorModule = {
  role: ROLE_KEYS.DONOR,
  label: 'Donor Portal',
  mobilePriority: 'fast giving, tracking, and urgent response',
  tabs: [
    { name: 'Dashboard', label: 'Dashboard', icon: 'view-dashboard-outline', component: DonorDashboardStack },
    { name: 'Requests', label: 'Requests', icon: 'clipboard-text-outline', component: DonorRequestsStack },
    { name: 'History', label: 'History', icon: 'history', component: DonorHistoryStack },
    { name: 'Notifications', label: 'Notifications', icon: 'bell-outline', component: DonorNotificationsStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: DonorProfileStack },
  ],
};
