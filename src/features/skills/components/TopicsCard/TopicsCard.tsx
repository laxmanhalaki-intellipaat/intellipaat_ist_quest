import React from 'react';
import { BookOpen, Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import type { TopicRow } from '../../models/skills.types';
import { Bar } from '../proto/Bar';
import { Tag } from '../proto/Tag';

type Props = {
  rows: TopicRow[];
  onPractise: (row: TopicRow) => void;
  onStudy: () => void;
};

/** Topics of the level being worked on, with required-problem progress. */
export function TopicsCard({ rows, onPractise, onStudy }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card testID="learn.topics">
      {rows.map((r, i) => {
        return (
          <View
            key={r.name}
            style={[styles.row, i < rows.length - 1 && styles.divider]}
            testID={`learn.topic.${i}`}
          >
            <View style={styles.flex}>
              <Text variant="bodyStrong">{r.name}</Text>
              <Text variant="caption" color="textSecondary">
                {r.locked
                  ? 'Opens after the topic above'
                  : r.required
                  ? `${r.solved} of ${r.required} required problems`
                  : 'No practice problems yet'}
              </Text>
              {r.locked || !r.required ? null : (
                <Bar
                  value={r.solved / r.required}
                  tone={r.done ? 'gr' : 'pu'}
                  style={styles.bar}
                />
              )}
            </View>
            {r.locked ? (
              <Lock
                size={18}
                color={colors.textPrimary}
                accessibilityLabel="Locked"
              />
            ) : r.done ? (
              <Tag label="Done" icon={Check} tone="gr" style={styles.done} />
            ) : !r.required ? null : (
              <Button
                label="Practise"
                variant="outline"
                size="sm"
                onPress={() => onPractise(r)}
                testID={`learn.topic.${i}.practise`}
              />
            )}
          </View>
        );
      })}
      <Touchable
        onPress={onStudy}
        accessibilityRole="link"
        style={styles.study}
        testID="learn.studyInLms"
      >
        <BookOpen size={15} color={colors.textLink} />
        <Text variant="bodyStrong" color="textLink">
          Study these topics in the LMS
        </Text>
      </Touchable>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: t.space.md,
  },
  bar: { marginTop: 6 },
  done: { alignSelf: 'center' },
  divider: {
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.border,
  },
  flex: { flex: 1 },
  study: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: t.space.xs,
    marginTop: t.space.md,
  },
}));
