import React from 'react';
import { Check } from 'lucide-react-native';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '@theme';
import { Text, Touchable } from '@ui';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

/**
 * Prototype `.chk`: 20 pt purple (accent-color) box, 12 gap, 15 / 22.5 label,
 * 24 high row. (@ui Checkbox is orange with a 6 radius and a grey label.)
 */
export function PCheck({ checked, onChange, label, style, testID }: Props) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <Touchable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      feedback="none"
      style={[styles.row, style]}
      testID={testID}
    >
      <View style={[styles.box, checked ? styles.on : styles.off]}>
        {checked ? (
          <Check size={14} color={colors.onSecondary} strokeWidth={3} />
        ) : null}
      </View>
      <Text variant="bodyLarge" style={styles.label}>
        {label}
      </Text>
    </Touchable>
  );
}

const useStyles = makeStyles(t => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 1,
  },
  box: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: t.colors.secondary },
  off: {
    borderWidth: 1.5,
    borderColor: t.colors.borderStrong,
    backgroundColor: t.colors.surface,
  },
  label: { flexShrink: 1 },
}));
