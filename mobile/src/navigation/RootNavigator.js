import { useEffect, useState } from 'react';

import AuthNavigator from './AuthNavigator';
import RoleNavigator from './RoleNavigator';
import SplashScreen from '../screens/common/SplashScreen';
import { useAppSession } from '../context/AppSessionContext';

export default function RootNavigator() {
  const { session } = useAppSession();
  const [brandingVisible, setBrandingVisible] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setBrandingVisible(false), 1200);
    return () => clearTimeout(timeout);
  }, []);

  if (brandingVisible || session.booting) {
    return <SplashScreen />;
  }

  if (!session.isAuthenticated) {
    return <AuthNavigator />;
  }

  return <RoleNavigator />;
}
