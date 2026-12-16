import React, { type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, sizes } from '@theme';
import { Text } from '../../primitives/Text';
import { IconButton } from '../IconButton';

type Props = {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  /** no bottom padding — when tabs sit directly underneath (Subject detail) */
  flush?: boolean;
  testID?: string;
};

/** [‹]  Title ……………………… [right] — stack screen header (pass inside <Screen header>). */
export function HeaderBar({
  title,
  onBack,
  right,
  flush,
  testID = 'headerBar',
}: Props) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !flush && styles.padded]} testID={testID}>
      {onBack && (
        <IconButton
          icon={ChevronLeft}
          size={sizes.headerButton}
          onPress={onBack}
          accessibilityLabel="Go back"
          testID={`${testID}.back`}
        />
      )}
      <Text
        variant="cardTitle"
        accessibilityRole="header"
        numberOfLines={1}
        style={styles.title}
      >
        {title}
      </Text>
      {right}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.md + 2,
    paddingHorizontal: t.layout.screenPaddingX,
    paddingTop: t.space.xs,
  },
  padded: { paddingBottom: t.space.md },
  title: { flex: 1 },
}));
