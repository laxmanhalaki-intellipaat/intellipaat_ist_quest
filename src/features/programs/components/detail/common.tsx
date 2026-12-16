import React, { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { errorCode, getErrorMessage } from '@services/api';
import { Text, Touchable } from '@ui';
import { P, S, T } from '../proto';

/** .card.pad with an h3 title row (optional tag / button on the right). */
export function SectionCard({
  title,
  right,
  children,
  testID,
}: {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  testID?: string;
}) {
  return (
    <View style={[S.card, S.pad]} testID={testID}>
      <View style={S.sec}>
        <Text style={[T.h3, S.flex]}>{title}</Text>
        {right}
      </View>
      {children}
    </View>
  );
}

/** Red line under a form (or a field). */
export function ErrorLine({
  text,
  testID,
}: {
  text: string | null | undefined;
  testID?: string;
}) {
  if (!text) return null;
  return (
    <Text style={[T.xs, styles.err]} accessibilityRole="alert" testID={testID}>
      {text}
    </Text>
  );
}

/**
 * Prototype `.btn.t.sm`: purple text, no box, 32 tall. @ui Button has no
 * text-only variant, so it stays local.
 */
export function TextButton({
  label,
  onPress,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      style={styles.textButton}
      testID={testID}
    >
      <Text variant="label" color="secondary">
        {label}
      </Text>
    </Touchable>
  );
}

/** The student-facing text of an API error: our copy for known codes, else the server's message. */
export function errorText(e: unknown, copy: Record<string, string> = {}) {
  const code = errorCode(e);
  return (code && copy[code]) || getErrorMessage(e);
}

const styles = StyleSheet.create({
  err: { color: P.rd, marginTop: -6, marginBottom: 10 },
  textButton: {
    height: 32,
    paddingHorizontal: 8,
    borderRadius: 8,
    justifyContent: 'center',
  },
});
