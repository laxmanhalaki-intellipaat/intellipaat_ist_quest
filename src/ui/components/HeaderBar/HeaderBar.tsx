import React, { type ReactNode } from 'react';
import { ArrowLeft, ChevronLeft } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, sizes, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';
import { IconButton } from '../IconButton';

type Props = {
  title: string;
  onBack?: () => void;
  right?: ReactNode;
  /** no bottom padding — when tabs sit directly underneath (Subject detail) */
  flush?: boolean;
  /** page: ← arrow and a large title (Account, My profile, My mentor, Task) */
  variant?: 'default' | 'page';
  testID?: string;
};

/** [‹]  Title ……………………… [right] — stack screen header (pass inside <Screen header>). */
export function HeaderBar({
  title,
  onBack,
  right,
  flush,
  variant = 'default',
  testID = 'headerBar',
}: Props) {
  const page = variant === 'page';
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={[styles.row, !flush && styles.padded]} testID={testID}>
      {onBack && page ? (
        <Touchable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={10}
          style={styles.arrow}
          testID={`${testID}.back`}
        >
          <ArrowLeft size={24} color={colors.textPrimary} />
        </Touchable>
      ) : null}
      {onBack && !page && (
        <IconButton
          icon={ChevronLeft}
          size={sizes.headerButton}
          onPress={onBack}
          accessibilityLabel="Go back"
          testID={`${testID}.back`}
        />
      )}
      <Text
        variant={page ? 'title' : 'cardTitle'}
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
  arrow: { width: 32, height: 40, justifyContent: 'center' },
  title: { flex: 1 },
}));
