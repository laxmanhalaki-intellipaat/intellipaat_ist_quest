import React, { useState } from 'react';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { Text } from '@ui';
import { P, T } from './proto';

type Props = TextInputProps & {
  label?: string;
  /** "(optional)" after the label, regular weight */
  optional?: boolean;
  /** textarea rows (multiline) */
  rows?: number;
  inSheet?: boolean;
};

/** .field + .inp: label 14/700, 46 min-height input, radius 10, purple focus ring. */
export function PField({
  label,
  optional,
  rows,
  inSheet,
  style,
  ...input
}: Props) {
  const [focused, setFocused] = useState(false);
  const Input = inSheet ? BottomSheetTextInput : TextInput;
  const multiline = !!rows;
  return (
    <View style={styles.field}>
      {label ? (
        <Text style={T.itemTitle}>
          {label}
          {optional ? <Text style={[T.sm, T.mut]}> (optional)</Text> : null}
        </Text>
      ) : null}
      <Input
        accessibilityLabel={label}
        placeholderTextColor={P.muted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...input}
        onFocus={e => {
          setFocused(true);
          input.onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          input.onBlur?.(e);
        }}
        style={[
          styles.inp,
          T.sm,
          multiline && { minHeight: Math.max(46, rows! * 21 + 20) },
          focused && styles.focused,
          style,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6, marginBottom: 14 },
  inp: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: P.line,
    borderRadius: 10,
    backgroundColor: P.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  focused: {
    borderColor: P.pu,
    boxShadow: '0px 0px 0px 3px rgba(108, 97, 201, 0.15)',
  },
});
