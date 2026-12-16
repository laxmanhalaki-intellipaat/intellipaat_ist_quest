import React from 'react';
import dayjs from 'dayjs';
import { View } from 'react-native';
import { makeStyles, sizes } from '@theme';
import { Text } from '../../primitives/Text';

type Props = { date: string; testID?: string };

/** OCT / 7 / WED tile. */
export function DateBadge({ date, testID }: Props) {
  const styles = useStyles();
  const d = dayjs(date);
  return (
    <View
      style={styles.tile}
      testID={testID}
      accessible
      accessibilityLabel={d.format('dddd, D MMMM')}
    >
      <View style={styles.band}>
        <Text variant="dateLabel" color="onPrimary">
          {d.format('MMM')}
        </Text>
      </View>
      <Text variant="dateNumber" style={styles.day}>
        {d.format('D')}
      </Text>
      <Text variant="dateLabel" color="textSecondary" style={styles.weekday}>
        {d.format('ddd')}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  tile: {
    width: sizes.dateBadge,
    borderRadius: t.radii.sm,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
    alignItems: 'center',
    overflow: 'hidden',
  },
  band: {
    alignSelf: 'stretch',
    height: sizes.dateBadgeBand,
    backgroundColor: t.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: { marginTop: t.space.xs },
  weekday: { marginTop: t.space.xxs, marginBottom: t.space.sm - 1 },
}));
