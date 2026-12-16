import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Avatar, Button, Card, Text } from '@ui';
import type { AccountSummary } from '../../models/account.types';

type Props = { student: AccountSummary['student']; onPress: () => void };

/** (AM) Aarav Mehta · B.Tech CSE · Section A · Sem 3 ……… [View] */
export function ProfileHeader({ student: s, onPress }: Props) {
  const styles = useStyles();
  return (
    <Card style={styles.card} testID="account.profileCard">
      <Avatar name={s.fullName} initials={s.initials} size={56} />
      <View style={styles.flex}>
        <Text variant="title" numberOfLines={1}>
          {s.fullName}
        </Text>
        {s.detail ? (
          <Text variant="body" color="textSecondary" numberOfLines={1}>
            {s.detail}
          </Text>
        ) : null}
      </View>
      <Button
        label="View"
        variant="outline"
        size="sm"
        onPress={onPress}
        accessibilityLabel="View my profile"
        testID="account.profile"
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  card: { flexDirection: 'row', alignItems: 'center', gap: t.space.lg },
  flex: { flex: 1, gap: 2 },
}));
