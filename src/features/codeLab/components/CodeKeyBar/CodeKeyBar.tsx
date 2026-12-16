import React from 'react';
import { ScrollView } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';

export const CODE_KEYS = ['Tab', '(', ')', ':', '[', ']', '"', '='] as const;

/** Quick keys above the keyboard: Tab ( ) : [ ] " = */
export function CodeKeyBar({ onKey }: { onKey: (key: string) => void }) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      style={styles.bar}
      contentContainerStyle={styles.row}
      testID="codelab.keys"
    >
      {CODE_KEYS.map(k => (
        <Touchable
          key={k}
          onPress={() => onKey(k)}
          accessibilityRole="button"
          accessibilityLabel={k === 'Tab' ? 'Insert indent' : `Insert ${k}`}
          style={styles.key}
          testID={`codelab.key.${k}`}
        >
          <Text
            variant={k === 'Tab' ? 'label' : 'codeSmall'}
            color="textPrimary"
          >
            {k}
          </Text>
        </Touchable>
      ))}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  bar: {
    flexGrow: 0,
    backgroundColor: t.colors.surface,
    borderTopWidth: 1,
    borderTopColor: t.colors.border,
  },
  row: {
    gap: t.space.sm,
    paddingHorizontal: t.space.md,
    paddingVertical: t.space.sm,
  },
  key: {
    minWidth: 34,
    height: 34,
    paddingHorizontal: t.space.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: t.radii.md,
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
}));
