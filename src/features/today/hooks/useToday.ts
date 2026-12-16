import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { toast } from '@ui';
import { selectToday } from '../store/today.selectors';
import { fetchToday, markNoteRead, setPlanStep } from '../store/today.thunks';

/** Today screen: dashboard + plan ticks + mentor note read. */
export function useToday() {
  const dispatch = useAppDispatch();
  const { status, data, error } = useAppSelector(selectToday);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    dispatch(fetchToday());
  }, [dispatch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await dispatch(fetchToday({ force: true }));
    setRefreshing(false);
  }, [dispatch]);

  const toggleStep = useCallback(
    async (index: number) => {
      const step = data?.plan[index];
      if (!step) return;
      const result = await dispatch(setPlanStep({ index, done: !step.done }));
      if (setPlanStep.rejected.match(result)) {
        toast.error("Couldn't update your plan. Try again.");
      }
    },
    [data, dispatch],
  );

  const readNote = useCallback(async () => {
    const note = data?.mentorNote;
    if (!note || note.read) return;
    const result = await dispatch(markNoteRead(note.id));
    if (markNoteRead.rejected.match(result)) {
      toast.error("Couldn't mark the note as read.");
    }
  }, [data, dispatch]);

  return {
    today: data,
    loading: !data && (status === 'idle' || status === 'loading'),
    failed: !data && status === 'failed',
    error,
    retry: () => dispatch(fetchToday({ force: true })),
    refresh,
    refreshing,
    toggleStep,
    readNote,
  };
}
