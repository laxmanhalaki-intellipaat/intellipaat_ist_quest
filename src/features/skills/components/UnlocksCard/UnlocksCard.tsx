import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, Text } from '@ui';
import type { Skill } from '../../models/skills.types';
import { CardHead } from '../proto/CardHead';
import { Tag } from '../proto/Tag';

/** Programs and events that need this skill. */
export function UnlocksCard({ skill }: { skill: Skill }) {
  const styles = useStyles();
  return (
    <Card testID="learn.unlocks">
      <CardHead title="What this skill unlocks" />
      {skill.unlocks.length === 0 ? (
        <Text variant="caption" color="textSecondary">
          No programs need this skill right now.
        </Text>
      ) : (
        skill.unlocks.map(u => (
          <View key={u.title} style={styles.row}>
            <View style={styles.flex}>
              <Text variant="bodyStrong">{u.title}</Text>
              <Text variant="caption" color="textSecondary">
                {u.note}
              </Text>
            </View>
            <Tag
              label={u.ready ? 'Ready' : 'Not yet'}
              tone={u.ready ? 'gr' : 'or'}
            />
          </View>
        ))
      )}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: t.space.sm,
  },
  flex: { flex: 1 },
}));
