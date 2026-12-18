import React from 'react';
import { Calendar, Check } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Chip, ProgressBar, Text } from '@ui';
import type { Contest } from '../models/compete.types';
import { capacityRatio, isFull, withRegistration } from '../utils/compete';
import { tagStyle } from './tagStyle';

type Props = {
  contest: Contest;
  registered: boolean;
  /** registered in this session (adds one to the seats taken) */
  registeredNow: boolean;
  waitlisted: boolean;
  reminded: boolean;
  onRegister: () => void;
  onWaitlist: () => void;
  onRemind: () => void;
};

/**
 * "Open for registration" card (prototype `.card.cc`): tag row, title, format,
 * date, seats bar ("412 / 600") or note, one full-width action.
 */
export function ContestCard({
  contest: c,
  registered,
  registeredNow,
  waitlisted,
  reminded,
  onRegister,
  onWaitlist,
  onRemind,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const cap = withRegistration(c.capacity, registeredNow);
  const full = isFull(cap) && !registered && !c.closed;
  const id = `compete.contest.${c.id}`;

  let action;
  if (registered) {
    action = (
      <Button
        label={reminded ? 'Reminder set' : 'Add reminder'}
        icon={Calendar}
        variant="outline"
        disabled={reminded}
        onPress={onRemind}
        testID={`${id}.remind`}
      />
    );
  } else if (c.closed) {
    action = (
      <Button
        label="Registration closed"
        variant="outline"
        disabled
        onPress={() => {}}
        testID={`${id}.closed`}
      />
    );
  } else if (c.opensLater) {
    action = (
      <Button
        label={reminded ? 'Reminder set' : 'Remind me'}
        variant="outline"
        disabled={reminded}
        onPress={onRemind}
        testID={`${id}.remind`}
      />
    );
  } else if (full) {
    action = (
      <Button
        label={waitlisted ? 'Leave waitlist' : 'Join waitlist'}
        variant="outline"
        onPress={onWaitlist}
        testID={`${id}.waitlist`}
      />
    );
  } else {
    action = (
      <Button
        label="Register · takes 1 min"
        variant="primaryOutline"
        onPress={onRegister}
        testID={`${id}.register`}
      />
    );
  }

  return (
    <Card style={styles.card} testID={id}>
      <View style={styles.tags}>
        <Chip
          label={c.kind === 'hackathon' ? 'Hackathon' : 'Contest'}
          style={tagStyle}
        />
        <View style={styles.flex} />
        {registered ? (
          <Chip
            label="Registered"
            icon={Check}
            tone="success"
            style={tagStyle}
            testID={`${id}.registered`}
          />
        ) : waitlisted ? (
          <Chip
            label="Waitlist #4"
            tone="warning"
            style={tagStyle}
            testID={`${id}.waitlisted`}
          />
        ) : null}
      </View>
      <Text variant="title">{c.title}</Text>
      <Text variant="body" color="textSecondary">
        {c.format}
      </Text>
      <View style={styles.when}>
        <Calendar size={15} color={colors.textPrimary} strokeWidth={2} />
        <Text variant="body" style={styles.flex}>
          {c.when}
        </Text>
      </View>
      {cap ? (
        <View>
          <View style={styles.capRow} testID={`${id}.capacity`}>
            <Text variant="caption" color="textSecondary" style={styles.flex}>
              {c.note}
            </Text>
            <Text
              variant="caption"
              color="textSecondary"
              accessibilityLabel={`${cap.taken} of ${cap.total} places taken`}
            >
              {`${cap.taken} / ${cap.total}`}
            </Text>
          </View>
          <ProgressBar
            value={capacityRatio(cap)}
            tone={full ? 'primary' : 'secondary'}
            width="100%"
            height={10}
          />
        </View>
      ) : (
        <Text variant="caption" color="textSecondary">
          {c.note}
        </Text>
      )}
      {action}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  // prototype .card.cc: 12 gap (padding is the shared card padding)
  card: { gap: t.space.md },
  tags: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  when: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  capRow: { flexDirection: 'row', gap: 10, marginBottom: t.space.xs },
  flex: { flex: 1 },
}));
