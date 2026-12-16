import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Chip, Text, Touchable } from '@ui';
import type { MentorThread } from '../models/mentor.types';
import { THREAD_STATUS } from '../utils/threadStatus';

export type ThreadTab = 'tasks' | 'questions';

const PILL_TONE = {
  or: 'primary',
  pu: 'secondary',
  rd: 'danger',
  gr: 'success',
  am: 'warning',
} as const;

/** .dleft .dtabs: underline tabs "Tasks 4" / "Questions 1" across the card top. */
export function ThreadTabs({
  active,
  counts,
  onChange,
}: {
  active: ThreadTab;
  counts: { tasks: number; questions: number };
  onChange: (t: ThreadTab) => void;
}) {
  const styles = useStyles();
  const tabs: [ThreadTab, string, number][] = [
    ['tasks', 'Tasks', counts.tasks],
    ['questions', 'Questions', counts.questions],
  ];
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      {tabs.map(([key, label, count]) => {
        const on = key === active;
        return (
          <Touchable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            feedback="none"
            style={[styles.tab, on && styles.tabOn]}
            testID={`mentor.tabs.${key}`}
          >
            <Text
              variant="cardTitle"
              color={on ? 'textPrimary' : 'textSecondary'}
            >
              {label}{' '}
              <Text variant="cardTitle" color="textSecondary">
                {count}
              </Text>
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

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

const useStyles = makeStyles(t => ({
  tabs: {
    flexDirection: 'row',
    gap: 24,
    paddingTop: 4,
    paddingHorizontal: t.layout.cardPaddingX,
    borderBottomWidth: t.layout.hairline,
    borderBottomColor: t.colors.divider,
  },
  tab: {
    minHeight: 50,
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    marginBottom: -1,
  },
  tabOn: { borderBottomColor: t.colors.primary },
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
