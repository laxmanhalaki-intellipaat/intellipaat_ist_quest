import React, { useState } from 'react';
import { Lock, LogOut, UserPlus } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, Card, Chip, ConfirmDialog, Text, TextField } from '@ui';
import type { Teams } from '../hooks/useTeams';
import type { MyTeam } from '../models/compete.types';
import { tagStyle } from './tagStyle';
import { TeamMembers } from './TeamMembers';

type Props = {
  team: MyTeam;
  /** the contest's or hackathon's name, when we know it */
  contextTitle?: string;
  teams: Teams;
};

/**
 * One of my teams: what it is for, members and pending invites. While it is
 * forming the captain can invite and lock (from the minimum size), and anyone
 * can leave. Locking and leaving ask first.
 */
export function TeamCard({ team, contextTitle, teams }: Props) {
  const styles = useStyles();
  const [invitee, setInvitee] = useState('');
  const [asking, setAsking] = useState<'lock' | 'leave' | null>(null);

  const id = `compete.team.${team.id}`;
  const size = team.members.length;
  const canManage = team.isCaptain && team.forming;
  const missing = team.min - size;
  const seatsLeft = team.max - size - team.pendingInvites.length;
  const locking = teams.busy === `lock:${team.id}`;
  const leaving = teams.busy === `leave:${team.id}`;
  const actionError =
    teams.errorOf(`lock:${team.id}`) ?? teams.errorOf(`leave:${team.id}`);

  const confirm = async () => {
    if (asking === 'lock') await teams.lock(team.id);
    else await teams.leave(team.id);
    setAsking(null);
  };

  return (
    <Card testID={id}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text variant="cardTitle">{team.name}</Text>
          <Text variant="caption" color="textSecondary" testID={`${id}.meta`}>
            {`${contextTitle ?? team.contextLabel} · ${size}/${
              team.max
            } members (min ${team.min})`}
          </Text>
        </View>
        <Chip
          label={team.statusLabel}
          icon={team.locked ? Lock : undefined}
          tone={team.locked ? 'success' : 'secondary'}
          style={tagStyle}
          testID={`${id}.status`}
        />
      </View>

      <TeamMembers team={team} testID={id} />

      {team.forming ? (
        <View style={styles.form}>
          {canManage && seatsLeft > 0 ? (
            <>
              <TextField
                label="Invite a teammate"
                placeholder="Username or email"
                value={invitee}
                onChangeText={setInvitee}
                autoCapitalize="none"
                autoCorrect={false}
                error={teams.errorOf(`invite:${team.id}`)}
                testID={`${id}.inviteInput`}
              />
              <Button
                label="Send invite"
                icon={UserPlus}
                variant="outline"
                onPress={async () => {
                  if (await teams.invite(team.id, invitee)) setInvitee('');
                }}
                disabled={!invitee.trim() || !!teams.busy}
                loading={teams.busy === `invite:${team.id}`}
                testID={`${id}.inviteSend`}
              />
            </>
          ) : null}
          {canManage && missing > 0 ? (
            <Text variant="caption" color="textSecondary">
              {`${missing} more ${
                missing === 1 ? 'member has' : 'members have'
              } to join before you can lock the team.`}
            </Text>
          ) : null}
          <View style={styles.actions}>
            <Button
              label="Leave team"
              variant="outline"
              onPress={() => setAsking('leave')}
              disabled={!!teams.busy}
              style={styles.flex}
              testID={`${id}.leave`}
            />
            {canManage ? (
              <Button
                label="Lock team"
                icon={Lock}
                onPress={() => setAsking('lock')}
                disabled={missing > 0 || !!teams.busy}
                style={styles.flex}
                testID={`${id}.lock`}
              />
            ) : null}
          </View>
          {actionError ? (
            <Text variant="caption" color="dangerText" testID={`${id}.error`}>
              {actionError}
            </Text>
          ) : null}
        </View>
      ) : null}

      <ConfirmDialog
        visible={asking !== null}
        icon={asking === 'lock' ? Lock : LogOut}
        tone={asking === 'lock' ? 'primary' : 'danger'}
        title={asking === 'lock' ? `Lock ${team.name}?` : `Leave ${team.name}?`}
        message={
          asking === 'lock'
            ? 'After this, nobody can be invited or leave. A team must be locked before it can register.'
            : 'You will need a new invitation to join this team again.'
        }
        confirmLabel={asking === 'lock' ? 'Lock team' : 'Leave team'}
        onConfirm={confirm}
        onCancel={() => setAsking(null)}
        loading={locking || leaving}
        testID={`${id}.confirm`}
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  form: { gap: t.space.md, marginTop: t.space.sm },
  actions: { flexDirection: 'row', gap: t.space.md },
  flex: { flex: 1 },
}));
