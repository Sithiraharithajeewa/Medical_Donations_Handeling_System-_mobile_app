import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  icon,
  multiline = false,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  error = '',
  disabled = false,
  variant = 'default',
  autoCorrect = false,
  rightIcon,
  onRightIconPress,
  rightIconAccessibilityLabel,
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark, variant === 'auth');
  const containerStyle = {
    ...styles.container,
    ...(multiline ? styles.multilineContainer : null),
    ...(disabled ? styles.disabledContainer : null),
    ...(error ? styles.errorContainer : null),
  };
  const inputStyle = {
    ...styles.input,
    ...(multiline ? styles.multilineInput : null),
  };

  return (
    <>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View style={containerStyle}>
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={22}
            color={theme.colors.text.secondary}
          />
        ) : null}

        <TextInput
          autoCapitalize={autoCapitalize}
          autoComplete="off"
          autoCorrect={autoCorrect}
          editable={!disabled}
          importantForAutofill="no"
          keyboardType={keyboardType}
          multiline={multiline}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.text.muted}
          secureTextEntry={secureTextEntry}
          selectionColor={theme.colors.accent.primary}
          textContentType="none"
          underlineColorAndroid="transparent"
          value={value}
          style={inputStyle}
        />

        {rightIcon ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={rightIconAccessibilityLabel}
            disabled={!onRightIconPress}
            hitSlop={10}
            onPress={onRightIconPress}
            style={styles.rightIconButton}
          >
            <MaterialCommunityIcons
              name={rightIcon}
              size={22}
              color={theme.colors.text.secondary}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </>
  );
}

function createStyles(theme, isDark, isAuthVariant) {
  const baseBackground = isDark
    ? alpha(theme.colors.utility.white, isAuthVariant ? 0.08 : 0.06)
    : isAuthVariant
      ? alpha(theme.colors.utility.white, 0.52)
      : theme.colors.surface.glassSoft;

  return StyleSheet.create({
    label: {
      ...(isAuthVariant ? theme.typography.bodySmall : theme.typography.small),
      color: isAuthVariant ? theme.colors.text.primary : theme.colors.text.secondary,
      paddingLeft: 2,
    },
    container: {
      minHeight: isAuthVariant ? 55 : 56,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: isDark
        ? alpha(theme.colors.utility.white, isAuthVariant ? 0.08 : 0.1)
        : alpha(theme.colors.utility.black, isAuthVariant ? 0.06 : 0.1),
      backgroundColor: baseBackground,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      overflow: 'hidden',
      shadowColor: theme.colors.utility.black,
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
      elevation: 0,
    },
    multilineContainer: {
      minHeight: 110,
      alignItems: 'flex-start',
      paddingTop: 16,
      paddingBottom: 16,
    },
    disabledContainer: {
      opacity: 0.6,
    },
    errorContainer: {
      borderColor: theme.colors.semantic.error,
    },
    input: {
      flex: 1,
      minWidth: 0,
      color: theme.colors.text.primary,
      ...theme.typography.body,
      padding: 0,
      margin: 0,
      backgroundColor: theme.colors.utility.transparent,
      borderWidth: 0,
      elevation: 0,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    multilineInput: {
      minHeight: 78,
      textAlignVertical: 'top',
    },
    rightIconButton: {
      width: 32,
      height: 32,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 16,
      marginRight: -2,
    },
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.error,
      paddingLeft: 2,
    },
  });
}
