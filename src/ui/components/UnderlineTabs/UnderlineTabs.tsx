import React, { useEffect, useRef } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type UnderlineTab<K extends string = string> = {
  key: K;
  label: string;
  count?: number;
};

type Props<K extends string> = {
  tabs: UnderlineTab<K>[];
  active: K;
  onChange: (key: K) => void;
  /** tabs sized to their labels in a horizontal scroller (for 4+ tabs); the active one is kept in view */
  scrollable?: boolean;
  testID?: string;
};

/** Equal-width (or scrollable) text tabs with an orange underline on the active one and optional count badges. */
export function UnderlineTabs<K extends string>({
  tabs,
  active,
  onChange,
  scrollable = false,
  testID = 'tabs',
}: Props<K>) {
  const styles = useStyles();
  const scroller = useRef<ScrollViewInstance>(null);
  const offsets = useRef<Record<string, number>>({});

  // keep the active tab in view (e.g. picked by code, or half off-screen)
  useEffect(() => {
    if (!scrollable) return;
    const x = offsets.current[active];
    if (x != null) {
      scroller.current?.scrollTo({ x: Math.max(0, x - 24), animated: true });
    }
  }, [active, scrollable]);

  const items = tabs.map(tab => {
    const selected = tab.key === active;
    return (
      <Touchable
        key={tab.key}
        onPress={() => onChange(tab.key)}
        accessibilityRole="tab"
        accessibilityState={{ selected }}
        accessibilityLabel={
          tab.count ? `${tab.label}, ${tab.count} new` : tab.label
        }
        feedback="none"
        style={scrollable ? styles.tabScroll : styles.tab}
        onLayout={
          scrollable
            ? e => (offsets.current[tab.key] = e.nativeEvent.layout.x)
            : undefined
        }
        testID={`${testID}.${tab.key}`}
      >
        <View style={styles.labelRow}>
          <Text
            variant={selected ? 'tabActive' : 'tab'}
            color={selected ? 'primary' : 'textBody'}
            numberOfLines={1}
          >
            {tab.label}
          </Text>
          {tab.count ? (
            <View style={[styles.count, selected && styles.countActive]}>
              <Text
                variant="captionStrong"
                color={selected ? 'onPrimary' : 'danger'}
              >
                {tab.count > 99 ? '99+' : tab.count}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.underline, selected && styles.underlineActive]} />
      </Touchable>
    );
  });

  if (scrollable) {
    return (
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollRow}
        accessibilityRole="tablist"
        testID={testID}
      >
        {items}
      </ScrollView>
    );
  }
  return (
    <View style={styles.row} accessibilityRole="tablist" testID={testID}>
      {items}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', paddingHorizontal: t.layout.screenPaddingX },
  tab: { flex: 1, alignItems: 'center', paddingTop: t.space.md },
  scrollRow: {
    paddingHorizontal: t.layout.screenPaddingX - t.space.md,
  },
  tabScroll: {
    alignItems: 'center',
    paddingTop: t.space.md,
    paddingHorizontal: t.space.md,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: t.space.sm,
    paddingBottom: t.space.md,
  },
  count: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    borderRadius: 10,
    backgroundColor: t.colors.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countActive: { backgroundColor: t.colors.primary },
  underline: {
    alignSelf: 'stretch',
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'transparent',
  },
  underlineActive: { backgroundColor: t.colors.primary },
}));
