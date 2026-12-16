import React from 'react';
import { ScrollView, View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type PageTab<K extends string = string> = {
  key: K;
  label: string;
  /** small orange count after the label ("Daily quests 2") */
  count?: number;
};

type Props<K extends string> = {
  tabs: PageTab<K>[];
  active: K;
  onChange: (key: K) => void;
  testID?: string;
};

/**
 * Page-level tabs, prototype `.tabs` at phone width (computed): grey #F3F4F6
 * track, 4 padding, r10, 2 gap, as wide as its content (scrolls sideways when
 * longer than the screen); tabs 32 tall, 14 side padding, r8, 13/600 — #364153,
 * selected white with #0A0A0A text.
 */
export function PageTabs<K extends string>({
  tabs,
  active,
  onChange,
  testID = 'tabs',
}: Props<K>) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      <View style={styles.track} accessibilityRole="tablist" testID={testID}>
        {tabs.map(tab => {
          const selected = tab.key === active;
          return (
            <Touchable
              key={tab.key}
              onPress={() => onChange(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
              feedback="none"
              style={[styles.tab, selected && styles.selected]}
              testID={`${testID}.${tab.key}`}
            >
              <Text
                variant="label"
                style={selected ? styles.labelOn : styles.label}
              >
                {tab.label}
              </Text>
              {tab.count ? (
                <View style={styles.count}>
                  <Text variant="chip" color="primary">
                    {tab.count}
                  </Text>
                </View>
              ) : null}
            </Touchable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  scroll: { flexGrow: 0 },
  content: { flexGrow: 0 },
  track: {
    flexDirection: 'row',
    gap: 2,
    padding: 4,
    borderRadius: 10,
    backgroundColor: t.colors.surfaceMuted, // #F3F4F6 in the prototype
    alignSelf: 'flex-start',
  },
  tab: {
    height: 32,
    paddingHorizontal: 14,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selected: {
    backgroundColor: t.colors.surface,
    boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.08)',
  },
  label: { color: t.colors.textBody },
  labelOn: { color: t.colors.textPrimary },
  // prototype .tag.or
  count: {
    height: 22,
    paddingHorizontal: 7,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.colors.warningSoft,
  },
}));
