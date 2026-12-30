import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';

type Props = {
  title: string;
  /** small grey note on the right */
  note?: string;
};

/** Section heading on the page background, above its card ("Level path"). */
export function SectionTitle({ title, note }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Text variant="headline" accessibilityRole="header" style={styles.flex}>
        {title}
      </Text>
      {note ? (
        <Text variant="caption" color="textSecondary">
          {note}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 22,
    marginBottom: 10,
  },
  flex: { flex: 1 },
}));
