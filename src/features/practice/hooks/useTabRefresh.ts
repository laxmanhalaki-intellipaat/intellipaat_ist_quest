import { useEffect, type RefObject } from 'react';

/** The open tab's own reload, run by the screen's pull-to-refresh. */
export type TabRefresh = RefObject<(() => Promise<void>) | null>;

/** Registers a tab's reload while that tab is showing. */
export function useTabRefresh(ref: TabRefresh, refresh: () => Promise<void>) {
  useEffect(() => {
    ref.current = refresh;
    return () => {
      ref.current = null;
    };
  });
}
