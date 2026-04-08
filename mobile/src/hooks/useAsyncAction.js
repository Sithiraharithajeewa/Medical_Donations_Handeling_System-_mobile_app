import { useCallback, useState } from 'react';

export function useAsyncAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = useCallback(async (action) => {
    setBusy(true);
    setError('');
    try {
      return await action();
    } catch (actionError) {
      setError(actionError.message || 'Something went wrong.');
      throw actionError;
    } finally {
      setBusy(false);
    }
  }, []);

  return {
    busy,
    error,
    setError,
    run,
  };
}
