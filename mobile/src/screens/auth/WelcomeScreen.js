import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Image,
  ImageBackground,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { helioLogo, indexDashboardBackground } from '../../components/common/dashboardBranding';
import { publicPortalOptions } from '../../constants/portalOptions';
import { ROLE_KEYS } from '../../constants/roles';
import { useAppSession } from '../../context/AppSessionContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

const workspaceContent = {
  donor: {
    icon: 'heart-plus',
    title: 'Donor',
    subtitle: 'Respond fast',
  },
  hospital: {
    icon: 'hospital-building',
    title: 'Hospital',
    subtitle: 'Manage requests',
  },
  itemManager: {
    icon: 'clipboard-list-outline',
    title: 'Item Manager',
    subtitle: 'Track supplies',
  },
  bloodManager: {
    icon: 'water',
    title: 'Blood Manager',
    subtitle: 'Monitor stock',
  },
  fundManager: {
    icon: 'hand-coin-outline',
    title: 'Fund Manager',
    subtitle: 'Review support',
  },
  admin: {
    icon: 'shield-crown-outline',
    title: 'Admin',
    subtitle: 'System control',
  },
};

function WorkspaceTile({ option, active, onPress, theme, isDark, accent }) {
  const styles = useMemo(() => createStyles(theme, isDark, accent), [theme, isDark, accent]);
  const content = workspaceContent[option.value] ?? {
    icon: 'view-grid-outline',
    title: option.label,
    subtitle: 'Open workspace',
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.workspaceTile,
        active ? styles.workspaceTileActive : styles.workspaceTileIdle,
        pressed && styles.workspaceTilePressed,
      ]}
    >
      <View style={[styles.workspaceIconWrap, active && styles.workspaceIconWrapActive]}>
        <MaterialCommunityIcons
          name={content.icon}
          size={24}
          color={
            active
              ? isDark
                ? theme.colors.text.inverse
                : accent.accent
              : theme.colors.text.primary
          }
        />
      </View>
      <View style={styles.workspaceTextBlock}>
        <Text style={[styles.workspaceTitle, active && styles.workspaceTitleActive]}>
          {content.title}
        </Text>
        <Text style={[styles.workspaceSubtitle, active && styles.workspaceSubtitleActive]}>
          {content.subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

export default function WelcomeScreen({ navigation }) {
  const { setSelectedPortal } = useAppSession();
  const { theme, isDark, resolvedThemeMode, toggleTheme } = useAppTheme();
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);

  const accent = selectedWorkspace
    ? getRoleTheme(selectedWorkspace, theme.roleThemes)
    : getRoleTheme(ROLE_KEYS.DONOR, theme.roleThemes);

  const dynamicStyles = useMemo(
    () => createStyles(theme, isDark, accent),
    [theme, isDark, accent],
  );

  function handleContinue() {
    if (!selectedWorkspace) {
      return;
    }

    setSelectedPortal(selectedWorkspace);
    navigation.navigate('SignIn');
  }

  function handleCreateAccount() {
    setSelectedPortal(ROLE_KEYS.DONOR);
    navigation.navigate('Register');
  }

  return (
    <ImageBackground
      source={indexDashboardBackground}
      resizeMode="cover"
      style={dynamicStyles.background}
    >
      <View style={dynamicStyles.overlay} />
      <SafeAreaView edges={['top', 'left', 'right']} style={dynamicStyles.safeArea}>
        <ScrollView
          contentContainerStyle={dynamicStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={dynamicStyles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                resolvedThemeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              hitSlop={10}
              onPress={toggleTheme}
              style={({ pressed }) => [
                dynamicStyles.themeToggle,
                pressed && dynamicStyles.themeTogglePressed,
              ]}
            >
              <MaterialCommunityIcons
                name={resolvedThemeMode === 'dark' ? 'weather-sunny' : 'moon-waning-crescent'}
                size={18}
                color={theme.colors.text.primary}
              />
            </Pressable>
          </View>

          <View style={dynamicStyles.heroSection}>
            <View style={dynamicStyles.logoShell}>
              <Image
                source={helioLogo}
                resizeMode="contain"
                style={dynamicStyles.logo}
              />
            </View>
            <Text style={dynamicStyles.tagline}>
              Coordinated donation response for modern care teams.
            </Text>
          </View>

          <View style={dynamicStyles.mainCard}>
            <View style={dynamicStyles.cardHeader}>
              <Text style={dynamicStyles.cardTitle}>Choose your workspace</Text>
              <Text style={dynamicStyles.cardDescription}>
                Select the portal that matches your role.
              </Text>
            </View>

            <View style={dynamicStyles.grid}>
              {publicPortalOptions.map((option) => (
                <WorkspaceTile
                  key={option.value}
                  option={option}
                  active={selectedWorkspace === option.value}
                  onPress={() => setSelectedWorkspace(option.value)}
                  theme={theme}
                  isDark={isDark}
                  accent={accent}
                />
              ))}
            </View>

            <View style={dynamicStyles.ctaBlock}>
              <Pressable
                disabled={!selectedWorkspace}
                onPress={handleContinue}
                style={({ pressed }) => [
                  dynamicStyles.primaryButton,
                  !selectedWorkspace && dynamicStyles.primaryButtonDisabled,
                  pressed && selectedWorkspace && dynamicStyles.primaryButtonPressed,
                ]}
              >
                <Text style={dynamicStyles.primaryButtonLabel}>Continue</Text>
                <MaterialCommunityIcons
                  name="arrow-right"
                  size={18}
                  color={theme.colors.text.inverse}
                />
              </Pressable>

              <Pressable
                onPress={handleCreateAccount}
                style={({ pressed }) => [
                  dynamicStyles.secondaryButton,
                  pressed && dynamicStyles.secondaryButtonPressed,
                ]}
              >
                <Text style={dynamicStyles.secondaryButtonLabel}>Create account</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ImageBackground>
  );
}

function createStyles(theme, isDark, accentTheme) {
  const overlayColor = isDark
    ? 'rgba(10,25,40,0.52)'
    : 'rgba(255,255,255,0.6)';
  const cardColor = isDark
    ? 'rgba(18, 30, 42, 0.76)'
    : 'rgba(255,255,255,0.92)';
  const idleTile = isDark
    ? alpha(theme.colors.utility.white, 0.05)
    : 'rgba(255,255,255,0.96)';
  const activeTile = isDark
    ? alpha(accentTheme.glow, 0.22)
    : alpha(accentTheme.accent, 0.14);

  return StyleSheet.create({
    background: {
      flex: 1,
    },
    overlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: overlayColor,
    },
    safeArea: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 16,
      paddingTop: 16,
      paddingBottom: 32,
      gap: 18,
    },
    topBar: {
      width: '100%',
      alignItems: 'flex-end',
      marginBottom: 4,
    },
    themeToggle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark
        ? 'rgba(20,30,40,0.7)'
        : 'rgba(255,255,255,0.82)',
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.12)
        : alpha(theme.colors.utility.black, 0.06),
    },
    themeTogglePressed: {
      opacity: 0.84,
      transform: [{ scale: 0.96 }],
    },
    heroSection: {
      alignItems: 'center',
      gap: 6,
      paddingTop: 0,
    },
    logoShell: {
      width: 190,
      height: 132,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: -8,
      overflow: 'visible',
    },
    logo: {
      width: '100%',
      height: '100%',
      transform: [{ scale: 1.8 }],
    },
    tagline: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
      textAlign: 'center',
      maxWidth: '86%',
      lineHeight: 30,
    },
    mainCard: {
      marginTop: 0,
      paddingHorizontal: 18,
      paddingVertical: 20,
      borderRadius: 20,
      backgroundColor: cardColor,
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.1)
        : alpha(theme.colors.utility.black, 0.1),
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.18 : 0.08,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
      elevation: 4,
      gap: 24,
    },
    cardHeader: {
      gap: 8,
    },
    cardTitle: {
      ...theme.typography.h2,
      color: theme.colors.text.primary,
    },
    cardDescription: {
      ...theme.typography.bodySmall,
      color: theme.colors.text.secondary,
      maxWidth: '92%',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: 14,
      columnGap: 12,
    },
    workspaceTile: {
      width: '48%',
      minHeight: 136,
      borderRadius: 18,
      paddingHorizontal: 16,
      paddingVertical: 16,
      borderWidth: 1.5,
      gap: 12,
      justifyContent: 'space-between',
    },
    workspaceTileIdle: {
      backgroundColor: idleTile,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.08)
        : alpha(theme.colors.utility.black, 0.1),
    },
    workspaceTileActive: {
      backgroundColor: activeTile,
      borderColor: alpha(isDark ? accentTheme.glow : accentTheme.accent, isDark ? 0.5 : 0.34),
      shadowColor: isDark ? accentTheme.glow : accentTheme.accent,
      shadowOpacity: isDark ? 0.16 : 0.1,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 8 },
      elevation: 4,
    },
    workspaceTilePressed: {
      opacity: 0.96,
      transform: [{ scale: 0.985 }],
    },
    workspaceIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.08)
        : 'rgba(244,248,252,0.96)',
    },
    workspaceIconWrapActive: {
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.12)
        : alpha(accentTheme.accent, 0.14),
    },
    workspaceTextBlock: {
      gap: 4,
    },
    workspaceTitle: {
      ...theme.typography.cardTitle,
      color: theme.colors.text.primary,
    },
    workspaceTitleActive: {
      color: theme.colors.text.primary,
    },
    workspaceSubtitle: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    workspaceSubtitleActive: {
      color: isDark
        ? alpha(theme.colors.text.primary, 0.84)
        : titleCaseColor(theme),
    },
    ctaBlock: {
      gap: 12,
    },
    primaryButton: {
      minHeight: 54,
      borderRadius: 27,
      paddingHorizontal: 20,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      backgroundColor: accentTheme.glow,
    },
    primaryButtonDisabled: {
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.12)
        : alpha(theme.colors.utility.black, 0.12),
    },
    primaryButtonPressed: {
      opacity: 0.95,
      transform: [{ scale: 0.992 }],
    },
    primaryButtonLabel: {
      ...theme.typography.button,
      color: theme.colors.text.inverse,
    },
    secondaryButton: {
      minHeight: 46,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondaryButtonPressed: {
      opacity: 0.72,
    },
    secondaryButtonLabel: {
      ...theme.typography.bodyStrong,
      color: accentTheme.glow,
    },
  });
}

function titleCaseColor(theme) {
  return theme.colors.text.primary;
}
