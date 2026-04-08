import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useEffect, useMemo, useState } from 'react';

import { helioLogo, signInBackground } from '../../components/common/dashboardBranding';
import GlassCard from '../../components/common/GlassCard';
import ScreenContainer from '../../components/common/ScreenContainer';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import { useAppSession } from '../../context/AppSessionContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { getRoleMeta, ROLE_KEYS } from '../../constants/roles';
import { alpha } from '../../theme';
import { validateSignInForm } from '../../utils/validation';

export default function SignInScreen({ navigation }) {
  const { theme, isDark, resolvedThemeMode, toggleTheme } = useAppTheme();
  const {
    session,
    signIn,
    authBusy,
    authError,
    clearAuthError,
  } = useAppSession();
  const portal = session.selectedPortal || ROLE_KEYS.DONOR;
  const roleMeta = getRoleMeta(portal);
  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({
    usernameOrEmail: '',
    password: '',
  });
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const passwordError = fieldErrors.password || (!localError ? authError : '');

  useEffect(() => {
    clearAuthError();
    setLocalError('');
    setFieldErrors({
      usernameOrEmail: '',
      password: '',
    });
  }, [portal, clearAuthError]);

  async function submit() {
    clearAuthError();
    setLocalError('');
    const nextErrors = validateSignInForm({ usernameOrEmail, password });
    setFieldErrors({
      usernameOrEmail: nextErrors.usernameOrEmail,
      password: nextErrors.password,
    });

    if (nextErrors.form) {
      setLocalError(nextErrors.form);
      return;
    }

    try {
      await signIn({
        role: portal,
        usernameOrEmail: usernameOrEmail.trim(),
        password,
      });
    } catch {
      // Error state is surfaced through authError.
    }
  }

  return (
    <ScreenContainer
      role={portal}
      keyboardAware
      contentStyle={styles.screenContent}
      scrollContentStyle={styles.scrollContent}
      backgroundImage={signInBackground}
      backgroundOverlayOpacity={isDark ? 0.44 : 0.14}
      showBackgroundOrbs={false}
    >
      <View style={styles.page}>
        <View style={styles.brandBlock}>
          <View style={styles.logoPlate}>
            <Image source={helioLogo} resizeMode="contain" style={styles.logo} />
          </View>
          <Text style={styles.appName}>Helio</Text>
        </View>

        <GlassCard
          role={portal}
          glow={false}
          showHighlight={false}
          padding="none"
          style={styles.loginCard}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Toggle theme"
            hitSlop={10}
            onPress={toggleTheme}
            style={styles.themeToggle}
          >
            <MaterialCommunityIcons
              name={resolvedThemeMode === 'dark' ? 'weather-sunny' : 'moon-waning-crescent'}
              size={18}
              color={theme.colors.text.secondary}
            />
          </Pressable>

          <View style={styles.cardBody}>
            <View style={styles.headerBlock}>
              <Text style={styles.title}>Welcome back</Text>
              <Text style={styles.subtitle}>
                Sign in to continue to the {roleMeta.shortLabel.toLowerCase()} workspace.
              </Text>
            </View>

            <View style={styles.formStack}>
              <FormInput
                label="Email or username"
                value={usernameOrEmail}
                onChangeText={(value) => {
                  setUsernameOrEmail(value);
                  clearAuthError();
                  setLocalError('');
                  setFieldErrors((current) => ({
                    ...current,
                    usernameOrEmail: '',
                  }));
                }}
                placeholder="Enter your email or username"
                icon="email-outline"
                autoCapitalize="none"
                autoCorrect={false}
                variant="auth"
                error={fieldErrors.usernameOrEmail}
              />

              <FormInput
                label="Password"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearAuthError();
                  setLocalError('');
                  setFieldErrors((current) => ({
                    ...current,
                    password: '',
                  }));
                }}
                placeholder="Enter your password"
                icon="lock-outline"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                variant="auth"
                rightIcon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowPassword((current) => !current)}
                rightIconAccessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                error={passwordError}
              />
            </View>

            <ActionButton
              role={portal}
              label="Sign in"
              onPress={submit}
              loading={authBusy}
            />

            <View style={styles.footerRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('ForgotPassword')}
                style={styles.inlineAction}
              >
                <Text style={styles.inlineActionText}>Forgot password?</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.goBack()}
                style={styles.inlineAction}
              >
                <Text style={styles.inlineActionText}>Change workspace</Text>
              </Pressable>
            </View>

            {portal === ROLE_KEYS.DONOR ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => navigation.navigate('Register')}
                style={styles.secondaryLink}
              >
                <Text style={styles.secondaryLinkText}>Create a donor account</Text>
              </Pressable>
            ) : null}
          </View>
        </GlassCard>
      </View>
    </ScreenContainer>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    scrollContent: {
      flexGrow: 1,
    },
    screenContent: {
      flex: 1,
      paddingHorizontal: 20,
      paddingTop: 0,
      paddingBottom: 24,
    },
    page: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: 18,
      paddingVertical: 24,
    },
    brandBlock: {
      width: '100%',
      maxWidth: 448,
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 16,
    },
    logoPlate: {
      width: '100%',
      maxWidth: 304,
      minHeight: 112,
      paddingHorizontal: 22,
      paddingVertical: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 30,
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.1)
        : alpha(theme.colors.utility.white, 0.52),
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.07)
        : alpha(theme.colors.utility.white, 0.34),
    },
    logo: {
      width: 268,
      height: 88,
    },
    appName: {
      ...theme.typography.bodySmall,
      color: theme.colors.text.secondary,
      letterSpacing: 1.6,
    },
    loginCard: {
      width: '100%',
      maxWidth: 460,
      borderRadius: 30,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.12)
        : alpha(theme.colors.utility.white, 0.64),
      backgroundColor: isDark
        ? alpha(theme.colors.background.elevated, 0.7)
        : alpha(theme.colors.utility.white, 0.5),
    },
    themeToggle: {
      position: 'absolute',
      top: 16,
      right: 16,
      zIndex: 2,
      width: 32,
      height: 32,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, 0.1)
        : alpha(theme.colors.utility.white, 0.52),
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.07)
        : alpha(theme.colors.utility.white, 0.34),
    },
    cardBody: {
      gap: 20,
      paddingHorizontal: 22,
      paddingTop: 24,
      paddingBottom: 24,
    },
    headerBlock: {
      gap: 8,
      alignItems: 'center',
      paddingTop: 4,
      paddingHorizontal: 12,
    },
    title: {
      ...theme.typography.h1,
      color: theme.colors.text.primary,
      textAlign: 'center',
    },
    subtitle: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
      maxWidth: 340,
      textAlign: 'center',
    },
    formStack: {
      gap: 14,
    },
    footerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      flexWrap: 'wrap',
    },
    inlineAction: {
      paddingVertical: 4,
    },
    inlineActionText: {
      ...theme.typography.bodySmall,
      color: theme.colors.accent.primary,
    },
    secondaryLink: {
      alignSelf: 'center',
      paddingVertical: 4,
    },
    secondaryLinkText: {
      ...theme.typography.bodySmall,
      color: theme.colors.text.primary,
    },
  });
}
