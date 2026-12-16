import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { selectProfile } from '../store/profile.selectors';
import { fetchProfile } from '../store/profile.thunks';

/** My Profile: personal + academic details. */
export function useProfile() {
  const dispatch = useAppDispatch();
  const { status, data, error } = useAppSelector(selectProfile);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchProfile({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  return {
    profile: data,
    loading: !data && (status === 'idle' || status === 'loading'),
    failed: !data && status === 'failed',
    error,
    retry: () => dispatch(fetchProfile({ force: true })),
    refresh,
    refreshing,
  };
}
