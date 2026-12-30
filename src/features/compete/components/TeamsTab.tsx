import React, { useState } from 'react';
import { Plus, Users } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, Card, EmptyState, ErrorState, Skeleton, Text } from '@ui';
import type { Teams } from '../hooks/useTeams';
import type { TeamContest, TeamInvite } from '../models/compete.types';
import { CreateTeamSheet } from './CreateTeamSheet';
import { SectionTitle } from './SectionTitle';
import { TeamCard } from './TeamCard';

type Props = {
  teams: Teams;
  /** team contests open for registration */
  contests: TeamContest[];
  contextTitles: Record<string, string>;
};

/** Teams tab (web `/quest/teams`): invitations, create a team, my teams. */
export function TeamsTab({ teams, contests, contextTitles }: Props) {
  const styles = useStyles();
  const [creating, setCreating] = useState(false);
  const data = teams.data;

  if (teams.loading)
    return (
      <View style={styles.list} testID="compete.teams.loading">
        {[0, 1].map(i => (
          <Card key={i} style={styles.skeleton}>
            <Skeleton width="60%" height={18} />
            <Skeleton width="45%" height={14} />
            <Skeleton height={34} />
          </Card>
        ))}
      </View>
    );
  if (!data)
    return (
      <Card>
        <ErrorState
          title="Couldn't load your teams"
          message={teams.error}
          onRetry={teams.retry}
          testID="compete.teams.error"
        />
      </Card>
    );

  return (
    <View testID="compete.teams">
      {data.invites.length > 0 ? (
        <>
          <SectionTitle title="Invitations" first />
          <View style={styles.list}>
            {data.invites.map(i => (
              <InviteCard key={i.id} invite={i} teams={teams} />
            ))}
          </View>
        </>
      ) : null}

      <SectionTitle title="My teams" first={data.invites.length === 0} />
      <View style={styles.list}>
        <Text variant="body" color="textSecondary">
          Team contests and ICPC need a team. Lock it before you register.
        </Text>
        <Button
          label="Create a team"
          icon={Plus}
          variant="primaryOutline"
          onPress={() => {
            teams.clearError();
            setCreating(true);
          }}
          testID="compete.team.new"
        />
        {data.teams.length === 0 ? (
          <Card>
            <EmptyState
              icon={Users}
              title="No teams yet"
              message="Create a team, or accept an invitation from a teammate."
              testID="compete.teams.empty"
            />
          </Card>
        ) : (
          data.teams.map(t => (
            <TeamCard
              key={t.id}
              team={t}
              contextTitle={
                t.contextKey ? contextTitles[t.contextKey] : undefined
              }
              teams={teams}
            />
          ))
        )}
      </View>

      <CreateTeamSheet
        open={creating}
        onClose={() => setCreating(false)}
        contests={contests}
        teams={teams}
      />
    </View>
  );
}

function InviteCard({ invite, teams }: { invite: TeamInvite; teams: Teams }) {
  const styles = useStyles();
  const id = `compete.invite.${invite.id}`;
  const error =
    teams.errorOf(`accept:${invite.id}`) ??
    teams.errorOf(`decline:${invite.id}`);
  return (
    <Card testID={id}>
      <Text variant="cardTitle">{invite.teamName}</Text>
      <Text variant="caption" color="textSecondary">
        {invite.detail}
      </Text>
      <View style={styles.actions}>
        <Button
          label="Decline"
          variant="outline"
          onPress={() => teams.respond(invite.id, false)}
          disabled={!!teams.busy}
          loading={teams.busy === `decline:${invite.id}`}
          style={styles.flex}
          testID={`${id}.decline`}
        />
        <Button
          label="Accept"
          onPress={() => teams.respond(invite.id, true)}
          disabled={!!teams.busy}
          loading={teams.busy === `accept:${invite.id}`}
          style={styles.flex}
          testID={`${id}.accept`}
        />
      </View>
      {error ? (
        <Text variant="caption" color="dangerText" testID={`${id}.error`}>
          {error}
        </Text>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  list: { gap: t.space.md },
  skeleton: { gap: t.space.sm },
  actions: {
    flexDirection: 'row',
    gap: t.space.md,
    marginTop: t.space.md,
    marginBottom: t.space.xs,
  },
  flex: { flex: 1 },
}));
