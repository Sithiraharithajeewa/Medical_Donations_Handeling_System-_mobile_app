import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';

import { useAppTheme } from '../context/AppThemeContext';
import RootNavigator from '../navigation/RootNavigator';
import { createNavigationTheme } from '../navigation/navigationTheme';
import AppLoadingScreen from './AppLoadingScreen';
import AppProviders from './providers/AppProviders';
import { useAppBootstrap } from './useAppBootstrap';

function AppNavigationShell() {
  const { theme, isDark } = useAppTheme();

  return (
    <NavigationContainer theme={createNavigationTheme(theme, isDark)}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function AppShell() {
  const { appReady } = useAppBootstrap();

  if (!appReady) {
    return <AppLoadingScreen />;
  }

  return (
    <AppProviders>
      <AppNavigationShell />
    </AppProviders>
  );
}
