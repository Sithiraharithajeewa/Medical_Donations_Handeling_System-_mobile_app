import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';
import GlassCard from '../common/GlassCard';

export default function SelectInput({
  label,
  value,
  onChange,
  options,
  placeholder = 'Select',
  role = 'donor',
  error = '',
  disabled = false,
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);
  const [visible, setVisible] = useState(false);

  const selected = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable onPress={() => !disabled && setVisible(true)} style={[styles.trigger, disabled && styles.disabled, error && styles.errorTrigger]}>
        <Text style={[styles.triggerText, !selected && styles.placeholder]}>
          {selected?.label || placeholder}
        </Text>
        <MaterialCommunityIcons name="chevron-down" size={18} color={theme.colors.text.secondary} />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <Modal animationType="fade" transparent visible={visible}>
        <Pressable onPress={() => setVisible(false)} style={styles.overlay}>
          <Pressable style={styles.sheetPressable}>
            <GlassCard role={role} padding="none" style={styles.sheet}>
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.sheetContent}>
                  {options.map((option) => {
                    const active = option.value === value;
                    return (
                      <Pressable
                        key={option.value}
                        onPress={() => {
                          onChange(option.value);
                          setVisible(false);
                        }}
                        style={[styles.option, active && styles.optionActive]}
                      >
                        <Text style={[styles.optionText, active && styles.optionTextActive]}>
                          {option.label}
                        </Text>
                        {active ? (
                          <MaterialCommunityIcons name="check-circle" size={18} color={theme.colors.brand.cyan} />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </GlassCard>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function createStyles(theme, isDark) {
  return StyleSheet.create({
    wrapper: {
      gap: 8,
    },
    label: {
      ...theme.typography.small,
      color: theme.colors.text.secondary,
    },
    trigger: {
      minHeight: 56,
      borderRadius: theme.radii.input,
      borderWidth: 1,
      borderColor: theme.colors.border.default,
      backgroundColor: isDark ? alpha(theme.colors.utility.white, 0.06) : theme.colors.surface.glassSoft,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    disabled: {
      opacity: 0.6,
    },
    errorTrigger: {
      borderColor: theme.colors.semantic.error,
    },
    triggerText: {
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
    placeholder: {
      color: theme.colors.text.muted,
    },
    overlay: {
      flex: 1,
      backgroundColor: alpha(theme.colors.utility.black, 0.46),
      paddingHorizontal: 20,
      justifyContent: 'center',
    },
    sheetPressable: {
      maxHeight: '70%',
    },
    sheet: {
      maxHeight: '100%',
    },
    sheetContent: {
      padding: 12,
    },
    option: {
      minHeight: 52,
      paddingHorizontal: 14,
      borderRadius: theme.radii.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    optionActive: {
      backgroundColor: alpha(theme.colors.brand.cyan, theme.mode === 'dark' ? 0.08 : 0.12),
    },
    optionText: {
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
    optionTextActive: {
      color: theme.colors.brand.cyan,
    },
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.error,
    },
  });
}
