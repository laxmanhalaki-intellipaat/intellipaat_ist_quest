import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';

type Props = { title: string; right?: ReactNode };

/** Prototype `.sec` with an h3: 16 / 500 title, right slot, 14 below. */
export function CardHead({ title, right }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.sec}>
      <Text variant="cardTitle" accessibilityRole="header" style={styles.flex}>
        {title}
      </Text>
      {right}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  sec: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  flex: { flex: 1 },
}));
