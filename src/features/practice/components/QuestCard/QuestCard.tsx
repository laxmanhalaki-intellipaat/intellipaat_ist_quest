import React from 'react';
import {
  Bug,
  Clock,
  Database,
  Layers,
  Zap,
  type LucideIcon,
} from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Button, Card, Text } from '@ui';
import type { Quest, QuestIcon, QuestTone } from '../../models/practice.types';
import { Tag } from '../Proto';

const ICON: Record<QuestIcon, LucideIcon> = {
  zap: Zap,
  layers: Layers,
  bug: Bug,
  db: Database,
};
const ICO: Record<QuestTone, { bg: ColorToken; fg: ColorToken }> = {
  primary: { bg: 'primarySoft', fg: 'primary' },
  secondary: { bg: 'secondarySoft', fg: 'secondary' },
  danger: { bg: 'dangerSoft', fg: 'danger' },
  success: { bg: 'successSoft', fg: 'success' },
};

/** `.card.qc` — icon tile, kind, title, XP, due, "x of y solved", bar, button. */
export function QuestCard({
  quest: q,
  onOpen,
}: {
  quest: Quest;
  onOpen: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const Icon = ICON[q.icon];
  const started = q.solved > 0;
  return (
    <Card style={styles.card} testID={`practice.quest.${q.id}`}>
      <View style={styles.top}>
        <View style={[styles.ico, { backgroundColor: colors[ICO[q.tone].bg] }]}>
          <Icon size={20} color={colors[ICO[q.tone].fg]} />
        </View>
        <View style={styles.flex}>
          <View style={styles.tags}>
            <Tag label={q.kind} />
            {q.required ? <Tag label="Required" tone="pu" /> : null}
          </View>
          <Text variant="title" style={styles.title}>
            {q.title}
          </Text>
        </View>
        {q.xp > 0 ? (
          <Text variant="bodyStrong" color="primary">{`+${q.xp} XP`}</Text>
        ) : null}
      </View>
      <View style={styles.row}>
        <View style={[styles.flex, styles.due]}>
          <Clock size={14} color={colors.textSecondary} />
          <Text variant="body" color="textSecondary">
            {q.due}
          </Text>
        </View>
        <Text variant="bodyStrong" testID={`practice.quest.${q.id}.count`}>
          {`${q.solved} of ${q.total} solved`}
        </Text>
      </View>
      <View style={styles.bar}>
        <View
          style={[
            styles.fill,
            { width: `${q.total ? (q.solved / q.total) * 100 : 0}%` },
          ]}
        />
      </View>
      <Button
        label={!q.open ? 'Coming soon' : started ? 'Continue' : 'Start quest'}
        variant={started ? 'outline' : 'primary'}
        onPress={onOpen}
        // an upcoming quest can't be opened until its window opens
        disabled={!q.open}
        testID={`practice.quest.${q.id}.open`}
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  card: { gap: 12 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  ico: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  tags: { flexDirection: 'row', gap: 4 },
  title: { marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  due: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bar: {
    height: 10,
    borderRadius: 10,
    backgroundColor: t.colors.progressTrack,
    overflow: 'hidden',
    marginBottom: 14,
  },
  fill: { height: '100%', borderRadius: 10, backgroundColor: t.colors.primary },
}));
