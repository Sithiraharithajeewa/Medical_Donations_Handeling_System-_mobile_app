import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import FundManagerActivityScreen from '../../screens/fundManager/FundManagerActivityScreen';
import FundManagerDashboardScreen from '../../screens/fundManager/FundManagerDashboardScreen';
import FundManagerDetailScreen from '../../screens/fundManager/FundManagerDetailScreen';
import FundManagerReviewScreen from '../../screens/fundManager/FundManagerReviewScreen';
import FundManagerWorkflowScreen from '../../screens/fundManager/FundManagerWorkflowScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const FundManagerHomeStack = createModuleStack([
  { name: 'FundManagerDashboard', component: FundManagerDashboardScreen },
]);

const FundManagerReviewStack = createModuleStack([
  { name: 'FundManagerReview', component: FundManagerReviewScreen },
  { name: 'FundManagerDetail', component: FundManagerDetailScreen },
]);

const FundManagerWorkflowStack = createModuleStack([
  { name: 'FundManagerWorkflow', component: FundManagerWorkflowScreen },
]);

const FundManagerActivityStack = createModuleStack([
  { name: 'FundManagerActivity', component: FundManagerActivityScreen },
]);

const FundManagerProfileStack = createModuleStack([
  {
    name: 'FundManagerProfile',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.FUND_MANAGER },
  },
]);

export const fundManagerModule = {
  role: ROLE_KEYS.FUND_MANAGER,
  label: 'Fund Manager',
  mobilePriority: 'review queues and verification actions',
  tabs: [
    { name: 'Home', label: 'Dashboard', icon: 'view-dashboard-outline', component: FundManagerHomeStack },
    { name: 'Review', label: 'Queue', icon: 'cash-clock', component: FundManagerReviewStack },
    { name: 'Workflow', label: 'Workflow', icon: 'file-document-edit-outline', component: FundManagerWorkflowStack },
    { name: 'Activity', label: 'History', icon: 'history', component: FundManagerActivityStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: FundManagerProfileStack },
  ],
};
