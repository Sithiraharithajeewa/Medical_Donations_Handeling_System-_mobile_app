import { StyleSheet, View } from 'react-native';

import { useAppTheme } from '../../context/AppThemeContext';
import ActionButton from '../form/ActionButton';
import GlassCard from './GlassCard';

export default function BottomActionBar({
  role = 'donor',
  primaryAction,
  secondaryAction,
}) {
  const { theme } = useAppTheme();
  const styles = createStyles(theme);

  return (
    <GlassCard role={role} padding="sm">
      <View style={styles.actions}>
        {secondaryAction ? (
          <ActionButton role={role} variant="secondary" {...secondaryAction} />
        ) : null}
        {primaryAction ? <ActionButton role={role} {...primaryAction} /> : null}
      </View>
    </GlassCard>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
    actions: {
      gap: theme.spacing.sm,
    },
  });
}
