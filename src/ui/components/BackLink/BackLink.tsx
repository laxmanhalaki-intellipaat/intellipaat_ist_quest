import React from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  /** Name of the previous screen: "Account" */
  label: string;
  onPress: () => void;
  testID?: string;
};

/** "‹ Account" — orange chevron + previous screen name, above a display title. */
export function BackLink({ label, onPress, testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Back to ${label}`}
      style={styles.back}
      testID={testID}
    >
      <ChevronLeft size={20} color={colors.primary} strokeWidth={2.4} />
      <Text variant="bodyLarge" color="textBody">
        {label}
      </Text>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: t.space.xs,
  },
}));
