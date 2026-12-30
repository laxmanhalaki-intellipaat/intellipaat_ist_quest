import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@store/hooks';
import { toast } from '@ui';
import { toggleBookmark } from '../store/practice.slice';

/** Problems saved for later, and saving / removing one. */
export function useBookmarks() {
  const dispatch = useAppDispatch();
  const bookmarks = useAppSelector(s => s.practice.bookmarks);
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
  return { bookmarks, bookmark };
}
