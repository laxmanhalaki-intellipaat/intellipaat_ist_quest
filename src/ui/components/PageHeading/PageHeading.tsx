import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';

type Props = {
  title: string;
  /** one-line explanation under the title (the prototype's page intro) */
  intro?: string;
  /** action on the right / below: "Find my level", "Open Passport" … */
  right?: ReactNode;
  testID?: string;
};

/**
 * Page title + plain-words intro at the top of a tab page (prototype `.hd`):
 * one row, bottom-aligned, wrapping; the action sits at the bottom right, or
 * drops below the intro when there's no room.
 */
export function PageHeading({ title, intro, right, testID }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.box} testID={testID}>
      <View style={styles.text}>
        <Text variant="display" accessibilityRole="header">
          {title}
        </Text>
        {intro ? (
          <Text variant="body" color="textSecondary">
            {intro}
          </Text>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  box: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: 14,
  },
  text: { flexGrow: 1, flexShrink: 1, minWidth: 220, gap: 6 },
  right: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: t.space.sm,
    marginLeft: 'auto',
  },
}));
