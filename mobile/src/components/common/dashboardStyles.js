import { StyleSheet } from 'react-native';

export function createDashboardStyles(theme) {
  return StyleSheet.create({
    panelCard: {
      borderColor: theme.mode === 'dark'
        ? 'rgba(255,255,255,0.12)'
        : 'rgba(0,0,0,0.08)',
      backgroundColor: theme.mode === 'dark'
        ? 'rgba(20,30,40,0.75)'
        : 'rgba(255,255,255,0.85)',
    },
    stack: {
      gap: theme.spacing.sm,
    },
    actionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
    },
    actionFull: {
      width: '100%',
    },
    actionHalf: {
      width: '48%',
    },
  });
}
