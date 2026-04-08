import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

export default function ActionButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  role = 'donor',
  disabled = false,
  loading = false,
}) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const isPrimary = variant === 'primary';
  const styles = createStyles(theme, isDark);

  const content = (
    <View style={styles.inner}>
      {icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={18}
          color={isPrimary ? theme.colors.text.inverse : theme.colors.text.primary}
        />
      ) : null}
      <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.secondaryLabel]}>
        {loading ? 'Please wait...' : label}
      </Text>
    </View>
  );

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.shell,
        pressed && !disabled && !loading && styles.pressed,
        (disabled || loading) && styles.disabled,
      ]}
    >
      {variant === 'primary' ? (
        <LinearGradient
          colors={theme.gradients.button.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.button}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.button,
            variant === 'ghost' ? styles.ghostButton : styles.secondaryButton,
            { borderColor: alpha(roleTheme.glow, 0.18) },
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    shell: {
      borderRadius: theme.radii.button,
    },
    pressed: {
      opacity: 0.94,
      transform: [{ scale: 0.985 }],
    },
    disabled: {
      opacity: 0.55,
    },
    button: {
      minHeight: theme.spacing.buttonHeight,
      borderRadius: theme.radii.button,
      paddingHorizontal: 18,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
    },
    secondaryButton: {
      backgroundColor: isDark ? alpha(theme.colors.utility.white, 0.06) : theme.colors.surface.glassSoft,
    },
    ghostButton: {
      backgroundColor: isDark ? alpha(theme.colors.utility.white, 0.03) : alpha(theme.colors.background.elevated, 0.72),
    },
    inner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    },
    label: {
      ...theme.typography.button,
    },
    primaryLabel: {
      color: theme.colors.text.inverse,
    },
    secondaryLabel: {
      color: theme.colors.text.primary,
    },
  });
}
