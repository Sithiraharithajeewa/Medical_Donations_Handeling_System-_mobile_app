import { colors } from './colors';
import { alpha } from './colorUtils';

export function createRoleThemes(activeColors = colors) {
  return {
    donor: {
      accent: activeColors.brand.mint,
      glow: activeColors.brand.cyan,
      contrast: activeColors.brand.blue,
      badge: activeColors.badge.approvedBg,
    },
    hospital: {
      accent: activeColors.brand.blue,
      glow: '#5ea6ea',
      contrast: activeColors.brand.cyan,
      badge: activeColors.badge.unreadBg,
    },
    itemManager: {
      accent: '#62c78f',
      glow: '#39b48d',
      contrast: activeColors.brand.cyan,
      badge: activeColors.badge.approvedBg,
    },
    bloodManager: {
      accent: activeColors.brand.blood,
      glow: '#ff7f95',
      contrast: '#ffb3d8',
      badge: activeColors.badge.rejectedBg,
    },
    fundManager: {
      accent: activeColors.brand.gold,
      glow: '#d8a53c',
      contrast: '#ffd07a',
      badge: activeColors.badge.pendingBg,
    },
    admin: {
      accent: '#4ebfad',
      glow: activeColors.brand.cyan,
      contrast: activeColors.brand.blue,
      badge: alpha(activeColors.brand.cyan, 0.18),
    },
  };
}

export const roleThemes = createRoleThemes(colors);

export function getRoleTheme(role, activeRoleThemes = roleThemes) {
  return activeRoleThemes[role] || activeRoleThemes.donor;
}
