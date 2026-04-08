import { useMemo, useState } from 'react';
import { Text } from 'react-native';

import ErrorBanner from '../../components/common/ErrorBanner';
import GlassCard from '../../components/common/GlassCard';
import RoleHeader from '../../components/common/RoleHeader';
import ScreenContainer from '../../components/common/ScreenContainer';
import ActionButton from '../../components/form/ActionButton';
import FormInput from '../../components/form/FormInput';
import { useAppSession } from '../../context/AppSessionContext';
import { useAppTheme } from '../../context/AppThemeContext';
import { validateRecoveryEmail } from '../../utils/validation';

export default function ForgotPasswordScreen({ navigation }) {
  const { theme } = useAppTheme();
  const { session } = useAppSession();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [localError, setLocalError] = useState('');
  const styles = useMemo(() => createStyles(theme), [theme]);

  function submit() {
    setLocalError('');
    const validationError = validateRecoveryEmail(email);

    if (validationError) {
      setSubmitted(false);
      setLocalError(validationError);
      return;
    }

    setSubmitted(true);
  }

  return (
    <ScreenContainer role={session.selectedPortal} keyboardAware>
      <RoleHeader
        role={session.selectedPortal}
        eyebrow="Recovery"
        title="Recover your account access"
        subtitle="Enter the email linked to your account and follow the guidance below to complete recovery safely."
        statusLabel="Account help"
        statusTone="warning"
      />

      <GlassCard role={session.selectedPortal}>
        <FormInput
          label="Account email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setSubmitted(false);
            setLocalError('');
          }}
          placeholder="you@example.com"
          icon="email-outline"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        {submitted ? (
          <Text style={styles.successText}>
            If this email matches an account, continue with the recovery
            instructions shared by your coordinator or support team.
          </Text>
        ) : null}
      </GlassCard>

      <ErrorBanner message={localError} />

      <ActionButton
        role={session.selectedPortal}
        label="Continue recovery"
        icon="send-outline"
        onPress={submit}
      />
      <ActionButton
        role={session.selectedPortal}
        variant="secondary"
        label="Back to sign in"
        icon="arrow-left"
        onPress={() => navigation.goBack()}
      />
    </ScreenContainer>
  );
}

function createStyles(theme) {
  return {
    successText: {
      ...theme.typography.bodySmall,
      color: theme.colors.semantic.success,
    },
  };
}
