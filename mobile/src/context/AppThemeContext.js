import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

import { createTheme, darkTheme, lightTheme } from '../theme';
import { getStoredItem, setStoredItem } from '../utils/appStorage';

const STORAGE_KEY = 'helio_theme_preference';
const LEGACY_STORAGE_KEY = 'careflow_theme_preference';
const DEFAULT_THEME_PREFERENCE = 'system';

const AppThemeContext = createContext(null);

export function AppThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [themePreference, setThemePreferenceState] = useState(
    DEFAULT_THEME_PREFERENCE,
  );
  const [themeBooting, setThemeBooting] = useState(true);

  useEffect(() => {
    async function loadPreference() {
      try {
        const nextStored = await getStoredItem(STORAGE_KEY);
        const legacyStored = nextStored ? null : await getStoredItem(LEGACY_STORAGE_KEY);
        const stored = nextStored || legacyStored;
        if (stored === 'system' || stored === 'light' || stored === 'dark') {
          setThemePreferenceState(stored);
          if (legacyStored) {
            await setStoredItem(STORAGE_KEY, legacyStored);
          }
        }
      } finally {
        setThemeBooting(false);
      }
    }

    loadPreference();
  }, []);

  const resolvedThemeMode =
    themePreference === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : themePreference;

  const activeTheme = useMemo(
    () => createTheme(resolvedThemeMode),
    [resolvedThemeMode],
  );

  const value = useMemo(
    () => ({
      theme: activeTheme,
      themePreference,
      resolvedThemeMode,
      isDark: resolvedThemeMode === 'dark',
      isLight: resolvedThemeMode === 'light',
      themeBooting,
      availableThemes: ['system', 'light', 'dark'],
      async setThemePreference(nextPreference) {
        const safePreference =
          nextPreference === 'light' ||
          nextPreference === 'dark' ||
          nextPreference === 'system'
            ? nextPreference
            : DEFAULT_THEME_PREFERENCE;

        setThemePreferenceState(safePreference);
        await setStoredItem(STORAGE_KEY, safePreference);
      },
      async toggleTheme() {
        const nextPreference = resolvedThemeMode === 'dark' ? 'light' : 'dark';
        setThemePreferenceState(nextPreference);
        await setStoredItem(STORAGE_KEY, nextPreference);
      },
    }),
    [activeTheme, resolvedThemeMode, themeBooting, themePreference],
  );

  return (
    <AppThemeContext.Provider value={value}>
      {children}
    </AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(AppThemeContext);

  if (!context) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }

  return context;
}

export { darkTheme, lightTheme };
