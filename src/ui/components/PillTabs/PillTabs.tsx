import React from 'react';
import { ScrollView, View } from 'react-native';
import { makeStyles, sizes } from '@theme';
import { Text } from '../../primitives/Text';
import { Touchable } from '../../primitives/Touchable';

export type PillTab<K extends string = string> = {
  key: K;
  label: string;
  count?: number;
};

type Props<K extends string> = {
  tabs: PillTab<K>[];
  active: K;
  onChange: (key: K) => void;
  testID?: string;
};

/** Horizontally scrollable pill tabs: active = filled orange, others outlined. */
export function PillTabs<K extends string>({
  tabs,
  active,
  onChange,
  testID = 'pillTabs',
}: Props<K>) {
  const styles = useStyles();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      accessibilityRole="tablist"
      testID={testID}
    >
      {tabs.map(tab => {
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
            style={[styles.pill, selected ? styles.active : styles.inactive]}
            testID={`${testID}.${tab.key}`}
          >
            <Text
              variant={selected ? 'button' : 'label'}
              color={selected ? 'onPrimary' : 'textBody'}
            >
              {tab.label}
            </Text>
            {tab.count ? (
              <View style={[styles.count, selected && styles.countActive]}>
                <Text
                  variant="captionStrong"
                  color={selected ? 'primary' : 'onPrimary'}
                >
                  {tab.count > 99 ? '99+' : tab.count}
                </Text>
              </View>
            ) : null}
          </Touchable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = makeStyles(t => ({
  row: { gap: t.space.sm, paddingHorizontal: t.layout.screenPaddingX },
  pill: {
    height: sizes.pillTab,
    paddingHorizontal: t.space.lg,
    borderRadius: t.radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: t.space.sm,
  },
  count: {
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    borderRadius: 11,
    backgroundColor: t.colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // on the orange active pill the badge flips to white with an orange number
  countActive: { backgroundColor: t.colors.surface },
  active: { backgroundColor: t.colors.primary },
  inactive: {
    borderWidth: 1,
    borderColor: t.colors.border,
    backgroundColor: t.colors.surface,
  },
}));
