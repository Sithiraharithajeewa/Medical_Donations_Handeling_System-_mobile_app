import ProfileSettingsScreen from '../../screens/common/ProfileSettingsScreen';
import ItemManagerActivityScreen from '../../screens/itemManager/ItemManagerActivityScreen';
import ItemManagerDashboardScreen from '../../screens/itemManager/ItemManagerDashboardScreen';
import ItemManagerDetailScreen from '../../screens/itemManager/ItemManagerDetailScreen';
import ItemManagerQueueScreen from '../../screens/itemManager/ItemManagerQueueScreen';
import ItemManagerWorkflowScreen from '../../screens/itemManager/ItemManagerWorkflowScreen';
import { ROLE_KEYS } from '../../constants/roles';
import { createModuleStack } from '../../navigation/createModuleStack';

const ItemManagerHomeStack = createModuleStack([
  { name: 'ItemManagerDashboard', component: ItemManagerDashboardScreen },
]);

const ItemManagerQueueStack = createModuleStack([
  { name: 'ItemManagerQueue', component: ItemManagerQueueScreen },
  { name: 'ItemManagerDetail', component: ItemManagerDetailScreen },
]);

const ItemManagerWorkflowStack = createModuleStack([
  { name: 'ItemManagerWorkflow', component: ItemManagerWorkflowScreen },
]);

const ItemManagerActivityStack = createModuleStack([
  { name: 'ItemManagerActivity', component: ItemManagerActivityScreen },
]);

const ItemManagerProfileStack = createModuleStack([
  {
    name: 'ItemManagerProfile',
    component: ProfileSettingsScreen,
    initialParams: { roleKey: ROLE_KEYS.ITEM_MANAGER },
  },
]);

export const itemManagerModule = {
  role: ROLE_KEYS.ITEM_MANAGER,
  label: 'Item Manager',
  mobilePriority: 'pending item approvals and fulfillment visibility',
  tabs: [
    { name: 'Home', label: 'Dashboard', icon: 'view-dashboard-outline', component: ItemManagerHomeStack },
    { name: 'Queue', label: 'Queue', icon: 'clipboard-clock-outline', component: ItemManagerQueueStack },
    { name: 'Workflow', label: 'Workflow', icon: 'truck-delivery-outline', component: ItemManagerWorkflowStack },
    { name: 'Activity', label: 'History', icon: 'history', component: ItemManagerActivityStack },
    { name: 'Profile', label: 'Profile', icon: 'account-circle-outline', component: ItemManagerProfileStack },
  ],
};
