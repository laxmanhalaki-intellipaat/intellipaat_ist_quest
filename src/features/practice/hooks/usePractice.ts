import { useCallback, useEffect, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { toast } from '@ui';
import { fetchPractice, toggleBookmark } from '../store/practice.slice';

/** Practice tab: overview, bookmarks, opening a problem (Code Lab), a quest or an assignment. */
export function usePractice() {
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const { status, data, error, bookmarks, filters } = useAppSelector(
    s => s.practice,
  );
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

  const bookmark = useCallback(
    async (problemId: string) => {
      const wasSaved = Boolean(bookmarks[problemId]);
      toast.success(wasSaved ? 'Removed from saved' : 'Saved for later');
      const r = await dispatch(toggleBookmark(problemId));
      if (toggleBookmark.rejected.match(r))
        toast.error("Couldn't update your saved problems.");
    },
    [bookmarks, dispatch],
  );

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
