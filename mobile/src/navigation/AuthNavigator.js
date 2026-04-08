import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { authModule } from '../modules/auth';

const Stack = createNativeStackNavigator();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      initialRouteName={authModule.initialRouteName}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      {authModule.screens.map((screen) => (
        <Stack.Screen
          key={screen.name}
          name={screen.name}
          component={screen.component}
        />
      ))}
    </Stack.Navigator>
  );
}
