import { ROLE_KEYS, resolveRole } from '../constants/roles';
import { adminModule } from '../modules/admin';
import { bloodManagerModule } from '../modules/bloodManager';
import { donorModule } from '../modules/donor';
import { fundManagerModule } from '../modules/fundManager';
import { hospitalModule } from '../modules/hospital';
import { itemManagerModule } from '../modules/itemManager';

export const roleModules = Object.freeze({
  [ROLE_KEYS.DONOR]: donorModule,
  [ROLE_KEYS.HOSPITAL]: hospitalModule,
  [ROLE_KEYS.ITEM_MANAGER]: itemManagerModule,
  [ROLE_KEYS.BLOOD_MANAGER]: bloodManagerModule,
  [ROLE_KEYS.FUND_MANAGER]: fundManagerModule,
  [ROLE_KEYS.ADMIN]: adminModule,
});

export function getRoleModule(roleKey) {
  return roleModules[resolveRole(roleKey)] || donorModule;
}

export function getRoleTabs(roleKey) {
  return getRoleModule(roleKey).tabs;
}
