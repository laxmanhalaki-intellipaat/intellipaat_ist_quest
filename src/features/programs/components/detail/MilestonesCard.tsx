import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@ui';
import type { Milestone } from '../../models/programs.types';
import { S, T, Tag } from '../proto';
import { SectionCard } from './common';

/** Milestones: mine and the whole cohort's, soonest first. */
export function MilestonesCard({ milestones }: { milestones: Milestone[] }) {
  return (
    <SectionCard title="Milestones" testID="program.milestones">
      {milestones.length === 0 ? (
        <Text style={[T.sm, T.mut]}>Your mentor adds milestones soon.</Text>
      ) : null}
      {milestones.map((m, i) => (
        <View
          key={m.id}
          style={[S.lrow, styles.top, i > 0 && S.listDivider]}
          testID={`program.milestone.${m.id}`}
        >
          <View style={S.flex}>
            <Text style={T.itemTitle}>{m.title}</Text>
            {m.description ? (
              <Text style={[T.xs, T.mut, styles.mt4]}>{m.description}</Text>
            ) : null}
            <Text style={[T.xs, T.mut, styles.mt4]}>
              {[m.scope, m.due].filter(Boolean).join(' · ')}
            </Text>
          </View>
          <Tag label={m.statusLabel} tone={m.tone} />
        </View>
      ))}
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'flex-start' },
  mt4: { marginTop: 4 },
});
