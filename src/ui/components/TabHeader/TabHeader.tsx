import React, { type ReactNode } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@theme';
import { Text } from '../../primitives/Text';
import { PillTabs, type PillTab } from '../PillTabs';

type Props<K extends string> = {
  title: string;
  right?: ReactNode;
  tabs: PillTab<K>[];
  active: K;
  onChange: (key: K) => void;
  /** extra row under the pills (e.g. the semester selector) */
  below?: ReactNode;
  testID?: string;
};

/** Large title + avatar, then scrollable pill tabs. Pass to <Screen header={…}>. */
export function TabHeader<K extends string>({
  title,
  right,
  tabs,
  active,
  onChange,
  below,
  testID,
}: Props<K>) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text
          variant="display"
          accessibilityRole="header"
          numberOfLines={1}
          style={styles.title}
        >
          {title}
        </Text>
        {right}
      </View>
      <PillTabs
        tabs={tabs}
        active={active}
        onChange={onChange}
        testID={testID}
      />
      {below ? <View style={styles.below}>{below}</View> : null}
    </View>
  );
}

const useStyles = makeStyles(t => ({
  container: { paddingTop: t.space.sm, paddingBottom: t.space.md - 1 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: t.layout.screenPaddingX,
    marginBottom: t.space.lg - 2,
  },
  title: { flexShrink: 1 },
  below: { paddingHorizontal: t.layout.screenPaddingX, marginTop: t.space.lg },
}));
