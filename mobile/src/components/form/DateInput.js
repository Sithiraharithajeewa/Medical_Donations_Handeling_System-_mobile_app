import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import { alpha } from '../../theme';

function parseDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function DateInput({
  label,
  value,
  onChange,
  placeholder = 'Choose date',
  minimumDate,
  maximumDate,
  disabled = false,
  error = '',
}) {
  const { theme, isDark } = useAppTheme();
  const styles = createStyles(theme, isDark);
  const [visible, setVisible] = useState(false);

  const selectedDate = useMemo(() => parseDate(value) || new Date(), [value]);
  const minDate = useMemo(() => parseDate(minimumDate), [minimumDate]);
  const maxDate = useMemo(() => parseDate(maximumDate), [maximumDate]);

  function handleConfirm(nextDate) {
    if (!nextDate) {
      return;
    }
    onChange?.(toIsoDate(nextDate));
  }

  function openPicker() {
    if (disabled) {
      return;
    }

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: selectedDate,
        mode: 'date',
        minimumDate: minDate || undefined,
        maximumDate: maxDate || undefined,
        onChange: (_event, nextDate) => handleConfirm(nextDate),
      });
      return;
    }

    setVisible(true);
  }

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable onPress={openPicker} style={[styles.trigger, disabled && styles.disabled, error && styles.errorTrigger]}>
        <Text style={[styles.value, !value && styles.placeholder]}>
          {value || placeholder}
        </Text>
        <MaterialCommunityIcons
          name="calendar-month-outline"
          size={18}
          color={theme.colors.text.secondary}
        />
      </Pressable>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {Platform.OS !== 'android' ? (
        <Modal transparent visible={visible} animationType="fade">
          <Pressable style={styles.overlay} onPress={() => setVisible(false)}>
            <Pressable style={styles.sheet} onPress={() => {}}>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="spinner"
                minimumDate={minDate || undefined}
                maximumDate={maxDate || undefined}
                onChange={(_event, nextDate) => {
                  if (nextDate) {
                    handleConfirm(nextDate);
                  }
                }}
              />
              <Pressable style={styles.doneButton} onPress={() => setVisible(false)}>
                <Text style={styles.doneLabel}>Done</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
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
      borderRadius: theme.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.border.default,
      backgroundColor: isDark
        ? alpha(theme.colors.utility.white, 0.06)
        : theme.colors.surface.glassSoft,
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
    value: {
      ...theme.typography.body,
      color: theme.colors.text.primary,
    },
    placeholder: {
      color: theme.colors.text.muted,
    },
    overlay: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 24,
      backgroundColor: alpha(theme.colors.utility.black, 0.4),
    },
    sheet: {
      borderRadius: theme.radii.modal,
      backgroundColor: theme.colors.background.elevated,
      padding: theme.spacing.md,
      gap: theme.spacing.sm,
    },
    doneButton: {
      alignSelf: 'flex-end',
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    doneLabel: {
      ...theme.typography.bodyStrong,
      color: theme.colors.brand.cyan,
    },
    errorText: {
      ...theme.typography.small,
      color: theme.colors.semantic.error,
    },
  });
}
