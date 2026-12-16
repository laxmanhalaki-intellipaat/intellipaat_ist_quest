import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';

type Props = {
  label: string;
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  /** tapping the chosen one again clears it */
  clearable?: boolean;
  testID?: string;
};

/** A labelled row of choice pills (one can be chosen). */
export function PickChips({
  label,
  options,
  value,
  onChange,
  clearable,
  testID,
}: Props) {
  const styles = useStyles();
  return (
    <View style={styles.wrap} testID={testID}>
      <Text variant="label" color="textBody">
        {label}
      </Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {options.map(o => {
          const on = o.key === value;
          return (
            <Touchable
              key={o.key}
              onPress={() => onChange(on && clearable ? '' : o.key)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={o.label}
              style={[styles.pill, on && styles.on]}
              testID={testID ? `${testID}.${o.key}` : undefined}
            >
              <Text variant="captionStrong" color={on ? 'primaryText' : 'textBody'}>
                {o.label}
              </Text>
            </Touchable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = makeStyles(t => ({
  wrap: { gap: t.space.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    minHeight: 34,
    paddingHorizontal: 13,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: t.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary },
}));
