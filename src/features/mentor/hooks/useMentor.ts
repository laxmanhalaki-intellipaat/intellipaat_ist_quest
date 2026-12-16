import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { fetchMentor, selectMentor } from '../store/mentor.slice';

/** Mentor overview in the store: loads once, pull to refresh, retry. */
export function useMentor() {
  const dispatch = useAppDispatch();
  const { status, data, error } = useAppSelector(selectMentor);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchMentor());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchMentor({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  const retry = useCallback(
    () => dispatch(fetchMentor({ force: true })),
    [dispatch],
  );

  return {
    data,
    error,
    loading: !data && (status === 'idle' || status === 'loading'),
    failed: !data && status === 'failed',
    refreshing,
    refresh,
    retry,
  };
}
