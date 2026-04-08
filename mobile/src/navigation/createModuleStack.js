import { createNativeStackNavigator } from '@react-navigation/native-stack';

export function createModuleStack(screenConfigs = []) {
  const Stack = createNativeStackNavigator();

  return function ModuleStack() {
    return (
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          animation: 'fade',
        }}
      >
        {screenConfigs.map((screen) => (
          <Stack.Screen
            key={screen.name}
            name={screen.name}
            component={screen.component}
            initialParams={screen.initialParams}
          />
        ))}
      </Stack.Navigator>
    );
  };
}
