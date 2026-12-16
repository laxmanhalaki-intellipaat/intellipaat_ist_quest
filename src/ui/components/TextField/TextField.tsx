import React, { useState, type ReactNode, type Ref } from 'react';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import {
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { makeStyles, typography, useTheme } from '@theme';
import { Text } from '../../primitives/Text';

export type TextFieldProps = TextInputProps & {
  ref?: Ref<TextInputInstance>;
  label: string;
  required?: boolean;
  /** Muted " (optional)" after the label */
  optional?: boolean;
  /** "0/1000" under the field (needs maxLength) */
  showCount?: boolean;
  error?: string;
  right?: ReactNode;
  /** inside a bottom sheet: keeps the field above the keyboard */
  inSheet?: boolean;
};

// A fixed lineHeight on a single-line TextInput clips descenders (g, p, y, @)
// while typing — use only the font size / family there.
const singleLineFont = {
  fontSize: typography.bodyLarge.fontSize,
  fontFamily: typography.bodyLarge.fontFamily,
};

/** Label (+ *) · bordered input · error text. */
export function TextField({
  label,
  required,
  optional,
  showCount,
  error,
  right,
  inSheet,
  multiline,
  style,
  testID,
  onFocus,
  onBlur,
  ref,
  ...rest
}: TextFieldProps) {
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const { colors } = useTheme();
  const Input = (
    inSheet ? BottomSheetTextInput : TextInput
  ) as typeof TextInput;
  return (
    <View style={styles.field}>
      <Text variant="label" color="textBody">
        {label}
        {required ? ' *' : ''}
        {optional ? (
          <Text variant="bodyLarge" color="textMuted">
            {' (optional)'}
          </Text>
        ) : null}
      </Text>
      <View
        style={[
          styles.box,
          multiline && styles.multiline,
          focused && styles.boxFocused,
          !!error && styles.boxError,
        ]}
      >
        <Input
          ref={ref}
          placeholderTextColor={colors.textMuted}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            multiline ? styles.inputMultiline : styles.inputSingle,
            multiline ? typography.bodyLarge : singleLineFont,
            { color: colors.textPrimary },
            style,
          ]}
          accessibilityLabel={label}
          testID={testID}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {right}
      </View>
      {error || (showCount && rest.maxLength) ? (
        <View style={styles.below}>
          <Text
            variant="body"
            color="danger"
            style={styles.flex}
            testID={error && testID ? `${testID}.error` : undefined}
          >
            {error ?? ''}
          </Text>
          {showCount && rest.maxLength ? (
            <Text
              variant="caption"
              color="textMuted"
              testID={testID ? `${testID}.count` : undefined}
            >
              {`${rest.value?.length ?? 0}/${rest.maxLength}`}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  field: { gap: t.space.sm },
  box: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: t.space.lg,
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  multiline: {
    minHeight: 108,
    alignItems: 'flex-start',
    paddingVertical: t.space.md,
  },
  boxFocused: { borderColor: t.colors.primary },
  below: { flexDirection: 'row', gap: t.space.sm, marginTop: -2 },
  flex: { flex: 1 },
  boxError: { borderColor: t.colors.danger },
  input: { flex: 1 },
  // fill the 48-pt box so the glyphs have the full height
  inputSingle: { alignSelf: 'stretch', paddingVertical: 0 },
  inputMultiline: { paddingVertical: t.space.sm },
}));
