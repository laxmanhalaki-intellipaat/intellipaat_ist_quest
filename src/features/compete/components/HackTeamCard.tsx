import React, { useState } from 'react';
import { Lock, UserPlus } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, Card, Chip, Text, TextField } from '@ui';
import type { HackTeam } from '../models/compete.types';
import { tagStyle } from './tagStyle';
import { TeamMembers } from './TeamMembers';

type Props = {
  team: HackTeam | null;
  /** the student still has to form a team */
  needsTeam: boolean;
  registered: boolean;
  teamMin: number;
  teamMax: number;
  busy: 'createTeam' | 'invite' | 'lock' | null;
  errors: { createTeam?: string; invite?: string; lock?: string };
  onCreate: (name: string) => Promise<boolean>;
  onInvite: (user: string) => Promise<boolean>;
  onLock: () => void;
};

/**
 * "Your team": members, pending invites and the captain; before registering,
 * create a team, invite teammates and lock it (captain).
 */
export function HackTeamCard({
  team,
  needsTeam,
  registered,
  teamMin,
  teamMax,
  busy,
  errors,
  onCreate,
  onInvite,
  onLock,
}: Props) {
  const styles = useStyles();
  const [name, setName] = useState('');
  const [invitee, setInvitee] = useState('');

  if (!team) {
    return (
      <Card testID="hack.team">
        <View style={styles.secRow}>
          <Text variant="cardTitle" style={styles.flex}>
            Your team
          </Text>
          <Text variant="caption" color="textSecondary">
            Not formed yet
          </Text>
        </View>
        {needsTeam && !registered ? (
          <View style={styles.form}>
            <Text variant="body" color="textSecondary">
              {`This hackathon is for teams of ${teamMin} to ${teamMax}. Create a team, invite your teammates, then lock it and register.`}
            </Text>
            <TextField
              label="Team name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Stack Smashers"
              maxLength={60}
              error={errors.createTeam}
              testID="hack.team.name"
            />
            <Button
              label="Create a team"
              onPress={async () => {
                if (await onCreate(name)) setName('');
              }}
              disabled={!name.trim()}
              loading={busy === 'createTeam'}
              testID="hack.team.create"
            />
          </View>
        ) : (
          <Text variant="body" color="textSecondary" testID="hack.team.empty">
            {teamMax > 1
              ? 'You have no team for this hackathon yet.'
              : 'This hackathon is solo. No team needed.'}
          </Text>
        )}
      </Card>
    );
  }

  const size = team.members.length;
  const seatsLeft = team.max - size - team.pendingInvites.length;
  const canEdit = team.isCaptain && !team.locked && !registered;

  return (
    <Card testID="hack.team">
      <View style={styles.secRow}>
        <View style={styles.flex}>
          <Text variant="cardTitle">Your team</Text>
          <Text
            variant="caption"
            color="textSecondary"
            testID="hack.team.title"
          >
            {`${team.name} · ${size} of ${team.max}`}
          </Text>
        </View>
        {team.locked ? (
          <Chip
            label="Locked"
            icon={Lock}
            tone="success"
            style={tagStyle}
            testID="hack.team.locked"
          />
        ) : (
          <Chip label="Forming" tone="secondary" style={tagStyle} />
        )}
      </View>

      <TeamMembers team={team} testID="hack.team" />

      {canEdit ? (
        <View style={styles.form}>
          {seatsLeft > 0 ? (
            <>
              <TextField
                label="Invite a teammate"
                placeholder="Roll number, email or user ID"
                value={invitee}
                onChangeText={setInvitee}
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.invite}
                testID="hack.team.inviteInput"
              />
              <Button
                label="Send invite"
                icon={UserPlus}
                variant="outline"
                onPress={async () => {
                  if (await onInvite(invitee)) setInvitee('');
                }}
                disabled={!invitee.trim()}
                loading={busy === 'invite'}
                testID="hack.team.inviteSend"
              />
            </>
          ) : null}
          <Text variant="caption" color="textSecondary">
            {size < team.min
              ? `You need at least ${team.min} members. Invited teammates join once they accept.`
              : 'When everyone has joined, lock the team. You can register only after that.'}
          </Text>
          <Button
            label="Lock the team"
            icon={Lock}
            variant="primaryOutline"
            onPress={onLock}
            loading={busy === 'lock'}
            testID="hack.team.lock"
          />
          {errors.lock ? (
            <Text
              variant="caption"
              color="dangerText"
              testID="hack.team.lockError"
            >
              {errors.lock}
            </Text>
          ) : null}
        </View>
      ) : !team.isCaptain && !team.locked ? (
        <Text variant="caption" color="textSecondary" style={styles.note}>
          Your captain invites members, locks the team and registers it.
        </Text>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  secRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  form: { gap: t.space.md, marginTop: t.space.sm },
  note: { marginTop: 10 },
  flex: { flex: 1 },
}));
