import { useRef, useState } from 'react';
import { useAsyncData } from '@hooks/useAsyncData';
import { toast } from '@ui';
import { practiceApi } from '../api/practice.api';

/** My submissions, newest first, loaded a page at a time. */
export function useSubmissions() {
  const pages = useRef(1);
  const [loadingMore, setLoadingMore] = useState(false);
  // a refresh reloads every page shown, so the list doesn't shrink under the student
  const q = useAsyncData(() => practiceApi.getSubmissions(pages.current));

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = await practiceApi.getSubmissions(pages.current + 1);
      pages.current += 1;
      q.setData(() => next);
    } catch {
      toast.error("Couldn't load more submissions. Try again.");
    } finally {
      setLoadingMore(false);
    }
  };

  return {
    ...q,
    hasMore: !!q.data && q.data.items.length < q.data.total,
    loadMore,
    loadingMore,
  };
}
