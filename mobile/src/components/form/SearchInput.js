import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, TextInput, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function SearchInput({ value, onChangeText, placeholder = 'Search' }) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);

  return (
    <View style={styles.container}>
      <MaterialCommunityIcons
        name="magnify"
        size={20}
        color={theme.colors.text.secondary}
      />
      <TextInput
        autoComplete="off"
        autoCorrect={false}
        importantForAutofill="no"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.text.muted}
        selectionColor={theme.colors.accent.primary}
        textContentType="none"
        underlineColorAndroid="transparent"
        value={value}
        style={styles.input}
      />
    </View>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    container: {
      minHeight: 55,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: theme.colors.border.default,
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.06)
        : theme.colors.surface.glassSoft,
      paddingHorizontal: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      overflow: 'hidden',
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
  });
}
