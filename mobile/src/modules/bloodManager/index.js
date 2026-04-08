import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import BloodManagerActivityScreen from '../../screens/bloodManager/BloodManagerActivityScreen';
import BloodManagerDashboardScreen from '../../screens/bloodManager/BloodManagerDashboardScreen';
import BloodManagerDetailScreen from '../../screens/bloodManager/BloodManagerDetailScreen';
import BloodManagerRequestsScreen from '../../screens/bloodManager/BloodManagerRequestsScreen';
import BloodManagerWorkflowScreen from '../../screens/bloodManager/BloodManagerWorkflowScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const BloodManagerHomeStack = createModuleStack([
  { name: 'BloodManagerDashboard', component: BloodManagerDashboardScreen },
]);

const BloodManagerRequestsStack = createModuleStack([
  { name: 'BloodManagerRequests', component: BloodManagerRequestsScreen },
  { name: 'BloodManagerDetail', component: BloodManagerDetailScreen },
]);

const BloodManagerWorkflowStack = createModuleStack([
  { name: 'BloodManagerWorkflow', component: BloodManagerWorkflowScreen },
]);

const BloodManagerActivityStack = createModuleStack([
  { name: 'BloodManagerActivity', component: BloodManagerActivityScreen },
]);

const BloodManagerProfileStack = createModuleStack([
  {
    name: 'BloodManagerProfile',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.BLOOD_MANAGER },
  },
]);

export const bloodManagerModule = {
  role: ROLE_KEYS.BLOOD_MANAGER,
  label: 'Blood Manager',
  mobilePriority: 'emergency review and donor appointment actions',
  tabs: [
    { name: 'Home', label: 'Dashboard', icon: 'view-dashboard-outline', component: BloodManagerHomeStack },
    { name: 'Requests', label: 'Requests', icon: 'water-outline', component: BloodManagerRequestsStack },
    { name: 'Workflow', label: 'Workflow', icon: 'calendar-heart', component: BloodManagerWorkflowStack },
    { name: 'Activity', label: 'History', icon: 'history', component: BloodManagerActivityStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: BloodManagerProfileStack },
  ],
};
