import { useState } from 'react';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { toast } from '@ui';
import { competeApi } from '../api/compete.api';

export type HackAction =
  | 'createTeam'
  | 'invite'
  | 'lock'
  | 'register'
  | 'withdraw';

/**
 * The hackathon hub's data and writes. Every write refreshes the detail (the
 * server decides blockers, team state and registration); a failed write keeps
 * the server's message under its action.
 */
export function useHackathon(idOrSlug: string) {
  const q = useAsyncData(() => competeApi.getHackathon(idOrSlug), [idOrSlug]);
  const [busy, setBusy] = useState<HackAction | null>(null);
  const [errors, setErrors] = useState<Partial<Record<HackAction, string>>>({});

  const run = async (
    action: HackAction,
    write: () => Promise<void>,
    done: string,
  ): Promise<boolean> => {
    setBusy(action);
    setErrors({});
    try {
      await write();
    } catch (e) {
      setErrors({ [action]: getErrorMessage(e) });
      setBusy(null);
      return false;
    }
    toast.success(done, { placement: 'bottom' });
    await q.refresh();
    setBusy(null);
    return true;
  };

  const h = q.data;
  return {
    ...q,
    busy,
    errors,
    createTeam: (name: string) =>
      run(
        'createTeam',
        () => competeApi.createHackathonTeam(h!.id, name),
        'Team created. Now invite your teammates',
      ),
    invite: (user: string) =>
      run(
        'invite',
        () => competeApi.inviteTeammate(h!.team!.id, user),
        'Invite sent',
      ),
    lock: () =>
      run('lock', () => competeApi.lockTeam(h!.team!.id), 'Team locked'),
    register: (statementId?: number) =>
      run(
        'register',
        () =>
          competeApi.registerHackathon(idOrSlug, {
            teamId: h?.team?.id,
            statementId,
          }),
        "You're registered",
      ),
    withdraw: () =>
      run(
        'withdraw',
        () => competeApi.withdrawHackathon(idOrSlug),
        'You have withdrawn',
      ),
  };
}
