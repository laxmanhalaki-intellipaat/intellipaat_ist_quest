import React from 'react';
import { Gift } from 'lucide-react-native';
import { View } from 'react-native';
import { openWebApp } from '@services/links/webApp';
import { makeStyles, useTheme } from '@theme';
import { Button, Card, Text } from '@ui';
import { webLearnUrl } from '../../api/learnPath.api';
import type { LpHome } from '../../models/learnPath.types';

/** A comeback bonus is waiting (claimed on the web). */
export function ComebackCard({
  comeback,
}: {
  comeback: NonNullable<LpHome['comeback']>;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Card style={styles.comeback} testID="learn.comeback">
      <Gift size={20} color={colors.success} />
      <View style={styles.flex}>
        <Text variant="bodyStrong">
          {comeback.xp
            ? `Welcome back! A comeback bonus of ${comeback.xp} XP is waiting.`
            : 'Welcome back! A comeback bonus is waiting.'}
        </Text>
        <Text variant="caption" color="textSecondary">
          Claim it on the IST website.
        </Text>
      </View>
      <Button
        label="Open"
        size="sm"
        variant="outline"
        onPress={() => openWebApp(webLearnUrl())}
        testID="learn.comeback.open"
      />
    </Card>
  );
}

const useStyles = makeStyles(t => ({
  flex: { flex: 1 },
  comeback: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    borderLeftWidth: 3,
    borderLeftColor: t.colors.success,
  },
}));
