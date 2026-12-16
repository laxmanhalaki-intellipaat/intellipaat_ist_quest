import React from 'react';
import { BookOpen, Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import type { TopicRow } from '../../models/skills.types';
import type { Skill } from '../../models/skills.types';
import { LEVELS } from '../../utils/levels';
import { Bar } from '../proto/Bar';
import { CardHead } from '../proto/CardHead';
import { Tag } from '../proto/Tag';

type Props = {
  level: number;
  locked: boolean;
  rows: TopicRow[];
  /** for the server's level names */
  skill?: Skill;
  onPractise: (row: TopicRow) => void;
  onStudy: () => void;
};

/** Topics of the selected level with required-problem progress. */
export function TopicsCard({
  level,
  locked,
  rows,
  skill,
  onPractise,
  onStudy,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card testID="learn.topics">
      <CardHead
        title={`Topics in L${level} ${
          skill?.levelNames?.[level - 1] ?? LEVELS[level - 1]
        }`}
        right={
          locked ? (
            <Text variant="body" color="textSecondary">
              Locked
            </Text>
          ) : undefined
        }
      />
      {rows.map((r, i) => {
        const done = !r.lockedForLevel && r.shown >= r.required;
        return (
          <View
            key={r.name}
            style={[styles.row, i < rows.length - 1 && styles.divider]}
            testID={`learn.topic.${i}`}
          >
            <View style={styles.top}>
              <View style={styles.flex}>
                <Text variant="bodyStrong">{r.name}</Text>
                <Text variant="caption" color="textSecondary">
                  {r.lockedForLevel
                    ? 'Opens after the topic above'
                    : `${r.shown} of ${r.required} required problems`}
                </Text>
              </View>
              {r.lockedForLevel ? (
                <Lock
                  size={18}
                  color={colors.textSecondary}
                  accessibilityLabel="Locked"
                />
              ) : done ? (
                <Tag label="Done" icon={Check} tone="gr" />
              ) : (
                <Button
                  label="Practise"
                  variant="outline"
                  size="sm"
                  onPress={() => onPractise(r)}
                  testID={`learn.topic.${i}.practise`}
                />
              )}
            </View>
            <Bar
              value={r.lockedForLevel || !r.required ? 0 : r.shown / r.required}
              tone={done ? 'gr' : 'pu'}
            />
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
  // .trow: 14 / 4 padding, 16 between the text row and the bar, 1px line below
  row: { gap: t.space.lg, paddingVertical: 14, paddingHorizontal: t.space.xs },
  top: { flexDirection: 'row', alignItems: 'center', gap: t.space.lg },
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
