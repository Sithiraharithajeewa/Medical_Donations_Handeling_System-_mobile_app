import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '../../context/AppThemeContext';
import { getRoleBackground } from './dashboardBranding';
import GradientBackground from './GradientBackground';
import ScreenBackground from '../ui/ScreenBackground';

const BASE_SCROLL_PADDING = 132;

export default function ScreenContainer({
  children,
  role = 'donor',
  scroll = true,
  keyboardAware = false,
  contentStyle,
  scrollContentStyle,
  backgroundImage,
  backgroundImageOpacity,
  backgroundOverlayOpacity,
  showBackgroundOrbs = true,
  useRoleBackground = true,
}) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const fade = useRef(new Animated.Value(0)).current;
  const [keyboardInset, setKeyboardInset] = useState(0);
  const resolvedBackgroundImage =
    backgroundImage ?? (useRoleBackground ? getRoleBackground(role) : undefined);

  useEffect(() => {
    Animated.timing(fade, {
      toValue: 1,
      duration: 320,
      useNativeDriver: true,
    }).start();
  }, [fade]);

  useEffect(() => {
    if (!keyboardAware || Platform.OS === 'web') {
      setKeyboardInset(0);
      return undefined;
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSubscription = Keyboard.addListener(showEvent, (event) => {
      const nextInset = Math.max((event.endCoordinates?.height || 0) - insets.bottom, 0);
      setKeyboardInset(nextInset);
    });

    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardInset(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [keyboardAware, insets.bottom]);

  const keyboardSpacing = keyboardAware
    ? Platform.OS === 'ios'
      ? theme.spacing.xl
      : keyboardInset + theme.spacing.xl
    : 0;

  const content = (
    <Animated.View
      style={[
        styles.content,
        contentStyle,
        !scroll && keyboardAware
          ? {
              paddingBottom: keyboardSpacing,
            }
          : null,
        {
          opacity: fade,
          transform: [
            {
              translateY: fade.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );

  const screenShell = (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={keyboardAware ? (Platform.OS === 'ios' ? 'padding' : 'height') : undefined}
        enabled={keyboardAware}
        keyboardVerticalOffset={keyboardAware && Platform.OS === 'ios' ? theme.spacing.sm : 0}
        style={styles.flex}
      >
        {scroll ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              scrollContentStyle,
              {
                paddingBottom: BASE_SCROLL_PADDING + keyboardSpacing,
              },
            ]}
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  if (resolvedBackgroundImage) {
    const overlayOpacity =
      backgroundOverlayOpacity ?? (theme.mode === 'dark' ? 0.62 : 0.56);

    return (
      <ScreenBackground source={resolvedBackgroundImage}>
        <View
          pointerEvents="none"
          style={[
            styles.imageOverlay,
            {
              backgroundColor:
                theme.mode === 'dark'
                  ? `rgba(10, 20, 30, ${overlayOpacity})`
                  : `rgba(250, 252, 255, ${overlayOpacity})`,
            },
          ]}
        />
        {screenShell}
      </ScreenBackground>
    );
  }

  return (
    <GradientBackground role={role} showOrbs={showBackgroundOrbs}>
      {screenShell}
    </GradientBackground>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    safeArea: {
      flex: 1,
    },
    flex: {
      flex: 1,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingBottom: BASE_SCROLL_PADDING,
    },
    content: {
      paddingHorizontal: theme.spacing.screenHorizontal,
      paddingTop: theme.spacing.md,
      gap: theme.spacing.lg,
    },
    imageOverlay: {
      ...StyleSheet.absoluteFillObject,
    },
  });
}
