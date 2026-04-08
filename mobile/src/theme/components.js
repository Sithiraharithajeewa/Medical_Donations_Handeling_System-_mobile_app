import { colors } from './colors';
import { alpha } from './colorUtils';
import { glass } from './glass';
import { gradients } from './gradients';
import { borderWidths, radii } from './radii';
import { shadows } from './shadows';
import { spacing } from './spacing';
import { typography } from './typography';

export const componentTheme = {
  screenContainer: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.md,
    sectionGap: spacing.sectionGap,
    bottomInset: spacing.bottomSafe,
  },
  appHeader: {
    title: typography.hero,
    subtitle: typography.body,
    eyebrow: typography.caption,
  },
  sectionHeader: {
    title: typography.sectionTitle,
    description: typography.bodySmall,
    action: typography.small,
  },
  glassCard: {
    ...glass.card,
    padding: spacing.cardPadding,
    gap: spacing.md,
    shadow: shadows.card,
    gradient: gradients.card.base,
  },
  metricCard: {
    padding: spacing.cardPadding,
    radius: radii.card,
    value: typography.h1,
    label: typography.small,
    helper: typography.bodySmall,
  },
  button: {
    height: spacing.buttonHeight,
    paddingHorizontal: spacing.lg,
    radius: radii.button,
    text: typography.button,
    primaryBackground: colors.accent.primary,
    secondaryBackground: alpha(colors.utility.white, 0.06),
    ghostBackground: colors.utility.transparent,
  },
  input: {
    height: spacing.inputHeight,
    radius: radii.input,
    paddingHorizontal: spacing.md,
    background: colors.surface.glassSoft,
    borderColor: colors.border.default,
    focusBorderColor: colors.border.focus,
    placeholderColor: colors.text.muted,
    text: typography.body,
  },
  chip: {
    minHeight: spacing.chipHeight,
    paddingHorizontal: spacing.md,
    radius: radii.pill,
    text: typography.small,
    idleBackground: alpha(colors.utility.white, 0.04),
    activeBackground: alpha(colors.accent.primary, 0.14),
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    radius: radii.pill,
    text: typography.badge,
  },
  listRow: {
    paddingVertical: spacing.sm,
    gap: spacing.sm,
    dividerColor: colors.surface.divider,
  },
  tabBar: {
    height: 72,
    radius: radii.lg,
    borderWidth: borderWidths.thin,
    backgroundColor: alpha(colors.background.elevated, 0.94),
  },
  modal: {
    radius: radii.modal,
    padding: spacing.cardPaddingLg,
    backgroundColor: colors.background.modal,
    shadow: shadows.heavy,
  },
};
