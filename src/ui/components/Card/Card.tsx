import React from 'react';
import { View, type ViewProps } from 'react-native';
import { makeStyles } from '@theme';

type Props = ViewProps & {
  /**
   * Clip children to the rounded corners (rows with their own background that run
   * to the card edge). Clipping happens on an inner layer so the card's shadow is
   * NOT cut off — never put overflow:'hidden' on the card itself.
   */
  clip?: boolean;
};

export function Card({ style, clip, children, ...rest }: Props) {
  const styles = useStyles();
  if (!clip) {
    return (
      <View style={[styles.card, style]} {...rest}>
        {children}
      </View>
    );
  }
  return (
    <View style={[styles.card, styles.clipOuter, style]} {...rest}>
      <View style={styles.clipInner}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  card: {
    backgroundColor: t.colors.surface,
    borderRadius: t.radii.lg,
    paddingVertical: t.layout.cardPaddingY,
    paddingHorizontal: t.layout.cardPaddingX,
    ...t.shadows.card,
    // Shadows vanish on dark surfaces — separate cards with a hairline border instead
    ...(t.isDark
      ? { borderWidth: t.layout.hairline, borderColor: t.colors.border }
      : null),
  },
  clipOuter: { paddingVertical: 0, paddingHorizontal: 0 },
  clipInner: { borderRadius: t.radii.lg, overflow: 'hidden' },
}));
