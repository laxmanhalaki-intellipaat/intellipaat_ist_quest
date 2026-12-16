import React from 'react';
import { ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme, type ColorToken } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

/** dot: filled colour dot · ring: outlined circle (e.g. "My events") · none */
export type FilterChip<K extends string = string> = {
  key: K;
  label: string;
  /** a theme token, or a hex (e.g. a subject's palette colour) */
  marker?: { kind: 'dot' | 'ring'; color: ColorToken | `#${string}` };
};

type Props<K extends string> = {
  chips: FilterChip<K>[];
  active: K;
  onChange: (key: K) => void;
  /** e.g. negative margins to bleed to a card edge */
  style?: StyleProp<ViewStyle>;
  contentInset?: number;
  /** selected fill: dark (Calendar) or brand purple (XP History) */
  tone?: 'dark' | 'secondary';
  /** sm 30 pt · md 36 pt */
  size?: 'sm' | 'md';
  testID?: string;
};

/** Horizontally scrollable single-select chips; the active one is filled dark. */
export function FilterChips<K extends string>({
  chips,
  active,
  onChange,
  style,
  contentInset = 0,
  tone = 'dark',
  size = 'sm',
  testID = 'filters',
}: Props<K>) {
  const styles = useStyles();
  const { colors } = useTheme();
  const markerColor = (c: ColorToken | `#${string}`) =>
    c.startsWith('#') ? c : colors[c as ColorToken];
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      contentContainerStyle={[styles.row, { paddingHorizontal: contentInset }]}
      testID={testID}
    >
      {chips.map(chip => {
        const selected = chip.key === active;
        return (
          <Touchable
            key={chip.key}
            onPress={() => onChange(chip.key)}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`Show ${chip.label}`}
            style={[
              styles.chip,
              size === 'md' && styles.md,
              selected
                ? tone === 'secondary'
                  ? styles.selectedSecondary
                  : styles.selected
                : styles.idle,
            ]}
            testID={`${testID}.${chip.key}`}
          >
            {chip.marker && (
              <View
                style={[
                  styles.marker,
                  chip.marker.kind === 'dot'
                    ? { backgroundColor: markerColor(chip.marker.color) }
                    : [
                        styles.ring,
                        { borderColor: markerColor(chip.marker.color) },
                      ],
                ]}
              />
            )}
            <Text
              variant="label"
              color={
                selected
                  ? tone === 'secondary'
                    ? 'onSecondary'
                    : 'textInverse'
                  : 'textPrimary'
              }
            >
              {chip.label}
            </Text>
          </Touchable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  row: { gap: t.space.sm },
  chip: {
    height: 30,
    paddingHorizontal: t.space.md,
    borderRadius: t.radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
  },
  idle: {
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
  selected: { backgroundColor: t.colors.textPrimary },
  selectedSecondary: { backgroundColor: t.colors.secondary },
  md: { height: 36, paddingHorizontal: t.space.lg },
  marker: { width: 9, height: 9, borderRadius: 4.5 },
  ring: { borderWidth: 1.5 },
}));
