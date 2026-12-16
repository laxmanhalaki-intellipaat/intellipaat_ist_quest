import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, sizes } from '@theme';
import { Text } from '../../primitives/Text';

type Props = {
  count: number;
  max?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/** Red count bubble (Campus tab "3"). Renders nothing for 0. */
export function Badge({ count, max = 99, style, testID }: Props) {
  const styles = useStyles();
  if (count <= 0) return null;
  const label = count > max ? `${max}+` : String(count);
  return (
    <View
      style={[styles.badge, style]}
      testID={testID}
      accessibilityLabel={`${count} unread`}
    >
      <Text variant="badge" color="onPrimary">
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  badge: {
    minWidth: sizes.badgeMin,
    height: sizes.badgeMin,
    paddingHorizontal: 4,
    borderRadius: t.radii.pill,
    backgroundColor: t.colors.badge,
    borderWidth: 2,
    borderColor: t.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
