import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@ui';
import { P, T } from './proto';

export type TimelineItem = {
  title: string;
  note: string;
  state: 'ok' | 'now' | 'todo';
};

/** .tl (sm): 2 px rail, 16 dot — ok: green with white inset, now: 3 px orange ring. */
export function Timeline({
  items,
  testID,
}: {
  items: TimelineItem[];
  testID?: string;
}) {
  return (
    <View style={styles.tl} testID={testID}>
      <View style={styles.rail} />
      {items.map((it, i) => (
        <View
          key={`${it.title}${i}`}
          style={[styles.item, i === items.length - 1 && styles.last]}
          testID={testID ? `${testID}.${i}` : undefined}
        >
          <View
            style={[
              styles.dot,
              it.state === 'ok' && styles.ok,
              it.state === 'now' && styles.now,
            ]}
          />
          <Text style={T.itemTitle}>{it.title}</Text>
          <Text style={[T.sm, T.mut]}>{it.note}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tl: { paddingLeft: 32 },
  rail: {
    position: 'absolute',
    left: 9,
    top: 10,
    bottom: 10,
    width: 2,
    borderRadius: 2,
    backgroundColor: P.line,
  },
  item: { paddingBottom: 18 },
  last: { paddingBottom: 0 },
  dot: {
    position: 'absolute',
    left: -29,
    top: 3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: P.card,
    borderWidth: 2,
    borderColor: P.line,
  },
  ok: {
    borderColor: P.gr,
    backgroundColor: P.gr,
    boxShadow: 'inset 0px 0px 0px 3px #FFFFFF',
  },
  now: { borderColor: P.or, borderWidth: 3 },
});
