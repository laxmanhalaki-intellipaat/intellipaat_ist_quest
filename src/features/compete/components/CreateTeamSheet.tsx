import React, { useState } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Button, SelectField, Text, TextField } from '@ui';
import type { Teams } from '../hooks/useTeams';
import type { TeamContest, TeamPurpose } from '../models/compete.types';
import { CompeteSheet } from './CompeteSheet';

type Props = {
  open: boolean;
  onClose: () => void;
  contests: TeamContest[];
  teams: Teams;
};

/** Same options as the web form. */
const PURPOSES: { key: TeamPurpose; label: string }[] = [
  { key: 'icpc', label: 'ICPC season (3 members)' },
  { key: 'contest', label: 'A team contest' },
  { key: 'general', label: 'Practice' },
];

/** Shortest name the web form accepts. */
const MIN_NAME = 3;

/** "Create a team": a name and what it is for; the student becomes captain. */
export function CreateTeamSheet({ open, onClose, ...rest }: Props) {
  return (
    <CompeteSheet
      open={open}
      onClose={onClose}
      title="Create a team"
      testID="compete.team.sheet"
    >
      <CreateTeamForm onClose={onClose} {...rest} />
    </CompeteSheet>
  );
}

function CreateTeamForm({ onClose, contests, teams }: Omit<Props, 'open'>) {
  const styles = useStyles();
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<TeamPurpose>('icpc');
  const [picked, setPicked] = useState<number | null>(null);

  const contest = contests.find(c => c.id === picked) ?? contests[0];
  const ready =
    name.trim().length >= MIN_NAME && (purpose !== 'contest' || !!contest);

  const submit = async () => {
    if (await teams.create(name, purpose, contest?.id)) onClose();
  };

  return (
    <View style={styles.body}>
      <TextField
        label="Team name"
        placeholder="At least 3 letters, e.g. Stack Smashers"
        value={name}
        onChangeText={setName}
        maxLength={150}
        testID="compete.team.name"
      />
      <SelectField
        label="For"
        options={PURPOSES}
        value={purpose}
        onChange={setPurpose}
        testID="compete.team.for"
      />
      {purpose === 'contest' && contests.length > 0 ? (
        <SelectField
          label="Contest"
          options={contests.map(c => ({ key: String(c.id), label: c.title }))}
          value={String(contest.id)}
          onChange={key => setPicked(Number(key))}
          testID="compete.team.contest"
        />
      ) : null}
      <Text
        variant="body"
        color="textSecondary"
        testID="compete.team.purposeNote"
      >
        {purpose === 'icpc'
          ? 'All three members must be from your campus.'
          : purpose === 'general'
          ? 'A team to practise with.'
          : contest
          ? `${contest.teamSize}. Lock the team before you register it.`
          : 'No team contest is open for registration right now.'}
      </Text>
      {teams.errorOf('create') ? (
        <Text
          variant="caption"
          color="dangerText"
          testID="compete.team.createError"
        >
          {teams.errorOf('create')}
        </Text>
      ) : null}
      <Button
        label="Create team"
        onPress={submit}
        disabled={!ready}
        loading={teams.busy === 'create'}
        testID="compete.team.submit"
      />
      <Text variant="caption" color="textSecondary">
        For a hackathon team, open the hackathon and create it there.
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({ body: { gap: t.space.md } }));
