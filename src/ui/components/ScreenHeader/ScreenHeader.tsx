import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { space } from '@theme';
import { Text } from '../../primitives/Text';

type Props = { title: string; right?: ReactNode };

export function ScreenHeader({ title, right }: Props) {
  return (
    <View style={styles.row}>
      <Text variant="display" accessibilityRole="header">
        {title}
      </Text>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space.md,
  },
});
