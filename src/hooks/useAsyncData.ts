import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '@services/api';

type State<T> = { data: T | null; error: string | null; loading: boolean };

/**
 * Loads data for a screen that doesn't need it in the store: loading, error +
 * retry, pull-to-refresh. `deps` reload it (e.g. a route param).
 */
export function useAsyncData<T>(load: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<State<T>>({
    data: null,
    error: null,
    loading: true,
  });
  const [refreshing, setRefreshing] = useState(false);
  const loadRef = useRef(load);
  loadRef.current = load;
  const alive = useRef(true);

  const run = useCallback(async (mode: 'load' | 'refresh') => {
    if (mode === 'load') setState(s => ({ ...s, loading: true, error: null }));
    else setRefreshing(true);
    try {
      const data = await loadRef.current();
      if (alive.current) setState({ data, error: null, loading: false });
    } catch (e) {
      if (alive.current)
        setState(s => ({ ...s, error: getErrorMessage(e), loading: false }));
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    run('load');
    return () => {
      alive.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return {
    data: state.data,
    /** first load only (keeps showing data while refreshing) */
    loading: state.loading && !state.data,
    failed: !state.data && !!state.error,
    error: state.error,
    retry: () => run('load'),
    refresh: () => run('refresh'),
    refreshing,
    /** replace the data locally (optimistic updates) */
    setData: (update: (d: T) => T) =>
      setState(s => (s.data ? { ...s, data: update(s.data) } : s)),
  };
}
