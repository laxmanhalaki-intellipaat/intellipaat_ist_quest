import React from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type Segment<K extends string = string> = { key: K; label: string };

type Props<K extends string> = {
  segments: Segment<K>[];
  active: K;
  onChange: (key: K) => void;
  /** stretch to the container: equal-width, taller segments (Weekly | Overall) */
  fullWidth?: boolean;
  testID?: string;
};

/** Grey track with a raised white thumb: Month | Week | Day */
export function SegmentedControl<K extends string>({
  segments,
  active,
  onChange,
  fullWidth,
  testID = 'segmented',
}: Props<K>) {
  const styles = useStyles();
  return (
    <View
      style={[styles.track, fullWidth && styles.trackFull]}
      accessibilityRole="tablist"
      testID={testID}
    >
      {segments.map(seg => {
        const selected = seg.key === active;
        return (
          <Touchable
            key={seg.key}
            onPress={() => onChange(seg.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            feedback="none"
            style={[
              styles.segment,
              fullWidth && styles.segmentFull,
              selected && styles.selected,
            ]}
            testID={`${testID}.${seg.key}`}
          >
            <Text
              variant={
                selected
                  ? fullWidth
                    ? 'button'
                    : 'bodyStrong'
                  : fullWidth
                  ? 'label'
                  : 'body'
              }
              color={selected ? 'textPrimary' : 'textSecondary'}
            >
              {seg.label}
            </Text>
          </Touchable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  track: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: t.radii.md - 2,
    backgroundColor: t.colors.surfaceMuted,
  },
  trackFull: { padding: 4, borderRadius: t.radii.md },
  segment: {
    height: 28,
    paddingHorizontal: t.space.md,
    borderRadius: t.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentFull: { flex: 1, height: 38, borderRadius: t.radii.sm + 2 },
  selected: { backgroundColor: t.colors.surface, ...t.shadows.card },
}));
