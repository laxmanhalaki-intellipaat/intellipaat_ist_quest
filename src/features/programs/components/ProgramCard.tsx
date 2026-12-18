import React from 'react';
import {
  CalendarDays,
  Clock,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { Button, Text, Touchable } from '@ui';
import type { Program } from '../models/programs.types';
import { audienceLabel } from '../utils/programFilters';
import { P, S, T, Tag } from './proto';

type Props = {
  program: Program;
  /** the Program screen */
  onDetails: () => void;
  /** Open (enrolled / screening: My program) or Apply (the Program screen) */
  onPrimary: () => void;
};

function StatusTag({ p }: { p: Program }) {
  const testID = `programs.card.${p.id}.tag`;
  if (p.status === 'enrolled')
    return <Tag label="Enrolled" tone="gr" testID={testID} />;
  if (p.status === 'screening')
    return (
      <Tag
        label={p.applicationLabel ?? 'In selection'}
        tone="or"
        testID={testID}
      />
    );
  if (p.seats) return <Tag label={p.seats} testID={testID} />;
  return null;
}

/** .pg-card */
export function ProgramCard({ program: p, onDetails, onPrimary }: Props) {
  const facts: [LucideIcon, string][] = [
    [Clock, `${p.length} · ${p.hours}`],
    [CalendarDays, p.schedule],
    [Users, `For ${audienceLabel(p.audience)}`],
  ];
  return (
    <Touchable
      onPress={onDetails}
      accessibilityLabel={p.title}
      style={[S.card, S.pad, styles.card]}
      testID={`programs.card.${p.id}`}
    >
      <View style={styles.top}>
        <View style={S.flex}>
          <Text style={T.h3}>{p.title}</Text>
          <Text style={[T.xs, T.mut]}>{p.subtitle}</Text>
        </View>
        <StatusTag p={p} />
      </View>
      <View style={styles.facts}>
        {facts.map(([Icon, text]) => (
          <View key={text} style={styles.fact}>
            <Icon size={15} color={P.muted} strokeWidth={2} />
            <Text style={[T.sm, T.ink2, S.flex]}>{text}</Text>
          </View>
        ))}
      </View>
      <View style={styles.ft}>
        <Text
          style={[
            p.status ? T.xsStrong : T.xs,
            S.flex,
            p.status ? T.ink2 : T.mut,
          ]}
        >
          {p.status === 'enrolled' ? `Week ${p.week} of ${p.weeks}` : p.start}
        </Text>
        <Button
          label="Details"
          variant="outline"
          size="sm"
          onPress={onDetails}
          testID={`programs.card.${p.id}.details`}
        />
        {p.status ? (
          <Button
            label="Open"
            variant="primaryOutline"
            size="sm"
            onPress={onPrimary}
            testID={`programs.card.${p.id}.open`}
          />
        ) : p.applyState === 'open' ? (
          <Button
            label="Apply"
            size="sm"
            onPress={onPrimary}
            testID={`programs.card.${p.id}.apply`}
          />
        ) : (
          <Button
            label={p.applyState === 'later' ? 'Opens soon' : 'Closed'}
            size="sm"
            disabled
            onPress={() => {}}
            testID={`programs.card.${p.id}.closed`}
          />
        )}
      </View>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  facts: { gap: 8 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: P.line2,
  },
});
