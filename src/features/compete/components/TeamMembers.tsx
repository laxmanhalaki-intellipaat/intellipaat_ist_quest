import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Chip, Text } from '@ui';
import type { HackTeam } from '../models/compete.types';
import { tagStyle } from './tagStyle';

type Props = {
  team: Pick<HackTeam, 'members' | 'pendingInvites'>;
  /** prefix of the row ids: `{testID}.member.{id}`, `{testID}.invite.{id}` */
  testID: string;
};

/** A team's members (captain tagged), then the invites nobody accepted yet. */
export function TeamMembers({ team, testID }: Props) {
  const styles = useStyles();
  return (
    <>
      {team.members.map(m => (
        <View
          key={m.id}
          style={styles.member}
          testID={`${testID}.member.${m.id}`}
        >
          <Initials name={m.name} />
          <Text variant="body" style={styles.flex}>
            {m.name}
          </Text>
          {m.captain ? <Chip label="Captain" style={styles.tag} /> : null}
        </View>
      ))}
      {team.pendingInvites.map(i => (
        <View
          key={i.id}
          style={styles.member}
          testID={`${testID}.invite.${i.id}`}
        >
          <Initials name={i.name} />
          <Text variant="body" color="textSecondary" style={styles.flex}>
            {i.name}
          </Text>
          <Chip label="Invited" tone="warning" style={styles.tag} />
        </View>
      ))}
    </>
  );
}

/** Prototype `.av`: grey disc with a line border and ink initials. */
function Initials({ name }: { name: string }) {
  const styles = useStyles();
  return (
    <View style={styles.av}>
      <Text variant="captionStrong">{initialsOf(name)}</Text>
    </View>
  );
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(w => w[0]?.toUpperCase() ?? '')
    .join('');
}

const AV = 34;

const useStyles = makeStyles(t => ({
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 8,
  },
  av: {
    width: AV,
    height: AV,
    borderRadius: AV / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
    borderWidth: t.layout.hairline,
    borderColor: t.colors.border,
  },
  // Chip sits at the top of a row by default
  tag: { ...tagStyle, alignSelf: 'center' },
  flex: { flex: 1 },
}));
