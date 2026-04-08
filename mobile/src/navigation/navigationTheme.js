import { DarkTheme, DefaultTheme } from '@react-navigation/native';

export function createNavigationTheme(theme, isDark = true) {
  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  return {
    ...baseTheme,
    dark: isDark,
    colors: {
      ...baseTheme.colors,
      primary: theme.colors.accent.primary,
      background: theme.colors.background.base,
      card: theme.colors.background.elevated,
      text: theme.colors.text.primary,
      border: theme.colors.border.subtle,
      notification: theme.colors.brand.pink,
    },
    fonts: {
      regular: {
        fontFamily: theme.fontFamily.body,
        fontWeight: '400',
      },
      medium: {
        fontFamily: theme.fontFamily.bodyMedium,
        fontWeight: '500',
      },
      bold: {
        fontFamily: theme.fontFamily.headingMedium,
        fontWeight: '600',
      },
      heavy: {
        fontFamily: theme.fontFamily.heading,
        fontWeight: '700',
      },
    },
  };
}
