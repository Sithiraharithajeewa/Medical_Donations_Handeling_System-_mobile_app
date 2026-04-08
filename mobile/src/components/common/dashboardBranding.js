export const donorDashboardBackground = require('../../assets/backgrounds/Donor_BG.png');
export const bloodManagerDashboardBackground = require('../../assets/backgrounds/Blood_BG.png');
export const itemManagerDashboardBackground = require('../../assets/backgrounds/Item_BG.png');
export const fundManagerDashboardBackground = require('../../assets/backgrounds/Fund_BG.png');
export const indexDashboardBackground = require('../../assets/backgrounds/Index_BG.png');
export const signInBackground = require('../../assets/backgrounds/SignIn_BG.png');
export const helioLogo = require('../../assets/images/helio_logo.png');
export const helioMark = require('../../assets/images/helio_mark.png');

const roleBackgroundMap = Object.freeze({
  donor: donorDashboardBackground,
  hospital: indexDashboardBackground,
  itemManager: itemManagerDashboardBackground,
  bloodManager: bloodManagerDashboardBackground,
  fundManager: fundManagerDashboardBackground,
  admin: indexDashboardBackground,
});

export function getRoleBackground(role) {
  return roleBackgroundMap[role];
}
