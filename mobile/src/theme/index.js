import { colors, getColors } from './colors';
import { alpha } from './colorUtils';
import { componentTheme } from './components';
import { createGlass, glass } from './glass';
import { createGradients, gradients, glowUsage } from './gradients';
import { createRoleThemes, getRoleTheme, roleThemes } from './roles';
import { borderWidths, radii } from './radii';
import { shadows } from './shadows';
import { spacing } from './spacing';
import { fontFamily, typography, typographyUsage } from './typography';

export function createTheme(mode = 'dark') {
  const activeColors = getColors(mode);
  const activeRoleThemes = createRoleThemes(activeColors);

  return {
    mode,
    colors: activeColors,
    componentTheme,
    glass: createGlass(activeColors),
    gradients: createGradients(activeColors, mode),
    glowUsage,
    spacing,
    radii,
    borderWidths,
    shadows,
    typography,
    typographyUsage,
    fontFamily,
    roleThemes: activeRoleThemes,
  };
}

export const darkTheme = createTheme('dark');
export const lightTheme = createTheme('light');
export const theme = darkTheme;

export { alpha, getRoleTheme };
