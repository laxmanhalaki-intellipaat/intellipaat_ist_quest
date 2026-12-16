import React from 'react';
import { Check, MessageSquare } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text, Touchable } from '@ui';
import type { MentorNote } from '../../models/today.types';
import { Tag } from '../Tag';

type Props = { note: MentorNote; onReply: () => void; onMarkRead: () => void };

export function MentorNoteCard({ note, onReply, onMarkRead }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card testID="today.mentorNote">
      <View style={styles.sec}>
        <Text variant="headline" accessibilityRole="header" style={styles.flex}>
          Mentor note
        </Text>
        <Tag label={note.topic} />
      </View>
      <View style={styles.row}>
        <View style={styles.av}>
          <Text variant="avatar">{note.mentorInitials}</Text>
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong">
            {note.mentorName}{' '}
            <Text variant="body" color="textSecondary">
              · your mentor · {note.ago}
            </Text>
          </Text>
          <Text variant="body" style={styles.text}>
            {note.text}
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <Button
          label="Reply"
          icon={MessageSquare}
          variant="outline"
          size="sm"
          onPress={onReply}
          testID="today.mentorNote.reply"
        />
        {note.read ? (
          <View style={styles.read} testID="today.mentorNote.read">
            <Check size={14} color={colors.success} strokeWidth={2.4} />
            <Text variant="label" color="success">
              Read
            </Text>
          </View>
        ) : (
          // prototype .btn.t.sm: purple text, no border
          <Touchable
            onPress={onMarkRead}
            accessibilityRole="button"
            style={styles.textBtn}
            testID="today.mentorNote.markRead"
          >
            <Text variant="label" color="secondary">
              Mark as read
            </Text>
          </Touchable>
        )}
      </View>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  flex: { flex: 1 },
  // .av: 40 soft disc, 1px line border, 14 / 700 initials
  av: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: t.colors.border,
  },
  text: { marginTop: 6 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: t.space.lg,
  },
  textBtn: {
    height: 32,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  read: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.xs,
    height: 32,
    paddingHorizontal: 14,
  },
}));
