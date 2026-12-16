import React from 'react';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  testID?: string;
};

const BOX = 20;

/** Orange rounded checkbox + label ("Keep me logged in"). The whole row toggles. */
export function Checkbox({
  checked,
  onChange,
  label,
  disabled,
  testID,
}: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={() => onChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: !!disabled }}
      accessibilityLabel={label}
      feedback="none"
      style={styles.row}
      testID={testID}
    >
      <View style={[styles.box, checked ? styles.checked : styles.unchecked]}>
        {checked ? (
          <Check size={13} color={colors.onPrimary} strokeWidth={3.2} />
        ) : null}
      </View>
      <Text variant="bodyLarge" color="textBody">
        {label}
      </Text>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.space.md },
  box: {
    width: BOX,
    height: BOX,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: t.colors.primary },
  unchecked: {
    borderWidth: 1.5,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
}));
