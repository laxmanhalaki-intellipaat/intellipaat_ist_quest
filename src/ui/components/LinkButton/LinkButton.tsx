import React from 'react';
import { ChevronRight } from 'lucide-react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  label: string;
  onPress?: () => void;
  color?: ColorToken;
  chevron?: boolean;
  testID?: string;
};

/**
 * Text link with a small chevron: "View all ›", "See all subjects ›".
 * Sizes to its content; the parent decides where it sits (e.g. a card footer
 * with alignItems: 'center' centres it).
 */
export function LinkButton({
  label,
  onPress,
  color = 'textLink',
  chevron = true,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="link"
      style={styles.row}
      testID={testID}
    >
      <Text variant="bodyStrong" color={color}>
        {label}
      </Text>
      {chevron && (
        <ChevronRight size={14} color={colors[color]} strokeWidth={2.4} />
      )}
    </Touchable>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
}));
