import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

export default function EmptyState({
  icon = 'layers-search-outline',
  title,
  description,
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);

  return (
    <View style={styles.wrapper}>
      <View style={styles.iconWrap}>
        <MaterialCommunityIcons name={icon} size={22} color={theme.colors.brand.cyan} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
    </View>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    wrapper: {
      alignItems: 'center',
      gap: 10,
      paddingVertical: 16,
    },
    iconWrap: {
      width: 52,
      height: 52,
      borderRadius: theme.radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? alpha(theme.colors.utility.white, 0.08) : theme.colors.surface.glassSoft,
      borderWidth: 1,
      borderColor: theme.colors.border.default,
    },
    title: {
      ...theme.typography.h3,
      color: theme.colors.text.primary,
      textAlign: 'center',
    },
    description: {
      ...theme.typography.body,
      color: theme.colors.text.secondary,
      textAlign: 'center',
    },
  });
}
