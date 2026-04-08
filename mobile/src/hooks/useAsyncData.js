import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

export function useAsyncData(loader, options = {}) {
  const {
    immediate = true,
    focusRefresh = false,
    initialData = null,
  } = options;
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(Boolean(immediate));
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await loader();
      setData(result);
      return result;
    } catch (loaderError) {
      setError(loaderError.message || 'Failed to load data.');
      throw loaderError;
    } finally {
      setLoading(false);
    }
  }, [loader]);

  useEffect(() => {
    if (!immediate) {
      return undefined;
    }

    reload().catch(() => {});
    return undefined;
  }, [immediate, reload]);

  useFocusEffect(
    useCallback(() => {
      if (!focusRefresh) {
        return undefined;
      }

      reload().catch(() => {});
      return undefined;
    }, [focusRefresh, reload]),
  );

  return {
    data,
    loading,
    error,
    reload,
    setData,
  };
}
