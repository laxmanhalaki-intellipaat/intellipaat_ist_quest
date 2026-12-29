import React from 'react';
import { View } from 'react-native';
import { openExternal } from '@services/links/openLink';
import { makeStyles } from '@theme';
import { Button, Card, Chip, Text, toast } from '@ui';
import type {
  ItemTone,
  MentorMeeting,
  MentorMilestone,
} from '../models/mentor.types';

/** Bold lead, muted detail on the same line, then the status (or an action). */
function Item({
  lead,
  detail,
  status,
  tone,
  first,
  action,
  testID,
}: {
  lead: string;
  detail: string;
  status: string;
  tone: ItemTone;
  first: boolean;
  action?: React.ReactNode;
  testID: string;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.item, !first && styles.divider]} testID={testID}>
      <Text variant="body" color="textSecondary">
        <Text variant="bodyStrong" color="textPrimary">
          {lead}
        </Text>
        {` · ${detail}`}
      </Text>
      {action ?? <Chip label={status} tone={tone} style={styles.start} />}
    </View>
  );
}

/** Meetings with mentors; one that can be joined shows "Join". */
export function MeetingsCard({ meetings }: { meetings: MentorMeeting[] }) {
  const styles = useStyles();
  const join = async (url: string) => {
    if (!(await openExternal(url))) toast.error("Couldn't open the meeting.");
  };
  return (
    <Card testID="mentor.meetings">
      <Text variant="title" accessibilityRole="header">
        Meetings
      </Text>
      {meetings.map((m, i) => (
        <Item
          key={m.id}
          lead={m.when}
          detail={m.detail}
          status={m.status}
          tone={m.tone}
          first={i === 0}
          testID={`mentor.meeting.${m.id}`}
          action={
            m.joinUrl ? (
              <Button
                label="Join"
                variant="secondary"
                size="sm"
                onPress={() => join(m.joinUrl!)}
                style={styles.start}
                testID={`mentor.meeting.${m.id}.join`}
              />
            ) : undefined
          }
        />
      ))}
    </Card>
  );
}

/** Milestones of the student's programs. */
export function MilestonesCard({
  milestones,
}: {
  milestones: MentorMilestone[];
}) {
  return (
    <Card testID="mentor.milestones">
      <Text variant="title" accessibilityRole="header">
        Milestones
      </Text>
      {milestones.map((m, i) => (
        <Item
          key={m.id}
          lead={m.title}
          detail={m.detail}
          status={m.status}
          tone={m.tone}
          first={i === 0}
          testID={`mentor.milestone.${m.id}`}
        />
      ))}
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  item: { paddingVertical: 14, gap: 8 },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.border },
  start: { alignSelf: 'flex-start' },
}));
