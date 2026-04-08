import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha, getRoleTheme } from '../../theme';

export default function StepIndicator({ steps, activeStep = 0, role = 'donor' }) {
  const { theme, isDark } = useAppTheme();
  const roleTheme = getRoleTheme(role, theme.roleThemes);
  const styles = createStyles(theme);

  return (
    <View style={styles.wrapper}>
      {steps.map((step, index) => {
        const isActive = index === activeStep;
        const isComplete = index < activeStep;

        return (
          <View
            key={step}
            style={[
              styles.step,
              {
                borderColor: isActive ? alpha(roleTheme.glow, 0.34) : theme.colors.surface.border,
                backgroundColor: isActive
                  ? alpha(roleTheme.glow, 0.12)
                  : isComplete
                    ? alpha(roleTheme.accent, 0.08)
                    : isDark
                      ? alpha(theme.colors.utility.white, 0.04)
                      : theme.colors.surface.glassSoft,
              },
            ]}
          >
            <View
              style={[
                styles.index,
                {
                  backgroundColor: isActive || isComplete
                    ? roleTheme.accent
                    : isDark
                      ? alpha(theme.colors.utility.white, 0.08)
                      : alpha(theme.colors.text.primary, 0.08),
                },
              ]}
            >
              <Text style={styles.indexLabel}>{index + 1}</Text>
            </View>
            <Text style={styles.stepLabel}>{step}</Text>
          </View>
        );
      })}
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    wrapper: {
      gap: 10,
    },
    step: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: theme.radii.md,
      borderWidth: 1,
    },
    index: {
      width: 32,
      height: 32,
      borderRadius: 999,
      alignItems: 'center',
      justifyContent: 'center',
    },
    indexLabel: {
      ...theme.typography.small,
      color: theme.colors.text.inverse,
    },
    stepLabel: {
      flex: 1,
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
  });
}
