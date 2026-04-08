import { MaterialCommunityIcons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StyleSheet } from 'react-native';

import { useAppSession } from '../context/AppSessionContext';
import { useAppTheme } from '../context/AppThemeContext';
import { useNotifications } from '../context/NotificationContext';
import { alpha, getRoleTheme } from '../theme';
import { getRoleTabs } from './tabs';

const Tab = createBottomTabNavigator();

export default function RoleNavigator() {
  const { session } = useAppSession();
  const { theme } = useAppTheme();
  const { unreadCount } = useNotifications();
  const roleTheme = getRoleTheme(session.role, theme.roleThemes);
  const tabs = getRoleTabs(session.role);
  const styles = createStyles(theme);

  return (
    <Tab.Navigator
      key={session.role}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: roleTheme.accent,
        tabBarInactiveTintColor: theme.colors.text.muted,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: alpha(theme.colors.background.elevated, 0.94),
            borderColor: alpha(roleTheme.glow, 0.14),
          },
        ],
        tabBarLabelStyle: styles.tabBarLabel,
        tabBarIcon: ({ color, size }) => {
          const config = tabs.find((item) => item.name === route.name) || {
            icon: 'account-circle-outline',
          };
          return (
            <MaterialCommunityIcons
              name={config.icon}
              color={color}
              size={size}
            />
          );
        },
      })}
    >
      {tabs.map((tab) => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          options={{
            tabBarLabel: tab.label,
            tabBarBadge:
              tab.name === 'Notifications' && unreadCount > 0
                ? unreadCount
                : undefined,
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    tabBar: {
      position: 'absolute',
      left: 14,
      right: 14,
      bottom: 14,
      height: 72,
      borderTopWidth: 1,
      borderRadius: 28,
      paddingTop: 8,
      paddingBottom: 10,
      paddingHorizontal: 8,
    },
    tabBarLabel: {
      fontFamily: theme.fontFamily.bodyMedium,
      fontSize: 11,
      marginBottom: 4,
    },
  });
}
