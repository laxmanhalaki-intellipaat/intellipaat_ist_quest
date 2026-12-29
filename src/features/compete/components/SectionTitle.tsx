import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '@ui';

type Props = {
  title: string;
  /** directly under the tabs / page top: no space above */
  first?: boolean;
  /** small grey note on the right */
  note?: string;
};

/** Section heading on the page background, above its card ("Happening now"). */
export function SectionTitle({ title, first, note }: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !first && styles.spaced]}>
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
    marginBottom: 10,
  },
  spaced: { marginTop: 22 },
  flex: { flex: 1 },
}));
