import { useEffect, useState } from 'react';

/**
 * Seconds left, ticking down once a second from `start` (restarts when `start`
 * changes). Stops at 0; the interval is cleared on unmount.
 */
export function useCountdown(start: number | null | undefined): number {
  const [left, setLeft] = useState(start ?? 0);

  useEffect(() => {
    setLeft(start ?? 0);
    if (!start || start <= 0) return;
    const id = setInterval(() => {
      setLeft(s => {
        if (s <= 1) {
          clearInterval(id);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [start]);

  return left;
}
