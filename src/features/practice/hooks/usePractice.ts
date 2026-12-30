import { useCallback, useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { fetchPractice } from '../store/practice.slice';
import { useBookmarks } from './useBookmarks';

/** Practice tab: overview, bookmarks, opening a problem (Code Lab), a quest or an assignment. */
export function usePractice() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { status, data, error, filters } = useAppSelector(s => s.practice);
  const { bookmarks, bookmark } = useBookmarks();
  const [refreshing, setRefreshing] = useState(false);

  // The overview is persisted for a fast first paint: show it, but always
  // refresh from the server when the screen opens (it is never "fresh").
  useEffect(() => {
    dispatch(fetchPractice({ force: true }));
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchPractice({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  return {
    data,
    bookmarks,
    filters,
    loading: !data && (status === 'idle' || status === 'loading'),
    failed: !data && status === 'failed',
    error,
    retry: () => dispatch(fetchPractice({ force: true })),
    refresh,
    refreshing,
    bookmark,
    openProblem: (problemId: string) =>
      navigation.navigate('CodeLab', { problemId }),
    /** the assignment overview; its problems open in Code Lab with the assignment */
    openAssignment: (assignmentId: string) =>
      navigation.navigate('Assignment', { assignmentId }),
    /** the quest overview; its problems open in Code Lab in quest mode */
    openQuest: (questId: string) => navigation.navigate('Quest', { questId }),
  };
}
