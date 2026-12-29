import React, { type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@ui';
import { T } from './proto';

/** `<a class="btn g sm">← Programs</a>` back button above a page head. */
export function BackButton({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Button
      label={label}
      icon={ArrowLeft}
      variant="outline"
      size="sm"
      onPress={onPress}
      style={styles.back}
      accessibilityLabel={label === 'Back' ? label : `Back to ${label}`}
      testID={testID}
    />
  );
}

/**
 * head(): .hd — h1 + muted intro on the left, optional content on the right
 * (top-aligned, e.g. "How it works"). zIndex so a dropdown on the right can
 * float over the content below.
 */
export function PageHead({
  title,
  intro,
  right,
}: {
  title: string;
  intro?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.hd}>
      <View style={styles.left}>
        <Text style={T.h1} accessibilityRole="header">
          {title}
        </Text>
        {intro ? (
          <Text style={[T.sm, T.mut, styles.intro]}>{intro}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'flex-start' },
  hd: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    marginBottom: 22,
    zIndex: 10,
  },
  left: { flex: 1 },
  intro: { marginTop: 6 },
});
