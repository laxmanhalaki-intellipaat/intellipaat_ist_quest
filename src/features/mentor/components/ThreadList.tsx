import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Chip, Text, Touchable } from '@ui';
import type { FacultyAssignment, MentorThread } from '../models/mentor.types';
import { THREAD_STATUS } from '../utils/threadStatus';

export type ThreadTab = 'tasks' | 'questions' | 'faculty';

const PILL_TONE = {
  or: 'primary',
  pu: 'secondary',
  rd: 'danger',
  gr: 'success',
  am: 'warning',
} as const;

/** .drow: title + due (or when), status pill or "New reply" on the right. */
export function ThreadRow({
  thread: t,
  onPress,
}: {
  thread: MentorThread;
  onPress: () => void;
}) {
  const styles = useStyles();
  const status = THREAD_STATUS[t.status];
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={`${t.title}, ${
        t.unread ? 'new reply' : status.label
      }`}
      style={styles.row}
      testID={`mentor.thread.${t.id}`}
    >
      <View style={styles.flex}>
        <Text variant="cardTitle" numberOfLines={1}>
          {t.title}
        </Text>
        <Text
          variant="caption"
          color="textSecondary"
          numberOfLines={1}
          style={styles.sub}
        >
          {t.due ?? t.updated}
        </Text>
      </View>
      {t.unread ? (
        <View style={styles.dnr} testID={`mentor.thread.${t.id}.unread`}>
          <View style={styles.udot} />
          <Text variant="chip" color="primary">
            New reply
          </Text>
        </View>
      ) : (
        <Chip
          label={status.label}
          tone={PILL_TONE[status.color]}
          style={styles.pill}
          testID={`mentor.thread.${t.id}.status`}
        />
      )}
    </Touchable>
  );
}

/** From faculty: a set of problems, how many are solved, Open / Completed. */
export function AssignmentRow({
  assignment: a,
  onPress,
}: {
  assignment: FacultyAssignment;
  onPress: () => void;
}) {
  const styles = useStyles();
  const status = a.done ? 'Completed' : 'Open';
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={`${a.title}, ${a.detail}, ${status}`}
      style={styles.row}
      testID={`mentor.assignment.${a.id}`}
    >
      <View style={styles.flex}>
        <Text variant="cardTitle">{a.title}</Text>
        <Text variant="caption" color="textSecondary" style={styles.sub}>
          {a.detail}
        </Text>
      </View>
      <Chip
        label={status}
        tone={a.done ? 'success' : 'primary'}
        style={styles.pill}
      />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  // .drow: 14 tall padding, inset by the card padding
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: t.layout.cardPaddingX,
  },
  sub: { marginTop: 4 },
  dnr: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  udot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: t.colors.primary,
  },
  // .dpill: 22 tall, 9 side padding
  pill: { height: 22, paddingHorizontal: 9, alignSelf: 'center' },
  flex: { flex: 1 },
}));
