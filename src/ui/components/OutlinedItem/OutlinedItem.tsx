import React, { type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  children: ReactNode;
  left?: ReactNode;
  onPress?: () => void;
  chevron?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
};

/** Bordered row inside a card (event items). */
export function OutlinedItem({
  children,
  left,
  onPress,
  chevron = !!onPress,
  style,
  accessibilityLabel,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  const content = (
    <>
      {left}
      <View style={styles.body}>{children}</View>
      {chevron && <ChevronRight size={18} color={colors.textSecondary} />}
    </>
  );
  if (!onPress) {
    return (
      <View style={[styles.item, style]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Touchable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[styles.item, style]}
      testID={testID}
    >
      {content}
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md,
    padding: t.space.md,
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  body: { flex: 1 },
}));
