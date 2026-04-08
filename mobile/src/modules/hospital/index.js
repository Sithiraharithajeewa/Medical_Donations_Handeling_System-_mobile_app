import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import HospitalCreateRequestScreen from '../../screens/hospital/HospitalCreateRequestScreen';
import HospitalDashboardScreen from '../../screens/hospital/HospitalDashboardScreen';
import HospitalRequestDetailScreen from '../../screens/hospital/HospitalRequestDetailScreen';
import HospitalRequestsScreen from '../../screens/hospital/HospitalRequestsScreen';
import HospitalUpdatesScreen from '../../screens/hospital/HospitalUpdatesScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const HospitalHomeStack = createModuleStack([
  { name: 'HospitalDashboard', component: HospitalDashboardScreen },
]);

const HospitalRequestsStack = createModuleStack([
  { name: 'HospitalRequests', component: HospitalRequestsScreen },
  { name: 'HospitalRequestDetail', component: HospitalRequestDetailScreen },
  { name: 'HospitalCreateRequest', component: HospitalCreateRequestScreen },
]);

const HospitalUpdatesStack = createModuleStack([
  { name: 'HospitalUpdates', component: HospitalUpdatesScreen },
]);

const HospitalProfileStack = createModuleStack([
  {
    name: 'HospitalProfile',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.HOSPITAL },
  },
]);

export const hospitalModule = {
  role: ROLE_KEYS.HOSPITAL,
  label: 'Hospital Portal',
  mobilePriority: 'urgent request creation and live request tracking',
  tabs: [
    { name: 'Home', label: 'Dashboard', icon: 'view-dashboard-outline', component: HospitalHomeStack },
    { name: 'Requests', label: 'Requests', icon: 'clipboard-text-outline', component: HospitalRequestsStack },
    { name: 'Updates', label: 'Updates', icon: 'bell-outline', component: HospitalUpdatesStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: HospitalProfileStack },
  ],
};
