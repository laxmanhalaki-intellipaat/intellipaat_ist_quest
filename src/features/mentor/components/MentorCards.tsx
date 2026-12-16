import React from 'react';
import { MessageSquare } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@ui';
import type { MentorOverview } from '../models/mentor.types';
import { ProtoAvatar, S, T } from './proto';

/** Mentor card (avatar · name · reply note), then a full-width "Ask a question". */
export function MentorHead({
  mentor,
  onAsk,
}: {
  mentor: MentorOverview['mentor'];
  onAsk: () => void;
}) {
  return (
    <View style={styles.wrap}>
      <Card style={styles.card} testID="mentor.card">
        <ProtoAvatar initials={mentor.initials} size={56} />
        <View style={S.flex}>
          <Text style={T.h1} accessibilityRole="header">
            {mentor.name}
          </Text>
          <Text style={[T.sm, T.mut]}>{mentor.replyNote}</Text>
        </View>
      </Card>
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
  wrap: { gap: 14 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
