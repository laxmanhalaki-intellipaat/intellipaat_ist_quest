import { useEffect, useState } from 'react';
import { getErrorMessage } from '@services/api';
import { practiceApi } from '../api/practice.api';
import type { ProblemSort } from '../models/practice.types';

type State = { key: string; ids: string[] | null; error: string | null };

/**
 * Problem ids for a skill and sort order, as the server decides them (which
 * problems belong to a skill, and the dates, are not in the list items).
 * `ids` is null for "Any skill" + "Newest": that is the loaded list as it is.
 * Asks again when `version` changes (the list was refreshed), keeping the
 * current order on screen meanwhile.
 */
export function useProblemOrder(
  skillId: string,
  sort: ProblemSort,
  version: unknown,
) {
  const key = skillId || sort ? `${skillId}:${sort}` : '';
  const [state, setState] = useState<State>({
    key: '',
    ids: null,
    error: null,
  });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    let current = true; // a slower, older answer must not replace a newer one
    practiceApi
      .getProblemIds(skillId, sort)
      .then(ids => current && setState({ key, ids, error: null }))
      .catch(
        e =>
          current &&
          setState(s =>
            s.key === key && s.ids
              ? s
              : { key, ids: null, error: getErrorMessage(e) },
          ),
      );
    return () => {
      current = false;
    };
  }, [key, skillId, sort, version, attempt]);

  const mine = state.key === key;
  return {
    ids: key && mine ? state.ids : null,
    loading: Boolean(key) && !mine,
    error: key && mine ? state.error : null,
    retry: () => {
      setState({ key: '', ids: null, error: null });
      setAttempt(n => n + 1);
    },
  };
}
