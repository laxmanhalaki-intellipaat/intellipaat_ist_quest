import React from 'react';
import { Calendar, Check, Lock } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Card, Text } from '@ui';
import type { Assessment } from '../../models/assessments.types';
import { PButton, Tag, useProto } from '../proto';

/** Where the student is with this paper. */
export type CardState = 'notStarted' | 'inProgress' | 'submitted';

type Props = {
  assessment: Assessment;
  state: CardState;
  onStart: () => void;
  onContinue: () => void;
  onRemind: () => void;
  onLocked: () => void;
};

/** Prototype `.card.cc` on the To do tab. */
export function AssessmentCard({
  assessment: a,
  state,
  onStart,
  onContinue,
  onRemind,
  onLocked,
}: Props) {
  const styles = useStyles();
  const p = useProto();
  const { colors } = useTheme();
  const id = `assess.card.${a.id}`;

  let status;
  if (a.status === 'open') {
    status =
      state === 'inProgress' ? (
        <View style={[styles.blink, { backgroundColor: colors.dangerSoft }]}>
          <View style={[styles.dot, { backgroundColor: colors.danger }]} />
          <Text variant="chip" color="danger">
            In progress
          </Text>
        </View>
      ) : (
        <Tag label="Open now" tone="gr" />
      );
  } else if (a.status === 'upcoming') {
    status = <Tag label="Upcoming" />;
  } else {
    status = <Tag label="Locked" icon={Lock} />;
  }

  let action;
  if (a.status === 'open') {
    action =
      state === 'submitted' ? (
        <PButton
          label="Submitted"
          wide
          icon={Check}
          disabled
          testID={`${id}.submitted`}
        />
      ) : state === 'inProgress' ? (
        <PButton
          label="Continue · timer is running"
          wide
          variant="p"
          onPress={onContinue}
          testID={`${id}.continue`}
        />
      ) : (
        <PButton
          label="Start"
          wide
          variant="p"
          onPress={onStart}
          testID={`${id}.start`}
        />
      );
  } else if (a.status === 'upcoming') {
    action = (
      <PButton
        label="Remind me"
        wide
        onPress={onRemind}
        testID={`${id}.remind`}
      />
    );
  } else {
    action = (
      <PButton
        label={`${a.lockedReason ?? 'Not open yet'} · see Learn`}
        wide
        onPress={onLocked}
        testID={`${id}.locked`}
      />
    );
  }

  return (
    <Card style={[p.card, styles.cc]} testID={id}>
      <View style={p.row}>
        <Tag label={a.kind} tone={a.status === 'open' ? 'or' : 'plain'} />
        <View style={p.sp} />
        {status}
      </View>
      <Text variant="title">{a.title}</Text>
      <View style={styles.dt}>
        <Calendar size={15} color={colors.textPrimary} />
        <Text variant="body" style={p.sp}>
          {a.window}
        </Text>
      </View>
      <View style={styles.meta}>
        {a.meta.map(m => (
          <Tag key={m} label={m} />
        ))}
      </View>
      {action}
    </Card>
  );
}

const useStyles = makeStyles(() => ({
  cc: { gap: 12 },
  dt: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  blink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 22,
    paddingHorizontal: 9,
    borderRadius: 20,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
}));
