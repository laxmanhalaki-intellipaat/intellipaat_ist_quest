import { useCallback, useEffect, useState } from 'react';
import { signOut as signOutThunk } from '@features/auth';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { selectAccount } from '../store/profile.selectors';
import { fetchAccount } from '../store/profile.thunks';

/** Account screen: summary (profile card, fee due, row badges) + logout. */
export function useAccount() {
  const dispatch = useAppDispatch();
  const { status, data, error } = useAppSelector(selectAccount);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    dispatch(fetchAccount());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchAccount({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  const signOut = useCallback(async () => {
    setLoggingOut(true);
    // RootNavigator swaps to Login once the store is reset; this screen unmounts.
    await dispatch(signOutThunk());
  }, [dispatch]);

  return {
    account: data,
    loading: !data && (status === 'idle' || status === 'loading'),
    failed: !data && status === 'failed',
    error,
    retry: () => dispatch(fetchAccount({ force: true })),
    refresh,
    refreshing,
    signOut,
    loggingOut,
  };
}
