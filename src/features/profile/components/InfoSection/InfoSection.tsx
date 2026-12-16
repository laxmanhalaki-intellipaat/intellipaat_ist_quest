import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Card, Text } from '@ui';

type Row = { label: string; value: string };

type Props = { title: string; rows: Row[]; testID?: string };

/** Section title over a card of "Label ……… value" rows with hairlines. */
export function InfoSection({ title, rows, testID }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.section} testID={testID}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      <Card>
        {rows.map((r, i) => (
          <View
            key={r.label}
            style={[styles.row, i > 0 && styles.divider]}
            accessible
            accessibilityLabel={`${r.label}: ${r.value}`}
          >
            <Text variant="body" color="textSecondary" style={styles.label}>
              {r.label}
            </Text>
            <Text variant="bodyLarge" style={styles.value} selectable>
              {r.value}
            </Text>
          </View>
        ))}
      </Card>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  section: { gap: t.space.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    paddingVertical: t.space.lg,
  },
  divider: { borderTopWidth: 1, borderTopColor: t.colors.divider },
  label: { width: '36%' },
  value: { flex: 1 },
}));
