import { colors } from './colors';
import { alpha } from './colorUtils';

export function createGradients(activeColors = colors, mode = 'dark') {
  const isDark = mode === 'dark';

  return {
    background: {
      app: isDark
        ? [activeColors.background.app, '#0b202b', activeColors.background.elevated]
        : [activeColors.background.app, '#f7fcfd', activeColors.background.soft],
      elevated: isDark
        ? [activeColors.background.elevated, '#163544', activeColors.background.soft]
        : [activeColors.background.elevated, '#eef8fa', activeColors.background.soft],
      modal: [activeColors.background.modal, activeColors.background.elevated],
    },
    card: {
      base: [
        alpha(activeColors.utility.white, isDark ? 0.14 : 0.52),
        alpha(activeColors.accent.primary, isDark ? 0.06 : 0.04),
        alpha(activeColors.utility.white, isDark ? 0.03 : 0.36),
      ],
      glow: [
        alpha(activeColors.accent.primary, isDark ? 0.12 : 0.08),
        alpha(activeColors.accent.secondary, isDark ? 0.05 : 0.03),
        alpha(activeColors.utility.white, isDark ? 0.02 : 0.26),
      ],
    },
    button: {
      primary: [
        activeColors.accent.primary,
        isDark ? '#6dddbf' : '#55cfb8',
      ],
      secondary: [
        alpha(activeColors.accent.secondary, isDark ? 0.3 : 0.16),
        alpha(activeColors.accent.glow, isDark ? 0.18 : 0.12),
      ],
    },
    roles: {
      donor: [alpha(activeColors.brand.mint, 0.24), alpha(activeColors.brand.cyan, 0.1)],
      hospital: [alpha(activeColors.brand.blue, 0.24), alpha(activeColors.brand.cyan, 0.08)],
      itemManager: [alpha('#62c78f', 0.24), alpha('#4dc6aa', 0.08)],
      bloodManager: [alpha(activeColors.brand.blood, 0.24), alpha('#ff98aa', 0.08)],
      fundManager: [alpha(activeColors.brand.gold, 0.24), alpha('#ffe196', 0.08)],
      admin: [alpha(activeColors.brand.cyan, 0.2), alpha(activeColors.brand.mint, 0.08)],
    },
  };
}

export const gradients = createGradients(colors);

export const glowUsage = {
  useOn: [
    'hero headers',
    'selected tabs',
    'primary buttons',
    'focused inputs',
    'priority cards',
  ],
  avoidOn: [
    'large paragraphs',
    'every list item simultaneously',
    'dense forms',
    'error-heavy states',
  ],
};
