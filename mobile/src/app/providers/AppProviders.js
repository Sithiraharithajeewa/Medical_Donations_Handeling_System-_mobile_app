import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppSessionProvider } from '../../context/AppSessionContext';
import { AppThemeProvider } from '../../context/AppThemeContext';
import { NotificationProvider } from '../../context/NotificationContext';
import WebInputStyleReset from './WebInputStyleReset';

export default function AppProviders({ children }) {
  return (
    <SafeAreaProvider>
      <WebInputStyleReset />
      <AppThemeProvider>
        <AppSessionProvider>
          <NotificationProvider>{children}</NotificationProvider>
        </AppSessionProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
