import { View } from 'react-native';

import StatusBadge from '../feedback/StatusBadge';
import AppHeader from './AppHeader';

export default function RoleHeader({
  eyebrow,
  title,
  subtitle,
  statusLabel,
  statusTone = 'info',
  role = 'donor',
}) {
  return (
    <View>
      <AppHeader eyebrow={eyebrow} title={title} subtitle={subtitle} />
      <View style={{ marginTop: 12 }}>
        {statusLabel ? (
          <StatusBadge label={statusLabel} tone={statusTone} role={role} />
        ) : null}
      </View>
    </View>
  );
}
