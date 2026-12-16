import React from 'react';
import { ChevronRight } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Avatar, Card, Text, Touchable } from '@ui';
import type { AccountSummary } from '../../models/account.types';

type Props = { student: AccountSummary['student']; onPress: () => void };

/** (AS) Aarav Sharma · B.Tech AI & ML · IST Chennai · Roll no. … › */
export function ProfileHeader({ student: s, onPress }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card clip>
      <Touchable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${s.fullName}, ${s.program}, ${s.campus}, roll number ${s.rollNo}. Open profile`}
        style={styles.row}
        testID="account.profile"
      >
        <Avatar name={s.fullName} initials={s.initials} size={60} />
        <View style={styles.flex}>
          <Text variant="title" numberOfLines={1}>
            {s.fullName}
          </Text>
          <Text variant="bodyLarge" color="textBody" numberOfLines={1}>
            {s.program} · {s.campus}
          </Text>
          <Text variant="body" color="textBody" style={styles.roll}>
            Roll no. {s.rollNo}
          </Text>
        </View>
        <ChevronRight size={20} color={colors.textMuted} />
      </Touchable>
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.lg,
    paddingHorizontal: t.layout.cardPaddingX,
    paddingVertical: t.layout.cardPaddingY,
  },
  flex: { flex: 1 },
  roll: { marginTop: t.space.sm },
}));
