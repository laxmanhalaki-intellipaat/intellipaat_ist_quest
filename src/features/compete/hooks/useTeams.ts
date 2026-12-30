import { useState } from 'react';
import { useAsyncData } from '@hooks/useAsyncData';
import { getErrorMessage } from '@services/api';
import { toast } from '@ui';
import { competeApi } from '../api/compete.api';
import type { TeamPurpose } from '../models/compete.types';

/** Which write is running or failed: the action, and the team or invite it is on. */
export type TeamAction =
  | 'create'
  | `${'invite' | 'lock' | 'leave' | 'accept' | 'decline'}:${number}`;

/**
 * The Teams tab's data and writes. One write at a time; each one reloads the
 * list (the server decides members and status), and a failed one keeps the
 * server's message under its action.
 */
export function useTeams() {
  const q = useAsyncData(competeApi.getTeams, []);
  const [busy, setBusy] = useState<TeamAction | null>(null);
  const [error, setError] = useState<{
    action: TeamAction;
    message: string;
  } | null>(null);

  const run = async (
    action: TeamAction,
    write: () => Promise<void>,
    done: string,
  ): Promise<boolean> => {
    setBusy(action);
    setError(null);
    try {
      await write();
    } catch (e) {
      setError({ action, message: getErrorMessage(e) });
      setBusy(null);
      return false;
    }
    toast.success(done, { placement: 'bottom' });
    await q.refresh();
    setBusy(null);
    return true;
  };

  return {
    ...q,
    /** pull-to-refresh only: a write's own reload shows on its button */
    pulling: q.refreshing && !busy,
    busy,
    errorOf: (action: TeamAction) =>
      error?.action === action ? error.message : undefined,
    clearError: () => setError(null),
    create: (name: string, purpose: TeamPurpose, contestId?: number) =>
      run(
        'create',
        () => competeApi.createTeam(name, purpose, contestId),
        'Team created. Now invite your teammates',
      ),
    invite: (teamId: number, user: string) =>
      run(
        `invite:${teamId}`,
        () => competeApi.inviteTeammate(teamId, user),
        'Invite sent',
      ),
    lock: (teamId: number) =>
      run(`lock:${teamId}`, () => competeApi.lockTeam(teamId), 'Team locked'),
    leave: (teamId: number) =>
      run(
        `leave:${teamId}`,
        () => competeApi.leaveTeam(teamId),
        'You left the team',
      ),
    respond: (inviteId: number, accept: boolean) =>
      run(
        `${accept ? 'accept' : 'decline'}:${inviteId}`,
        () => competeApi.respondInvite(inviteId, accept),
        accept ? 'You joined the team' : 'Invitation declined',
      ),
  };
}

export type Teams = ReturnType<typeof useTeams>;
