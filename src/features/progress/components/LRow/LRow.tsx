import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';
import { useProto } from '../proto';

type Props = {
  title: string;
  subtitle: string;
  right?: ReactNode;
  divider?: boolean;
  testID?: string;
};

/** Prototype `.lrow` (its `.ico` is hidden in the final skin): bold 14 title, 13 muted line, right slot. */
export function LRow({ title, subtitle, right, divider, testID }: Props) {
  const styles = useStyles();
  const p = useProto();
  return (
    <View style={[styles.row, divider && p.divider]} testID={testID}>
      <View style={p.sp}>
        <Text variant="cardTitle">{title}</Text>
        <Text variant="caption" color="textSecondary">
          {subtitle}
        </Text>
      </View>
      {right ? <View>{right}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
}));
