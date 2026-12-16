import React from 'react';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@ui';
import type { MentorOverview } from '../models/mentor.types';
import { ProtoAvatar, S, T } from './proto';

/** .mhead: avatar 52 · name + reply note · "Ask a question" on the right. */
export function MentorHead({
  mentor,
  onAsk,
}: {
  mentor: MentorOverview['mentor'];
  onAsk: () => void;
}) {
  return (
    <View style={styles.mhead} testID="mentor.card">
      <ProtoAvatar initials={mentor.initials} size={52} />
      <View style={S.flex}>
        <Text style={T.h1} accessibilityRole="header">
          {mentor.name}
        </Text>
        <Text style={[T.sm, T.mut]}>{mentor.replyNote}</Text>
      </View>
      <Button
        label="Ask a question"
        icon={MessageSquare}
        onPress={onAsk}
        testID="mentor.ask"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  mhead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 22,
  },
});
