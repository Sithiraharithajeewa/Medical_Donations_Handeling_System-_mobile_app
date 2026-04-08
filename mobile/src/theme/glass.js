import { colors } from './colors';
import { alpha } from './colorUtils';
import { radii } from './radii';

export function createGlass(activeColors = colors) {
  return {
    card: {
      backgroundColor: activeColors.surface.glass,
      borderColor: activeColors.surface.border,
      borderWidth: 1,
      borderRadius: radii.card,
    },
    strong: {
      backgroundColor: activeColors.surface.glassStrong,
      borderColor: activeColors.surface.borderStrong,
      borderWidth: 1,
      borderRadius: radii.card,
    },
    pressed: {
      backgroundColor: activeColors.surface.glassPressed,
      borderColor: activeColors.border.strong,
      borderWidth: 1,
      borderRadius: radii.card,
    },
    input: {
      backgroundColor: activeColors.surface.glassSoft,
      borderColor: activeColors.border.default,
      borderWidth: 1,
      borderRadius: radii.input,
    },
    overlay: {
      backgroundColor: activeColors.surface.glassOverlay,
    },
    mutedGlow(glowColor) {
      return {
        borderColor: alpha(glowColor, 0.22),
        backgroundColor: activeColors.surface.glass,
      };
    },
    innerHighlight: {
      backgroundColor: alpha(activeColors.utility.white, 0.18),
    },
  };
}

export const glass = createGlass(colors);
