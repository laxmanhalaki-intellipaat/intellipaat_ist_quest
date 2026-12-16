import React, { useMemo } from 'react';
import { X } from 'lucide-react-native';
import { makeStyles, useTheme } from '@theme';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  onPress: () => void;
  size?: number;
  accessibilityLabel?: string;
  testID?: string;
};

/** Small grey circle with × (sheet and card headers). */
export function CloseButton({
  onPress,
  size = 32,
  accessibilityLabel = 'Close',
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const circle = useMemo(
    () => ({ width: size, height: size, borderRadius: size / 2 }),
    [size],
  );
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.circle, circle]}
      testID={testID}
    >
      <X
        size={Math.round(size * 0.5)}
        color={colors.textPrimary}
        strokeWidth={2.2}
      />
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  circle: {
    backgroundColor: t.colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
