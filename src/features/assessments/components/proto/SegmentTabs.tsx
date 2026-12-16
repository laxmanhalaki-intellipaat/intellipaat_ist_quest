import React from 'react';
import { ScrollView } from 'react-native';
import { makeStyles } from '@theme';
import { Text, Touchable } from '@ui';

export type SegmentTab<K extends string> = { key: K; label: string };

type Props<K extends string> = {
  tabs: SegmentTab<K>[];
  active: K;
  onChange: (key: K) => void;
  testID?: string;
};

/** Prototype `.tabs`: grey track (radius 10, padding 4, gap 2), white raised active tab, scrolls sideways. */
export function SegmentTabs<K extends string>({
  tabs,
  active,
  onChange,
  testID,
}: Props<K>) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.track}
      accessibilityRole="tablist"
      testID={testID}
    >
      {tabs.map(tab => {
        const on = tab.key === active;
        return (
          <Touchable
            key={tab.key}
            onPress={() => onChange(tab.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            feedback="none"
            style={[styles.tab, on && styles.on]}
            testID={testID ? `${testID}.${tab.key}` : undefined}
          >
            <Text variant="tab" color={on ? 'textPrimary' : 'textBody'}>
              {tab.label}
            </Text>
          </Touchable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  scroll: {
    flexGrow: 0,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    borderRadius: 10,
    backgroundColor: t.colors.surfaceMuted,
  },
  track: { padding: 4, gap: 2 },
  tab: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    justifyContent: 'center',
  },
  on: {
    backgroundColor: t.colors.surface,
    boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08)',
  },
}));
